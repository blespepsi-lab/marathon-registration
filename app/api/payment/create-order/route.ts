
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { sql } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          message: "Razorpay credentials are missing.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const participantId = Number(body.participantId);

    if (!Number.isSafeInteger(participantId) || participantId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid participant details.",
        },
        { status: 400 }
      );
    }

    // Get participant and actual race fee from Neon.
    const participants = await sql`
      SELECT
        p.participant_id,
        p.registration_id,
        p.payment_status,
        p.chest_number,
        rc.category_name,
        rc.fee_paise
      FROM participants p
      JOIN race_categories rc
        ON rc.category_id = p.category_id
      WHERE p.participant_id = ${participantId}
        AND p.registration_source = 'ONLINE'
        AND rc.is_active = TRUE
      LIMIT 1;
    `;

    if (participants.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Participant registration not found.",
        },
        { status: 404 }
      );
    }

    const participant = participants[0];
    const amount = Number(participant.fee_paise);

    if (
      participant.payment_status === "PAID" ||
      participant.chest_number
    ) {
      return NextResponse.json(
        {
          success: false,
          alreadyRegistered: true,
          message: "This participant is already registered.",
          chestNumber: participant.chest_number,
        },
        { status: 409 }
      );
    }

    if (amount <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "This category does not require online payment.",
        },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    // Reuse an existing pending order when available.
    const existingOrders = await sql`
      SELECT razorpay_order_id, amount_paise, currency
      FROM payments
      WHERE participant_id = ${participantId}
        AND payment_status = 'CREATED'
      ORDER BY created_at DESC
      LIMIT 1;
    `;

    if (
      existingOrders.length > 0 &&
      Number(existingOrders[0].amount_paise) === amount &&
      existingOrders[0].currency === "INR"
    ) {
      return NextResponse.json({
        success: true,
        orderId: existingOrders[0].razorpay_order_id,
        amount,
        currency: "INR",
        keyId,
        registrationId: participant.registration_id,
        categoryName: participant.category_name,
      });
    }

    // Create Razorpay order.
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: String(participant.registration_id),
      notes: {
        event: "YMCA & CSI St. Peter's Church Marathon 2027",
        registrationId: String(participant.registration_id),
        participantId: String(participantId),
        category: String(participant.category_name),
      },
    });

    // Save order against the participant in Neon.
    await sql`
      INSERT INTO payments (
        participant_id,
        razorpay_order_id,
        amount_paise,
        currency,
        payment_status
      )
      VALUES (
        ${participantId},
        ${order.id},
        ${amount},
        'INR',
        'CREATED'
      );
    `;

    return NextResponse.json({
      success: true,
      message: "Payment order created successfully.",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      registrationId: participant.registration_id,
      categoryName: participant.category_name,
    });

  } catch (error: unknown) {
    console.error("Create payment order error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to create payment order.",
      },
      { status: 500 }
    );
  }
}
