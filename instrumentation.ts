export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { warnIfAdminCookieConfigurationIsInsecure } =
      await import("./lib/auth");
    const { runMigrations } = await import("./lib/migrate");
    warnIfAdminCookieConfigurationIsInsecure();
    await runMigrations();
  }
}
