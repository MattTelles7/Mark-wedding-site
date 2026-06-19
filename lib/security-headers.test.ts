import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "./security-headers";

function headerMap(
  environment: Parameters<typeof buildSecurityHeaders>[0],
): Map<string, string> {
  return new Map(
    buildSecurityHeaders(environment).map((header) => [
      header.key,
      header.value,
    ]),
  );
}

describe("security headers", () => {
  it("keeps baseline headers and defaults CSP to report-only", () => {
    const headers = headerMap({ NODE_ENV: "development" });

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
    expect(headers.get("Content-Security-Policy-Report-Only")).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers.has("Strict-Transport-Security")).toBe(false);
  });

  it("supports enforced CSP without enabling HSTS implicitly", () => {
    const headers = headerMap({
      NODE_ENV: "production",
      CSP_MODE: "enforce",
    });

    expect(headers.get("Content-Security-Policy")).toContain(
      "default-src 'self'",
    );
    expect(headers.has("Content-Security-Policy-Report-Only")).toBe(false);
    expect(headers.has("Strict-Transport-Security")).toBe(false);
  });

  it("adds HSTS and HTTPS upgrades only when explicitly enabled", () => {
    const headers = headerMap({
      NODE_ENV: "production",
      CSP_MODE: "enforce",
      ENABLE_HSTS: "true",
    });

    expect(headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
    expect(headers.get("Content-Security-Policy")).toContain(
      "upgrade-insecure-requests",
    );
  });
});
