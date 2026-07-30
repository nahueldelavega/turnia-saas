import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { professionals } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/auth-admin";
import { IMPERSONATE_COOKIE } from "@/lib/auth-tenant";

export const dynamic = "force-dynamic";

export default async function AppIndex() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/panel/login");

  // Super-admin impersonando un tenant.
  const imp = cookies().get(IMPERSONATE_COOKIE)?.value;
  if (imp && isAdminEmail(user.email)) redirect("/panel/dashboard");

  const [pro] = await db
    .select({ id: professionals.id })
    .from(professionals)
    .where(eq(professionals.ownerId, user.id))
    .limit(1);

  redirect(pro ? "/panel/dashboard" : "/panel/login?no_tenant=1");
}
