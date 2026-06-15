type HeaderEnvironment = {
  CSP_MODE?: string;
  ENABLE_HSTS?: string;
  NODE_ENV?: string;
};

export type SecurityHeader = {
  key: string;
  value: string;
};

function contentSecurityPolicy(environment: HeaderEnvironment): string {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "form-action 'self'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "manifest-src 'self'",
    "media-src 'self'",
    "worker-src 'self' blob:",
  ];

  if (
    environment.NODE_ENV === "production" &&
    environment.ENABLE_HSTS === "true"
  ) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

export function buildSecurityHeaders(
  environment: HeaderEnvironment = process.env,
): SecurityHeader[] {
  const cspHeader =
    environment.CSP_MODE === "enforce"
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only";
  const securityHeaders: SecurityHeader[] = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=()",
    },
    { key: cspHeader, value: contentSecurityPolicy(environment) },
  ];

  if (
    environment.NODE_ENV === "production" &&
    environment.ENABLE_HSTS === "true"
  ) {
    securityHeaders.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000",
    });
  }

  return securityHeaders;
}
