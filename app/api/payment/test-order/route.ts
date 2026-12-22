
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { success: false, message: "API keys missing." },
        { status: 500 }
      );
    }

    const credentials = Buffer.from(
      `${keyId}:${keySecret}`
    ).toString("base64");

    const response = await fetch(
      "https://api.razorpay.com/v1/orders",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: 5000,
          currency: "INR",
          receipt: `TEST${Date.now()}`,
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: "Order creation failed.",
          error: data.error?.description || "Unknown error",
          code: data.error?.code || null,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Razorpay Test Order created successfully.",
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      status: data.status,
    });

  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to Razorpay.",
      },
      { status: 500 }
    );
  }
}
