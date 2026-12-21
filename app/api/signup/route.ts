
import { sql } from "@/lib/db";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      name,
      username,
      email,
      mobile,
      age,
      categoryId,
      tshirtSize,
      password,
    } = body;

    // Validate required fields
    if (
      !name ||
      !username ||
      !email ||
      !mobile ||
      !age ||
      !categoryId ||
      !tshirtSize ||
      !password
    ) {
      return Response.json(
        { success: false, message: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    const participantName = String(name).trim();
    const participantUsername = String(username).trim().toLowerCase();
    const participantEmail = String(email).trim().toLowerCase();
    const participantMobile = String(mobile).trim();
    const participantAge = Number(age);
    const selectedCategoryId = Number(categoryId);
    const selectedTshirtSize = String(tshirtSize);
    const participantPassword = String(password);

    if (participantName.length > 150) {
      return Response.json(
        { success: false, message: "Name is too long." },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9_]{4,30}$/.test(participantUsername)) {
      return Response.json(
        {
          success: false,
          message: "Username must be 4–30 characters using letters, numbers or underscores.",
        },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participantEmail) ||
        participantEmail.length > 200) {
      return Response.json(
        { success: false, message: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (!/^[6-9][0-9]{9}$/.test(participantMobile)) {
      return Response.json(
        { success: false, message: "Enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(participantAge) ||
        participantAge < 18 ||
        participantAge > 100) {
      return Response.json(
        { success: false, message: "Age must be between 18 and 100." },
        { status: 400 }
      );
    }

    if (!["M", "L", "XL", "XXL"].includes(selectedTshirtSize)) {
      return Response.json(
        { success: false, message: "Select a valid T-shirt size." },
        { status: 400 }
      );
    }

    if (participantPassword.length < 8) {
      return Response.json(
        { success: false, message: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    // Verify that the selected category is an adult category
    const categoryResult = await sql`
      SELECT category_id, category_name
      FROM race_categories
      WHERE category_id = ${selectedCategoryId}
        AND is_active = TRUE
        AND category_name IN ('Men', 'Women');
    `;

    if (categoryResult.length === 0) {
      return Response.json(
        { success: false, message: "Invalid adult registration category." },
        { status: 400 }
      );
    }

    const category = categoryResult[0];

    const gender = category.category_name === "Men"
      ? "Male"
      : "Female";

    // Hash password before storing it
    const passwordHash = await bcrypt.hash(participantPassword, 12);

    // Generate a unique registration ID
    const registrationId =
      `SM2027-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Create account and participant registration together
    const result = await sql`
      WITH new_account AS (
        INSERT INTO participant_accounts (
          username,
          email,
          mobile,
          password_hash
        )
        VALUES (
          ${participantUsername},
          ${participantEmail},
          ${participantMobile},
          ${passwordHash}
        )
        RETURNING account_id
      ),
      new_participant AS (
        INSERT INTO participants (
          registration_id,
          name,
          age,
          gender,
          mobile,
          email,
          category_id,
          account_id,
          tshirt_size,
          registration_source,
          registration_status,
          payment_status
        )
        SELECT
          ${registrationId},
          ${participantName},
          ${participantAge},
          ${gender},
          ${participantMobile},
          ${participantEmail},
          ${selectedCategoryId},
          account_id,
          ${selectedTshirtSize},
          'ONLINE',
          'PENDING',
          'PENDING'
        FROM new_account
        RETURNING registration_id
      )
      SELECT registration_id
      FROM new_participant;
    `;

    return Response.json(
      {
        success: true,
        message: "Account and registration created successfully.",
        registrationId: result[0].registration_id,
        paymentStatus: "PENDING"
      },
      { status: 201 }
    );

  } catch (error: unknown) {
    console.error("Signup API error:", error);

    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return Response.json(
        {
          success: false,
          message: "This username, email address or mobile number is already registered."
        },
        { status: 409 }
      );
    }

    return Response.json(
      {
        success: false,
        message: "Unable to complete registration. Please try again."
      },
      { status: 500 }
    );
  }
}
