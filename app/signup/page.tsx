
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type RaceCategory = {
  category_id: number;
  category_name: string;
  distance_km: number;
  fee_paise: number;
};

function SignupForm() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get("category");

  const [category, setCategory] = useState<RaceCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [registrationId, setRegistrationId] = useState("");

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    mobile: "",
    age: "",
    gender: "",
    tshirtSize: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    async function loadCategory() {
      try {
        const response = await fetch("/api/categories");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to load categories.");
        }

        const selected = data.categories.find(
          (item: RaceCategory) =>
            String(item.category_id) === categoryId
        );

        if (
          !selected ||
          !["Men", "Women"].includes(selected.category_name)
        ) {
          setError("Invalid adult registration category.");
          return;
        }

        setCategory(selected);

        setForm((previous) => ({
          ...previous,
          gender:
            selected.category_name === "Men" ? "Male" : "Female",
        }));
      } catch {
        setError("Unable to load category details. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    if (categoryId) {
      loadCategory();
    } else {
      setError("Please select a registration category first.");
      setLoading(false);
    }
  }, [categoryId]);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setRegistrationId("");

    if (!category) {
      setError("Please select a valid registration category.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!form.tshirtSize) {
      setError("Please select your T-shirt size.");
      return;
    }

    if (Number(form.age) < 18 || Number(form.age) > 100) {
      setError("Age must be between 18 and 100.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          mobile: form.mobile.trim(),
          age: Number(form.age),
          gender: form.gender,
          tshirtSize: form.tshirtSize,
          password: form.password,
          categoryId: Number(category.category_id),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Registration failed. Please try again."
        );
      }

      setSuccess(
        data.message || "Your account has been created successfully!"
      );

      setRegistrationId(
        data.registrationId ||
        data.registration_id ||
        data.participant?.registration_id ||
        ""
      );

      // Clear password fields after successful registration.
      setForm((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete registration. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Loading registration details...
      </main>
    );
  }

  if (error && !category) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
        <p className="text-center text-red-600">{error}</p>
        <a href="/register" className="font-bold text-blue-700">
          Back to Registration
        </a>
      </main>
    );
  }

  if (!category) return null;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-blue-950 px-6 py-7 text-white">
        <div className="mx-auto max-w-4xl">
          <a href="/register" className="text-sm text-blue-200">
            ← Back to Registration
          </a>

          <h1 className="mt-4 text-3xl font-extrabold">
            Participant Signup
          </h1>

          <p className="mt-2 text-blue-200">
            Sivakasi Marathon 2027
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-7 rounded-2xl border border-blue-200 bg-blue-50 p-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Selected Race Category
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-blue-950">
                {category.category_name}
              </h2>

              <p className="mt-1 text-gray-600">
                {category.distance_km} KM Race
              </p>
            </div>

            <p className="text-2xl font-extrabold text-blue-800">
              ₹{(category.fee_paise / 100).toFixed(0)}
            </p>
          </div>
        </div>

        {success ? (
          <div className="rounded-3xl border border-green-200 bg-white p-8 text-center shadow-sm">
            <div className="text-5xl">✓</div>

            <h2 className="mt-4 text-2xl font-extrabold text-green-700">
              Account Created Successfully!
            </h2>

            <p className="mt-4 text-gray-700">{success}</p>

            {registrationId && (
              <p className="mt-4 rounded-xl bg-blue-50 p-4 font-bold text-blue-900">
                Registration ID: {registrationId}
              </p>
            )}

            <p className="mt-4 text-sm text-gray-600">
              Your registration is pending payment verification.
              Complete the payment process to confirm your participation.
            </p>

            <a
              href="/login"
              className="mt-7 inline-block rounded-xl bg-orange-500 px-8 py-3 font-bold text-white hover:bg-orange-600"
            >
              Continue to Login
            </a>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border bg-white p-7 shadow-sm md:p-10"
          >
            <h2 className="text-2xl font-extrabold text-gray-900">
              Personal Information
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Enter your details to create your participant account.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block font-semibold">
                  Full Name *
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Username *
                </label>

                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  autoComplete="username"
                  placeholder="Choose a username"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Mobile Number *
                </label>

                <input
                  name="mobile"
                  type="tel"
                  value={form.mobile}
                  onChange={handleChange}
                  required
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  placeholder="10-digit mobile number"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block font-semibold">
                  Email Address *
                </label>

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  autoComplete="email"
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Age *
                </label>

                <input
                  name="age"
                  type="number"
                  value={form.age}
                  onChange={handleChange}
                  required
                  min="18"
                  max="100"
                  placeholder="Enter your age"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Gender *
                </label>

                <input
                  name="gender"
                  value={form.gender}
                  readOnly
                  className="w-full rounded-xl border bg-gray-100 px-4 py-3 text-gray-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block font-semibold">
                  T-shirt Size *
                </label>

                <select
                  name="tshirtSize"
                  value={form.tshirtSize}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border bg-white px-4 py-3 outline-none focus:border-blue-600"
                >
                  <option value="">Select T-shirt Size</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                  <option value="XXL">XXL</option>
                </select>
              </div>
            </div>

            <div className="mt-10 border-t pt-8">
              <h2 className="text-2xl font-extrabold text-gray-900">
                Create Your Password
              </h2>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-semibold">
                    Password *
                  </label>

                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold">
                    Confirm Password *
                  </label>

                  <input
                    name="confirmPassword"
                    type="password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-xl bg-orange-50 p-5">
              <p className="font-bold text-gray-900">
                Registration Fee: ₹{(category.fee_paise / 100).toFixed(0)}
              </p>

              <p className="mt-1 text-sm text-gray-600">
                Payment will be collected in the next step.
                Your registration will be confirmed only after
                successful payment verification.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-8 w-full rounded-xl bg-orange-500 px-6 py-4 text-lg font-extrabold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Creating Account..."
                : "Create Account & Continue"}
            </button>

            <p className="mt-5 text-center text-sm text-gray-500">
              Already registered?{" "}
              <a href="/login" className="font-bold text-blue-700">
                Login here
              </a>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          Loading registration form...
        </main>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
