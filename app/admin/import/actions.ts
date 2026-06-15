"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/admin-security";
import {
  fileToImportBuffer,
  GUEST_IMPORT_READER,
  parseGuestImportWorkbook,
  type ImportUploadFile,
} from "@/lib/import-parser";
import { importValidGuestRows, previewGuestImport } from "@/lib/import-service";
import type { GuestImportActionResult } from "@/lib/import-types";
import { logSecurityEvent } from "@/lib/security-log";

type UploadDiagnostics = {
  fileName: string;
  fileSize: number;
  mimeType: string;
  reader: typeof GUEST_IMPORT_READER;
};

function revalidateRsvpViews() {
  revalidatePath("/admin");
  revalidatePath("/rsvp");
}

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "arrayBuffer" in value &&
    typeof value.arrayBuffer === "function" &&
    "name" in value &&
    typeof value.name === "string" &&
    "size" in value &&
    typeof value.size === "number"
  );
}

function getUploadedFile(formData: FormData): ImportUploadFile | undefined {
  const value = formData.get("file");
  return isUploadedFile(value) ? value : undefined;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function logUploadStage(
  diagnostics: UploadDiagnostics,
  parseStage: string,
  error?: unknown,
  context: Record<string, unknown> = {},
) {
  const details = { ...diagnostics, parseStage, ...context };
  if (error === undefined) {
    logSecurityEvent("admin_import_upload", details, "info");
    return;
  }
  logSecurityEvent("admin_import_upload_failed", {
    ...details,
    error: errorMessage(error),
  });
}

async function parseUpload(formData: FormData) {
  const file = getUploadedFile(formData);
  if (!file) {
    throw new Error("Upload a completed .xlsx template before previewing.");
  }
  const diagnostics: UploadDiagnostics = {
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || "unknown",
    reader: GUEST_IMPORT_READER,
  };

  logUploadStage(diagnostics, "received");
  let buffer: Buffer;
  try {
    buffer = await fileToImportBuffer(file);
  } catch (error) {
    logUploadStage(diagnostics, "buffer-create", error);
    throw error;
  }
  logUploadStage(diagnostics, "buffer-created");

  const parsed = await parseGuestImportWorkbook(buffer, {
    onWorkbookReadError(error) {
      logUploadStage(diagnostics, "workbook-read", error);
    },
    onWorkbookLoaded(sheetNames) {
      logUploadStage(diagnostics, "workbook-loaded", undefined, { sheetNames });
    },
  });
  if (!parsed.fatalError) {
    logUploadStage(diagnostics, "workbook-parsed");
  }
  return parsed;
}

function importFailure(error: unknown): GuestImportActionResult {
  const message =
    error instanceof Error
      ? error.message
      : "Import failed. Check the file and try again.";
  const expectedUploadError =
    message.startsWith("Upload ") || message.startsWith("The uploaded file ");

  if (!expectedUploadError) {
    logSecurityEvent("admin_import_failed", {
      errorType: error instanceof Error ? error.name : typeof error,
    });
  } else {
    logSecurityEvent("admin_import_rejected", { reason: message });
  }

  return {
    success: false,
    message,
  };
}

export async function previewGuestImportAction(
  formData: FormData,
): Promise<GuestImportActionResult> {
  await requireAdminAction();

  try {
    return await previewGuestImport(await parseUpload(formData));
  } catch (error) {
    return importFailure(error);
  }
}

export async function importValidGuestRowsAction(
  formData: FormData,
): Promise<GuestImportActionResult> {
  await requireAdminAction();

  try {
    const result = await importValidGuestRows(await parseUpload(formData));
    if (result.success) {
      revalidateRsvpViews();
    }
    return result;
  } catch (error) {
    return importFailure(error);
  }
}
