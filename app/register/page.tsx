
"use client";

import { useEffect, useState } from "react";

type RaceCategory = {
  category_id: number;
  category_name: string;
  distance_km: number;
  fee_paise: number;
};

export default function RegisterPage() {
  const [categories, setCategories] = useState<RaceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await fetch("/api/categories");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to load categories");
        }

        setCategories(data.categories);
      } catch {
        setError("Unable to load registration categories. Please refresh.");
      } finally {
        setLoading(false);
      }
    }

    loadCategories();
  }, []);

  const adultCategories = categories.filter(
    (category) =>
      category.category_name === "Men" ||
      category.category_name === "Women"
  );

  return (
    <main className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-blue-950 px-6 py-8 text-white">
        <div className="mx-auto max-w-6xl">
          <a href="/" className="text-sm text-blue-200 hover:text-white">
            ← Back to Home
          </a>

          <h1 className="mt-5 text-3xl font-extrabold md:text-4xl">
            Marathon Registration 2027
          </h1>

          <p className="mt-3 text-blue-200">
            YMCA, Sivakasi & CSI St. Peter's Church, Sivakasi
          </p>

          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-white/10 px-4 py-2">
              09 January 2027
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              Reporting: 5:30 AM
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              Satchiyapuram
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">

        {/* Introduction */}
        <div className="text-center">
          <p className="font-bold uppercase tracking-widest text-orange-500">
            Join the Run
          </p>

          <h2 className="mt-3 text-3xl font-extrabold text-gray-900">
            Choose Your Registration Type
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
            Select the appropriate registration category to participate
            in Sivakasi Marathon 2027.
          </p>
        </div>

        {/* Adult Registration */}
        <section className="mt-12 rounded-3xl border border-blue-100 bg-white p-7 shadow-sm md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-bold text-blue-800">
                ONLINE REGISTRATION
              </span>

              <h3 className="mt-5 text-2xl font-extrabold text-gray-900">
                Adult Participants
              </h3>

              <p className="mt-2 text-gray-600">
                For Men and Women participants from Sivakasi.
              </p>
            </div>

            <div className="text-5xl">🏃‍♀️</div>
          </div>

          {loading && (
            <p className="mt-8 text-center text-gray-500">
              Loading categories...
            </p>
          )}

          {error && (
            <p className="mt-8 text-center text-red-600">{error}</p>
          )}

          {!loading && !error && (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {adultCategories.map((category) => (
                <div
                  key={category.category_id}
                  className="rounded-2xl border border-gray-200 bg-gray-50 p-6"
                >
                  <h4 className="text-xl font-bold text-gray-900">
                    {category.category_name}
                  </h4>

                  <p className="mt-3 text-3xl font-extrabold text-blue-800">
                    {category.distance_km} KM
                  </p>

                  <p className="mt-2 font-semibold text-gray-700">
                    Registration Fee: ₹
                    {(category.fee_paise / 100).toFixed(0)}
                  </p>

                  <a
                    href={`/signup?category=${category.category_id}`}
                    className="mt-6 block rounded-xl bg-blue-800 px-5 py-3 text-center font-bold text-white hover:bg-blue-900"
                  >
                    Register as {category.category_name}
                  </a>
                </div>
              ))}

              {adultCategories.length === 0 && (
                <p className="text-gray-500">
                  Adult categories are currently unavailable.
                </p>
              )}
            </div>
          )}

          <p className="mt-6 text-sm text-gray-500">
            Participants must create an account and complete the ₹50
            online payment to confirm their registration.
          </p>
        </section>

        {/* School Registration */}
        <section className="mt-8 rounded-3xl border border-orange-100 bg-white p-7 shadow-sm md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-orange-100 px-4 py-2 text-sm font-bold text-orange-800">
                SCHOOL REGISTRATION
              </span>

              <h3 className="mt-5 text-2xl font-extrabold text-gray-900">
                School Students
              </h3>

              <p className="mt-2 text-gray-600">
                Registration is managed by the authorised School
                Registration Admin.
              </p>
            </div>

            <div className="text-5xl">🎓</div>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl bg-orange-50 p-6">
              <h4 className="text-xl font-bold text-gray-900">
                School Boys
              </h4>
              <p className="mt-2 text-2xl font-extrabold text-orange-700">
                8 KM
              </p>
              <p className="mt-2 font-semibold text-green-700">
                FREE Registration
              </p>
            </div>

            <div className="rounded-2xl bg-orange-50 p-6">
              <h4 className="text-xl font-bold text-gray-900">
                School Girls
              </h4>
              <p className="mt-2 text-2xl font-extrabold text-orange-700">
                5 KM
              </p>
              <p className="mt-2 font-semibold text-green-700">
                FREE Registration
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-5">
            <p className="font-bold text-gray-900">
              Important Information
            </p>
            <p className="mt-2 text-sm leading-6 text-gray-700">
              School students cannot register individually through
              this website. Their registrations will be submitted
              by the authorised school administrator.
            </p>
          </div>
        </section>

        {/* Eligibility */}
        <section className="mt-8 rounded-2xl bg-blue-950 p-7 text-center text-white">
          <h3 className="text-xl font-bold">Who Can Participate?</h3>
          <p className="mt-3 text-blue-200">
            This marathon is open to participants from Sivakasi only.
          </p>
        </section>

      </div>

      {/* Footer */}
      <footer className="bg-gray-950 px-6 py-8 text-center text-gray-400">
        <p className="font-bold text-white">SIVAKASI MARATHON 2027</p>
        <p className="mt-2 text-sm">
          YMCA, Sivakasi & CSI St. Peter's Church, Sivakasi
        </p>
        <a href="/" className="mt-4 inline-block text-sm text-blue-300 hover:text-white">
          Return to Home
        </a>
      </footer>

    </main>
  );
}
