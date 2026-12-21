
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";

type School = {
  school_id: number;
  school_name: string;
  school_code: string;
};

type Category = {
  category_id: number;
  category_name: string;
  distance_km: number;
  fee_paise: number;
};

type Student = {
  name: string;
  age: number;
  gender: string;
  mobile: string;
  tshirt_size: string;
};

type UploadResult = {
  uploadId: number;
  totalRows: number;
  successfulRows: number;
  failedRows: number;
  errors: { row: number; message: string }[];
};

export default function SchoolUploadPage() {
  const router = useRouter();

  const [schools, setSchools] = useState<School[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  useEffect(() => {
    async function loadData() {
      try {
        const [schoolRes, categoryRes] = await Promise.all([
          fetch("/api/schools"),
          fetch("/api/categories")
        ]);

        const schoolData = await schoolRes.json();
        const categoryData = await categoryRes.json();

        if (!schoolData.success || !categoryData.success) {
          throw new Error("Unable to load school or category details.");
        }

        setSchools(schoolData.schools);

        setCategories(
          categoryData.categories.filter(
            (item: Category) =>
              item.category_name === "School Boys" ||
              item.category_name === "School Girls"
          )
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load data."
        );
      }
    }

    loadData();
  }, []);

  // Automatically redirect after successful upload.
  useEffect(() => {
    if (!result) return;

    if (redirectCountdown <= 0) {
      router.push("/");
      return;
    }

    const timer = window.setTimeout(() => {
      setRedirectCountdown(previous => previous - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [result, redirectCountdown, router]);

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    setError("");
    setStudents([]);
    setFileName("");
    setResult(null);

    if (!file) return;

    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setError("Please select an Excel file (.xlsx or .xls).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Maximum Excel file size is 5 MB.");
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });

      if (!workbook.SheetNames.length) {
        throw new Error("No worksheet found.");
      }

      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        sheet,
        { defval: "" }
      );

      if (rows.length === 0) {
        throw new Error("No student records found in the Excel file.");
      }

      if (rows.length > 500) {
        throw new Error("Maximum 500 students per upload.");
      }

      const requiredColumns = [
        "Student Name",
        "Age",
        "Gender",
        "Mobile Number",
        "T-Shirt Size"
      ];

      const actualColumns = Object.keys(rows[0]);

      const missing = requiredColumns.filter(
        column => !actualColumns.includes(column)
      );

      if (missing.length > 0) {
        throw new Error("Missing columns: " + missing.join(", "));
      }

      const parsed: Student[] = rows.map(row => ({
        name: String(row["Student Name"]).trim(),
        age: Number(row["Age"]),
        gender: String(row["Gender"]).trim(),
        mobile: String(row["Mobile Number"]).trim().replace(/\.0$/, ""),
        tshirt_size: String(row["T-Shirt Size"]).trim().toUpperCase()
      }));

      setStudents(parsed);
      setFileName(file.name);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to read Excel file."
      );
    }
  }

  function validateStudents(): boolean {
    if (!schoolId) {
      setError("Please select a school.");
      return false;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return false;
    }

    if (students.length === 0) {
      setError("Please select an Excel file.");
      return false;
    }

    const selectedCategory = categories.find(
      item => String(item.category_id) === categoryId
    );

    if (!selectedCategory) {
      setError("Invalid category selection.");
      return false;
    }

    const expectedGender =
      selectedCategory.category_name === "School Boys" ? "Male" : "Female";

    const errors: string[] = [];

    students.forEach((student, index) => {
      const row = index + 2;

      if (!student.name || student.name.length > 150) {
        errors.push(`Row ${row}: Invalid student name.`);
      }

      if (
        !Number.isInteger(student.age) ||
        student.age < 5 ||
        student.age > 19
      ) {
        errors.push(`Row ${row}: Age must be between 5 and 19.`);
      }

      if (student.gender.toLowerCase() !== expectedGender.toLowerCase()) {
        errors.push(`Row ${row}: Gender must be ${expectedGender}.`);
      }

      if (!/^[6-9][0-9]{9}$/.test(student.mobile)) {
        errors.push(`Row ${row}: Invalid 10-digit mobile number.`);
      }

      if (!["M", "L", "XL", "XXL"].includes(student.tshirt_size)) {
        errors.push(`Row ${row}: Invalid T-shirt size.`);
      }
    });

    if (errors.length > 0) {
      setError(
        errors.slice(0, 10).join("\n") +
          (errors.length > 10
            ? `\nAnd ${errors.length - 10} more errors.`
            : "")
      );
      return false;
    }

    setError("");
    return true;
  }

  async function handleUpload() {
    if (!validateStudents()) return;

    if (
      !window.confirm(
        `Upload ${students.length} students to the selected school and category?`
      )
    ) {
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/school-upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          schoolId: Number(schoolId),
          categoryId: Number(categoryId),
          fileName,
          students
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Upload failed.");
      }

      // Display upload result and begin homepage redirect countdown.
      setResult({
        uploadId: data.uploadId,
        totalRows: data.totalRows,
        successfulRows: data.successfulRows,
        failedRows: data.failedRows,
        errors: data.errors || []
      });

      setRedirectCountdown(3);
      setStudents([]);
      setFileName("");

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload students."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8">
          <p className="font-semibold uppercase tracking-wider text-blue-700">
            Marathon 2027
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            School Student Bulk Registration
          </h1>

          <p className="mt-2 text-gray-600">
            Register students by uploading an Excel file.
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm sm:p-8">

          <h2 className="mb-6 text-xl font-bold text-gray-800">
            Upload Student Details
          </h2>

          {/* SUCCESS MESSAGE */}
          {result && (
            <div className="mb-8 rounded-xl border border-green-300 bg-green-50 p-6 text-center">

              <div className="mb-3 text-5xl text-green-600">
                ✓
              </div>

              <h2 className="text-2xl font-bold text-green-800">
                Uploaded Successfully!
              </h2>

              <p className="mt-2 text-green-700">
                Student registration details have been uploaded successfully.
              </p>

              <p className="mt-3 text-sm text-green-700">
                Upload Batch ID: {result.uploadId}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3">

                <div className="rounded-lg bg-white p-3">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {result.totalRows}
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3">
                  <p className="text-sm text-gray-500">Successful</p>
                  <p className="text-2xl font-bold text-green-700">
                    {result.successfulRows}
                  </p>
                </div>

                <div className="rounded-lg bg-white p-3">
                  <p className="text-sm text-gray-500">Failed</p>
                  <p className="text-2xl font-bold text-red-600">
                    {result.failedRows}
                  </p>
                </div>

              </div>

              {result.errors.length > 0 && (
                <div className="mt-5 rounded-lg bg-white p-4 text-left">
                  <h3 className="font-bold text-red-700">
                    Failed Rows
                  </h3>

                  {result.errors.map((item, index) => (
                    <p key={index} className="mt-2 text-sm text-red-700">
                      Row {item.row}: {item.message}
                    </p>
                  ))}
                </div>
              )}

              <p className="mt-6 font-semibold text-green-800">
                Redirecting to Homepage in {redirectCountdown} seconds...
              </p>

              <button
                type="button"
                onClick={() => router.push("/")}
                className="mt-4 rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
              >
                Go to Homepage Now
              </button>

            </div>
          )}

          {/* HIDE UPLOAD FORM AFTER SUCCESS */}
          {!result && (
            <>
              <div className="grid gap-6 md:grid-cols-2">

                <div>
                  <label className="mb-2 block font-semibold text-gray-700">
                    Select School *
                  </label>

                  <select
                    value={schoolId}
                    onChange={e => {
                      setSchoolId(e.target.value);
                      setError("");
                    }}
                    className="w-full rounded-lg border p-3"
                  >
                    <option value="">Choose School</option>

                    {schools.map(school => (
                      <option
                        key={school.school_id}
                        value={school.school_id}
                      >
                        {school.school_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-gray-700">
                    Select Race Category *
                  </label>

                  <select
                    value={categoryId}
                    onChange={e => {
                      setCategoryId(e.target.value);
                      setError("");
                    }}
                    className="w-full rounded-lg border p-3"
                  >
                    <option value="">Choose Category</option>

                    {categories.map(category => (
                      <option
                        key={category.category_id}
                        value={category.category_id}
                      >
                        {category.category_name} - {category.distance_km} KM - Free
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="mt-8 rounded-lg bg-blue-50 p-5">

                <h3 className="font-bold text-blue-900">
                  Excel Column Format
                </h3>

                <p className="mt-2 text-sm text-blue-800">
                  Use these exact headings in the first row of your Excel file:
                </p>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-blue-100">
                        {[
                          "Student Name",
                          "Age",
                          "Gender",
                          "Mobile Number",
                          "T-Shirt Size"
                        ].map(item => (
                          <th key={item} className="border p-2 text-left">
                            {item}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      <tr className="bg-white">
                        {[
                          "Arun Kumar",
                          "15",
                          "Male",
                          "9876543210",
                          "M"
                        ].map((item, index) => (
                          <td key={index} className="border p-2">
                            {item}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-blue-900">
                  <li>Upload Boys and Girls separately.</li>
                  <li>Boys category accepts Male students only.</li>
                  <li>Girls category accepts Female students only.</li>
                  <li>Age must be between 5 and 19.</li>
                  <li>T-shirt sizes: M, L, XL and XXL.</li>
                  <li>One mobile number is used for student and guardian contact.</li>
                  <li>Maximum 500 students per upload.</li>
                </ul>

              </div>

              <div className="mt-8">
                <label className="mb-2 block font-semibold text-gray-700">
                  Select Excel File *
                </label>

                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  disabled={loading}
                  className="w-full rounded-lg border bg-white p-3"
                />

                {fileName && (
                  <p className="mt-2 text-sm text-green-700">
                    Selected: {fileName}
                  </p>
                )}
              </div>

              {error && (
                <div className="mt-5 whitespace-pre-line rounded-lg bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}

              {students.length > 0 && (
                <div className="mt-8">

                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-gray-800">
                      Student Preview
                    </h2>

                    <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-800">
                      {students.length} Students
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full border-collapse text-sm">

                      <thead className="bg-gray-100">
                        <tr>
                          {[
                            "S.No",
                            "Name",
                            "Age",
                            "Gender",
                            "Mobile",
                            "T-Shirt"
                          ].map(heading => (
                            <th
                              key={heading}
                              className="border-b p-3 text-left"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {students.map((student, index) => (
                          <tr key={index}>
                            <td className="border-b p-3">{index + 1}</td>
                            <td className="border-b p-3">{student.name}</td>
                            <td className="border-b p-3">{student.age}</td>
                            <td className="border-b p-3">{student.gender}</td>
                            <td className="border-b p-3">{student.mobile}</td>
                            <td className="border-b p-3">{student.tshirt_size}</td>
                          </tr>
                        ))}
                      </tbody>

                    </table>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">

                    <button
                      type="button"
                      onClick={handleUpload}
                      disabled={loading}
                      className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      {loading ? "Uploading..." : "Validate and Upload Students"}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setStudents([]);
                        setFileName("");
                        setError("");
                      }}
                      className="rounded-lg border px-6 py-3 font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      Clear File
                    </button>

                  </div>

                </div>
              )}
            </>
          )}

        </div>

        <p className="mt-6 text-center text-sm text-gray-500">
          YMCA, Sivakasi & CSI St. Peter&apos;s Church Marathon 2027
        </p>

      </div>
    </main>
  );
}
