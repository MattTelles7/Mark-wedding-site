import { describe, expect, it, vi } from "vitest";
import { logSecurityEvent } from "./security-log";

describe("security logging", () => {
  it("removes sensitive fields and sanitizes control characters", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    logSecurityEvent("test_event", {
      password: "do-not-log",
      cookieValue: "do-not-log",
      reason: "blocked\nrequest",
      attemptCount: 2,
    });

    expect(warn).toHaveBeenCalledWith("[security] test_event", {
      reason: "blocked request",
      attemptCount: 2,
    });
  });
});
