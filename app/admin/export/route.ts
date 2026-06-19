import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminRoute } from "@/lib/admin-security";
import { householdRsvpsToCsv } from "@/lib/csv";
import { getHouseholdExportRows } from "@/lib/database";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rejection = await authorizeAdminRoute(request);
  if (rejection) {
    return rejection;
  }

  const csv = householdRsvpsToCsv(await getHouseholdExportRows());
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wedding-rsvps-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
