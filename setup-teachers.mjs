import fs from "fs";
import path from "path";

const files = {
  // 1. Updated Types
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

  // 2. Public Teacher Application API
  "src/app/api/teachers/apply/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      phone,
      qualification,
      experience,
      subjects,
      classes,
      medium,
      city,
    } = body;

    if (!name || !phone || !qualification || !experience || !city) {
      return NextResponse.json(
        { error: "Please fill all required fields." },
        { status: 400 }
      );
    }

    const cleanPhone = String(phone).replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(subjects) ||
      subjects.length === 0 ||
      !Array.isArray(classes) ||
      classes.length === 0
    ) {
      return NextResponse.json(
        { error: "Please select at least one class and subject." },
        { status: 400 }
      );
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
        return NextResponse.json(
          { error: "An application with this mobile number already exists." },
          { status: 409 }
        );
      }
      console.error("Supabase teacher insert error:", error);
      return NextResponse.json(
        { error: "Failed to submit application. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "Application submitted successfully!", id: data.id },
      { status: 201 }
    );
  } catch (err) {
    console.error("Teacher apply POST error:", err);
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
`,

  // 3. Admin Teachers Management API
  "src/app/api/admin/teachers/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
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
    .from("teachers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { teachers: data },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, status, pin, admin_notes } = body;

    if (!id) {
      return NextResponse.json({ error: "Teacher ID required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (status) updates.status = status;
    if (pin !== undefined) updates.pin = String(pin).trim() || null;
    if (admin_notes !== undefined) updates.admin_notes = admin_notes;

    const { data, error } = await supabaseAdmin
      .from("teachers")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ teacher: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Teacher ID required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("teachers").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
`,

  // 4. Updated Admin Leads API
  "src/app/api/admin/leads/route.ts": String.raw`import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function isAuthorized(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN;
  return Boolean(validPin && pinHeader && pinHeader === validPin);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized: Invalid Admin PIN" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("tuition_leads")
    .select("*, teachers(id, name, phone)")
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
    const body = await req.json();
    const {
      id,
      status,
      assigned_teacher_id,
      demo_outcome,
      meet_link,
      demo_assigned_at,
      final_enrolled_at,
    } = body;

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400 });
    }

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

    if (meet_link !== undefined) {
      updates.meet_link = String(meet_link).trim() || null;
    }

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .update(updates)
      .eq("id", id)
      .select("*, teachers(id, name, phone)")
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

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Lead ID is required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("tuition_leads").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
`,

  // 5. Teacher Portal API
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
    return NextResponse.json(
      { error: "Invalid mobile number or PIN." },
      { status: 401 }
    );
  }

  if (teacher.status === "Blocked") {
    return NextResponse.json(
      { error: "Your account has been suspended by Admin. Please contact support." },
      { status: 403 }
    );
  }

  if (teacher.status !== "Active") {
    return NextResponse.json(
      { error: "Your tutor application is still pending approval." },
      { status: 403 }
    );
  }

  const { data: students, error } = await supabaseAdmin
    .from("tuition_leads")
    .select(
      "id, student_name, student_class, board, medium, subjects, preferred_time, city, notes, demo_assigned_at, demo_outcome, final_enrolled_at, meet_link, teacher_remarks"
    )
    .eq("assigned_teacher_id", teacher.id)
    .order("demo_assigned_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { teacher, students },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(req: NextRequest) {
  const teacher = await authenticateTeacher(req);
  if (!teacher || teacher.status !== "Active") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { lead_id, teacher_remarks } = body;

    if (!lead_id) {
      return NextResponse.json({ error: "Student ID required" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .update({ teacher_remarks: String(teacher_remarks || "").trim() })
      .eq("id", lead_id)
      .eq("assigned_teacher_id", teacher.id)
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

  // 6. Updated Navbar
  "src/components/Navbar.tsx": String.raw`import Link from "next/link";
import { GraduationCap, ShieldCheck, UserPlus, BookUser } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 text-lg tracking-tight block leading-none">
              {siteConfig.brandName}
            </span>
            <span className="text-[11px] font-medium text-indigo-600 tracking-wide">
              {siteConfig.tagline}
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/join-teacher"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Join as Tutor</span>
          </Link>

          <Link
            href="/teacher"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition"
          >
            <BookUser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tutor Login</span>
          </Link>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
`,

  // 7. Public Teacher Application Page (/join-teacher)
  "src/app/join-teacher/page.tsx": String.raw`"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { siteConfig } from "@/config/siteConfig";
import { CheckCircle2, Loader2, Send, GraduationCap, ArrowLeft } from "lucide-react";

const classGroups = [
  "Classes 1st–5th (Primary)",
  "Classes 6th–8th (Middle)",
  "Classes 9th–10th (High School)",
];

const subjectChoices = [
  "All Subjects (Classes 1st–5th)",
  "Mathematics",
  "Science",
];

export default function JoinTeacherPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [qualification, setQualification] = useState("");
  const [experience, setExperience] = useState("");
  const [selectedClasses, setSelectedClasses] = useState<string[]>(["Classes 6th–8th (Middle)"]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(["Mathematics"]);
  const [medium, setMedium] = useState<string>("Bilingual (English + Hindi)");
  const [city, setCity] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedClasses.length === 0 || selectedSubjects.length === 0) {
      setError("Please select at least one class group and one subject.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/teachers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          qualification,
          experience,
          classes: selectedClasses,
          subjects: selectedSubjects,
          medium,
          city,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");

      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          {submitted ? (
            <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                Tutor Application Received!
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                Thank you, <span className="font-semibold text-slate-900">{name}</span>. Our academic team will review your profile and contact you on WhatsApp (<span className="font-semibold text-slate-900">{phone}</span>) to activate your Tutor Login PIN.
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
              >
                Return to Homepage
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8">
              <div className="flex items-center gap-3 pb-5 mb-6 border-b border-slate-100">
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Apply as an Online Home Tutor
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Teach 1-on-1 live classes from home for Classes 1st to 10th
                  </p>
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Rahul Verma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      pattern="[0-9]{10}"
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Highest Qualification *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., B.Tech, B.Sc Maths, M.Sc, B.Ed"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teaching Experience *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Fresher, 1 Year, 3+ Years"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Classes You Can Teach * (Select all that apply)
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {classGroups.map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => toggleItem(selectedClasses, setSelectedClasses, grp)}
                        className={[
                          "py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer",
                          selectedClasses.includes(grp)
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                        ].join(" ")}
                      >
                        {grp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Subjects You Can Teach * (Select all that apply)
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {subjectChoices.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleItem(selectedSubjects, setSelectedSubjects, sub)}
                        className={[
                          "py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer",
                          selectedSubjects.includes(sub)
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                        ].join(" ")}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Preferred Teaching Medium *
                    </label>
                    <select
                      value={medium}
                      onChange={(e) => setMedium(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {siteConfig.mediums.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Current City *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Varanasi, Prayagraj, Lucknow"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-sm sm:text-base shadow-md shadow-indigo-200 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Tutor Application</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
`,

  // 8. Teacher Panel (/teacher)
  "src/app/teacher/page.tsx": String.raw`"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  BookUser,
  LogOut,
  RefreshCw,
  Video,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  Save,
  ArrowLeft,
} from "lucide-react";

interface AssignedStudent {
  id: string;
  student_name: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time: string;
  city: string;
  notes: string | null;
  demo_assigned_at: string | null;
  demo_outcome: "Pending Demo" | "Confirmed" | "Not Confirmed";
  final_enrolled_at: string | null;
  meet_link: string | null;
  teacher_remarks: string | null;
}

interface TeacherProfile {
  id: string;
  name: string;
  phone: string;
  qualification: string;
  subjects: string[];
  classes: string[];
}

export default function TeacherPortalPage() {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [students, setStudents] = useState<AssignedStudent[]>([]);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPortal = useCallback(async (tPhone: string, tPin: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/teacher/portal", {
        headers: {
          "x-teacher-phone": tPhone,
          "x-teacher-pin": tPin,
        },
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthenticated(false);
        sessionStorage.removeItem("gyansetu_teacher_phone");
        sessionStorage.removeItem("gyansetu_teacher_pin");
        setError(data.error || "Login failed");
        return;
      }

      setTeacher(data.teacher);
      const list: AssignedStudent[] = data.students || [];
      setStudents(list);
      const initialRemarks: Record<string, string> = {};
      list.forEach((s) => {
        initialRemarks[s.id] = s.teacher_remarks || "";
      });
      setRemarksMap(initialRemarks);
      setAuthenticated(true);
      sessionStorage.setItem("gyansetu_teacher_phone", tPhone);
      sessionStorage.setItem("gyansetu_teacher_pin", tPin);
    } catch {
      setError("Network error while connecting to server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedPhone = sessionStorage.getItem("gyansetu_teacher_phone");
    const savedPin = sessionStorage.getItem("gyansetu_teacher_pin");
    if (savedPhone && savedPin) {
      setPhone(savedPhone);
      setPin(savedPin);
      fetchPortal(savedPhone, savedPin);
    }
  }, [fetchPortal]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPortal(phone, pin);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("gyansetu_teacher_phone");
    sessionStorage.removeItem("gyansetu_teacher_pin");
    setAuthenticated(false);
    setTeacher(null);
    setStudents([]);
    setPin("");
  };

  const handleSaveRemarks = async (leadId: string) => {
    setSavingId(leadId);
    try {
      const res = await fetch("/api/teacher/portal", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-teacher-phone": phone,
          "x-teacher-pin": pin,
        },
        body: JSON.stringify({
          lead_id: leadId,
          teacher_remarks: remarksMap[leadId] || "",
        }),
      });
      if (res.ok) {
        alert("Class / Demo feedback saved!");
      }
    } finally {
      setSavingId(null);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto">
              <BookUser className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Tutor Portal Login</h1>
            <p className="text-xs text-slate-500">
              Enter your registered mobile number & PIN provided by Admin
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registered Mobile Number
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tutor PIN
              </label>
              <input
                type="password"
                required
                placeholder="Enter your PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer"
            >
              {loading ? "Verifying..." : "Login to Tutor Dashboard"}
            </button>
          </form>

          <div className="text-center pt-1">
            <Link href="/" className="text-xs text-slate-500 hover:text-indigo-600 inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-slate-900 text-base sm:text-lg">
              Welcome, {teacher?.name}
            </h1>
            <p className="text-xs text-slate-500">
              {teacher?.qualification} • Assigned Students: {students.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchPortal(phone, pin)}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={"w-4 h-4 " + (loading ? "animate-spin" : "")} />
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        {students.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No students assigned to you yet. Admin will assign demo classes shortly.
          </div>
        ) : (
          students.map((st) => (
            <div
              key={st.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900 text-lg">
                      {st.student_name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold">
                      Class {st.student_class} • {st.board}
                    </span>

                    {st.demo_outcome === "Confirmed" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed Regular Class
                      </span>
                    )}
                    {st.demo_outcome === "Pending Demo" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                        <Clock className="w-3.5 h-3.5" /> Demo Scheduled
                      </span>
                    )}
                    {st.demo_outcome === "Not Confirmed" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                        <XCircle className="w-3.5 h-3.5" /> Demo Not Confirmed
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-1">
                    <strong>Subjects:</strong> {st.subjects.join(", ")} •{" "}
                    <strong>Medium:</strong> {st.medium} •{" "}
                    <strong>Preferred Time:</strong> {st.preferred_time}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      Demo Assigned: <strong className="text-slate-800">{formatDate(st.demo_assigned_at)}</strong>
                    </span>
                    {st.final_enrolled_at && (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Final Class Started: <strong className="text-emerald-800">{formatDate(st.final_enrolled_at)}</strong>
                      </span>
                    )}
                  </div>
                </div>

                {st.meet_link && (
                  <a
                    href={st.meet_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shrink-0"
                  >
                    <Video className="w-4 h-4" />
                    <span>Join Live Class</span>
                  </a>
                )}
              </div>

              {st.notes && (
                <p className="text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-slate-700">
                  <strong>Student Goal:</strong> {st.notes}
                </p>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Write demo feedback or today's topic covered for Admin..."
                  value={remarksMap[st.id] || ""}
                  onChange={(e) =>
                    setRemarksMap({ ...remarksMap, [st.id]: e.target.value })
                  }
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  disabled={savingId === st.id}
                  onClick={() => handleSaveRemarks(st.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingId === st.id ? "Saving..." : "Save Feedback"}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
`,

  // 9. Full Upgraded Admin Dashboard (/admin)
  "src/app/admin/page.tsx": String.raw`"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TuitionLead, LeadStatus, Teacher, DemoOutcome } from "@/types/tuition";
import { siteConfig } from "@/config/siteConfig";
import {
  Lock,
  LogOut,
  RefreshCw,
  MessageCircle,
  Trash2,
  Search,
  Users,
  CheckCircle2,
  GraduationCap,
  Calendar,
  Ban,
  ShieldCheck,
  KeyRound,
} from "lucide-react";

const statusColors: Record<LeadStatus, string> = {
  New: "bg-blue-100 text-blue-800 border-blue-200",
  Contacted: "bg-amber-100 text-amber-800 border-amber-200",
  "Demo Scheduled": "bg-purple-100 text-purple-800 border-purple-200",
  Enrolled: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<"students" | "teachers">("students");

  const [leads, setLeads] = useState<TuitionLead[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [meetInputs, setMeetInputs] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const fetchAllData = useCallback(async (adminPin: string) => {
    setLoading(true);
    setError(null);
    try {
      const [leadsRes, teachersRes] = await Promise.all([
        fetch("/api/admin/leads", {
          headers: { "x-admin-pin": adminPin },
          cache: "no-store",
        }),
        fetch("/api/admin/teachers", {
          headers: { "x-admin-pin": adminPin },
          cache: "no-store",
        }),
      ]);

      if (leadsRes.status === 401 || teachersRes.status === 401) {
        setAuthenticated(false);
        sessionStorage.removeItem("gyansetu_admin_pin");
        setError("Incorrect Admin PIN. Please try again.");
        return;
      }

      const leadsData = await leadsRes.json();
      const teachersData = await teachersRes.json();

      const fetchedLeads: TuitionLead[] = leadsData.leads || [];
      const fetchedTeachers: Teacher[] = teachersData.teachers || [];

      setLeads(fetchedLeads);
      setTeachers(fetchedTeachers);

      const pMap: Record<string, string> = {};
      fetchedTeachers.forEach((t) => {
        pMap[t.id] = t.pin || "";
      });
      setPinInputs(pMap);

      const mMap: Record<string, string> = {};
      fetchedLeads.forEach((l) => {
        mMap[l.id] = l.meet_link || "";
      });
      setMeetInputs(mMap);

      setAuthenticated(true);
      sessionStorage.setItem("gyansetu_admin_pin", adminPin);
    } catch {
      setError("Failed to connect to server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedPin = sessionStorage.getItem("gyansetu_admin_pin");
    if (savedPin) {
      setPin(savedPin);
      fetchAllData(savedPin);
    }
  }, [fetchAllData]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    fetchAllData(pin.trim());
  };

  const handleLogout = () => {
    sessionStorage.removeItem("gyansetu_admin_pin");
    setAuthenticated(false);
    setPin("");
    setLeads([]);
    setTeachers([]);
  };

  const updateLead = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const { lead } = await res.json();
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? lead : item)));
    } else {
      alert("Failed to update student record");
    }
  };

  const handleDeleteLead = async (id: string, name: string) => {
    if (!confirm('Delete student request for "' + name + '"?')) return;
    setLeads((prev) => prev.filter((l) => l.id !== id));
    await fetch("/api/admin/leads?id=" + id, {
      method: "DELETE",
      headers: { "x-admin-pin": pin },
    });
  };

  const updateTeacher = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/teachers", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const { teacher } = await res.json();
      setTeachers((prev) => prev.map((t) => (t.id === teacher.id ? teacher : t)));
    } else {
      alert("Failed to update teacher");
    }
  };

  const handleDeleteTeacher = async (id: string, name: string) => {
    if (!confirm('Permanently delete teacher "' + name + '"?')) return;
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    await fetch("/api/admin/teachers?id=" + id, {
      method: "DELETE",
      headers: { "x-admin-pin": pin },
    });
  };

  const buildWhatsAppLink = (lead: TuitionLead) => {
    const msg =
      "Hello! Greetings from *" +
      siteConfig.brandName +
      "* 👋\n\nWe received your online home tuition request for *" +
      lead.student_name +
      "* (Class " +
      lead.student_class +
      ", " +
      lead.board +
      " - " +
      lead.subjects.join(", ") +
      ").\n\nWhen would be a good time to schedule your *2-Day Free 1-on-1 Demo Class*?";
    return "https://wa.me/91" + lead.parent_phone + "?text=" + encodeURIComponent(msg);
  };

  const buildTeacherWhatsAppLink = (t: Teacher) => {
    const activePin = pinInputs[t.id] || t.pin || "";
    const msg =
      "Hello " +
      t.name +
      ", your tutor profile on " +
      siteConfig.brandName +
      " is now Active!\n\nLogin Link: https://gyansetu-live.vercel.app/teacher\nMobile: " +
      t.phone +
      "\nPIN: " +
      activePin;
    return "https://wa.me/91" + t.phone + "?text=" + encodeURIComponent(msg);
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });