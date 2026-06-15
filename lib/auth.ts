import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logSecurityEvent } from "./security-log";

const SESSION_COOKIE = "wedding_admin_session";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }
  return secret;
}

function sign(expiresAt: string) {
  return createHmac("sha256", sessionSecret())
    .update(`admin:${expiresAt}`)
    .digest("hex");
}

export function adminSessionCookieOptions(
  environment: { SESSION_COOKIE_SECURE?: string } = {
    SESSION_COOKIE_SECURE: process.env.SESSION_COOKIE_SECURE,
  },
) {
  return {
    httpOnly: true as const,
    secure: environment.SESSION_COOKIE_SECURE === "true",
    sameSite: "strict" as const,
    maxAge: SESSION_DURATION_SECONDS,
    path: "/",
  };
}

export function getAdminCookieConfigurationIssue(
  environment: {
    NODE_ENV?: string;
    SESSION_COOKIE_SECURE?: string;
  } = process.env,
): string | undefined {
  if (
    environment.NODE_ENV === "production" &&
    environment.SESSION_COOKIE_SECURE !== "true"
  ) {
    return "SESSION_COOKIE_SECURE must be true for a production deployment.";
  }
}

export function warnIfAdminCookieConfigurationIsInsecure() {
  const issue = getAdminCookieConfigurationIssue();
  if (issue) {
    logSecurityEvent("insecure_admin_cookie_configuration", {
      issue,
      nodeEnvironment: process.env.NODE_ENV,
    });
  }
}

export function createAdminSessionToken(
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  const expiresAt = String(nowSeconds + SESSION_DURATION_SECONDS);
  return `${expiresAt}.${sign(expiresAt)}`;
}

export function isAdminSessionTokenValid(
  value: string | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  if (!value) {
    return false;
  }

  const [expiresAt, signature, extra] = value.split(".");
  if (!expiresAt || !signature || extra) {
    return false;
  }

  const expiresAtNumber = Number(expiresAt);
  if (
    !Number.isSafeInteger(expiresAtNumber) ||
    expiresAtNumber <= nowSeconds ||
    expiresAtNumber > nowSeconds + SESSION_DURATION_SECONDS
  ) {
    return false;
  }

  try {
    return safeEqual(signature, sign(expiresAt));
  } catch {
    return false;
  }
}

export function verifyAdminPassword(candidate: string) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword) {
    return false;
  }

  const candidateHash = createHash("sha256").update(candidate).digest("hex");
  const configuredHash = createHash("sha256")
    .update(configuredPassword)
    .digest("hex");

  return safeEqual(candidateHash, configuredHash);
}

export async function createAdminSession() {
  const configurationIssue = getAdminCookieConfigurationIssue();
  if (configurationIssue) {
    logSecurityEvent("insecure_admin_cookie_configuration", {
      issue: configurationIssue,
      nodeEnvironment: process.env.NODE_ENV,
    });
  }
  const cookieStore = await cookies();

  cookieStore.set(
    SESSION_COOKIE,
    createAdminSessionToken(),
    adminSessionCookieOptions(),
  );
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function isAdminSessionValid() {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE)?.value;
  return isAdminSessionTokenValid(value);
}

export async function requireAdmin() {
  if (!(await isAdminSessionValid())) {
    redirect("/admin/login");
  }
}
