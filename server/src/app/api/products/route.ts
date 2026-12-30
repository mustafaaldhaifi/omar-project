import type { NextRequest } from "next/server";
import { getProducts } from "@/lib/database/products";
import { requireSession } from "@mustafaaldhaifi/auth-server";

/**
 * Return the catalog to active members.
 * 1. Stop before reading products if authentication fails.
 * 2. Return ordered rows or a retryable service error.
 * 3. Prevent caching of both success and failure responses.
 */
export async function POST(request: NextRequest) {
  let response: Response;
  try {
    // STEP 1: Validate on every request, including refreshes.
    const session = await requireSession(request);
    // STEP 2: Keep database failures separate from session rejection.
    response = session instanceof Response
      ? session
      : Response.json({ products: await getProducts() });
  } catch {
    response = Response.json({ code: "PRODUCTS_UNAVAILABLE" }, { status: 503 });
  }
  // STEP 3: Never reuse a previous session's response.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
