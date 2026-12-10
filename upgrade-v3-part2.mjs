import fs from "fs";
import path from "path";

const files = {
  // 1. Updated Teacher Portal (/teacher) - Shows exact assigned subject per student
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

interface AssignmentItem {
  id: string;
  subject: string;
  demo_assigned_at: string;
  demo_outcome: "Pending Demo" | "Confirmed" | "Not Confirmed";
  final_enrolled_at: string | null;
  meet_link: string | null;
  teacher_remarks: string | null;
  tuition_leads: {
    id: string;
    student_name: string;
    student_class: string;
    board: string;
    medium: string;
    preferred_time: string;
    city: string;
    notes: string | null;
  } | null;
}

interface TeacherProfile {
  id: string;
  name: string;
  phone: string;
  qualification: string;
}

export default function TeacherPortalPage() {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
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
      const list: AssignmentItem[] = data.assignments || [];
      setAssignments(list);
      const initialRemarks: Record<string, string> = {};
      list.forEach((a) => {
        initialRemarks[a.id] = a.teacher_remarks || "";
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
    setAssignments([]);
    setPin("");
  };

  const handleSaveRemarks = async (assignmentId: string) => {
    setSavingId(assignmentId);
    try {
      const res = await fetch("/api/teacher/portal", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-teacher-phone": phone,
          "x-teacher-pin": pin,
        },
        body: JSON.stringify({
          assignment_id: assignmentId,
          teacher_remarks: remarksMap[assignmentId] || "",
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
              {teacher?.qualification} • Assigned Classes: {assignments.length}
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
        {assignments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No students assigned to you yet. Admin will assign demo classes shortly.
          </div>
        ) : (
          assignments.map((item) => {
            const st = item.tuition_leads;
            if (!st) return null;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-slate-900 text-lg">
                        {st.student_name}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-600 text-white text-xs font-bold">
                        Subject: {item.subject}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold">
                        Class {st.student_class} • {st.board}
                      </span>

                      {item.demo_outcome === "Confirmed" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed Regular Class
                        </span>
                      )}
                      {item.demo_outcome === "Pending Demo" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" /> Demo Scheduled
                        </span>
                      )}
                      {item.demo_outcome === "Not Confirmed" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5" /> Demo Not Confirmed
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 mt-1">
                      <strong>Medium:</strong> {st.medium} •{" "}
                      <strong>Preferred Time:</strong> {st.preferred_time}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                        Demo Assigned: <strong className="text-slate-800">{formatDate(item.demo_assigned_at)}</strong>
                      </span>
                      {item.final_enrolled_at && (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Final Class Started: <strong className="text-emerald-800">{formatDate(item.final_enrolled_at)}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {item.meet_link && (
                    <a
                      href={item.meet_link}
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
                    value={remarksMap[item.id] || ""}
                    onChange={(e) =>
                      setRemarksMap({ ...remarksMap, [item.id]: e.target.value })
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={savingId === item.id}
                    onClick={() => handleSaveRemarks(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingId === item.id ? "Saving..." : "Save Feedback"}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
`,

  // 2. Upgraded Admin Dashboard (/admin):
  // - Multi-teacher subject-wise assignment per student
  // - Separate sub-tabs for "Existing Tutors" vs "New Tutor Requests"
  // - Shows exact assigned students inside each Existing Tutor's card
  "src/app/admin/page.tsx": String.raw`"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TuitionLead, LeadStatus, Teacher, DemoOutcome, LeadAssignment } from "@/types/tuition";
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
  PlusCircle,
  UserCheck,
  Clock,
} from "lucide-react";

const statusColors: Record<LeadStatus, string> = {
  New: "bg-blue-100 text-blue-800 border-blue-200",
  Contacted: "bg-amber-100 text-amber-800 border-amber-200",
  "Demo Scheduled": "bg-purple-100 text-purple-800 border-purple-200",
  Enrolled: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Closed: "bg-slate-100 text-slate-600 border-slate-200",
};

const subjectOptions = [
  "Mathematics",
  "Science",
  "All Subjects (Classes 1st–5th)",
  "English",
  "Social Science",
];

export default function AdminDashboard() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  // Main Tabs: Students vs Tutors
  const [activeTab, setActiveTab] = useState<"students" | "teachers">("students");
  // Sub-tabs inside Tutors: Existing Tutors vs New Applications
  const [tutorSubTab, setTutorSubTab] = useState<"existing" | "pending">("existing");

  const [leads, setLeads] = useState<TuitionLead[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [meetInputs, setMeetInputs] = useState<Record<string, string>>({});

  // New Assignment Form State per Lead
  const [newAssignTeacher, setNewAssignTeacher] = useState<Record<string, string>>({});
  const [newAssignSubject, setNewAssignSubject] = useState<Record<string, string>>({});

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
      const defaultSubMap: Record<string, string> = {};
      fetchedLeads.forEach((l) => {
        defaultSubMap[l.id] = l.subjects?.[0] || "Mathematics";
        (l.lead_assignments || []).forEach((a) => {
          mMap[a.id] = a.meet_link || "";
        });
      });
      setMeetInputs(mMap);
      setNewAssignSubject((prev) => ({ ...defaultSubMap, ...prev }));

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

  const updateLeadStatus = async (id: string, status: string) => {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const { lead } = await res.json();
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? lead : item)));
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

  // Add Subject-Wise Teacher Assignment
  const handleAddAssignment = async (leadId: string) => {
    const teacherId = newAssignTeacher[leadId];
    const subject = newAssignSubject[leadId] || "Mathematics";

    if (!teacherId) {
      alert("Please select a tutor first.");
      return;
    }

    const res = await fetch("/api/admin/assignments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify({
        lead_id: leadId,
        teacher_id: teacherId,
        subject,
      }),
    });

    if (res.ok) {
      setNewAssignTeacher((prev) => ({ ...prev, [leadId]: "" }));
      fetchAllData(pin);
    } else {
      const err = await res.json();
      alert(err.error || "Failed to assign tutor");
    }
  };

  // Update Assignment (Demo Outcome / Meet Link)
  const handleUpdateAssignment = async (
    assignmentId: string,
    payload: Record<string, unknown>
  ) => {
    const res = await fetch("/api/admin/assignments", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-pin": pin,
      },
      body: JSON.stringify({ id: assignmentId, ...payload }),
    });

    if (res.ok) {
      fetchAllData(pin);
    } else {
      alert("Failed to update demo/class details");
    }
  };

  // Remove a Subject Teacher Assignment
  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm("Remove this subject tutor assignment?")) return;
    const res = await fetch("/api/admin/assignments?id=" + assignmentId, {
      method: "DELETE",
      headers: { "x-admin-pin": pin },
    });
    if (res.ok) {
      fetchAllData(pin);
    }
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
  };

  const activeTeachers = teachers.filter((t) => t.status === "Active");
  const existingTeachers = teachers.filter((t) => t.status !== "Pending");
  const pendingTeachers = teachers.filter((t) => t.status === "Pending");

  // Helper to get all students assigned to a specific teacher
  const getTeacherStudents = (teacherId: string) => {
    const list: {
      studentName: string;
      studentClass: string;
      subject: string;
      outcome: DemoOutcome;
      demoDate: string;
      finalDate: string | null;
    }[] = [];

    leads.forEach((lead) => {
      (lead.lead_assignments || []).forEach((a: LeadAssignment) => {
        if (a.teacher_id === teacherId) {
          list.push({
            studentName: lead.student_name,
            studentClass: lead.student_class,
            subject: a.subject,
            outcome: a.demo_outcome,
            demoDate: a.demo_assigned_at,
            finalDate: a.final_enrolled_at,
          });
        }
      });
    });

    return list;
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === "All" || lead.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const assignedTutorNames = (lead.lead_assignments || [])
      .map((a) => a.teachers?.name || "")
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      lead.student_name.toLowerCase().includes(q) ||
      lead.parent_phone.includes(q) ||
      lead.city.toLowerCase().includes(q) ||
      assignedTutorNames.includes(q);
    return matchesStatus && matchesSearch;
  });

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Admin Portal</h1>
            <p className="text-xs text-slate-500">Enter your Admin PIN to manage students & tutors</p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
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
            <Link href="/" className="text-xs text-slate-500 hover:text-indigo-600">
              ← Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <span className="font-bold text-slate-900 text-lg">
            {siteConfig.brandName} <span className="text-indigo-600">Admin</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchAllData(pin)}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Refresh Data"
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

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Main Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab("students")}
            className={[
              "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer",
              activeTab === "students"
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100",
            ].join(" ")}
          >
            <Users className="w-4 h-4" />
            <span>Students & Multi-Tutor Assignments ({leads.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("teachers")}
            className={[
              "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer",
              activeTab === "teachers"
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100",
            ].join(" ")}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Tutors Directory ({teachers.length})</span>
            {pendingTeachers.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold">
                {pendingTeachers.length} Pending
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: STUDENTS & SUBJECT-WISE MULTIPLE TUTOR ASSIGNMENTS */}
        {activeTab === "students" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search student, phone, city, or assigned tutor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700"
              >
                <option value="All">All Statuses</option>
                {siteConfig.leadStatuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4">
              {filteredLeads.map((lead) => {
                const assignments = lead.lead_assignments || [];

                return (
                  <div
                    key={lead.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
                  >
                    {/* Student Header */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-base">
                            {lead.student_name}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold">
                            Class {lead.student_class} • {lead.board}
                          </span>
                          <span
                            className={
                              "px-2.5 py-0.5 rounded-full text-xs font-semibold border " +
                              statusColors[lead.status]
                            }
                          >
                            {lead.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600">
                          <strong>Requested Subjects:</strong> {lead.subjects.join(", ")} •{" "}
                          <strong>Medium:</strong> {lead.medium} •{" "}
                          <strong>Time:</strong> {lead.preferred_time}
                        </p>

                        <p className="text-xs text-slate-500">
                          <strong>Parent Phone:</strong> +91 {lead.parent_phone} •{" "}
                          <strong>City:</strong> {lead.city} •{" "}
                          <strong>Requested:</strong> {formatDate(lead.created_at)}
                        </p>

                        {lead.notes && (
                          <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-1">
                            <strong>Parent Note:</strong> {lead.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={buildWhatsAppLink(lead)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>WhatsApp Parent</span>
                        </a>

                        <select
                          value={lead.status}
                          onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                        >
                          {siteConfig.leadStatuses.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <button
                          onClick={() => handleDeleteLead(lead.id, lead.student_name)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete Request"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Subject-Wise Assigned Tutors List */}
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                          Assigned Tutors ({assignments.length})
                        </h4>
                      </div>

                      {assignments.length > 0 && (
                        <div className="space-y-2.5">
                          {assignments.map((a) => (
                            <div
                              key={a.id}
                              className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                            >
                              {/* Subject & Tutor Name + Dates */}
                              <div className="md:col-span-4 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[11px] font-bold">
                                    {a.subject}
                                  </span>
                                  <span className="font-bold text-slate-900 text-xs">
                                    {a.teachers?.name || "Tutor"}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-600 space-y-0.5">
                                  <p className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3 text-indigo-600" />
                                    Demo Assigned: <strong>{formatDate(a.demo_assigned_at)}</strong>
                                  </p>
                                  {a.final_enrolled_at && (
                                    <p className="flex items-center gap-1 text-emerald-700 font-semibold">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Final Confirmed: <strong>{formatDate(a.final_enrolled_at)}</strong>
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Demo Result Dropdown */}
                              <div className="md:col-span-3">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                                  Demo Result
                                </label>
                                <select
                                  value={a.demo_outcome}
                                  onChange={(e) =>
                                    handleUpdateAssignment(a.id, {
                                      demo_outcome: e.target.value as DemoOutcome,
                                    })
                                  }
                                  className={[
                                    "w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold",
                                    a.demo_outcome === "Confirmed"
                                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                      : a.demo_outcome === "Not Confirmed"
                                      ? "bg-red-50 border-red-300 text-red-700"
                                      : "bg-white border-slate-300 text-slate-800",
                                  ].join(" ")}
                                >
                                  <option value="Pending Demo">⏳ Pending Demo</option>
                                  <option value="Confirmed">✅ Confirmed (Finalized)</option>
                                  <option value="Not Confirmed">❌ Not Confirmed</option>
                                </select>
                              </div>

                              {/* Meet Link + Tutor Remarks */}
                              <div className="md:col-span-4">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                                  Class Meet Link
                                </label>
                                <div className="flex gap-1">
                                  <input
                                    type="url"
                                    placeholder="https://meet.google.com/..."
                                    value={meetInputs[a.id] || ""}
                                    onChange={(e) =>
                                      setMeetInputs({ ...meetInputs, [a.id]: e.target.value })
                                    }
                                    className="flex-1 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateAssignment(a.id, {
                                        meet_link: meetInputs[a.id],
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-white text-[11px] font-semibold hover:bg-slate-900 cursor-pointer"
                                  >
                                    Save
                                  </button>
                                </div>
                                {a.teacher_remarks && (
                                  <p className="text-[11px] text-slate-600 mt-1">
                                    <strong>Tutor Note:</strong> {a.teacher_remarks}
                                  </p>
                                )}
                              </div>

                              {/* Remove Assignment Button */}
                              <div className="md:col-span-1 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAssignment(a.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                  title="Remove Subject Tutor"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add New Subject-Teacher Assignment Bar */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-indigo-50/50 border border-indigo-100 p-2.5 rounded-xl">
                        <select
                          value={newAssignSubject[lead.id] || "Mathematics"}
                          onChange={(e) =>
                            setNewAssignSubject({
                              ...newAssignSubject,
                              [lead.id]: e.target.value,
                            })
                          }
                          className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white"
                        >
                          {subjectOptions.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>

                        <select
                          value={newAssignTeacher[lead.id] || ""}
                          onChange={(e) =>
                            setNewAssignTeacher({
                              ...newAssignTeacher,
                              [lead.id]: e.target.value,
                            })
                          }
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white"
                        >
                          <option value="">-- Select Tutor for this Subject --</option>
                          {activeTeachers.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.subjects.join(", ")})
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleAddAssignment(lead.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Assign Tutor</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: SEPARATE EXISTING TUTORS vs NEW TUTOR APPLICATIONS */}
        {activeTab === "teachers" && (
          <div className="space-y-5">
            {/* Sub-Tabs for Existing vs Pending */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTutorSubTab("existing")}
                className={[
                  "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer",
                  tutorSubTab === "existing"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100",
                ].join(" ")}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Existing Approved Tutors ({existingTeachers.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setTutorSubTab("pending")}
                className={[
                  "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer",
                  tutorSubTab === "pending"
                    ? "bg-amber-500 text-slate-950 border-amber-500"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100",
                ].join(" ")}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>New Tutor Requests ({pendingTeachers.length})</span>
              </button>
            </div>

            {/* SUB-TAB A: EXISTING TUTORS (With their Assigned Students List) */}
            {tutorSubTab === "existing" && (
              <div className="space-y-4">
                {existingTeachers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    No approved tutors yet. Check the <strong>New Tutor Requests</strong> tab to approve applicants.
                  </div>
                ) : (
                  existingTeachers.map((t) => {
                    const assignedStudents = getTeacherStudents(t.id);

                    return (
                      <div
                        key={t.id}
                        className={[
                          "bg-white rounded-2xl border p-5 shadow-xs space-y-4",
                          t.status === "Blocked"
                            ? "border-red-200 bg-red-50/20"
                            : "border-slate-200",
                        ].join(" ")}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-slate-900 text-base">{t.name}</h3>
                              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                                {t.qualification} • {t.experience}
                              </span>
                              <span
                                className={[
                                  "px-2.5 py-0.5 rounded-full text-xs font-bold",
                                  t.status === "Active"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-red-100 text-red-700",
                                ].join(" ")}
                              >
                                {t.status}
                              </span>
                            </div>

                            <p className="text-xs text-slate-600">
                              <strong>Subjects:</strong> {t.subjects.join(", ")} •{" "}
                              <strong>Classes:</strong> {t.classes.join(", ")}
                            </p>
                            <p className="text-xs text-slate-500">
                              <strong>Phone:</strong> +91 {t.phone} • <strong>City:</strong> {t.city} •{" "}
                              <strong>Medium:</strong> {t.medium}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                              <input
                                type="text"
                                placeholder="PIN"
                                value={pinInputs[t.id] || ""}
                                onChange={(e) =>
                                  setPinInputs({ ...pinInputs, [t.id]: e.target.value })
                                }
                                className="w-20 text-xs font-bold text-slate-900 bg-transparent focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateTeacher({ id: t.id, pin: pinInputs[t.id] })
                                }
                                className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 cursor-pointer"
                              >
                                Update PIN
                              </button>
                            </div>

                            {t.status === "Active" ? (
                              <button
                                type="button"
                                onClick={() => updateTeacher({ id: t.id, status: "Blocked" })}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Block</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => updateTeacher({ id: t.id, status: "Active" })}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Unblock</span>
                              </button>
                            )}

                            <a
                              href={buildTeacherWhatsAppLink(t)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Send Login</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(t.id, t.name)}
                              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Delete Tutor"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Assigned Students Summary Box for this Tutor */}
                        <div className="pt-3 border-t border-slate-100">
                          <p className="text-[11px] font-bold text-slate-600 uppercase mb-2">
                            Assigned Students ({assignedStudents.length})
                          </p>
                          {assignedStudents.length === 0 ? (
                            <p className="text-xs text-slate-400">
                              No students assigned to this tutor yet.
                            </p>
                          ) : (
                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {assignedStudents.map((st, idx) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-bold text-slate-900">
                                      {st.studentName} (Class {st.studentClass})
                                    </span>
                                    <span
                                      className={[
                                        "px-1.5 py-0.5 rounded text-[10px] font-bold",
                                        st.outcome === "Confirmed"
                                          ? "bg-emerald-100 text-emerald-800"
                                          : st.outcome === "Not Confirmed"
                                          ? "bg-red-100 text-red-700"
                                          : "bg-amber-100 text-amber-800",
                                      ].join(" ")}
                                    >
                                      {st.outcome}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-indigo-700 font-semibold">
                                    Subject: {st.subject}
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    Demo: {formatDate(st.demoDate)}
                                    {st.finalDate ? " • Final: " + formatDate(st.finalDate) : ""}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* SUB-TAB B: NEW PENDING TUTOR APPLICATIONS */}
            {tutorSubTab === "pending" && (
              <div className="space-y-4">
                {pendingTeachers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    No pending tutor requests right now.
                  </div>
                ) : (
                  pendingTeachers.map((t) => (
                    <div
                      key={t.id}
                      className="bg-white rounded-2xl border border-amber-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-base">{t.name}</h3>
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                            {t.qualification} • {t.experience}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            New Request
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <strong>Subjects:</strong> {t.subjects.join(", ")} •{" "}
                          <strong>Classes:</strong> {t.classes.join(", ")}
                        </p>
                        <p className="text-xs text-slate-500">
                          <strong>Phone:</strong> +91 {t.phone} • <strong>City:</strong> {t.city} •{" "}
                          <strong>Applied:</strong> {formatDate(t.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                          <input
                            type="text"
                            placeholder="Set Login PIN (e.g. 4521)"
                            value={pinInputs[t.id] || ""}
                            onChange={(e) =>
                              setPinInputs({ ...pinInputs, [t.id]: e.target.value })
                            }
                            className="w-36 text-xs font-bold text-slate-900 bg-transparent focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (!pinInputs[t.id]) {
                              alert("Please set a Login PIN before approving this tutor.");
                              return;
                            }
                            updateTeacher({
                              id: t.id,
                              status: "Active",
                              pin: pinInputs[t.id],
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Approve & Add to Tutors</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteTeacher(t.id, t.name)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Reject & Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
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
  fs.writeFileSync(fullPath, content, "utf8");
  console.log("✅ V3 Part 2 Created:", filePath);
}