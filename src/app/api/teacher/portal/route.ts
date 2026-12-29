import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { clientKey, tooMany, hit } from "@/lib/rateLimit";

async function authenticateTeacher(req: NextRequest) {
  const phone = req.headers.get("x-teacher-phone")?.replace(/\D/g, "");
  const pin = req.headers.get("x-teacher-pin")?.trim();
  if (!phone || !pin) return null;

  const key = clientKey(req, "teacher");
  if (await tooMany(key, 10, 15)) return null;

  const { data: teacher, error } = await supabaseAdmin
    .from("teachers")
    .select("id, name, phone, qualification, subjects, classes, status")
    .eq("phone", phone)
    .eq("pin", pin)
    .single();

  if (error || !teacher) {
    await hit(key);
    return null;
  }
  return teacher;
}

export async function GET(req: NextRequest) {
  const teacher = await authenticateTeacher(req);
  if (!teacher) {
    return NextResponse.json({ error: "Invalid mobile number or PIN." }, { status: 401 });
  }
  if (teacher.status === "Blocked") {
    return NextResponse.json({ error: "Your account has been suspended by Admin." }, { status: 403 });
  }
  if (teacher.status !== "Active") {
    return NextResponse.json({ error: "Your tutor application is still pending approval." }, { status: 403 });
  }

  const { data: assignments, error } = await supabaseAdmin
    .from("lead_assignments")
    .select(
      "id, subject, demo_assigned_at, demo_date, demo_outcome, final_enrolled_at, meet_link, teacher_remarks, tuition_leads(id, student_name, student_class, board, medium, preferred_time, city, notes)"
    )
    .eq("teacher_id", teacher.id)
    .order("demo_assigned_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { teacher, assignments },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(req: NextRequest) {
  const teacher = await authenticateTeacher(req);
  if (!teacher || teacher.status !== "Active") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { assignment_id, teacher_remarks } = await req.json();
    if (!assignment_id) {
      return NextResponse.json({ error: "Assignment ID required" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("lead_assignments")
      .update({ teacher_remarks: String(teacher_remarks || "").trim().slice(0, 500) })
      .eq("id", assignment_id)
      .eq("teacher_id", teacher.id)
      .select("id, teacher_remarks, lead_id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (data.teacher_remarks?.startsWith("Demo Done")) {
      const { error: statusError } = await supabaseAdmin
        .from("tuition_leads")
        .update({ status: "Demo Done" })
        .eq("id", data.lead_id)
        .in("status", ["New", "Contacted", "Demo Scheduled", "Demo Ongoing"]);
      if (statusError) {
        return NextResponse.json({ error: statusError.message }, { status: 500 });
      }
    }

    return NextResponse.json({ updated: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
