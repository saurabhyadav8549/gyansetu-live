import fs from "fs";
import path from "path";

const files = {
  "src/types/tuition.ts": String.raw`export type LeadStatus =
  | "New"
  | "Contacted"
  | "Demo Scheduled"
  | "Enrolled"
  | "Closed";

export type DemoOutcome = "Pending Demo" | "Confirmed" | "Not Confirmed";
export type TeacherStatus = "Pending" | "Active" | "Blocked";

export interface Teacher {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  pin: string | null;
  qualification: string;
  experience: string;
  subjects: string[];
  classes: string[];
  medium: string;
  city: string;
  status: TeacherStatus;
  admin_notes: string | null;
}

export interface TuitionLead {
  id: string;
  created_at: string;
  student_name: string;
  parent_phone: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time: string;
  city: string;
  notes: string | null;
  status: LeadStatus;
  assigned_teacher_id: string | null;
  demo_assigned_at: string | null;
  demo_outcome: DemoOutcome;
  final_enrolled_at: string | null;
  meet_link: string | null;
  teacher_remarks: string | null;
  teachers?: {
    id: string;
    name: string;
    phone: string;
  } | null;
}
`,

  "src/app/api/teachers/apply/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, phone, qualification, experience, subjects, classes, medium, city } = body;

    if (!name || !phone || !qualification || !experience || !city) {
      return NextResponse.json({ error: "Please fill all required fields." }, { status: 400 });
    }

    const cleanPhone = String(phone).replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      return NextResponse.json({ error: "Please enter a valid 10-digit mobile number." }, { status: 400 });
    }

    if (!Array.isArray(subjects) || subjects.length === 0 || !Array.isArray(classes) || classes.length === 0) {
      return NextResponse.json({ error: "Please select at least one class and subject." }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("teachers")
      .insert([
        {
          name: String(name).trim(),
          phone: cleanPhone,
          qualification: String(qualification).trim(),
          experience: String(experience).trim(),
          subjects,
          classes,
          medium: String(medium || "Bilingual (English + Hindi)").trim(),
          city: String(city).trim(),
          status: "Pending",
        },
      ])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "Application with this mobile number already exists." }, { status: 409 });
      }
      return NextResponse.json({ error: "Failed to submit application." }, { status: 500 });
    }

    return NextResponse.json({ message: "Application submitted!", id: data.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
`,

  "src/app/api/admin/teachers/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function isAuthorized(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN;
  return Boolean(validPin && pinHeader && pinHeader === validPin);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data, error } = await supabaseAdmin.from("teachers").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ teachers: data }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const { id, status, pin, admin_notes } = body;
    if (!id) return NextResponse.json({ error: "Teacher ID required" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (status) updates.status = status;
    if (pin !== undefined) updates.pin = String(pin).trim() || null;
    if (admin_notes !== undefined) updates.admin_notes = admin_notes;

    const { data, error } = await supabaseAdmin.from("teachers").update(updates).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ teacher: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Teacher ID required" }, { status: 400 });
  const { error } = await supabaseAdmin.from("teachers").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
`,

  "src/app/api/admin/leads/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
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
`,

  "src/app/api/teacher/portal/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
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
`,
};

for (const [filePath, content] of Object.entries(files)) {
  const fullPath = path.join(process.cwd(), filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
  console.log("✅ Part 1 Created:", filePath);
}