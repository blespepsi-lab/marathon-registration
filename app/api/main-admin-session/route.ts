import { verifyMainAdminSession } from "@/lib/admin-auth";

export async function GET() {
  try {
    const authenticated = await verifyMainAdminSession();

    if (!authenticated) {
      return Response.json(
        { success: false, message: "Please login as Main Admin." },
        { status: 401 }
      );
    }

    return Response.json({ success: true });

  } catch (error) {
    console.error("Main Admin session check error:", error);

    return Response.json(
      { success: false, message: "Unable to verify session." },
      { status: 500 }
    );
  }
}