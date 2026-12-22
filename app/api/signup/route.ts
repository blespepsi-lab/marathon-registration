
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

    // 1. Validate required fields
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
        {
          success: false,
          message: "Please fill in all required fields.",
        },
        { status: 400 }
      );
    }

    // 2. Clean input values
    const participantName = String(name).trim();
    const participantUsername = String(username).trim().toLowerCase();
    const participantEmail = String(email).trim().toLowerCase();
    const participantMobile = String(mobile).trim();
    const participantAge = Number(age);
    const selectedCategoryId = Number(categoryId);
    const selectedTshirtSize = String(tshirtSize);
    const participantPassword = String(password);

    // 3. Validate name
    if (participantName.length > 150) {
      return Response.json(
        { success: false, message: "Name is too long." },
        { status: 400 }
      );
    }

    // 4. Validate username
    if (!/^[a-z0-9_]{4,30}$/.test(participantUsername)) {
      return Response.json(
        {
          success: false,
          message:
            "Username must be 4–30 characters using letters, numbers or underscores.",
        },
        { status: 400 }
      );
    }

    // 5. Validate email
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participantEmail) ||
      participantEmail.length > 200
    ) {
      return Response.json(
        { success: false, message: "Enter a valid email address." },
        { status: 400 }
      );
    }

    // 6. Validate mobile number
    if (!/^[6-9][0-9]{9}$/.test(participantMobile)) {
      return Response.json(
        {
          success: false,
          message: "Enter a valid 10-digit mobile number.",
        },
        { status: 400 }
      );
    }

    // 7. Validate age
    if (
      !Number.isInteger(participantAge) ||
      participantAge < 18 ||
      participantAge > 100
    ) {
      return Response.json(
        {
          success: false,
          message: "Age must be between 18 and 100.",
        },
        { status: 400 }
      );
    }

    // 8. Validate T-shirt size
    if (!["M", "L", "XL", "XXL"].includes(selectedTshirtSize)) {
      return Response.json(
        { success: false, message: "Select a valid T-shirt size." },
        { status: 400 }
      );
    }

    // 9. Validate password
    if (participantPassword.length < 8) {
      return Response.json(
        {
          success: false,
          message: "Password must contain at least 8 characters.",
        },
        { status: 400 }
      );
    }

    // 10. Verify selected adult race category
    const categoryResult = await sql`
      SELECT category_id, category_name
      FROM race_categories
      WHERE category_id = ${selectedCategoryId}
        AND is_active = TRUE
        AND category_name IN ('Men', 'Women');
    `;

    if (categoryResult.length === 0) {
      return Response.json(
        {
          success: false,
          message: "Invalid adult registration category.",
        },
        { status: 400 }
      );
    }

    const category = categoryResult[0];

    // Gender is determined by the selected race category
    const gender =
      category.category_name === "Men" ? "Male" : "Female";

    // 11. Hash password
    const passwordHash = await bcrypt.hash(participantPassword, 12);

    // 12. Generate registration ID
    const registrationId =
      `SM2027-${randomUUID().slice(0, 8).toUpperCase()}`;

    // 13. Create account and participant together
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
        RETURNING participant_id, registration_id
      )
      SELECT participant_id, registration_id
      FROM new_participant;
    `;

    // 14. Return participant ID and registration ID
    return Response.json(
      {
        success: true,
        message: "Account created successfully. Continue to payment.",
        participantId: String(result[0].participant_id),
        registrationId: result[0].registration_id,
        paymentStatus: "PENDING",
      },
      { status: 201 }
    );

  } catch (error: unknown) {
    console.error("Signup API error:", error);

    const dbError = error as { code?: string };

    // Duplicate username, email or mobile
    if (dbError.code === "23505") {
      return Response.json(
        {
          success: false,
          message:
            "This username, email address or mobile number is already registered.",
        },
        { status: 409 }
      );
    }

    return Response.json(
      {
        success: false,
        message: "Unable to complete registration. Please try again.",
      },
      { status: 500 }
    );
  }
}
