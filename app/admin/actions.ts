"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { professionals } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, isAdminEmail } from "@/lib/auth-admin";
import { IMPERSONATE_COOKIE } from "@/lib/auth-tenant";

const RESERVED_SLUGS = ["app", "panel", "admin", "api", "login", "_next", "static"];
const FLASH_PWD = "turnia_newpwd";
const PLANS = ["free", "pro"] as const;
const SUBS = ["trial", "activa", "pausada", "cancelada"] as const;

function genTempPassword() {
  return "Ph-" + Math.random().toString(36).slice(2, 8) + Math.floor(Math.random() * 90 + 10);
}

function plus30dISO() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString();
}

// ---- Auth del super-admin ----
export async function adminLogin(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/admin/login?error=1`);
  if (!isAdminEmail(email)) {
    await supabase.auth.signOut();
    redirect(`/admin/login?denied=1`);
  }
  redirect(`/admin`);
}

export async function adminLogout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect(`/admin/login`);
}

// ---- Gestión de profesionales / suscripciones ----
export async function createProfessional(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const vertical = String(formData.get("vertical") ?? "");
  const ownerEmail = String(formData.get("ownerEmail") ?? "").trim().toLowerCase();
  const plan = String(formData.get("plan") ?? "pro");
  const subStatus = String(formData.get("subStatus") ?? "trial");
  const price = Number(formData.get("price")) || 0;
  const openHour = Number(formData.get("openHour")) || 9;
  const closeHour = Number(formData.get("closeHour")) || 18;

  const err = (code: string) => redirect(`/admin/profesionales/nuevo?error=${code}`);
  if (!name || !slug || !ownerEmail) err("datos");
  if (!/^[a-z0-9-]+$/.test(slug) || RESERVED_SLUGS.includes(slug)) err("slug");
  if (!["kine", "estetica"].includes(vertical)) err("vertical");

  const [exists] = await db
    .select({ id: professionals.id })
    .from(professionals)
    .where(eq(professionals.slug, slug))
    .limit(1);
  if (exists) err("slug_dup");

  // Crear (o reutilizar) el usuario dueño en Supabase Auth.
  const admin = createAdminClient();
  const tempPassword = genTempPassword();
  let ownerId: string | null = null;
  let createdPwd = false;
  const { data, error } = await admin.auth.admin.createUser({
    email: ownerEmail,
    password: tempPassword,
    email_confirm: true,
  });
  if (!error && data?.user) {
    ownerId = data.user.id;
    createdPwd = true;
  } else {
    for (let page = 1; ; page++) {
      const { data: list } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      const u = list.users.find((x) => x.email === ownerEmail);
      if (u) {
        ownerId = u.id;
        break;
      }
      if (list.users.length < 1000) break;
    }
  }
  if (!ownerId) err("auth");

  const active = subStatus === "activa" || subStatus === "trial";
  await db.insert(professionals).values({
    id: randomUUID(),
    ownerId,
    slug,
    name,
    vertical: vertical as "kine" | "estetica",
    openHour,
    closeHour,
    plan: (PLANS as readonly string[]).includes(plan) ? (plan as "free" | "pro") : "pro",
    subStatus: (SUBS as readonly string[]).includes(subStatus)
      ? (subStatus as (typeof SUBS)[number])
      : "trial",
    priceCents: Math.round(price * 100),
    renewsAt: active ? plus30dISO() : null,
  });

  if (createdPwd) {
    cookies().set(FLASH_PWD, `${ownerEmail}|${tempPassword}`, {
      httpOnly: true,
      sameSite: "lax",
      path: "/admin",
      maxAge: 600,
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/profesionales");
  const [created] = await db
    .select({ id: professionals.id })
    .from(professionals)
    .where(eq(professionals.slug, slug))
    .limit(1);
  redirect(`/admin/profesionales/${created.id}?created=1`);
}

export async function updateSubscription(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const plan = String(formData.get("plan") ?? "pro");
  const subStatus = String(formData.get("subStatus") ?? "trial");
  const price = Number(formData.get("price")) || 0;
  const renewsAtDate = String(formData.get("renewsAt") ?? "").trim();
  if (!id) return;

  await db
    .update(professionals)
    .set({
      plan: (PLANS as readonly string[]).includes(plan) ? (plan as "free" | "pro") : "pro",
      subStatus: (SUBS as readonly string[]).includes(subStatus)
        ? (subStatus as (typeof SUBS)[number])
        : "trial",
      priceCents: Math.round(price * 100),
      renewsAt: renewsAtDate ? new Date(renewsAtDate).toISOString() : null,
    })
    .where(eq(professionals.id, id));

  revalidatePath("/admin");
  revalidatePath("/admin/profesionales");
  redirect(`/admin/profesionales/${id}?saved=1`);
}

export async function setSubStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !(SUBS as readonly string[]).includes(status)) return;
  await db
    .update(professionals)
    .set({
      subStatus: status as (typeof SUBS)[number],
      ...(status === "activa" ? { renewsAt: plus30dISO() } : {}),
    })
    .where(eq(professionals.id, id));
  revalidatePath("/admin");
  revalidatePath("/admin/profesionales");
  revalidatePath(`/admin/profesionales/${id}`);
}

export async function impersonate(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  cookies().set(IMPERSONATE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect("/panel/dashboard");
}

export async function resetPassword(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const [pro] = await db
    .select({ ownerId: professionals.ownerId })
    .from(professionals)
    .where(eq(professionals.id, id))
    .limit(1);
  if (!pro?.ownerId) redirect(`/admin/profesionales/${id}?error=owner`);

  const admin = createAdminClient();
  const tempPassword = genTempPassword();
  const { error } = await admin.auth.admin.updateUserById(pro.ownerId, {
    password: tempPassword,
  });
  if (error) redirect(`/admin/profesionales/${id}?error=reset`);

  cookies().set(FLASH_PWD, `reset|${tempPassword}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/admin",
    maxAge: 600,
  });
  redirect(`/admin/profesionales/${id}?reset=1`);
}
