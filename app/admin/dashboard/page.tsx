
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import CategoryDownloads from "@/app/components/CategoryDownloads";

type DashboardData = {
  summary: {
    total_registrations: number;
    confirmed_registrations: number;
    pending_registrations: number;
    school_registrations: number;
    adult_registrations: number;
    cancelled_registrations: number;
  };

  categories: {
    category_id: number;
    category_name: string;
    distance_km: number;
    fee_paise: number;
    total_registrations: number;
    confirmed_registrations: number;
  }[];

  schools: {
    school_id: number;
    school_name: string;
    school_code: string;
    total_students: number;
    confirmed_students: number;
  }[];

  payments: {
    paid_registrations: number;
    pending_payments: number;
    failed_payments: number;
    collected_amount_paise: number;
    pending_amount_paise: number;
  };

  recentRegistrations: {
    participant_id: number;
    registration_id: string;
    name: string;
    age: number;
    gender: string;
    mobile: string;
    chest_number: string | null;
    tshirt_size: string | null;
    registration_source: string;
    registration_status: string;
    payment_status: string;
    created_at: string;
    school_name: string | null;
    category_name: string;
    distance_km: number;
  }[];
};

function formatRupees(paise: number | string) {
  return (Number(paise || 0) / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin-dashboard", {
        method: "GET",
        cache: "no-store",
        credentials: "include"
      });

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (response.status === 403) {
        throw new Error(
          "You are not authorised to access this dashboard."
        );
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load dashboard."
        );
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    const confirmed = window.confirm(
      "Are you sure you want to logout from the Main Admin Dashboard?"
    );

    if (!confirmed) return;

    setLoggingOut(true);
    setError("");

    try {
      const response = await fetch("/api/main-admin-logout", {
        method: "POST",
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Unable to logout. Please try again.");
      }

      router.replace("/admin/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to logout."
      );

      setLoggingOut(false);
    }
  }

  // Loading screen
  if (loading && !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-lg font-semibold text-gray-600">
          Loading Marathon Dashboard...
        </p>
      </main>
    );
  }

  // Error screen
  if (error && !data) {
    return (
      <main className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-4xl rounded-xl bg-white p-8 shadow">

          <h1 className="text-2xl font-bold text-red-700">
            Unable to load dashboard
          </h1>

          <p className="mt-3 text-gray-600">
            {error}
          </p>

          <div className="mt-5 flex flex-wrap gap-3">

            <button
              onClick={loadDashboard}
              disabled={loading}
              className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {loading ? "Loading..." : "Try Again"}
            </button>

            <button
              onClick={() => router.replace("/admin/login")}
              className="rounded-lg border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-700"
            >
              Back to Login
            </button>

          </div>
        </div>
      </main>
    );
  }

  if (!data) return null;

  const {
    summary,
    categories,
    schools,
    payments,
    recentRegistrations
  } = data;

  const categoryColors = [
    "bg-blue-600",
    "bg-pink-600",
    "bg-purple-600",
    "bg-orange-500"
  ];

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8 sm:px-6">

      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="font-bold uppercase tracking-widest text-blue-700">
              YMCA & CSI St. Peter's Church
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              Marathon 2027
            </h1>

            <p className="mt-2 text-gray-600">
              Main Administrator Dashboard
            </p>
          </div>

          <div className="flex flex-wrap gap-3">

            <button
              onClick={loadDashboard}
              disabled={loading}
              className="rounded-lg border bg-white px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh Dashboard"}
            </button>

            <button
              onClick={() => window.print()}
              className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Print Dashboard
            </button>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>

          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* MAIN SUMMARY CARDS */}

        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-xl border-l-4 border-blue-600 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-gray-500">
              Total Registrations
            </p>

            <p className="mt-3 text-4xl font-bold text-gray-900">
              {summary.total_registrations}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              All participant registrations
            </p>
          </div>

          <div className="rounded-xl border-l-4 border-green-600 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-gray-500">
              Confirmed Registrations
            </p>

            <p className="mt-3 text-4xl font-bold text-green-700">
              {summary.confirmed_registrations}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Successfully confirmed
            </p>
          </div>

          <div className="rounded-xl border-l-4 border-yellow-500 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-gray-500">
              Pending Registrations
            </p>

            <p className="mt-3 text-4xl font-bold text-yellow-600">
              {summary.pending_registrations}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Awaiting completion
            </p>
          </div>

          <div className="rounded-xl border-l-4 border-red-500 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-gray-500">
              Cancelled Registrations
            </p>

            <p className="mt-3 text-4xl font-bold text-red-600">
              {summary.cancelled_registrations}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Cancelled participants
            </p>
          </div>

        </div>

        {/* SCHOOL AND ADULT SUMMARY */}

        <div className="mb-8 grid gap-5 md:grid-cols-2">

          <div className="rounded-xl bg-white p-6 shadow-sm">

            <h2 className="text-lg font-bold text-gray-800">
              School Registrations
            </h2>

            <p className="mt-4 text-4xl font-bold text-blue-700">
              {summary.school_registrations}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Students registered through Excel uploads
            </p>

            <a
              href="/school-admin/students"
              className="mt-5 inline-block font-semibold text-blue-700 hover:underline"
            >
              View Student List →
            </a>

          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">

            <h2 className="text-lg font-bold text-gray-800">
              Adult Online Registrations
            </h2>

            <p className="mt-4 text-4xl font-bold text-purple-700">
              {summary.adult_registrations}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Participants registered online
            </p>

            <a
              href="/register"
              className="mt-5 inline-block font-semibold text-purple-700 hover:underline"
            >
              View Registration Page →
            </a>

          </div>

        </div>

        {/* CATEGORY-WISE REGISTRATIONS AND DOWNLOADS */}

        <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">

          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800">
              Category-wise Registrations
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Download confirmed participant lists separately for each race category.
            </p>
          </div>

          {categories.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No active race categories available.
            </p>
          ) : (

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

              {categories.map((category, index) => {

                const percentage =
                  category.total_registrations > 0
                    ? Math.round(
                        (category.confirmed_registrations /
                          category.total_registrations) * 100
                      )
                    : 0;

                return (

                  <div
                    key={category.category_id}
                    className="rounded-xl border p-5"
                  >

                    <div className="flex items-center justify-between gap-2">

                      <h3 className="font-bold text-gray-800">
                        {category.category_name}
                      </h3>

                      <span className="text-xs text-gray-500">
                        {category.distance_km} KM
                      </span>

                    </div>

                    <p className="mt-4 text-3xl font-bold text-gray-900">
                      {category.total_registrations}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      Total registrations
                    </p>

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">

                      <div
                        className={`h-full rounded-full ${
                          categoryColors[index % categoryColors.length]
                        }`}
                        style={{
                          width: `${percentage}%`
                        }}
                      />

                    </div>

                    <p className="mt-3 text-sm font-semibold text-green-700">
                      {category.confirmed_registrations} confirmed
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Fee:{" "}
                      {category.fee_paise === 0
                        ? "Free"
                        : formatRupees(category.fee_paise)}
                    </p>

                    {/* EXCEL AND PDF DOWNLOAD BUTTONS */}

                    <div className="mt-5 border-t pt-4">

                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Participant Downloads
                      </p>

                      <CategoryDownloads
                        categoryId={category.category_id}
                        categoryName={category.category_name}
                      />

                    </div>

                  </div>

                );

              })}

            </div>

          )}

        </div>

        {/* SCHOOL-WISE SUMMARY */}

        <div className="mb-8 rounded-xl bg-white shadow-sm">

          <div className="border-b p-6">

            <h2 className="text-xl font-bold text-gray-800">
              School-wise Registration Summary
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Number of students registered from each school.
            </p>

          </div>

          {schools.length === 0 ? (

            <p className="p-8 text-center text-gray-500">
              No schools available.
            </p>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-sm">

                <thead className="bg-gray-100">

                  <tr>
                    <th className="p-4 text-left">S.No</th>
                    <th className="p-4 text-left">School Name</th>
                    <th className="p-4 text-left">School Code</th>
                    <th className="p-4 text-center">Total Students</th>
                    <th className="p-4 text-center">Confirmed</th>
                  </tr>

                </thead>

                <tbody>

                  {schools.map((school, index) => (

                    <tr
                      key={school.school_id}
                      className="border-t"
                    >

                      <td className="p-4">
                        {index + 1}
                      </td>

                      <td className="p-4 font-semibold text-gray-800">
                        {school.school_name}
                      </td>

                      <td className="p-4">
                        {school.school_code}
                      </td>

                      <td className="p-4 text-center font-bold">
                        {school.total_students}
                      </td>

                      <td className="p-4 text-center font-semibold text-green-700">
                        {school.confirmed_students}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

          <div className="border-t p-5">

            <a
              href="/school-admin/manage-schools"
              className="font-semibold text-blue-700 hover:underline"
            >
              Manage Participating Schools →
            </a>

          </div>

        </div>

        {/* PAYMENT SUMMARY */}

        <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">

          <h2 className="text-xl font-bold text-gray-800">
            Adult Registration Payment Summary
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Based on payment statuses currently recorded in Neon.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-lg bg-green-50 p-5">

              <p className="text-sm text-gray-600">
                Paid Registrations
              </p>

              <p className="mt-2 text-2xl font-bold text-green-700">
                {payments.paid_registrations}
              </p>

            </div>

            <div className="rounded-lg bg-yellow-50 p-5">

              <p className="text-sm text-gray-600">
                Pending Payments
              </p>

              <p className="mt-2 text-2xl font-bold text-yellow-700">
                {payments.pending_payments}
              </p>

            </div>

            <div className="rounded-lg bg-red-50 p-5">

              <p className="text-sm text-gray-600">
                Failed Payments
              </p>

              <p className="mt-2 text-2xl font-bold text-red-700">
                {payments.failed_payments}
              </p>

            </div>

            <div className="rounded-lg bg-blue-50 p-5">

              <p className="text-sm text-gray-600">
                Recorded Paid Amount
              </p>

              <p className="mt-2 text-2xl font-bold text-blue-700">
                {formatRupees(payments.collected_amount_paise)}
              </p>

            </div>

          </div>

          <p className="mt-4 text-sm text-gray-500">
            Pending payment amount:{" "}
            {formatRupees(payments.pending_amount_paise)}
          </p>

          <p className="mt-2 text-xs text-gray-400">
            These are database status summaries, not verified bank settlements.
            Razorpay integration is pending.
          </p>

        </div>

        {/* RECENT REGISTRATIONS */}

        <div className="rounded-xl bg-white shadow-sm">

          <div className="border-b p-6">

            <h2 className="text-xl font-bold text-gray-800">
              Recent Registrations
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Latest 10 participant records.
            </p>

          </div>

          {recentRegistrations.length === 0 ? (

            <p className="p-8 text-center text-gray-500">
              No registrations found.
            </p>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full min-w-[1000px] text-sm">

                <thead className="bg-gray-100">

                  <tr>
                    <th className="p-4 text-left">Registration ID</th>
                    <th className="p-4 text-left">Name</th>
                    <th className="p-4 text-left">Category</th>
                    <th className="p-4 text-left">Chest Number</th>
                    <th className="p-4 text-left">Source</th>
                    <th className="p-4 text-left">Status</th>
                    <th className="p-4 text-left">Date</th>
                  </tr>

                </thead>

                <tbody>

                  {recentRegistrations.map((student) => (

                    <tr
                      key={student.participant_id}
                      className="border-t hover:bg-gray-50"
                    >

                      <td className="p-4 font-medium">
                        {student.registration_id}
                      </td>

                      <td className="p-4">

                        <p className="font-semibold">
                          {student.name}
                        </p>

                        <p className="text-xs text-gray-500">
                          {student.mobile}
                        </p>

                      </td>

                      <td className="p-4">

                        {student.category_name}

                        <span className="text-gray-500">
                          {" "}({student.distance_km} KM)
                        </span>

                      </td>

                      <td className="p-4 font-bold text-blue-700">
                        {student.chest_number || "Not assigned"}
                      </td>

                      <td className="p-4">
                        {student.registration_source === "EXCEL"
                          ? "School"
                          : "Online"}
                      </td>

                      <td className="p-4">

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            student.registration_status === "CONFIRMED"
                              ? "bg-green-100 text-green-800"
                              : student.registration_status === "PENDING"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {student.registration_status}
                        </span>

                      </td>

                      <td className="p-4">
                        {new Date(student.created_at).toLocaleDateString("en-IN")}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

        {/* FOOTER */}

        <div className="mt-8 text-center text-sm text-gray-500">

          YMCA, Sivakasi &amp; CSI St. Peter's Church, Sivakasi

          <p className="mt-1">
            Marathon 2027 | 09 January 2027
          </p>

        </div>

      </div>

      {/* PRINT STYLING */}

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          button,
          a {
            display: none !important;
          }

          main {
            background: white !important;
            padding: 0 !important;
          }

          table {
            font-size: 9px !important;
          }
        }
      `}</style>

    </main>
  );
}
