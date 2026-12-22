
"use client";

import { useState } from "react";
import Link from "next/link";

type Participant = {
  name: string;
  registrationId: string;
  categoryName: string;
  distanceKm: number;
  chestNumber: string | null;
  registrationStatus: string;
  paymentStatus: string;
};

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [participant, setParticipant] =
    useState<Participant | null>(null);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setParticipant(null);
    setLoading(true);

    try {
      const response = await fetch("/api/participant/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed.");
      }

      setParticipant(data.participant);
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-blue-950 px-6 py-8 text-white">
        <div className="mx-auto max-w-5xl">
          <Link href="/" className="text-sm text-blue-200">
            ← Home
          </Link>

          <h1 className="mt-4 text-3xl font-extrabold">
            Participant Login
          </h1>

          <p className="mt-2 text-blue-200">
            YMCA & CSI St. Peter's Church, Sivakasi
          </p>
          <p className="mt-1 text-blue-200">
            Marathon 2027
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-12">
        {participant ? (
          <div className="mx-auto max-w-xl rounded-3xl border bg-white p-8 shadow-sm">
            <div className="text-center">
              <div className="text-5xl text-green-600">✓</div>

              <h2 className="mt-4 text-2xl font-extrabold text-green-700">
                Login Successful!
              </h2>

              <p className="mt-2 text-gray-600">
                Welcome, {participant.name}.
              </p>
            </div>

            <div className="mt-8 space-y-4 rounded-2xl bg-blue-50 p-6">
              <div>
                <p className="text-sm text-gray-500">
                  Registration ID
                </p>
                <p className="font-bold text-blue-950">
                  {participant.registrationId}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Race Category
                </p>
                <p className="font-bold text-blue-950">
                  {participant.categoryName} - {participant.distanceKm} KM
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Chest Number
                </p>
                <p className="text-xl font-extrabold text-blue-950">
                  {participant.chestNumber || "Not allocated yet"}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Registration Status
                </p>
                <p className="font-bold">
                  {participant.registrationStatus}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Payment Status
                </p>
                <p className="font-bold">
                  {participant.paymentStatus}
                </p>
              </div>
            </div>

            {participant.paymentStatus !== "PAID" && (
              <p className="mt-5 rounded-xl bg-orange-50 p-4 text-sm text-orange-800">
                Your payment is still pending. Your registration
                is not confirmed yet.
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setParticipant(null);
                setIdentifier("");
              }}
              className="mt-7 w-full rounded-xl bg-blue-950 px-6 py-3 font-bold text-white hover:bg-blue-900"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border bg-white p-8 shadow-sm">
            <div className="text-center">
              <div className="text-5xl">🏃</div>

              <h2 className="mt-4 text-2xl font-extrabold text-blue-950">
                Welcome Back!
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Login to view your Marathon 2027 registration.
              </p>
            </div>

            <form onSubmit={handleLogin} className="mt-8">
              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="mb-5">
                <label className="mb-2 block font-semibold text-gray-800">
                  Username / Email / Mobile Number
                </label>

                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  maxLength={200}
                  autoComplete="username"
                  placeholder="Enter your registered details"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <div className="mb-7">
                <label className="mb-2 block font-semibold text-gray-800">
                  Password
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-orange-500 px-6 py-4 font-extrabold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            <div className="mt-7 border-t pt-6 text-center">
              <p className="text-sm text-gray-600">
                Not registered yet?
              </p>

              <Link
                href="/register"
                className="mt-2 inline-block font-bold text-blue-700 hover:underline"
              >
                Register for Marathon 2027
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
