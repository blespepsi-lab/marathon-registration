
import { sql } from "@/lib/db";

// ==========================================
// GET: Retrieve all schools
// ==========================================
export async function GET() {
  try {
    const schools = await sql`
      SELECT
        school_id,
        school_name,
        school_code,
        is_active,
        created_at
      FROM schools
      ORDER BY school_name ASC;
    `;

    return Response.json({
      success: true,
      total: schools.length,
      schools
    });

  } catch (error) {
    console.error("Schools API error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to fetch schools."
      },
      { status: 500 }
    );
  }
}


// ==========================================
// POST: Add a new school
// ==========================================
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const schoolName = String(body.school_name || "").trim();

    const schoolCode = String(body.school_code || "")
      .trim()
      .toUpperCase();

    // Validate required fields
    if (!schoolName || !schoolCode) {
      return Response.json(
        {
          success: false,
          message: "School name and school code are required."
        },
        { status: 400 }
      );
    }

    // Validate field lengths
    if (schoolName.length > 200) {
      return Response.json(
        {
          success: false,
          message: "School name cannot exceed 200 characters."
        },
        { status: 400 }
      );
    }

    if (schoolCode.length > 20) {
      return Response.json(
        {
          success: false,
          message: "School code cannot exceed 20 characters."
        },
        { status: 400 }
      );
    }

    // Check whether school name or code already exists
    const existingSchool = await sql`
      SELECT school_id
      FROM schools
      WHERE LOWER(school_name) = LOWER(${schoolName})
         OR UPPER(school_code) = UPPER(${schoolCode})
      LIMIT 1;
    `;

    if (existingSchool.length > 0) {
      return Response.json(
        {
          success: false,
          message: "This school name or school code already exists."
        },
        { status: 409 }
      );
    }

    // Insert new school
    const result = await sql`
      INSERT INTO schools (
        school_name,
        school_code,
        is_active
      )
      VALUES (
        ${schoolName},
        ${schoolCode},
        TRUE
      )
      RETURNING
        school_id,
        school_name,
        school_code,
        is_active,
        created_at;
    `;

    return Response.json(
      {
        success: true,
        message: "School added successfully.",
        school: result[0]
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Add school error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to add school. Please check the details and try again."
      },
      { status: 500 }
    );
  }
}
