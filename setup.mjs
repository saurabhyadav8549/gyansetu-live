import fs from 'fs';
import path from 'path';

const files = {
  // 1. CENTRAL CONFIGURATION (Change brand name, classes, boards, subjects anytime in 1 place)
  'src/config/siteConfig.ts': `export const siteConfig = {
  brandName: "GyanSetu Live",
  tagline: "1-on-1 Online Home Tuition",
  heroTitle: "Personalized Online Home Tuition for Classes 6th to 10th",
  heroSubtitle:
    "Focused Mathematics & Science mentorship tailored to your child's learning pace, school curriculum, and board exam goals.",
  demoBadge: "2 Days Free 1-on-1 Demo Class • No Advance Payment",
  pricingCard: {
    badge: "Pocket-Friendly Plans",
    headline: "Affordable Monthly Packages Tailored to Your Needs",
    subtext:
      "Transparent, budget-friendly fee structure discussed transparently after your child's free demo session.",
  },
  classes: ["6th", "7th", "8th", "9th", "10th"] as const,
  boards: ["CBSE", "ICSE", "UP Board", "State Board", "Other"] as const,
  mediums: ["English Medium", "Hindi Medium", "Bilingual (English + Hindi)"] as const,
  subjects: ["Mathematics", "Science", "Both (Maths & Science)"] as const,
  timeSlots: [
    "Flexible Timings",
    "Morning (6:00 AM - 9:00 AM)",
    "Afternoon (3:00 PM - 5:00 PM)",
    "Evening (5:00 PM - 8:00 PM)",
    "Night (8:00 PM - 10:00 PM)",
  ] as const,
  leadStatuses: ["New", "Contacted", "Demo Scheduled", "Enrolled", "Closed"] as const,
  features: [
    {
      title: "1-on-1 Personal Attention",
      description: "Dedicated live sessions focused entirely on your child's doubts and speed.",
    },
    {
      title: "Concept Clarity & Weekly Tests",
      description: "Strong fundamentals with regular chapter-wise assessments and progress updates.",
    },
    {
      title: "Flexible Timings",
      description: "Convenient class slots scheduled smoothly around your child's daily routine.",
    },
    {
      title: "All Boards & Bilingual Support",
      description: "Complete syllabus coverage in English, Hindi, or Bilingual medium.",
    },
  ],
};
`,

  // 2. TYPESCRIPT INTERFACES (Zero build error guarantee)
  'src/types/tuition.ts': `export type LeadStatus = "New" | "Contacted" | "Demo Scheduled" | "Enrolled" | "Closed";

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
  notes?: string | null;
  status: LeadStatus;
}

export interface CreateLeadPayload {
  student_name: string;
  parent_phone: string;
  student_class: string;
  board: string;
  medium: string;
  subjects: string[];
  preferred_time: string;
  city: string;
  notes?: string;
}
`,

  // 3. SECURE SERVER-SIDE SUPABASE CLIENT (Never exposed to browser)
  'src/lib/supabaseAdmin.ts': `import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing Supabase environment variables in .env.local");
}

export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
`,

  // 4. SECURE API ROUTE: POST (Public Lead Submission with Validation & Sanitization)
  'src/app/api/leads/route.ts': `import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { CreateLeadPayload } from "@/types/tuition";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CreateLeadPayload;

    // Input Validation
    const student_name = body.student_name?.trim();
    const parent_phone = body.parent_phone?.replace(/\\D/g, "");
    const student_class = body.student_class?.trim();
    const board = body.board?.trim();
    const medium = body.medium?.trim();
    const subjects = Array.isArray(body.subjects) ? body.subjects : [];
    const preferred_time = body.preferred_time?.trim() || "Flexible Timings";
    const city = body.city?.trim();
    const notes = body.notes?.trim() || null;

    if (!student_name || !parent_phone || parent_phone.length < 10 || !student_class || !board || !medium || subjects.length === 0 || !city) {
      return NextResponse.json(
        { error: "Please fill all required fields and provide a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("tuition_leads")
      .insert([
        {
          student_name,
          parent_phone,
          student_class,
          board,
          medium,
          subjects,
          preferred_time,
          city,
          notes,
          status: "New",
        },
      ])
      .select("id")
      .single();

    if (error) {
      console.error("Supabase Insert Error:", error);
      return NextResponse.json({ error: "Failed to submit request. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data.id }, { status: 201 });
  } catch (err) {
    console.error("API POST Error:", err);
    return NextResponse.json({ error: "Invalid request payload." }, { status: 500 });
  }
}
`,

  // 5. SECURE ADMIN API ROUTE: GET, PATCH, DELETE (PIN Protected on Server)
  'src/app/api/admin/leads/route.ts': `import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { LeadStatus } from "@/types/tuition";

function verifyAdmin(req: NextRequest): boolean {
  const pinHeader = req.headers.get("x-admin-pin");
  const validPin = process.env.ADMIN_PIN || "1234";
  return pinHeader === validPin;
}

// Fetch all leads instantly (Zero-lag no-store cache)
export async function GET(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized: Invalid Admin PIN" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("tuition_leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ leads: data }, {
    status: 200,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

// Update lead status
export async function PATCH(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, status } = (await req.json()) as { id: string; status: LeadStatus };
    if (!id || !status) {
      return NextResponse.json({ error: "Missing lead ID or status" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("tuition_leads")
      .update({ status })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// Delete spam/duplicate lead
export async function DELETE(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing lead ID" }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from("tuition_leads").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
`,

  // 6. NAVBAR COMPONENT
  'src/components/Navbar.tsx': `import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg text-slate-900 tracking-tight block leading-none">
              {siteConfig.brandName}
            </span>
            <span className="text-[11px] font-medium text-indigo-600 tracking-wide">
              {siteConfig.tagline}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <a
            href="#book-demo"
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm"
          >
            Book Free Demo
          </a>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Admin</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
`,

  // 7. HERO & VALUE PROPOSITION COMPONENT
  'src/components/HeroSection.tsx': `import { CheckCircle2, Sparkles, Clock, Shield, Users } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

const featureIcons = [Users, CheckCircle2, Clock, Shield];

export default function HeroSection() {
  return (
    <section className="pt-10 pb-8 sm:pt-14 sm:pb-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Content */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs sm:text-sm font-semibold">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>{siteConfig.demoBadge}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
            {siteConfig.heroTitle}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            {siteConfig.heroSubtitle}
          </p>

          {/* Pocket-Friendly Value Highlight Card (No Specific Figures) */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-white border border-emerald-200/80 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider">
                {siteConfig.pricingCard.badge}
              </span>
              <span className="text-xs font-semibold text-emerald-800">
                • Zero Registration Charges
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {siteConfig.pricingCard.headline}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {siteConfig.pricingCard.subtext}
            </p>
          </div>

          {/* 4 Core Features Grid */}
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            {siteConfig.features.map((feat, idx) => {
              const Icon = featureIcons[idx % featureIcons.length];
              return (
                <div
                  key={feat.title}
                  className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Slot for Form will sit beside on Desktop via page.tsx */}
      </div>
    </section>
  );
}
`,

  // 8. PARENT REQUEST FORM COMPONENT
  'src/components/RequestForm.tsx': `"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send, CalendarCheck } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

export default function RequestForm() {
  const [studentName, setStudentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [studentClass, setStudentClass] = useState<string>("8th");
  const [board, setBoard] = useState<string>("CBSE");
  const [medium, setMedium] = useState<string>("English Medium");
  const [selectedSubject, setSelectedSubject] = useState<string>("Both (Maths & Science)");
  const [preferredTime, setPreferredTime] = useState<string>("Flexible Timings");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const subjectsArray =
        selectedSubject === "Both (Maths & Science)"
          ? ["Mathematics", "Science"]
          : [selectedSubject];

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: studentName,
          parent_phone: parentPhone,
          student_class: studentClass,
          board,
          medium,
          subjects: subjectsArray,
          preferred_time: preferredTime,
          city,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit request");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900">
          Demo Request Received!
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Thank you! We have received the tuition request for{" "}
          <span className="font-semibold text-slate-900">{studentName}</span> (Class{" "}
          {studentClass}, {board}). Our academic coordinator will call or WhatsApp
          you shortly at <span className="font-semibold text-slate-900">{parentPhone}</span> to
          schedule your 2-day free demo class.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setStudentName("");
            setParentPhone("");
            setCity("");
            setNotes("");
          }}
          className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition"
        >
          Submit Another Request
        </button>
      </div>
    );
  }

  return (
    <div
      id="book-demo"
      className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 p-5 sm:p-7"
    >
      <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100">
        <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
          <CalendarCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Book Your Free Demo Class
          </h2>
          <p className="text-xs text-slate-500">
            Takes 30 seconds • We will contact you with tailored details
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Student Name */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Student&apos;s Full Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g., Aarav Sharma"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        {/* Parent Phone */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Parent&apos;s WhatsApp / Mobile Number *
          </label>
          <input
            type="tel"
            required
            maxLength={10}
            pattern="[0-9]{10}"
            placeholder="10-digit mobile number"
            value={parentPhone}
            onChange={(e) => setParentPhone(e.target.value.replace(/\\D/g, ""))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        {/* Class Selection Pills */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Select Class *
          </label>
          <div className="grid grid-cols-5 gap-2">
            {siteConfig.classes.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setStudentClass(cls)}
                className={\`py-2 rounded-xl text-xs sm:text-sm font-semibold border transition \${
                  studentClass === cls
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }\`}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>

        {/* Board & Medium Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Education Board *
            </label>
            <select
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {siteConfig.boards.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Teaching Medium *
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
        </div>

        {/* Subject Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Subject Required *
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {siteConfig.subjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubject(sub)}
                className={\`py-2 px-2.5 rounded-xl text-xs font-semibold border transition text-center \${
                  selectedSubject === sub
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }\`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* City & Preferred Timing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              City / Location *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Varanasi, Delhi, Lucknow"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Timing
            </label>
            <select
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {siteConfig.timeSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Specific Requirements */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Specific Learning Goal (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="e.g., Need help with Maths basics, Board exam preparation..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-sm sm:text-base shadow-md shadow-indigo-200 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Submitting Request...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Request Free 1-on-1 Demo Class</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
`,

  // 9. MAIN LANDING PAGE
  'src/app/page.tsx': `import Navbar from "@/components/Navbar";
import RequestForm from "@/components/RequestForm";
import { CheckCircle2, Sparkles, Clock, Shield, Users } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

const featureIcons = [Users, CheckCircle2, Clock, Shield];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Value Proposition & Trust */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs sm:text-sm font-semibold">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{siteConfig.demoBadge}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              {siteConfig.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              {siteConfig.heroSubtitle}
            </p>

            {/* Pocket-Friendly Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white border border-emerald-200 shadow-xs">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider">
                  {siteConfig.pricingCard.badge}
                </span>
                <span className="text-xs font-semibold text-emerald-800">
                  • Zero Registration Fee
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {siteConfig.pricingCard.headline}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {siteConfig.pricingCard.subtext}
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              {siteConfig.features.map((feat, idx) => {
                const Icon = featureIcons[idx % featureIcons.length];
                return (
                  <div
                    key={feat.title}
                    className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-xs flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 text-sm">
                        {feat.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {feat.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Lead Request Form */}
          <div className="lg:col-span-5">
            <RequestForm />
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved. • Online Home Tuition for Classes 6th–10th.
      </footer>
    </div>
  );
}
`,

  // 10. ADMIN DASHBOARD PAGE (Instant fetch, optimistic updates, WhatsApp click-to-chat)
  'src/app/admin/page.tsx': `"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Lock,
  RefreshCw,
  MessageCircle,
  Trash2,
  ArrowLeft,
  Search,
  LogOut,
  Users,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { TuitionLead, LeadStatus } from "@/types/tuition";
import { siteConfig } from "@/config/siteConfig";

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authenticatedPin, setAuthenticatedPin] = useState<string | null>(null);
  const [authError, setAuthError] = useState("");
  const [leads, setLeads] = useState<TuitionLead[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const fetchLeads = useCallback(async (adminPin: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/leads", {
        headers: { "x-admin-pin": adminPin },
        cache: "no-store",
      });

      if (res.status === 401) {
        setAuthError("Invalid Admin PIN. Please try again.");
        setAuthenticatedPin(null);
        sessionStorage.removeItem("gyansetu_admin_pin");
        return;
      }

      const data = await res.json();
      if (res.ok) {
        setLeads(data.leads || []);
        setAuthenticatedPin(adminPin);
        sessionStorage.setItem("gyansetu_admin_pin", adminPin);
        setAuthError("");
      }
    } catch {
      setAuthError("Network error while fetching leads.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedPin = sessionStorage.getItem("gyansetu_admin_pin");
    if (savedPin) {
      fetchLeads(savedPin);
    }
  }, [fetchLeads]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    fetchLeads(pin.trim());
  };

  // Optimistic status update for zero-lag UI feel
  const handleStatusChange = async (id: string, newStatus: LeadStatus) => {
    if (!authenticatedPin) return;
    const previousLeads = [...leads];
    setLeads((prev) =>
      prev.map((lead) => (lead.id === id ? { ...lead, status: newStatus } : lead))
    );

    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": authenticatedPin,
      },
      body: JSON.stringify({ id, status: newStatus }),
    });

    if (!res.ok) {
      setLeads(previousLeads);
      alert("Failed to update status.");
    }
  };

  const handleDelete = async (id: string, studentName: string) => {
    if (!authenticatedPin) return;
    if (!confirm(\`Delete tuition request for \${studentName}?\`)) return;

    const previousLeads = [...leads];
    setLeads((prev) => prev.filter((lead) => lead.id !== id));

    const res = await fetch(\`/api/admin/leads?id=\${id}\`, {
      method: "DELETE",
      headers: { "x-admin-pin": authenticatedPin },
    });

    if (!res.ok) {
      setLeads(previousLeads);
      alert("Failed to delete record.");
    }
  };

  const openWhatsApp = (lead: TuitionLead) => {
    const message = \`Hello! Thank you for requesting a Free 1-on-1 Online Demo Class at \${siteConfig.brandName} for \${lead.student_name} (Class \${lead.student_class}, \${lead.board} - \${lead.subjects.join(" & ")}). When would be a convenient time for a quick call to schedule the demo?\`;
    const url = \`https://wa.me/91\${lead.parent_phone}?text=\${encodeURIComponent(message)}\`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Login Screen
  if (!authenticatedPin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="text-xs text-slate-500">
              Enter your security PIN to access student tuition leads
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 text-center font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              required
              placeholder="Enter Admin PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-lg tracking-widest font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer"
            >
              {loading ? "Verifying..." : "Unlock Dashboard"}
            </button>
          </form>

          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Filtered Leads
  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === "All" || lead.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      lead.student_name.toLowerCase().includes(q) ||
      lead.parent_phone.includes(q) ||
      lead.city.toLowerCase().includes(q) ||
      lead.student_class.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const newCount = leads.filter((l) => l.status === "New").length;
  const enrolledCount = leads.filter((l) => l.status === "Enrolled").length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              title="Back to Home"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900 text-base sm:text-lg">
                {siteConfig.brandName} — Lead Manager
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchLeads(authenticatedPin)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
            >
              <RefreshCw className={\`w-3.5 h-3.5 \${loading ? "animate-spin" : ""}\`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("gyansetu_admin_pin");
                setAuthenticatedPin(null);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 sm:gap-5">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Total Requests</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>New Leads</span>
            </div>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{newCount}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Enrolled Students</span>
            </div>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">{enrolledCount}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, phone, city, or class..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Statuses</option>
            {siteConfig.leadStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Leads List */}
        {filteredLeads.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            No tuition requests found matching your filter.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLeads.map((lead) => (
              <div
                key={lead.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        {lead.student_name}
                      </h3>
                      <p className="text-xs font-medium text-indigo-600">
                        Class {lead.student_class} • {lead.board} • {lead.medium}
                      </p>
                    </div>
                    <span
                      className={\`px-2.5 py-1 rounded-full text-[11px] font-bold \${
                        lead.status === "New"
                          ? "bg-amber-100 text-amber-800"
                          : lead.status === "Enrolled"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-700"
                      }\`}
                    >
                      {lead.status}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                    <p>
                      <span className="font-semibold text-slate-800">Subjects:</span>{" "}
                      {lead.subjects.join(", ")}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800">Phone:</span>{" "}
                      +91 {lead.parent_phone}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800">City:</span>{" "}
                      {lead.city}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800">Timing:</span>{" "}
                      {lead.preferred_time}
                    </p>
                    {lead.notes && (
                      <p className="bg-slate-50 p-2 rounded-lg text-slate-700 italic">
                        &ldquo;{lead.notes}&rdquo;
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 pt-1">
                      Submitted: {new Date(lead.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => openWhatsApp(lead)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </button>

                  <select
                    value={lead.status}
                    onChange={(e) =>
                      handleStatusChange(lead.id, e.target.value as LeadStatus)
                    }
                    className="py-2 px-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 focus:outline-none"
                  >
                    {siteConfig.leadStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => handleDelete(lead.id, lead.student_name)}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    title="Delete Lead"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
`,
};

for (const [filePath, content] of Object.entries(files)) {
  const fullPath = path.join(process.cwd(), filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  console.log('✅ Created:', filePath);
}

console.log('\\n🎉 All files and folders generated successfully!');