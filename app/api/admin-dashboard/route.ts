
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { verifyMainAdminSession } from "@/lib/admin-auth";

export async function GET() {
  try {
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

    const [
      summaryResult,
      categoryResult,
      schoolResult,
      paymentResult,
      recentResult
    ] = await Promise.all([

      // 1. Overall registration summary
      sql`
        SELECT
          COUNT(*)::INTEGER AS total_registrations,

          COUNT(*) FILTER (
            WHERE registration_status = 'CONFIRMED'
          )::INTEGER AS confirmed_registrations,

          COUNT(*) FILTER (
            WHERE registration_status = 'PENDING'
          )::INTEGER AS pending_registrations,

          COUNT(*) FILTER (
            WHERE registration_source = 'EXCEL'
          )::INTEGER AS school_registrations,

          COUNT(*) FILTER (
            WHERE registration_source = 'ONLINE'
          )::INTEGER AS adult_registrations,

          COUNT(*) FILTER (
            WHERE registration_status = 'CANCELLED'
          )::INTEGER AS cancelled_registrations

        FROM participants;
      `,

      // 2. Category-wise registrations
      sql`
        SELECT
          r.category_id,
          r.category_name,
          r.distance_km,
          r.fee_paise,

          COUNT(p.participant_id)::INTEGER AS total_registrations,

          COUNT(p.participant_id) FILTER (
            WHERE p.registration_status = 'CONFIRMED'
          )::INTEGER AS confirmed_registrations

        FROM race_categories r

        LEFT JOIN participants p
          ON p.category_id = r.category_id

        WHERE r.is_active = TRUE

        GROUP BY
          r.category_id,
          r.category_name,
          r.distance_km,
          r.fee_paise

        ORDER BY r.category_id;
      `,

      // 3. School-wise student registrations
      sql`
        SELECT
          s.school_id,
          s.school_name,
          s.school_code,

          COUNT(p.participant_id)::INTEGER AS total_students,

          COUNT(p.participant_id) FILTER (
            WHERE p.registration_status = 'CONFIRMED'
          )::INTEGER AS confirmed_students

        FROM schools s

        LEFT JOIN participants p
          ON p.school_id = s.school_id
          AND p.registration_source = 'EXCEL'

        GROUP BY
          s.school_id,
          s.school_name,
          s.school_code

        ORDER BY total_students DESC, s.school_name;
      `,

      // 4. Adult payment summary
      sql`
        SELECT
          COUNT(*) FILTER (
            WHERE p.payment_status = 'PAID'
          )::INTEGER AS paid_registrations,

          COUNT(*) FILTER (
            WHERE p.payment_status = 'PENDING'
          )::INTEGER AS pending_payments,

          COUNT(*) FILTER (
            WHERE p.payment_status = 'FAILED'
          )::INTEGER AS failed_payments,

          COALESCE(
            SUM(r.fee_paise) FILTER (
              WHERE p.payment_status = 'PAID'
            ), 0
          )::BIGINT AS collected_amount_paise,

          COALESCE(
            SUM(r.fee_paise) FILTER (
              WHERE p.payment_status = 'PENDING'
            ), 0
          )::BIGINT AS pending_amount_paise

        FROM participants p

        INNER JOIN race_categories r
          ON r.category_id = p.category_id

        WHERE p.registration_source = 'ONLINE';
      `,

      // 5. Latest 10 registrations
      sql`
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
          p.created_at,

          s.school_name,

          r.category_name,
          r.distance_km

        FROM participants p

        LEFT JOIN schools s
          ON s.school_id = p.school_id

        INNER JOIN race_categories r
          ON r.category_id = p.category_id

        ORDER BY p.created_at DESC

        LIMIT 10;
      `
    ]);

    return Response.json({
      success: true,
      summary: summaryResult[0],
      categories: categoryResult,
      schools: schoolResult,
      payments: paymentResult[0],
      recentRegistrations: recentResult
    });

  } catch (error) {
    console.error("Admin dashboard API error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to load admin dashboard details."
      },
      { status: 500 }
    );
  }
}
