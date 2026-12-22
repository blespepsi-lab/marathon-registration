
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          message: "Razorpay API keys are missing.",
        },
        { status: 500 }
      );
    }

    const credentials = Buffer.from(
      `${keyId}:${keySecret}`
    ).toString("base64");

    const response = await fetch(
      "https://api.razorpay.com/v1/payments/qr_codes",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "upi_qr",
          name: "Marathon Test QR",
          usage: "single_use",
          fixed_amount: true,
          payment_amount: 5000,
          description: "Marathon registration API test",
          notes: {
            purpose: "API access test",
            event: "Marathon 2027",
          },
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Razorpay QR API error:", data);

      return NextResponse.json(
        {
          success: false,
          message: "Razorpay QR creation failed.",
          razorpayError: data.error?.description || "Unknown error",
          errorCode: data.error?.code || null,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Test QR code created successfully.",
      qrCodeId: data.id,
      imageUrl: data.image_url,
      amountPaise: data.payment_amount,
      usage: data.usage,
      status: data.status,
      note: "This is an API test QR. No participant record was created.",
    });

  } catch (error) {
    console.error("Test QR API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to Razorpay.",
      },
      { status: 500 }
    );
  }
}
