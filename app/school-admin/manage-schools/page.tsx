
"use client";

import { useEffect, useState } from "react";

type School = {
  school_id: number;
  school_name: string;
  school_code: string;
  is_active: boolean;
  created_at: string;
};

export default function ManageSchoolsPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolName, setSchoolName] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadSchools() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/schools");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load schools.");
      }

      setSchools(data.schools);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load schools."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSchools();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setError("");

    const name = schoolName.trim();
    const code = schoolCode.trim().toUpperCase();

    if (!name || !code) {
      setError("Please enter both school name and school code.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/schools", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          school_name: name,
          school_code: code
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add school.");
      }

      setMessage("School added successfully!");

      setSchoolName("");
      setSchoolCode("");

      await loadSchools();

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add school."
      );
    } finally {
      setSaving(false);
    }
  }

  const activeCount = schools.filter(
    school => school.is_active
  ).length;

  const inactiveCount = schools.length - activeCount;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8">
          <p className="font-semibold uppercase tracking-wider text-blue-700">
            Marathon 2027
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            School Management
          </h1>

          <p className="mt-2 text-gray-600">
            Add and manage participating schools.
          </p>
        </div>

        {/* Summary */}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Schools</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {schools.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Active Schools</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Inactive Schools</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {inactiveCount}
            </p>
          </div>
        </div>

        {/* Add School Form */}

        <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-xl font-bold text-gray-800">
            Add New School
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block font-semibold text-gray-700">
                  School Name *
                </label>

                <input
                  type="text"
                  value={schoolName}
                  onChange={e => setSchoolName(e.target.value)}
                  placeholder="Enter school name"
                  maxLength={200}
                  required
                  className="w-full rounded-lg border p-3 outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold text-gray-700">
                  School Code *
                </label>

                <input
                  type="text"
                  value={schoolCode}
                  onChange={e => setSchoolCode(e.target.value.toUpperCase())}
                  placeholder="Example: SCH002"
                  maxLength={20}
                  required
                  className="w-full rounded-lg border p-3 uppercase outline-none focus:border-blue-600"
                />
              </div>

            </div>

            {error && (
              <div className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && (
              <div className="mt-5 rounded-lg bg-green-50 p-4 text-sm text-green-700">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-6 rounded-lg bg-blue-700 px-7 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? "Adding School..." : "Add School"}
            </button>
          </form>
        </div>

        {/* School List */}

        <div className="rounded-xl border bg-white shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Participating Schools
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                All schools registered for Marathon 2027.
              </p>
            </div>

            <button
              type="button"
              onClick={loadSchools}
              disabled={loading}
              className="rounded-lg border px-5 py-2 font-semibold text-gray-700 hover:bg-gray-100"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading schools...
            </div>
          ) : schools.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              No schools found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border-b p-4 text-left">S.No</th>
                    <th className="border-b p-4 text-left">School Name</th>
                    <th className="border-b p-4 text-left">School Code</th>
                    <th className="border-b p-4 text-left">Status</th>
                    <th className="border-b p-4 text-left">Created Date</th>
                  </tr>
                </thead>

                <tbody>
                  {schools.map((school, index) => (
                    <tr key={school.school_id} className="hover:bg-gray-50">
                      <td className="border-b p-4">{index + 1}</td>

                      <td className="border-b p-4 font-semibold text-gray-800">
                        {school.school_name}
                      </td>

                      <td className="border-b p-4">
                        {school.school_code}
                      </td>

                      <td className="border-b p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            school.is_active
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {school.is_active ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>

                      <td className="border-b p-4">
                        {new Date(school.created_at).toLocaleDateString("en-IN")}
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
    </main>
  );
}
