import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isAdminSessionValid, requireAdmin } from "./auth";
import { logSecurityEvent } from "./security-log";

const DEFAULT_ADMIN_ORIGINS = [
  "https://wolfe-wedding.com",
  "https://www.wolfe-wedding.com",
];

type HeadersLike = Pick<Headers, "get">;
type SecurityEnvironment = {
  ADMIN_ALLOWED_ORIGINS?: string;
  NEXT_SERVER_ACTION_ALLOWED_ORIGINS?: string;
  NODE_ENV?: string;
  TRUST_PROXY_HEADERS?: string;
};

type AdminRequestValidation =
  | { allowed: true }
  | {
      allowed: false;
      reason:
        | "cross_site_fetch"
        | "invalid_origin"
        | "missing_origin"
        | "untrusted_origin";
      origin?: string;
      fetchSite?: string;
    };

function normalizeConfiguredOrigin(value: string): string {
  if (value.includes("*")) {
    throw new Error("Admin allowed origins cannot contain wildcards.");
  }

  const candidate = value.includes("://") ? value : `https://${value}`;
  const parsed = new URL(candidate);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Admin allowed origins must use http or https.");
  }
  return parsed.origin;
}

export function getAllowedAdminOrigins(
  environment: SecurityEnvironment = process.env,
): Set<string> {
  const configured =
    environment.ADMIN_ALLOWED_ORIGINS ??
    environment.NEXT_SERVER_ACTION_ALLOWED_ORIGINS;
  const origins = configured
    ? configured
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean)
        .map(normalizeConfiguredOrigin)
    : DEFAULT_ADMIN_ORIGINS;

  return new Set(origins);
}

function requestHost(
  requestHeaders: HeadersLike,
  environment: SecurityEnvironment,
): string | undefined {
  const forwardedHost =
    environment.TRUST_PROXY_HEADERS === "true"
      ? requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim()
      : undefined;
  return forwardedHost || requestHeaders.get("host") || undefined;
}

function isLocalDevelopmentOrigin(
  origin: URL,
  environment: SecurityEnvironment,
): boolean {
  return (
    environment.NODE_ENV !== "production" &&
    (origin.hostname === "localhost" || origin.hostname === "127.0.0.1")
  );
}

export function validateAdminRequest(
  requestHeaders: HeadersLike,
  options: {
    mutation: boolean;
    environment?: SecurityEnvironment;
  },
): AdminRequestValidation {
  const environment = options.environment ?? process.env;
  const fetchSite = requestHeaders.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return { allowed: false, reason: "cross_site_fetch", fetchSite };
  }

  const originValue = requestHeaders.get("origin");
  if (!originValue) {
    return options.mutation
      ? { allowed: false, reason: "missing_origin", fetchSite }
      : { allowed: true };
  }

  let origin: URL;
  try {
    origin = new URL(originValue);
  } catch {
    return { allowed: false, reason: "invalid_origin", origin: originValue };
  }

  if (origin.protocol !== "http:" && origin.protocol !== "https:") {
    return { allowed: false, reason: "invalid_origin", origin: originValue };
  }

  const host = requestHost(requestHeaders, environment);
  if (
    origin.host === host ||
    getAllowedAdminOrigins(environment).has(origin.origin) ||
    isLocalDevelopmentOrigin(origin, environment)
  ) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "untrusted_origin",
    origin: origin.origin,
    fetchSite,
  };
}

function assertTrustedAdminRequest(
  requestHeaders: HeadersLike,
  mutation: boolean,
) {
  const validation = validateAdminRequest(requestHeaders, { mutation });
  if (validation.allowed) {
    return;
  }

  logSecurityEvent("admin_request_rejected", {
    reason: validation.reason,
    origin: validation.origin,
    fetchSite: validation.fetchSite,
  });
  throw new Error("This admin request could not be verified.");
}

export async function requireTrustedMutationRequest() {
  assertTrustedAdminRequest(await headers(), true);
}

export async function requireAdminAction() {
  await requireAdmin();
  await requireTrustedMutationRequest();
}

export async function authorizeAdminRoute(
  request: NextRequest,
): Promise<NextResponse | undefined> {
  if (!(await isAdminSessionValid())) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  try {
    assertTrustedAdminRequest(request.headers, false);
  } catch {
    return NextResponse.json(
      { error: "This admin request could not be verified." },
      { status: 403 },
    );
  }
}
