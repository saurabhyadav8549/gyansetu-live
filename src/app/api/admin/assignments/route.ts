import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdmin } from "@/lib/rateLimit";


// Add a new teacher assignment for a specific subject on a student lead
export async function POST(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { lead_id, teacher_id, subject, meet_link, demo_date } = await req.json();

    if (!lead_id || !teacher_id || !subject) {
      return NextResponse.json(
        { error: "Student, Teacher, and Subject are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("lead_assignments")
      .insert([
        {
          lead_id,
          teacher_id,
          subject: String(subject).trim(),
          demo_assigned_at: new Date().toISOString(),
          demo_date: demo_date ? String(demo_date).trim() : null,
          demo_outcome: "Pending Demo",
          meet_link: meet_link ? String(meet_link).trim() : null,
        },
      ])
      .select("*, teachers(id, name, phone)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Automatically move lead status from New/Contacted to Demo Scheduled
    await supabaseAdmin
      .from("tuition_leads")
      .update({ status: "Demo Scheduled" })
      .eq("id", lead_id)
      .in("status", ["New", "Contacted"]);

    return NextResponse.json({ assignment: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// Update demo_outcome, final_enrolled_at, or meet_link on an assignment
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, demo_outcome, meet_link, final_enrolled_at, demo_date } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Assignment ID required" }, { status: 400 });
    }

    if (demo_outcome !== undefined && !["Pending Demo", "Confirmed", "Not Confirmed"].includes(demo_outcome)) {
      return NextResponse.json({ error: "Invalid demo outcome" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};

    if (demo_outcome !== undefined) {
      updates.demo_outcome = demo_outcome;
      if (demo_outcome === "Confirmed") {
        updates.final_enrolled_at = final_enrolled_at || new Date().toISOString();
      } else if (demo_outcome === "Not Confirmed") {
        updates.final_enrolled_at = null;
      }
    }

    if (demo_date !== undefined) {
      updates.demo_date = String(demo_date).trim() || null;
    }

    if (meet_link !== undefined) {
      updates.meet_link = String(meet_link).trim() || null;
    }

    const { data, error } = await supabaseAdmin
      .from("lead_assignments")
      .update(updates)
      .eq("id", id)
      .select("*, teachers(id, name, phone)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Keep student lead status independent so Admin controls tab transitions manually

    return NextResponse.json({ assignment: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// Remove an assignment
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Assignment ID required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("lead_assignments").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
