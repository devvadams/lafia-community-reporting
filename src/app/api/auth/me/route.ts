import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({
    user,
    mode: getDataMode(),
  });
}
