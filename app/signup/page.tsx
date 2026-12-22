
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type RaceCategory = {
  category_id: number;
  category_name: string;
  distance_km: number;
  fee_paise: number;
};

type CreatedParticipant = {
  participantId: string;
  registrationId: string;
};

type PaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type VerifiedRegistration = {
  participantName: string;
  registrationId: string;
  categoryName: string;
  distanceKm: number;
  chestNumber: string;
  paymentId: string;
  paymentStatus: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: {
    color: string;
  };
  handler: (response: PaymentResponse) => void | Promise<void>;
  modal: {
    ondismiss: () => void;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (
    event: string,
    callback: (response: {
      error?: {
        description?: string;
      };
    }) => void
  ) => void;
};

declare global {
  interface Window {
    Razorpay?: new (
      options: RazorpayOptions
    ) => RazorpayInstance;
  }
}

const whatsappGroupLink =
  process.env.NEXT_PUBLIC_WHATSAPP_GROUP_LINK || "";

function SignupForm() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get("category");

  const [category, setCategory] =
    useState<RaceCategory | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [createdParticipant, setCreatedParticipant] =
    useState<CreatedParticipant | null>(null);

  const [paymentResponse, setPaymentResponse] =
    useState<PaymentResponse | null>(null);

  // Prevent another payment after Razorpay returns a payment callback.
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);

  // True only after payment verification AND chest allocation.
  const [paymentVerified, setPaymentVerified] = useState(false);

  const [verifiedRegistration, setVerifiedRegistration] =
    useState<VerifiedRegistration | null>(null);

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

  // Load selected category.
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
            selected.category_name === "Men"
              ? "Male"
              : "Female",
        }));
      } catch {
        setError(
          "Unable to load category details. Please try again."
        );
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
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Load Razorpay Checkout.
  async function loadRazorpayScript(): Promise<boolean> {
    if (window.Razorpay) {
      return true;
    }

    return new Promise((resolve) => {
      const script = document.createElement("script");

      script.src =
        "https://checkout.razorpay.com/v1/checkout.js";

      script.onload = () => {
        resolve(Boolean(window.Razorpay));
      };

      script.onerror = () => {
        resolve(false);
      };

      document.body.appendChild(script);
    });
  }

  // STEP 1: Create participant account in Neon.
  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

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

    if (
      !Number.isInteger(Number(form.age)) ||
      Number(form.age) < 18 ||
      Number(form.age) > 100
    ) {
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
          data.message || "Account creation failed."
        );
      }

      if (!data.participantId || !data.registrationId) {
        throw new Error(
          "Account was created, but registration details were not returned. Please contact the organisers."
        );
      }

      setCreatedParticipant({
        participantId: String(data.participantId),
        registrationId: data.registrationId,
      });

      setMessage(
        "Your account has been created successfully! Please complete your registration payment."
      );

      // Clear password fields from the page.
      setForm((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // STEP 3: Verify payment.
  // This function also supports retrying verification.
  // Retrying verification does NOT create another payment.
  async function verifyPayment(
    paymentDetails: PaymentResponse
  ) {
    if (verifying || paymentVerified) {
      return;
    }

    setVerifying(true);
    setPaymentSubmitted(true);
    setError("");
    setMessage("Verifying your payment with Razorpay...");

    try {
      const response = await fetch("/api/payment/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(paymentDetails),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
          "Payment verification is pending. Please retry verification."
        );
      }

      // Do not show registration success without a chest number.
      if (!data.chestNumber) {
        throw new Error(
          "Payment is successful, but chest-number allocation is pending. Do not pay again. Please retry verification."
        );
      }

      setVerifiedRegistration({
        participantName: data.participantName,
        registrationId: data.registrationId,
        categoryName: data.categoryName,
        distanceKm: Number(data.distanceKm),
        chestNumber: data.chestNumber,
        paymentId: data.paymentId,
        paymentStatus: data.paymentStatus,
      });

      setPaymentVerified(true);

      setMessage(
        "Payment successfully verified. Your registration is confirmed!"
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify payment."
      );

      setMessage(
        "Do not make another payment. Use Retry Payment Verification below."
      );
    } finally {
      setVerifying(false);
    }
  }

  // STEP 2: Create Razorpay order and open Checkout.
  async function handlePayment() {
    if (!createdParticipant || !category) {
      setError("Please complete signup first.");
      return;
    }

    // Stop another payment if one has already been submitted.
    if (paymentSubmitted || paymentVerified || paying) {
      return;
    }

    setError("");
    setMessage("");
    setPaying(true);

    try {
      const loaded = await loadRazorpayScript();

      if (!loaded || !window.Razorpay) {
        throw new Error(
          "Unable to load Razorpay Checkout. Please refresh and try again."
        );
      }

      // Create an order linked to this participant.
      const orderResponse = await fetch(
        "/api/payment/create-order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            participantId: createdParticipant.participantId,
          }),
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok || !orderData.success) {
        throw new Error(
          orderData.message || "Unable to create payment order."
        );
      }

      const options: RazorpayOptions = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,

        name: "YMCA & CSI St. Peter's Church",
        description: "Marathon 2027 Registration Fee",

        order_id: orderData.orderId,

        prefill: {
          name: form.name,
          email: form.email,
          contact: form.mobile,
        },

        theme: {
          color: "#14532d",
        },

        // Called by Razorpay after payment authorization.
        handler: async function (
          paymentDetails: PaymentResponse
        ) {
          // Store details so verification can be retried
          // without making another payment.
          setPaymentResponse(paymentDetails);

          // Disable the Pay button immediately.
          setPaymentSubmitted(true);

          await verifyPayment(paymentDetails);
        },

        modal: {
          ondismiss: function () {
            // If no payment callback was received,
            // the participant may try payment again.
            if (!paymentResponse && !paymentSubmitted) {
              setMessage(
                "Payment window closed. You can try again."
              );
            }
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on(
        "payment.failed",
        function (failureResponse) {
          setError(
            failureResponse.error?.description ||
            "Payment failed. Please try again."
          );

          setMessage("");
        }
      );

      setMessage("Opening Razorpay Checkout...");
      razorpay.open();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start payment."
      );

      setMessage("");
    } finally {
      setPaying(false);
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

        <a
          href="/register"
          className="font-bold text-blue-700"
        >
          Back to Registration
        </a>
      </main>
    );
  }

  if (!category) return null;

  return (
    <main className="min-h-screen bg-gray-50">

      {/* HEADER */}
      <header className="bg-blue-950 px-6 py-7 text-white">
        <div className="mx-auto max-w-4xl">

          <a
            href="/register"
            className="text-sm text-blue-200"
          >
            ← Back to Registration
          </a>

          <h1 className="mt-4 text-3xl font-extrabold">
            Participant Signup
          </h1>

          <p className="mt-2 text-blue-200">
            YMCA & CSI St. Peter's Church, Sivakasi
          </p>

          <p className="text-blue-200">
            Marathon 2027
          </p>

        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-10">

        {/* SELECTED RACE CATEGORY */}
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

        {/* FINAL REGISTRATION SUCCESS */}
        {verifiedRegistration ? (

          <div className="rounded-3xl border border-green-200 bg-white p-7 text-center shadow-sm md:p-10">

            <div className="text-6xl text-green-600">
              ✓
            </div>

            <h2 className="mt-4 text-3xl font-extrabold text-green-700">
              Registration Successful!
            </h2>

            <p className="mt-3 text-gray-600">
              Congratulations, {verifiedRegistration.participantName}!
              Your payment has been verified.
            </p>

            <div className="mt-8 space-y-4 rounded-2xl bg-green-50 p-6 text-left">

              <div>
                <p className="text-sm text-gray-500">
                  Registration ID
                </p>

                <p className="font-bold text-gray-900">
                  {verifiedRegistration.registrationId}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Race Category
                </p>

                <p className="font-bold text-gray-900">
                  {verifiedRegistration.categoryName} - {verifiedRegistration.distanceKm} KM
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Payment Status
                </p>

                <p className="font-bold text-green-700">
                  {verifiedRegistration.paymentStatus}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Payment ID
                </p>

                <p className="break-all text-sm font-medium">
                  {verifiedRegistration.paymentId}
                </p>
              </div>

              <div className="rounded-xl border border-green-300 bg-white p-5 text-center">

                <p className="text-sm font-semibold uppercase text-gray-500">
                  Your Chest Number
                </p>

                <p className="mt-2 text-4xl font-extrabold text-green-800">
                  {verifiedRegistration.chestNumber}
                </p>

              </div>
            </div>

            {whatsappGroupLink ? (

              <a
                href={whatsappGroupLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-block w-full rounded-xl bg-green-600 px-8 py-4 font-extrabold text-white hover:bg-green-700"
              >
                Join Marathon WhatsApp Group
              </a>

            ) : (

              <div className="mt-7 rounded-xl bg-orange-50 p-4 text-sm text-orange-800">
                WhatsApp group invitation will be provided by the organisers.
              </div>

            )}

            <p className="mt-5 text-sm text-gray-600">
              Please save your Registration ID and Chest Number
              for future reference.
            </p>

            <a
              href="/login"
              className="mt-6 inline-block font-bold text-blue-700 hover:underline"
            >
              Already registered? Login here
            </a>

          </div>

        ) : createdParticipant ? (

          /* ACCOUNT CREATED - PAYMENT PENDING */
          <div className="rounded-3xl border border-blue-200 bg-white p-7 text-center shadow-sm md:p-10">

            <div className="text-5xl text-green-600">
              ✓
            </div>

            <h2 className="mt-4 text-2xl font-extrabold text-green-700">
              Account Created Successfully!
            </h2>

            <p className="mt-3 text-gray-600">
              Your account has been created successfully.
              Please complete your registration payment.
            </p>

            <div className="mt-7 rounded-2xl bg-blue-50 p-5">

              <p className="text-sm text-gray-500">
                Your Registration ID
              </p>

              <p className="mt-2 text-xl font-extrabold text-blue-950">
                {createdParticipant.registrationId}
              </p>

            </div>

            <div className="mt-7 rounded-xl bg-orange-50 p-5 text-left">

              <p className="text-lg font-extrabold text-gray-900">
                Registration Fee: ₹
                {(category.fee_paise / 100).toFixed(0)}
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Complete your payment through Razorpay.
                Your registration and chest number will be
                confirmed after successful payment verification.
              </p>

            </div>

            {/* ERROR MESSAGE */}
            {error && (

              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>

            )}

            {/* STATUS MESSAGE */}
            {message && (

              <p className="mt-4 text-sm text-gray-600">
                {message}
              </p>

            )}

            {/* PAY BUTTON */}
            <button
              type="button"
              onClick={handlePayment}
              disabled={
                paying ||
                paymentSubmitted ||
                paymentVerified
              }
              className="mt-7 w-full rounded-xl bg-orange-500 px-6 py-4 text-lg font-extrabold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:opacity-70"
            >
              {paymentVerified
                ? "Payment Already Verified"
                : paymentSubmitted
                  ? "Payment Submitted - Verification Pending"
                  : paying
                    ? "Preparing Payment..."
                    : `Pay ₹${(category.fee_paise / 100).toFixed(0)} Now`}
            </button>

            {/* RETRY VERIFICATION WITHOUT ANOTHER PAYMENT */}
            {paymentResponse &&
              paymentSubmitted &&
              !paymentVerified && (

                <button
                  type="button"
                  onClick={() => verifyPayment(paymentResponse)}
                  disabled={verifying}
                  className="mt-4 w-full rounded-xl border-2 border-blue-700 px-6 py-3 font-bold text-blue-800 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {verifying
                    ? "Verifying Payment..."
                    : "Retry Payment Verification"}
                </button>

              )}

            {paymentSubmitted && !paymentVerified && (

              <p className="mt-4 text-sm font-medium text-orange-700">
                Do not make another payment. Your payment
                verification can be retried above.
              </p>

            )}

            <p className="mt-6 text-center text-sm text-gray-500">
              Already registered?{" "}
              <a
                href="/login"
                className="font-bold text-blue-700"
              >
                Login here
              </a>
            </p>

          </div>

        ) : (

          /* ORIGINAL SIGNUP FORM */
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
                  maxLength={30}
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
                  <option value="">
                    Select T-shirt Size
                  </option>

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
                Registration Fee: ₹
                {(category.fee_paise / 100).toFixed(0)}
              </p>

              <p className="mt-1 text-sm text-gray-600">
                Your account will be created first.
                You can then complete the payment through Razorpay.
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
              <a
                href="/login"
                className="font-bold text-blue-700"
              >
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
