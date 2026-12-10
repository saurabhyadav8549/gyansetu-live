import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

async function authenticateTeacher(req: NextRequest) {
  const phone = req.headers.get("x-teacher-phone")?.replace(/\D/g, "");
  const pin = req.headers.get("x-teacher-pin")?.trim();
  if (!phone || !pin) return null;

  const { data: teacher, error } = await supabaseAdmin
    .from("teachers")
    .select("id, name, phone, qualification, subjects, classes, status")
    .eq("phone", phone)
    .eq("pin", pin)
    .single();

  if (error || !teacher) return null;
  return teacher;
}

export async function GET(req: NextRequest) {
  const teacher = await authenticateTeacher(req);
  if (!teacher) return NextResponse.json({ error: "Invalid mobile number or PIN." }, { status: 401 });
  if (teacher.status === "Blocked") return NextResponse.json({ error: "Account suspended by Admin." }, { status: 403 });
  if (teacher.status !== "Active") return NextResponse.json({ error: "Application pending approval." }, { status: 403 });

  const { data: students, error } = await supabaseAdmin
    .from("tuition_leads")
    .select("id, student_name, student_class, board, medium, subjects, preferred_time, city, notes, demo_assigned_at, demo_outcome, final_enrolled_at, meet_link, teacher_remarks")
    .eq("assigned_teacher_id", teacher.id)
    .order("demo_assigned_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ teacher, students }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function PATCH(req: NextRequest) {
  const teacher = await authenticateTeacher(req);
  if (!teacher || teacher.status !== "Active") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { lead_id, teacher_remarks } = await req.json();
    if (!lead_id) return NextResponse.json({ error: "Student ID required" }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .update({ teacher_remarks: String(teacher_remarks || "").trim() })
      .eq("id", lead_id)
      .eq("assigned_teacher_id", teacher.id)
      .select("id, teacher_remarks")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ updated: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
