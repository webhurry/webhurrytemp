import { NextResponse } from "next/server";
import { TOOL_REGISTRY } from "@/lib/tool-registry";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "webhurry",
      tools: TOOL_REGISTRY.length,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
