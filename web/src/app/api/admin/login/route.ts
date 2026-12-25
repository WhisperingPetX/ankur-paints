import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    const adminEmail = process.env.ADMIN_EMAIL || "admin@ankurpaints.com";
    const adminPassword = process.env.ADMIN_PASSWORD || "ankur@2026";

    if (
      String(email || "").trim().toLowerCase() === adminEmail.toLowerCase() &&
      String(password || "") === adminPassword
    ) {
      const res = NextResponse.json({ ok: true });
      res.cookies.set("ankur_admin_session", "verified", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });
      return res;
    }

    return NextResponse.json(
      { ok: false, error: "Invalid Admin email or password." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }
}
