import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export function clientKey(req: NextRequest, scope: string) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return `${scope}:${ip}`;
}

export async function tooMany(key: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const { count } = await supabaseAdmin
    .from("rate_limits")
    .select("id", { count: "exact", head: true })
    .eq("key", key)
    .gte("created_at", since);
  return (count ?? 0) >= max;
}

export async function hit(key: string) {
  await supabaseAdmin.from("rate_limits").insert({ key });
  // Kabhi-kabhi 1 din se purani entries saaf karo
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - 24 * 60 * 60000).toISOString();
    await supabaseAdmin.from("rate_limits").delete().lt("created_at", cutoff);
  }
}

export async function isAdmin(req: NextRequest) {
  const key = clientKey(req, "admin");
  if (await tooMany(key, 20, 15)) return false;
  const pin = req.headers.get("x-admin-pin");
  const ok = Boolean(process.env.ADMIN_PIN && pin === process.env.ADMIN_PIN);
  if (!ok) await hit(key);
  return ok;
}
