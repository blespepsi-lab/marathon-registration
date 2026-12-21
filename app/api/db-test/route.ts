import { sql } from "@/lib/db";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";

export async function POST(request: Request) {
  try {
    const configuredSecret = process.env.ADMIN_SETUP_SECRET;

    if (!configuredSecret) {
      return Response.json(
        { success: false, message: "Setup is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const suppliedSecret = String(body.setupSecret ?? "");
    const expected = Buffer.from(configuredSecret);
    const supplied = Buffer.from(suppliedSecret);

    const secretIsValid =
      expected.length === supplied.length &&
      timingSafeEqual(expected, supplied);

    if (!secretIsValid) {
      return Response.json(
        { success: false, message: "Invalid setup secret." },
        { status: 401 }
      );
    }

    const mainPassword = String(body.mainAdminPassword ?? "");
    const schoolPassword = String(body.schoolAdminPassword ?? "");

    if (mainPassword.length < 12 || schoolPassword.length < 12) {
      return Response.json(
        {
          success: false,
          message: "Both passwords must contain at least 12 characters."
        },
        { status: 400 }
      );
    }

    if (mainPassword === schoolPassword) {
      return Response.json(
        {
          success: false,
          message: "Please choose different passwords for the two accounts."
        },
        { status: 400 }
      );
    }

    const existing = await sql`
      SELECT COUNT(*)::int AS total
      FROM admins;
    `;

    if (existing[0].total !== 0) {
      return Response.json(
        {
          success: false,
          message: "Administrator setup has already been completed."
        },
        { status: 409 }
      );
    }

    const mainHash = await bcrypt.hash(mainPassword, 12);
    const schoolHash = await bcrypt.hash(schoolPassword, 12);

    await sql.transaction([
      sql`
        INSERT INTO admins
          (name, email, username, password_hash, role)
        VALUES
          (
            'Main Administrator',
            'bles.pepsi@gmail.com',
            'bles.pepsi@gmail.com',
            ${mainHash},
            'SUPER_ADMIN'
          );
      `,
      sql`
        INSERT INTO admins
          (name, email, username, password_hash, role)
        VALUES
          (
            'School Registration Admin',
            NULL,
            'schooladmin',
            ${schoolHash},
            'ORGANISER'
          );
      `
    ]);

    return Response.json({
      success: true,
      message: "Both administrator accounts were created successfully."
    });

  } catch (error) {
    console.error("Administrator setup error:", error);

    return Response.json(
      {
        success: false,
        message: "Setup failed. Check the server terminal."
      },
      { status: 500 }
    );
  }
}