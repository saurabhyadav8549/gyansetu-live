import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdmin } from "@/lib/rateLimit";


export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Supabase ek query mein 1000 rows tak deta hai, isliye hisson mein laate hain
  const id = new URL(req.url).searchParams.get("id");
  const data: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    let query = supabaseAdmin
      .from("tuition_leads")
      .select("*, lead_assignments(*, teachers(id, name, phone))")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + 999);
    if (id) query = query.eq("id", id);

    const { data: page, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    data.push(...page);
    if (page.length < 1000) break;
  }

  return NextResponse.json(
    { leads: data },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, status, follow_up_date, close_reason } = await req.json();
    const updates: Record<string, unknown> = {};
    if (["New", "Contacted", "Demo Scheduled", "Demo Ongoing", "Demo Done", "Fee Pending", "Enrolled", "Closed"].includes(status)) {
      updates.status = status;
      updates.close_reason = status === "Closed" ? String(close_reason || "Other").slice(0, 50) : null;
    }
    if (follow_up_date === null || /^\d{4}-\d{2}-\d{2}$/.test(follow_up_date || "")) {
      updates.follow_up_date = follow_up_date;
    }
    if (!id || Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .update(updates)
      .eq("id", id)
      .select("*, lead_assignments(*, teachers(id, name, phone))")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ lead: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Lead ID required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("tuition_leads").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
