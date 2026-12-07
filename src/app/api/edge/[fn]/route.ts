import { NextRequest, NextResponse } from "next/server";

const ALLOWED_FUNCTIONS = new Set([
  "analyze-scan",
  "create-image-upload",
  "analyze-image",
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ fn: string }> }
) {
  const { fn } = await context.params;

  if (!ALLOWED_FUNCTIONS.has(fn)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    return NextResponse.json(
      { error: "SERVER_CONFIGURATION_ERROR" },
      { status: 500 }
    );
  }

  const authorization = req.headers.get("authorization");
  if (!authorization || !/^Bearer\s+.+/i.test(authorization)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") || "application/json";
    const bodyBuffer = await req.arrayBuffer();

    const upstream = await fetch(`${supabaseUrl}/functions/v1/${fn}`, {
      method: "POST",
      headers: {
        Authorization: authorization,
        apikey: publishableKey,
        "Content-Type": contentType,
      },
      body: bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
    });

    const text = await upstream.text();
    const upstreamType =
      upstream.headers.get("content-type") || "application/json";

    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstreamType,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error(
      `Edge forwarder error (${fn}):`,
      err instanceof Error ? err.message : "UNKNOWN"
    );
    return NextResponse.json(
      { error: "EDGE_PROXY_FAILED" },
      { status: 502 }
    );
  }
}
