
import { sql } from "@/lib/db";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "crypto";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    if (!username || !password) {
      return Response.json(
        {
          success: false,
          message: "Username and password are required."
        },
        { status: 400 }
      );
    }

    // Find the School Admin account
    const admins = await sql`
      SELECT
        admin_id,
        username,
        password_hash,
        role,
        is_active
      FROM admins
      WHERE LOWER(username) = LOWER(${username})
      LIMIT 1;
    `;

    if (admins.length === 0) {
      return Response.json(
        {
          success: false,
          message: "Invalid username or password."
        },
        { status: 401 }
      );
    }

    const admin = admins[0];

    // Only School Admin can use this login
    if (admin.role !== "ORGANISER" || !admin.is_active) {
      return Response.json(
        {
          success: false,
          message: "You are not authorized to access the School Admin portal."
        },
        { status: 403 }
      );
    }

    // Verify password
    const passwordMatches = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordMatches) {
      return Response.json(
        {
          success: false,
          message: "Invalid username or password."
        },
        { status: 401 }
      );
    }

    // Generate a random session token
    const sessionToken = randomBytes(32).toString("hex");

    // Store only the SHA-256 hash in Neon
    const tokenHash = createHash("sha256")
      .update(sessionToken)
      .digest("hex");

    // Session expires after 8 hours
    await sql`
      INSERT INTO admin_sessions (
        admin_id,
        token_hash,
        expires_at
      )
      VALUES (
        ${admin.admin_id},
        ${tokenHash},
        NOW() + INTERVAL '8 hours'
      );
    `;

    // Set secure HTTP-only cookie
    const cookieStore = await cookies();

    cookieStore.set("school_admin_session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 8 * 60 * 60
    });

    return Response.json({
      success: true,
      message: "Login successful.",
      redirectTo: "/school-admin/dashboard"
    });

  } catch (error) {
    console.error("School Admin login error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to login. Please try again."
      },
      { status: 500 }
    );
  }
}
