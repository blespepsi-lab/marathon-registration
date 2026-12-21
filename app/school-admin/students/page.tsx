
"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

type Student = {
  participant_id: number;
  registration_id: string;
  name: string;
  age: number;
  gender: string;
  mobile: string;
  chest_number: string | null;
  tshirt_size: string | null;
  registration_status: string;
  payment_status: string;
  created_at: string;
  school_id: number | null;
  school_name: string | null;
  category_id: number;
  category_name: string;
  distance_km: number;
};

type School = {
  school_id: number;
  school_name: string;
};

type Category = {
  category_id: number;
  category_name: string;
  distance_km: number;
};

export default function SchoolStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [schoolId, setSchoolId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadStudents(
    selectedSchool = schoolId,
    selectedCategory = categoryId,
    searchText = search
  ) {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (selectedSchool) params.set("schoolId", selectedSchool);
      if (selectedCategory) params.set("categoryId", selectedCategory);
      if (searchText.trim()) params.set("search", searchText.trim());

      const response = await fetch(
        `/api/school-students?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load students.");
      }

      setStudents(data.students);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load student records."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function loadFilters() {
      try {
        const [schoolResponse, categoryResponse] = await Promise.all([
          fetch("/api/schools"),
          fetch("/api/categories")
        ]);

        const schoolData = await schoolResponse.json();
        const categoryData = await categoryResponse.json();

        if (!schoolData.success || !categoryData.success) {
          throw new Error("Unable to load filter details.");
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
          err instanceof Error ? err.message : "Unable to load filter details."
        );
      }
    }

    loadFilters();
    loadStudents("", "", "");
  }, []);

  function exportToExcel() {
    if (students.length === 0) {
      alert("No student records available to export.");
      return;
    }

    const exportData = students.map((student, index) => ({
      "S.No": index + 1,
      "Registration ID": student.registration_id,
      "Chest Number": student.chest_number || "",
      "Student Name": student.name,
      Age: student.age,
      Gender: student.gender,
      "Mobile Number": student.mobile,
      School: student.school_name || "",
      Category: student.category_name,
      "Distance (KM)": student.distance_km,
      "T-Shirt Size": student.tshirt_size || "",
      "Registration Status": student.registration_status,
      "Payment Status": student.payment_status
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");

    XLSX.writeFile(workbook, "Marathon_2027_Registered_Students.xlsx");
  }

  const boysCount = students.filter(
    student => student.category_name === "School Boys"
  ).length;

  const girlsCount = students.filter(
    student => student.category_name === "School Girls"
  ).length;

  const confirmedCount = students.filter(
    student => student.registration_status === "CONFIRMED"
  ).length;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold uppercase tracking-wider text-blue-700">
              Marathon 2027
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              Registered Students
            </h1>

            <p className="mt-2 text-gray-600">
              View and manage school student registrations.
            </p>
          </div>

          <button
            onClick={() => loadStudents()}
            disabled={loading}
            className="rounded-lg border bg-white px-5 py-3 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh List"}
          </button>
        </div>

        {/* Summary Cards */}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Students</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {students.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">School Boys</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {boysCount}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">School Girls</p>
            <p className="mt-2 text-3xl font-bold text-pink-600">
              {girlsCount}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Confirmed</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {confirmedCount}
            </p>
          </div>
        </div>

        {/* Filters */}

        <div className="mb-6 rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-gray-800">
            Search and Filter
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Select School
              </label>

              <select
                value={schoolId}
                onChange={e => {
                  setSchoolId(e.target.value);
                  loadStudents(e.target.value, categoryId, search);
                }}
                className="w-full rounded-lg border p-3"
              >
                <option value="">All Schools</option>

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
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Select Category
              </label>

              <select
                value={categoryId}
                onChange={e => {
                  setCategoryId(e.target.value);
                  loadStudents(schoolId, e.target.value, search);
                }}
                className="w-full rounded-lg border p-3"
              >
                <option value="">All Categories</option>

                {categories.map(category => (
                  <option
                    key={category.category_id}
                    value={category.category_id}
                  >
                    {category.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Search Student
              </label>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  loadStudents(schoolId, categoryId, search);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Name / Chest No. / Mobile"
                  className="min-w-0 flex-1 rounded-lg border p-3"
                />

                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800"
                >
                  Search
                </button>
              </form>
            </div>
          </div>

          <button
            onClick={() => {
              setSchoolId("");
              setCategoryId("");
              setSearch("");
              loadStudents("", "", "");
            }}
            className="mt-4 text-sm font-semibold text-blue-700 hover:underline"
          >
            Clear All Filters
          </button>
        </div>

        {/* Student Table */}

        <div className="rounded-xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Student Registration List
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {students.length} record(s) displayed
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={exportToExcel}
                disabled={students.length === 0}
                className="rounded-lg bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
              >
                Export Excel
              </button>

              <button
                onClick={() => window.print()}
                disabled={students.length === 0}
                className="rounded-lg border px-4 py-2 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Print List
              </button>
            </div>
          </div>

          {error && (
            <div className="m-5 whitespace-pre-line rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading student records...
            </div>
          ) : students.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              No student registrations found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] border-collapse text-sm">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    {[
                      "S.No",
                      "Registration ID",
                      "Chest No.",
                      "Student Name",
                      "Age",
                      "Gender",
                      "Mobile",
                      "School",
                      "Category",
                      "T-Shirt",
                      "Status"
                    ].map(heading => (
                      <th
                        key={heading}
                        className="border-b p-3 text-left font-semibold"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {students.map((student, index) => (
                    <tr
                      key={student.participant_id}
                      className="hover:bg-blue-50"
                    >
                      <td className="border-b p-3">{index + 1}</td>

                      <td className="border-b p-3 font-medium">
                        {student.registration_id}
                      </td>

                      <td className="border-b p-3 font-bold text-blue-700">
                        {student.chest_number || "-"}
                      </td>

                      <td className="border-b p-3 font-semibold">
                        {student.name}
                      </td>

                      <td className="border-b p-3">{student.age}</td>

                      <td className="border-b p-3">{student.gender}</td>

                      <td className="border-b p-3">{student.mobile}</td>

                      <td className="border-b p-3">
                        {student.school_name || "-"}
                      </td>

                      <td className="border-b p-3">
                        {student.category_name} ({student.distance_km} KM)
                      </td>

                      <td className="border-b p-3">
                        {student.tshirt_size || "-"}
                      </td>

                      <td className="border-b p-3">
                        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                          {student.registration_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-gray-500">
          YMCA, Sivakasi &amp; CSI St. Peter&apos;s Church Marathon 2027
        </p>
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          button,
          select,
          input,
          form,
          .no-print {
            display: none !important;
          }

          main {
            padding: 0 !important;
            background: white !important;
          }

          table {
            font-size: 9px !important;
          }

          th,
          td {
            padding: 5px !important;
          }
        }
      `}</style>
    </main>
  );
}
