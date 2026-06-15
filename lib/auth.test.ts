import { afterEach, describe, expect, it } from "vitest";
import {
  adminSessionCookieOptions,
  createAdminSessionToken,
  getAdminCookieConfigurationIssue,
  isAdminSessionTokenValid,
  verifyAdminPassword,
} from "./auth";

const originalAdminPassword = process.env.ADMIN_PASSWORD;
const originalSessionSecret = process.env.SESSION_SECRET;

afterEach(() => {
  if (originalAdminPassword === undefined) {
    delete process.env.ADMIN_PASSWORD;
  } else {
    process.env.ADMIN_PASSWORD = originalAdminPassword;
  }
  if (originalSessionSecret === undefined) {
    delete process.env.SESSION_SECRET;
  } else {
    process.env.SESSION_SECRET = originalSessionSecret;
  }
});

describe("verifyAdminPassword", () => {
  it("accepts the documented local test password", () => {
    process.env.ADMIN_PASSWORD = "admin";

    expect(verifyAdminPassword("admin")).toBe(true);
  });

  it("rejects missing or incorrect passwords", () => {
    delete process.env.ADMIN_PASSWORD;
    expect(verifyAdminPassword("admin")).toBe(false);

    process.env.ADMIN_PASSWORD = "admin";
    expect(verifyAdminPassword("wrong")).toBe(false);
  });
});

describe("admin sessions", () => {
  it("requires a session secret of at least 32 characters", () => {
    process.env.SESSION_SECRET = "too-short";

    expect(() => createAdminSessionToken(1_000)).toThrow(
      "SESSION_SECRET must be at least 32 characters",
    );
  });

  it("accepts valid tokens and rejects expired or tampered tokens", () => {
    process.env.SESSION_SECRET = "a-secure-test-secret-that-is-long-enough";
    const now = 1_000_000;
    const token = createAdminSessionToken(now);
    const replacement = token.endsWith("0") ? "1" : "0";

    expect(isAdminSessionTokenValid(token, now)).toBe(true);
    expect(isAdminSessionTokenValid(token, now + 8 * 60 * 60)).toBe(false);
    expect(
      isAdminSessionTokenValid(`${token.slice(0, -1)}${replacement}`, now),
    ).toBe(false);
  });

  it("uses hardened cookie attributes", () => {
    expect(
      adminSessionCookieOptions({ SESSION_COOKIE_SECURE: "true" }),
    ).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 8 * 60 * 60,
      path: "/",
    });
  });

  it("requires secure cookies in production but permits isolated HTTP tests", () => {
    expect(
      getAdminCookieConfigurationIssue({
        NODE_ENV: "production",
        SESSION_COOKIE_SECURE: "false",
      }),
    ).toContain("must be true");
    expect(
      getAdminCookieConfigurationIssue({
        NODE_ENV: "development",
        SESSION_COOKIE_SECURE: "false",
      }),
    ).toBeUndefined();
  });
});
