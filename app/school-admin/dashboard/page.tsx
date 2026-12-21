
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SchoolAdminDashboard() {
  const router = useRouter();

  useEffect(() => {
    // Dashboard UI will be connected to session validation next.
  }, []);

  return (
    <main className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-blue-950 px-6 py-6 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-2xl font-extrabold">
              SCHOOL ADMIN PORTAL
            </h1>
            <p className="mt-1 text-sm text-blue-200">
              Sivakasi Marathon 2027
            </p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="rounded-lg border border-white/30 px-5 py-2 text-sm font-semibold hover:bg-white/10"
          >
            Back to Website
          </button>

        </div>
      </header>

      {/* Welcome */}
      <section className="mx-auto max-w-7xl px-6 py-12">

        <div className="mb-10">
          <p className="font-bold uppercase tracking-widest text-orange-500">
            School Administration
          </p>

          <h2 className="mt-3 text-3xl font-extrabold text-blue-950 md:text-4xl">
            Welcome, School Admin!
          </h2>

          <p className="mt-3 text-gray-600">
            Manage school enrollment and student marathon registrations
            from this dashboard.
          </p>
        </div>

        {/* Options */}
        <div className="grid gap-8 md:grid-cols-2">

          {/* Enroll New School */}
          <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-4xl">
              🏫
            </div>

            <h3 className="mt-6 text-2xl font-extrabold text-gray-900">
              Enroll a New School
            </h3>

            <p className="mt-4 leading-7 text-gray-600">
              Register your school's details in the Sivakasi Marathon
              database. Once enrolled, the school can be selected for
              student registration.
            </p>

            <button
              onClick={() => router.push("/school-admin/enroll")}
              className="mt-8 w-full rounded-xl bg-green-600 px-6 py-4 font-bold text-white transition hover:bg-green-700"
            >
              ENROLL SCHOOL →
            </button>

          </div>

          {/* Upload Student Data */}
          <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-4xl">
              📊
            </div>

            <h3 className="mt-6 text-2xl font-extrabold text-gray-900">
              Upload Student Data
            </h3>

            <p className="mt-4 leading-7 text-gray-600">
              Select an already enrolled school, choose the race category
              and upload the student registration details through Excel.
            </p>

            <button
              onClick={() => router.push("/school-admin/upload")}
              className="mt-8 w-full rounded-xl bg-blue-700 px-6 py-4 font-bold text-white transition hover:bg-blue-800"
            >
              UPLOAD EXCEL →
            </button>

          </div>

        </div>

        {/* Additional links */}
        <div className="mt-10 rounded-2xl border bg-white p-6">

          <h3 className="text-lg font-bold text-gray-900">
            Other Activities
          </h3>

          <div className="mt-5 flex flex-wrap gap-4">

            <button
              onClick={() => router.push("/school-admin/students")}
              className="rounded-lg border border-blue-200 px-5 py-3 font-semibold text-blue-800 hover:bg-blue-50"
            >
              View Registered Students
            </button>

            <button
              onClick={() => router.push("/school-admin/manage-schools")}
              className="rounded-lg border border-blue-200 px-5 py-3 font-semibold text-blue-800 hover:bg-blue-50"
            >
              School Management
            </button>

          </div>

        </div>

        <div className="mt-10 text-center text-sm text-gray-500">
          YMCA, Sivakasi & CSI St. Peter's Church, Sivakasi
        </div>

      </section>

    </main>
  );
}
