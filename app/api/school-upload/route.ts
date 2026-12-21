
import { sql } from "@/lib/db";
import { randomUUID } from "crypto";

type Student = {
  name: string;
  age: number;
  gender: string;
  mobile: string;
  tshirt_size: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const schoolId = Number(body.schoolId);
    const categoryId = Number(body.categoryId);
    const fileName = String(body.fileName || "student-list.xlsx");
    const students = body.students as Student[];

    if (
      !Number.isInteger(schoolId) ||
      !Number.isInteger(categoryId) ||
      !Array.isArray(students) ||
      students.length === 0 ||
      students.length > 500
    ) {
      return Response.json(
        { success: false, message: "Invalid upload details. Maximum 500 students per upload." },
        { status: 400 }
      );
    }

    const school = await sql`
      SELECT school_id
      FROM schools
      WHERE school_id = ${schoolId}
        AND is_active = TRUE;
    `;

    if (school.length === 0) {
      return Response.json(
        { success: false, message: "Invalid school selection." },
        { status: 400 }
      );
    }

    const categoryResult = await sql`
      SELECT category_id, category_name, chest_prefix
      FROM race_categories
      WHERE category_id = ${categoryId}
        AND is_active = TRUE
        AND category_name IN ('School Boys', 'School Girls');
    `;

    if (categoryResult.length === 0) {
      return Response.json(
        { success: false, message: "Invalid school category." },
        { status: 400 }
      );
    }

    const category = categoryResult[0];
    const expectedGender =
      category.category_name === "School Boys" ? "Male" : "Female";

    const adminResult = await sql`
      SELECT admin_id
      FROM admins
      WHERE role = 'ORGANISER'
        AND is_active = TRUE
      LIMIT 1;
    `;

    if (adminResult.length === 0) {
      return Response.json(
        { success: false, message: "School Admin account not found." },
        { status: 400 }
      );
    }

    const batchResult = await sql`
      INSERT INTO upload_batches (
        school_id,
        category_id,
        file_name,
        total_rows,
        successful_rows,
        failed_rows,
        uploaded_by
      )
      VALUES (
        ${schoolId},
        ${categoryId},
        ${fileName.slice(0, 255)},
        ${students.length},
        0,
        0,
        ${adminResult[0].admin_id}
      )
      RETURNING upload_id;
    `;

    const uploadId = Number(batchResult[0].upload_id);

    let successful = 0;
    const errors: { row: number; message: string }[] = [];

    for (let i = 0; i < students.length; i++) {
      const student = students[i];

      const name = String(student.name || "").trim();
      const age = Number(student.age);
      const gender = String(student.gender || "").trim();
      const mobile = String(student.mobile || "").trim();
      const tshirtSize = String(student.tshirt_size || "")
        .trim()
        .toUpperCase();

      if (!name || name.length > 150) {
        errors.push({ row: i + 2, message: "Invalid student name." });
        continue;
      }

      if (!Number.isInteger(age) || age < 5 || age > 19) {
        errors.push({ row: i + 2, message: "Age must be between 5 and 19." });
        continue;
      }

      if (gender.toLowerCase() !== expectedGender.toLowerCase()) {
        errors.push({
          row: i + 2,
          message: `Gender must be ${expectedGender}.`
        });
        continue;
      }

      if (!/^[6-9][0-9]{9}$/.test(mobile)) {
        errors.push({ row: i + 2, message: "Invalid mobile number." });
        continue;
      }

      if (!["M", "L", "XL", "XXL"].includes(tshirtSize)) {
        errors.push({ row: i + 2, message: "Invalid T-shirt size." });
        continue;
      }

      const duplicate = await sql`
        SELECT participant_id
        FROM participants
        WHERE school_id = ${schoolId}
          AND category_id = ${categoryId}
          AND LOWER(TRIM(name)) = LOWER(${name})
          AND age = ${age}
          AND registration_source = 'EXCEL'
        LIMIT 1;
      `;

      if (duplicate.length > 0) {
        errors.push({
          row: i + 2,
          message: "Student already registered in this school and category."
        });
        continue;
      }

      const registrationId =
        `SM2027-${randomUUID().slice(0, 8).toUpperCase()}`;

      try {
        const inserted = await sql`
          WITH allocated AS (
            UPDATE chest_number_counters
            SET next_number = next_number + 1
            WHERE category_id = ${categoryId}
            RETURNING next_number - 1 AS assigned_number
          )
          INSERT INTO participants (
            registration_id,
            name,
            age,
            gender,
            mobile,
            school_id,
            category_id,
            upload_id,
            chest_number,
            tshirt_size,
            registration_source,
            registration_status,
            payment_status
          )
          SELECT
            ${registrationId},
            ${name},
            ${age},
            ${expectedGender},
            ${mobile},
            ${schoolId},
            ${categoryId},
            ${uploadId},
            ${category.chest_prefix} ||
              LPAD(allocated.assigned_number::TEXT, 4, '0'),
            ${tshirtSize},
            'EXCEL',
            'CONFIRMED',
            'NOT_REQUIRED'
          FROM allocated
          RETURNING participant_id;
        `;

        if (inserted.length === 0) {
          errors.push({
            row: i + 2,
            message: "Chest number counter is missing for this category."
          });
          continue;
        }

        successful++;
      } catch (rowError) {
        console.error("Student insert error:", rowError);
        errors.push({
          row: i + 2,
          message: "Unable to save this student. Check duplicate or invalid data."
        });
      }
    }

    await sql`
      UPDATE upload_batches
      SET successful_rows = ${successful},
          failed_rows = ${errors.length}
      WHERE upload_id = ${uploadId};
    `;

    return Response.json({
      success: true,
      message: "Upload completed.",
      uploadId,
      totalRows: students.length,
      successfulRows: successful,
      failedRows: errors.length,
      errors
    });

  } catch (error) {
    console.error("School upload API error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to process the Excel upload."
      },
      { status: 500 }
    );
  }
}
