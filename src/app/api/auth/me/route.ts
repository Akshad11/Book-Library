import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

export async function GET(): Promise<NextResponse> {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }
  return NextResponse.json({ user: auth.user });
}
