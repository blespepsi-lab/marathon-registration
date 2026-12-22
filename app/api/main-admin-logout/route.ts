import { cookies } from "next/headers";
import { createHash } from "crypto";
import { sql } from "@/lib/db";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("main_admin_session")?.value;

    if (token) {
      const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

      await sql`
        DELETE FROM admin_sessions
        WHERE token_hash = ${tokenHash};
      `;
    }

    cookieStore.delete("main_admin_session");

    return Response.json({
      success: true,
      message: "Logged out successfully."
    });

  } catch (error) {
    console.error("Main Admin logout error:", error);

    return Response.json(
      { success: false, message: "Unable to logout." },
      { status: 500 }
    );
  }
}