import { NextResponse } from "next/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  Deprecation: "true",
  Link: '</contact?category=automation>; rel="alternate"',
};

/**
 * Retired legacy contact endpoint.
 *
 * The former browser-to-third-party hand-off exposed a destination identifier
 * and sent contact PII from the client to a third party. Keep the endpoint
 * fail-closed so old clients cannot mistake validation for delivery.
 */
export async function POST(_request: Request) {
  return NextResponse.json(
    {
      ok: false,
      error: "endpoint_retired",
      message:
        "お問い合わせフォームをご利用ください。",
      canonicalPath: "/contact?category=automation",
    },
    { status: 410, headers: NO_STORE_HEADERS },
  );
}
