"use client";

import { useEffect, useState } from "react";

type RaceCategory = {
  category_id: number;
  category_name: string;
  distance_km: number;
  fee_paise: number;
};

export default function RaceCategories() {
  const [categories, setCategories] = useState<RaceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await fetch("/api/categories");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to load race categories.");
        }

        setCategories(data.categories);
      } catch (err) {
        setError("Could not load categories. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []);

  if (loading) {
    return <p className="py-8 text-center">Loading race categories...</p>;
  }

  if (error) {
    return <p className="py-8 text-center text-red-600">{error}</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((category) => (
        <div
          key={category.category_id}
          className="rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
        >
          <h3 className="text-xl font-bold text-gray-900">
            {category.category_name}
          </h3>

          <p className="mt-3 text-3xl font-extrabold text-blue-700">
            {category.distance_km} KM
          </p>

          <p className="mt-3 text-lg font-semibold text-gray-700">
            {category.fee_paise === 0
              ? "FREE"
              : `₹${(category.fee_paise / 100).toFixed(0)}`}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Registration Fee
          </p>
        </div>
      ))}
    </div>
  );
}