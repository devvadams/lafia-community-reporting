import { NextRequest, NextResponse } from "next/server";
import { resetPasswordSchema } from "@/lib/validation";
import { getDataMode } from "@/lib/server/config";
import { createSupabaseServerClient } from "@/lib/server/supabase";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your new password." },
      { status: 400 }
    );
  }

  if (getDataMode() !== "supabase") {
    return NextResponse.json(
      {
        error:
          "Password updates are available only when Supabase Auth is configured.",
      },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      {
        error:
          "Your reset session has expired. Please request a new password reset link.",
      },
      { status: 401 }
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Could not update password." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Password updated successfully.",
  });
}
