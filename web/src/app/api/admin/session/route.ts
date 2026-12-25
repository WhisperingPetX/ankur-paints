import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get("ankur_admin_session")?.value;
  return NextResponse.json({ authenticated: session === "verified" });
}
