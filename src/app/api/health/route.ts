import { connection } from "next/server";
import { envStatus } from "@/env";

// Cache Components is on, so no `runtime` export: Node.js is the default.
// `connection()` makes this run per request instead of being prerendered.
export async function GET() {
  await connection();
  return Response.json(
    { ok: true, env: envStatus() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
