
import { connection } from "next/server";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  try {
    await connection();

    const { searchParams } = new URL(request.url);

    const schoolId = searchParams.get("schoolId");
    const categoryId = searchParams.get("categoryId");
    const search = (searchParams.get("search") || "").trim();

    const selectedSchoolId = schoolId ? Number(schoolId) : null;
    const selectedCategoryId = categoryId ? Number(categoryId) : null;

    if (
      selectedSchoolId !== null &&
      (!Number.isInteger(selectedSchoolId) || selectedSchoolId <= 0)
    ) {
      return Response.json(
        { success: false, message: "Invalid school selection." },
        { status: 400 }
      );
    }

    if (
      selectedCategoryId !== null &&
      (!Number.isInteger(selectedCategoryId) || selectedCategoryId <= 0)
    ) {
      return Response.json(
        { success: false, message: "Invalid category selection." },
        { status: 400 }
      );
    }

    const students = await sql`
      SELECT
        p.participant_id,
        p.registration_id,
        p.name,
        p.age,
        p.gender,
        p.mobile,
        p.chest_number,
        p.tshirt_size,
        p.registration_status,
        p.payment_status,
        p.created_at,
        s.school_id,
        s.school_name,
        r.category_id,
        r.category_name,
        r.distance_km
      FROM participants p
      LEFT JOIN schools s
        ON p.school_id = s.school_id
      INNER JOIN race_categories r
        ON p.category_id = r.category_id
      WHERE p.registration_source = 'EXCEL'
        AND (${selectedSchoolId}::INTEGER IS NULL
          OR p.school_id = ${selectedSchoolId})
        AND (${selectedCategoryId}::INTEGER IS NULL
          OR p.category_id = ${selectedCategoryId})
        AND (
          ${search} = ''
          OR p.name ILIKE ${"%" + search + "%"}
          OR p.registration_id ILIKE ${"%" + search + "%"}
          OR COALESCE(p.chest_number, '') ILIKE ${"%" + search + "%"}
          OR p.mobile ILIKE ${"%" + search + "%"}
        )
      ORDER BY p.created_at DESC
      LIMIT 1000;
    `;

    return Response.json({
      success: true,
      total: students.length,
      students
    });

  } catch (error) {
    console.error("School students API error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to retrieve registered students."
      },
      { status: 500 }
    );
  }
}
