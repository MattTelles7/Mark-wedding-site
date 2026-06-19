import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const securityMocks = vi.hoisted(() => ({
  headers: vi.fn(),
  isAdminSessionValid: vi.fn(),
  requireAdmin: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: securityMocks.headers,
}));

vi.mock("./auth", () => ({
  isAdminSessionValid: securityMocks.isAdminSessionValid,
  requireAdmin: securityMocks.requireAdmin,
}));

import {
  authorizeAdminRoute,
  getAllowedAdminOrigins,
  requireAdminAction,
  validateAdminRequest,
} from "./admin-security";

const productionEnvironment = {
  NODE_ENV: "production",
  ADMIN_ALLOWED_ORIGINS:
    "https://wolfe-wedding.com,https://www.wolfe-wedding.com",
  TRUST_PROXY_HEADERS: "false",
};

describe("admin request security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    securityMocks.requireAdmin.mockResolvedValue(undefined);
    securityMocks.headers.mockResolvedValue(
      new Headers({
        host: "wolfe-wedding.com",
        origin: "https://wolfe-wedding.com",
        "sec-fetch-site": "same-origin",
      }),
    );
  });

  it("accepts a same-origin mutation", () => {
    const result = validateAdminRequest(
      new Headers({
        host: "wolfe-wedding.com",
        origin: "https://wolfe-wedding.com",
        "sec-fetch-site": "same-origin",
      }),
      { mutation: true, environment: productionEnvironment },
    );

    expect(result).toEqual({ allowed: true });
  });

  it("accepts an explicitly configured production origin", () => {
    const result = validateAdminRequest(
      new Headers({
        host: "internal-app:3000",
        origin: "https://www.wolfe-wedding.com",
        "sec-fetch-site": "same-site",
      }),
      { mutation: true, environment: productionEnvironment },
    );

    expect(result).toEqual({ allowed: true });
  });

  it("rejects cross-site fetch metadata and untrusted origins", () => {
    expect(
      validateAdminRequest(
        new Headers({
          host: "wolfe-wedding.com",
          origin: "https://evil.example",
          "sec-fetch-site": "cross-site",
        }),
        { mutation: true, environment: productionEnvironment },
      ),
    ).toMatchObject({ allowed: false, reason: "cross_site_fetch" });

    expect(
      validateAdminRequest(
        new Headers({
          host: "wolfe-wedding.com",
          origin: "https://evil.example",
          "sec-fetch-site": "same-site",
        }),
        { mutation: true, environment: productionEnvironment },
      ),
    ).toMatchObject({ allowed: false, reason: "untrusted_origin" });
  });

  it("requires an Origin header for state-changing requests", () => {
    expect(
      validateAdminRequest(
        new Headers({
          host: "wolfe-wedding.com",
          "sec-fetch-site": "same-origin",
        }),
        { mutation: true, environment: productionEnvironment },
      ),
    ).toMatchObject({ allowed: false, reason: "missing_origin" });
  });

  it("allows localhost automatically outside production only", () => {
    const requestHeaders = new Headers({
      host: "internal-app:3000",
      origin: "http://localhost:3000",
      "sec-fetch-site": "same-origin",
    });

    expect(
      validateAdminRequest(requestHeaders, {
        mutation: true,
        environment: { NODE_ENV: "test" },
      }),
    ).toEqual({ allowed: true });
    expect(
      validateAdminRequest(requestHeaders, {
        mutation: true,
        environment: productionEnvironment,
      }),
    ).toMatchObject({ allowed: false, reason: "untrusted_origin" });
  });

  it("rejects wildcard origin configuration", () => {
    expect(() =>
      getAllowedAdminOrigins({
        NODE_ENV: "production",
        ADMIN_ALLOWED_ORIGINS: "https://*.example.com",
      }),
    ).toThrow("cannot contain wildcards");
  });

  it("checks the admin session before inspecting mutation headers", async () => {
    securityMocks.requireAdmin.mockRejectedValueOnce(new Error("redirect"));

    await expect(requireAdminAction()).rejects.toThrow("redirect");
    expect(securityMocks.headers).not.toHaveBeenCalled();
  });

  it("checks trusted mutation headers after a valid session", async () => {
    await expect(requireAdminAction()).resolves.toBeUndefined();

    expect(securityMocks.requireAdmin).toHaveBeenCalledOnce();
    expect(securityMocks.headers).toHaveBeenCalledOnce();
  });

  it("redirects private routes when the admin session is invalid", async () => {
    securityMocks.isAdminSessionValid.mockResolvedValueOnce(false);
    const request = new NextRequest("https://wolfe-wedding.com/admin/export");

    const response = await authorizeAdminRoute(request);

    expect(response?.status).toBe(307);
    expect(response?.headers.get("location")).toBe(
      "https://wolfe-wedding.com/admin/login",
    );
  });

  it("rejects cross-site access to private admin routes", async () => {
    securityMocks.isAdminSessionValid.mockResolvedValueOnce(true);
    const request = new NextRequest("https://wolfe-wedding.com/admin/export", {
      headers: {
        origin: "https://evil.example",
        "sec-fetch-site": "cross-site",
      },
    });

    const response = await authorizeAdminRoute(request);

    expect(response?.status).toBe(403);
  });
});
