type SecurityLogValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly (string | number | boolean)[];

const SENSITIVE_KEY_PATTERN =
  /(authorization|cookie|database|password|secret|session|spreadsheet|workbook)/iu;

function sanitizeLogValue(value: SecurityLogValue): SecurityLogValue {
  if (typeof value !== "string") {
    if (Array.isArray(value)) {
      return value
        .slice(0, 20)
        .map((item) =>
          typeof item === "string"
            ? item.replace(/[\r\n\t]+/gu, " ").slice(0, 100)
            : item,
        );
    }
    return value;
  }
  return value.replace(/[\r\n\t]+/gu, " ").slice(0, 300);
}

export function logSecurityEvent(
  event: string,
  metadata: Record<string, SecurityLogValue> = {},
  level: "info" | "warn" = "warn",
) {
  const safeMetadata = Object.fromEntries(
    Object.entries(metadata)
      .filter(([key]) => !SENSITIVE_KEY_PATTERN.test(key))
      .map(([key, value]) => [key, sanitizeLogValue(value)]),
  );

  console[level](`[security] ${event}`, safeMetadata);
}
