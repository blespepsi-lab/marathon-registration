
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "crypto";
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

    const orderId = body.razorpay_order_id;
    const paymentId = body.razorpay_payment_id;
    const signature = body.razorpay_signature;

    // 1. Validate the payment details received from Checkout.
    if (
      typeof orderId !== "string" ||
      typeof paymentId !== "string" ||
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(signature)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment details.",
        },
        { status: 400 }
      );
    }

    // 2. Find the order and its participant in Neon.
    const orderRecords = await sql`
      SELECT
        py.payment_id,
        py.participant_id,
        py.amount_paise,
        py.currency,
        py.payment_status,
        py.razorpay_payment_id,

        p.registration_id,
        p.name,
        p.chest_number,
        p.payment_status AS participant_payment_status,

        rc.category_name,
        rc.distance_km

      FROM payments py

      JOIN participants p
        ON p.participant_id = py.participant_id

      JOIN race_categories rc
        ON rc.category_id = p.category_id

      WHERE py.razorpay_order_id = ${orderId}
      LIMIT 1;
    `;

    if (orderRecords.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment order not found in the database.",
        },
        { status: 404 }
      );
    }

    const orderRecord = orderRecords[0];
    const expectedAmount = Number(orderRecord.amount_paise);

    // 3. Check whether the order has already been paid
    // using a different payment ID.
    if (
      orderRecord.payment_status === "SUCCESS" &&
      orderRecord.razorpay_payment_id &&
      orderRecord.razorpay_payment_id !== paymentId
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This order has already been paid.",
        },
        { status: 409 }
      );
    }

    if (
      !["CREATED", "SUCCESS"].includes(
        String(orderRecord.payment_status)
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This payment order is not available for verification.",
        },
        { status: 409 }
      );
    }

    // Do not accept another CREATED order after the participant
    // has already been marked PAID.
    if (
      orderRecord.participant_payment_status === "PAID" &&
      orderRecord.payment_status !== "SUCCESS"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This participant's registration is already paid.",
        },
        { status: 409 }
      );
    }

    if (
      !Number.isInteger(expectedAmount) ||
      expectedAmount <= 0 ||
      orderRecord.currency !== "INR"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment amount or currency in the database.",
        },
        { status: 400 }
      );
    }

    // 4. Verify the Razorpay signature.
    const generatedSignature = createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const receivedBuffer = Buffer.from(signature, "hex");
    const generatedBuffer = Buffer.from(generatedSignature, "hex");

    if (
      receivedBuffer.length !== generatedBuffer.length ||
      !timingSafeEqual(receivedBuffer, generatedBuffer)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment signature verification failed.",
        },
        { status: 400 }
      );
    }

    // 5. Verify the actual payment with Razorpay.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const payment = await razorpay.payments.fetch(paymentId);

    if (payment.order_id !== orderId) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment does not belong to this order.",
        },
        { status: 400 }
      );
    }

    if (
      payment.amount !== expectedAmount ||
      payment.currency !== "INR"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Incorrect payment amount or currency.",
        },
        { status: 400 }
      );
    }

    if (payment.status !== "captured") {
      return NextResponse.json(
        {
          success: false,
          message: "Payment is not captured yet.",
          paymentStatus: payment.status,
        },
        { status: 400 }
      );
    }

    // 6. Save payment, allocate chest number and confirm
    // the participant in ONE atomic SQL statement.
    //
    // Important:
    // - A new successful payment receives the next chest number.
    // - An existing chest number is retained.
    // - A SUCCESS payment with a missing chest number is repaired.
    // - The updated participant details are returned directly
    //   from RETURNING, avoiding the PostgreSQL CTE snapshot issue.

    const result = await sql`
      WITH locked AS MATERIALIZED (

        SELECT
          py.payment_id,
          py.participant_id,

          p.category_id,
          p.chest_number,

          rc.chest_prefix

        FROM payments py

        JOIN participants p
          ON p.participant_id = py.participant_id

        JOIN race_categories rc
          ON rc.category_id = p.category_id

        WHERE py.razorpay_order_id = ${orderId}
          AND py.amount_paise = ${expectedAmount}
          AND py.currency = 'INR'

          AND py.payment_status IN ('CREATED', 'SUCCESS')

          AND (
            py.razorpay_payment_id IS NULL
            OR py.razorpay_payment_id = ${paymentId}
          )

          AND (
            p.payment_status <> 'PAID'
            OR py.payment_status = 'SUCCESS'
          )

        FOR UPDATE OF py, p
      ),

      counter_updated AS (

        UPDATE chest_number_counters c

        SET next_number = c.next_number + 1

        FROM locked l

        WHERE c.category_id = l.category_id
          AND l.chest_number IS NULL

        RETURNING
          c.category_id,
          c.next_number - 1 AS allocated_number
      ),

      payment_updated AS (

        UPDATE payments py

        SET
          razorpay_payment_id = ${paymentId},
          payment_signature = ${signature},
          payment_status = 'SUCCESS',
          paid_at = COALESCE(py.paid_at, NOW())

        FROM locked l

        WHERE py.payment_id = l.payment_id

          AND (
            l.chest_number IS NOT NULL

            OR EXISTS (
              SELECT 1
              FROM counter_updated cu
              WHERE cu.category_id = l.category_id
            )
          )

        RETURNING
          py.participant_id
      ),

      participant_updated AS (

        UPDATE participants p

        SET
          chest_number = COALESCE(
            p.chest_number,

            l.chest_prefix ||
            LPAD(
              cu.allocated_number::text,
              GREATEST(
                3,
                LENGTH(cu.allocated_number::text)
              ),
              '0'
            )
          ),

          registration_status = 'CONFIRMED',
          payment_status = 'PAID'

        FROM locked l

        JOIN payment_updated pu
          ON pu.participant_id = l.participant_id

        LEFT JOIN counter_updated cu
          ON cu.category_id = l.category_id

        WHERE p.participant_id = l.participant_id

          AND (
            p.chest_number IS NOT NULL
            OR cu.allocated_number IS NOT NULL
          )

        RETURNING
          p.participant_id,
          p.registration_id,
          p.name,
          p.category_id,
          p.chest_number,
          p.registration_status,
          p.payment_status
      )

      SELECT
        pu.participant_id,
        pu.registration_id,
        pu.name,
        pu.chest_number,
        pu.registration_status,
        pu.payment_status,

        rc.category_name,
        rc.distance_km

      FROM participant_updated pu

      JOIN race_categories rc
        ON rc.category_id = pu.category_id;
    `;

    // 7. Return the actual updated participant record.
    if (result.length > 0) {
      const participant = result[0];

      if (!participant.chest_number) {
        throw new Error(
          "Payment was verified, but chest number allocation is pending."
        );
      }

      return NextResponse.json({
        success: true,

        message: "Registration successfully confirmed!",

        participantId: String(participant.participant_id),
        participantName: participant.name,

        registrationId: participant.registration_id,

        categoryName: participant.category_name,
        distanceKm: participant.distance_km,

        chestNumber: participant.chest_number,

        paymentId,
        amount: expectedAmount,
        currency: "INR",

        paymentStatus: participant.payment_status,
        registrationStatus: participant.registration_status,
      });
    }

    // 8. Check current database status if allocation
    // could not be completed.
    const currentRecord = await sql`
      SELECT
        py.payment_status,
        py.razorpay_payment_id,

        p.registration_id,
        p.name,
        p.chest_number,

        rc.category_name,
        rc.distance_km

      FROM payments py

      JOIN participants p
        ON p.participant_id = py.participant_id

      JOIN race_categories rc
        ON rc.category_id = p.category_id

      WHERE py.razorpay_order_id = ${orderId}
      LIMIT 1;
    `;

    // Handle a repeated verification request.
    if (
      currentRecord.length > 0 &&
      currentRecord[0].payment_status === "SUCCESS" &&
      currentRecord[0].razorpay_payment_id === paymentId &&
      currentRecord[0].chest_number
    ) {
      const participant = currentRecord[0];

      return NextResponse.json({
        success: true,

        message: "Registration successfully confirmed!",
        alreadyVerified: true,

        participantName: participant.name,
        registrationId: participant.registration_id,

        categoryName: participant.category_name,
        distanceKm: participant.distance_km,

        chestNumber: participant.chest_number,

        paymentId,
        paymentStatus: "PAID",
      });
    }

    // Payment is captured, but the database needs attention.
    // The frontend must not allow another payment.
    return NextResponse.json(
      {
        success: false,
        paymentReceived: true,

        message:
          "Razorpay confirms that your payment was successful, but chest number allocation is pending. DO NOT PAY AGAIN. Please retry verification or contact the organisers.",

        paymentId,

        registrationId:
          currentRecord[0]?.registration_id ||
          orderRecord.registration_id,
      },
      { status: 409 }
    );

  } catch (error: unknown) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      {
        success: false,

        message:
          error instanceof Error
            ? error.message
            : "Payment verification failed.",
      },
      { status: 500 }
    );
  }
}
