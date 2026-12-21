
import { connection } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    await connection();

    const categories = await sql`
      SELECT
        category_id,
        category_name,
        distance_km,
        fee_paise
      FROM race_categories
      WHERE is_active = TRUE
      ORDER BY category_id;
    `;

    return Response.json({
      success: true,
      categories
    });
  } catch (error) {
    console.error("Categories API error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to fetch race categories."
      },
      { status: 500 }
    );
  }
}
