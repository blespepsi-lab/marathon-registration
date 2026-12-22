
import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const identifier = String(body.identifier || "")
      .trim()
      .toLowerCase();

    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter your username/email/mobile and password.",
        },
        { status: 400 }
      );
    }

    // Find participant account using username, email or mobile.
    const result = await sql`
      SELECT
        pa.account_id,
        pa.username,
        pa.password_hash,
        pa.is_active,
        p.participant_id,
        p.registration_id,
        p.name,
        p.category_id,
        p.chest_number,
        p.registration_status,
        p.payment_status,
        rc.category_name,
        rc.distance_km
      FROM participant_accounts pa
      LEFT JOIN participants p
        ON p.account_id = pa.account_id
      LEFT JOIN race_categories rc
        ON rc.category_id = p.category_id
      WHERE
        LOWER(pa.username) = ${identifier}
        OR LOWER(COALESCE(pa.email, '')) = ${identifier}
        OR pa.mobile = ${identifier}
      ORDER BY p.created_at DESC NULLS LAST
      LIMIT 1;
    `;

    if (result.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid username, email, mobile number or password.",
        },
        { status: 401 }
      );
    }

    const account = result[0];

    if (!account.is_active) {
      return NextResponse.json(
        {
          success: false,
          message: "Your account is inactive. Please contact the organisers.",
        },
        { status: 403 }
      );
    }

    if (
      !account.participant_id ||
      !account.registration_id
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Participant registration details were not found.",
        },
        { status: 403 }
      );
    }

    // Verify password against stored bcrypt hash.
    const passwordValid = await bcrypt.compare(
      password,
      account.password_hash
    );

    if (!passwordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid username, email, mobile number or password.",
        },
        { status: 401 }
      );
    }

    // Create a signed, seven-day participant session.
    const sessionSecret = process.env.PARTICIPANT_SESSION_SECRET;

    if (!sessionSecret || sessionSecret.length < 32) {
      return NextResponse.json(
        {
          success: false,
          message: "Participant session configuration is missing.",
        },
        { status: 500 }
      );
    }

    const secret = new TextEncoder().encode(sessionSecret);

    const token = await new SignJWT({
      participantId: String(account.participant_id),
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(String(account.account_id))
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(secret);

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      participant: {
        name: account.name,
        registrationId: account.registration_id,
        categoryName: account.category_name,
        distanceKm: account.distance_km,
        chestNumber: account.chest_number,
        registrationStatus: account.registration_status,
        paymentStatus: account.payment_status,
      },
    });

    response.cookies.set("participant_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;

  } catch (error) {
    console.error("Participant login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to login. Please try again.",
      },
      { status: 500 }
    );
  }
}
