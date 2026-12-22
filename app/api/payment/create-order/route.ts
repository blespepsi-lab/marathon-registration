
import { NextResponse } from "next/server";
import Razorpay from "razorpay";

export async function POST() {
  try {
    // Read Razorpay credentials from .env.local
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // Check whether credentials are available
    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Razorpay API keys are missing. Please check your .env.local file."
        },
        { status: 500 }
      );
    }

    // Initialize Razorpay
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    // Create a ₹50 Test Mode order
    const order = await razorpay.orders.create({
      amount: 5000,
      currency: "INR",
      receipt: `MARATHON${Date.now()}`,
      notes: {
        event: "YMCA and CSI St. Peter's Church Marathon 2027",
        purpose: "Test payment"
      }
    });

    // Return order details to the frontend
    return NextResponse.json({
      success: true,
      message: "Razorpay order created successfully.",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: keyId
    });

  } catch (error: unknown) {
    console.error("Razorpay order creation error:", error);

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Unknown payment error";

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create Razorpay order.",
        error: errorMessage
      },
      { status: 500 }
    );
  }
}
