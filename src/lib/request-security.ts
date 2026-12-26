import type { NextRequest } from "next/server";

/** Mutating browser requests must carry a matching Origin. Missing Origin is rejected too. */
export function hasSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

export function exceedsBodyLimit(request: Request, maxBytes: number, requireLength = false): boolean {
  const length = request.headers.get("content-length");
  if (requireLength && length === null) return true;
  return length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes);
}

/** Validate the fixed GLB v2 header and declared file length before storing bytes. */
export function isValidGlb(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 20 || bytes.byteLength > 30 * 1024 * 1024) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(0, true) === 0x46546c67 && view.getUint32(4, true) === 2 && view.getUint32(8, true) === bytes.byteLength;
}
