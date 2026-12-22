import { createHash } from "crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

const COOKIE_NAME = "main_admin_session";

export async function verifyMainAdminSession() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(COOKIE_NAME)?.value;

  if (!sessionToken) {
    return false;
  }

  const tokenHash = createHash("sha256")
    .update(sessionToken)
    .digest("hex");

  const result = await sql`
    SELECT a.admin_id
    FROM admin_sessions s
    INNER JOIN admins a
      ON a.admin_id = s.admin_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > NOW()
      AND a.role = 'SUPER_ADMIN'
      AND a.is_active = TRUE
    LIMIT 1;
  `;

  return result.length > 0;
}

export { COOKIE_NAME };