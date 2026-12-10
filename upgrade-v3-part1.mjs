import fs from "fs";
import path from "path";

const files = {
  // 1. Updated Types with Subject-wise LeadAssignment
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

export interface LeadAssignment {
  id: string;
  created_at: string;
  lead_id: string;
  teacher_id: string;
  subject: string;
  demo_assigned_at: string;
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
  lead_assignments?: LeadAssignment[];
}

export interface CreateLeadPayload {
  student_name: string;
  parent_phone: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time?: string;
  city: string;
  notes?: string;
}
`,

  // 2. Admin Leads API (Fetches leads with all subject-wise assignments)
  "src/app/api/admin/leads/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function isAuthorized(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN;
  return Boolean(validPin && pinHeader && pinHeader === validPin);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("tuition_leads")
    .select("*, lead_assignments(*, teachers(id, name, phone))")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { leads: data },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, status } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ error: "Lead ID and status required" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .update({ status })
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
  if (!isAuthorized(req)) {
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
`,

  // 3. New Subject-Wise Assignment Management API (/api/admin/assignments)
  "src/app/api/admin/assignments/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function isAuthorized(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN;
  return Boolean(validPin && pinHeader && pinHeader === validPin);
}

// Add a new teacher assignment for a specific subject on a student lead
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { lead_id, teacher_id, subject, meet_link } = await req.json();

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
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, demo_outcome, meet_link, final_enrolled_at } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Assignment ID required" }, { status: 400 });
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

    // If confirmed, also mark parent lead as Enrolled
    if (demo_outcome === "Confirmed" && data?.lead_id) {
      await supabaseAdmin
        .from("tuition_leads")
        .update({ status: "Enrolled" })
        .eq("id", data.lead_id);
    }

    return NextResponse.json({ assignment: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// Remove an assignment
export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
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
`,

  // 4. Updated Teacher Portal API (Reads from lead_assignments so each tutor sees only their assigned subject & student)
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
      "id, subject, demo_assigned_at, demo_outcome, final_enrolled_at, meet_link, teacher_remarks, tuition_leads(id, student_name, student_class, board, medium, preferred_time, city, notes)"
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
      .update({ teacher_remarks: String(teacher_remarks || "").trim() })
      .eq("id", assignment_id)
      .eq("teacher_id", teacher.id)
      .select("id, teacher_remarks")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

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
  console.log("✅ V3 Part 1 Created:", filePath);
}