import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function isAuthorized(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN;
  return Boolean(validPin && pinHeader && pinHeader === validPin);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from("tuition_leads")
    .select("*, teachers(id, name, phone)")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ leads: data }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const { id, status, assigned_teacher_id, demo_outcome, meet_link, demo_assigned_at, final_enrolled_at } = body;
    if (!id) return NextResponse.json({ error: "Lead ID required" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (status !== undefined) updates.status = status;

    if (assigned_teacher_id !== undefined) {
      updates.assigned_teacher_id = assigned_teacher_id || null;
      if (assigned_teacher_id) {
        updates.demo_assigned_at = demo_assigned_at || new Date().toISOString();
        updates.demo_outcome = "Pending Demo";
        updates.final_enrolled_at = null;
        if (!status) updates.status = "Demo Scheduled";
      } else {
        updates.demo_assigned_at = null;
        updates.demo_outcome = "Pending Demo";
        updates.final_enrolled_at = null;
      }
    }

    if (demo_outcome !== undefined) {
      updates.demo_outcome = demo_outcome;
      if (demo_outcome === "Confirmed") {
        updates.final_enrolled_at = final_enrolled_at || new Date().toISOString();
        updates.status = "Enrolled";
      } else if (demo_outcome === "Not Confirmed") {
        updates.final_enrolled_at = null;
      }
    }

    if (meet_link !== undefined) updates.meet_link = String(meet_link).trim() || null;

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .update(updates)
      .eq("id", id)
      .select("*, teachers(id, name, phone)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ lead: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Lead ID required" }, { status: 400 });
  const { error } = await supabaseAdmin.from("tuition_leads").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
