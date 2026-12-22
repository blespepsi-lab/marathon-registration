
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { verifyMainAdminSession } from "@/lib/admin-auth";

export async function GET(request: Request) {
  try {
    // Verify Main Admin session
    const authenticated = await verifyMainAdminSession();

    if (!authenticated) {
      return Response.json(
        {
          success: false,
          message: "Unauthorised. Please login as Main Admin."
        },
        { status: 401 }
      );
    }

    await connection();

    // Read category ID from URL
    const { searchParams } = new URL(request.url);
    const categoryId = Number(searchParams.get("categoryId"));

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return Response.json(
        {
          success: false,
          message: "Invalid category ID."
        },
        { status: 400 }
      );
    }

    // Retrieve confirmed participants for the selected category
    const participants = await sql`
      SELECT
        p.participant_id,
        p.registration_id,
        p.name,
        p.age,
        p.gender,
        p.mobile,
        p.chest_number,
        p.tshirt_size,
        p.registration_source,
        p.registration_status,
        p.payment_status,
        s.school_name,
        r.category_name,
        r.distance_km

      FROM participants p

      INNER JOIN race_categories r
        ON r.category_id = p.category_id

      LEFT JOIN schools s
        ON s.school_id = p.school_id

      WHERE p.category_id = ${categoryId}
        AND p.registration_status = 'CONFIRMED'

      ORDER BY
        p.chest_number ASC NULLS LAST,
        p.name ASC;
    `;

    if (participants.length === 0) {
      return Response.json(
        {
          success: false,
          message: "No confirmed participants found in this category."
        },
        { status: 404 }
      );
    }

    const isSchoolCategory =
      participants[0].registration_source === "EXCEL";

    return Response.json({
      success: true,
      category: {
        category_id: categoryId,
        category_name: participants[0].category_name,
        distance_km: participants[0].distance_km,
        type: isSchoolCategory ? "SCHOOL" : "ADULT"
      },
      total: participants.length,
      participants
    });

  } catch (error) {
    console.error("Category participant download error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to retrieve category participants."
      },
      { status: 500 }
    );
  }
}
