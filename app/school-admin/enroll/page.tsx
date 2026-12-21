
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EnrollSchoolPage() {
  const router = useRouter();

  const [schoolName, setSchoolName] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [address, setAddress] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/schools", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          school_name: schoolName,
          school_code: schoolCode,
          address,
          contact_person: contactPerson,
          mobile,
          email
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Unable to enroll school.");
        return;
      }

      setMessage("School enrolled successfully!");

      setSchoolName("");
      setSchoolCode("");
      setAddress("");
      setContactPerson("");
      setMobile("");
      setEmail("");

    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10">

      <div className="mx-auto max-w-3xl">

        <button
          onClick={() => router.push("/school-admin/dashboard")}
          className="mb-6 font-semibold text-blue-700 hover:underline"
        >
          ← Back to School Admin Dashboard
        </button>

        <div className="rounded-3xl bg-white p-8 shadow-lg">

          <div className="mb-8">
            <p className="font-bold uppercase tracking-widest text-orange-500">
              School Registration
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-blue-950">
              Enroll a New School
            </h1>

            <p className="mt-3 text-gray-600">
              Enter the school details to enroll it for Sivakasi Marathon 2027.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold">
                School Name *
              </label>

              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Enter full school name"
                required
                maxLength={200}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                School Code *
              </label>

              <input
                type="text"
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                placeholder="Example: SCH003"
                required
                maxLength={20}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />

              <p className="mt-1 text-xs text-gray-500">
                Enter a unique code for your school.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                School Address
              </label>

              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter school address"
                rows={3}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Contact Person
              </label>

              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Name of school coordinator"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Contact Mobile Number
              </label>

              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Enter 10-digit mobile number"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                School Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter school email address"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            {message && (
              <div className="rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-700">
                {message}
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-green-600 py-4 font-bold text-white transition hover:bg-green-700 disabled:opacity-60"
            >
              {loading ? "ENROLLING..." : "ENROLL SCHOOL"}
            </button>

          </form>

        </div>
      </div>
    </main>
  );
}
