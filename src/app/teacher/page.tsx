"use client";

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
  demo_date?: string | null;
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
    tuition_mode?: string | null;
    address?: string | null;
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
      } else {
        alert("Report save nahi hui. Dobara try karein.");
      }
    } catch {
      alert("Network error. Report save nahi hui.");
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
                        {item.demo_date ? (
                          <>
                            Scheduled Demo Date:{" "}
                            <strong className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                              {new Date(item.demo_date + "T00:00:00").toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </strong>
                          </>
                        ) : (
                          <>
                            Demo Assigned: <strong className="text-slate-800">{formatDate(item.demo_assigned_at)}</strong>
                          </>
                        )}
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
                      href={/^https?:\/\//i.test(item.meet_link.trim()) ? item.meet_link.trim() : `https://${item.meet_link.trim()}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shrink-0"
                    >
                      <Video className="w-4 h-4" />
                      <span>Join Live Class</span>
                    </a>
                  )}
                </div>

                {(st.city || st.notes) && (
                  <p className="text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-slate-700">
                    <strong>Location & Mode:</strong> {st.city || "N/A"} • {st.tuition_mode || "Online Live"}
                    {st.address ? ` • ${st.address}` : ""}
                    {st.notes ? ` • ${st.notes}` : ""}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                  <select
                    value={
                      (remarksMap[item.id] || "").startsWith("Demo Done - Not Interested for Regular Classes")
                        ? "Demo Done - Not Interested for Regular Classes"
                        : (remarksMap[item.id] || "").startsWith("Demo Done - Interested for Regular Classes")
                        ? "Demo Done - Interested for Regular Classes"
                        : ""
                    }
                    onChange={(e) => {
                      const choice = e.target.value;
                      const currentNote = (remarksMap[item.id] || "")
                        .replace(/^Demo Done - (Not )?Interested for Regular Classes(?:\s*\|\s?)*/, "")
                        .trim();
                      const combined = choice
                        ? currentNote
                          ? `${choice} | ${currentNote}`
                          : choice
                        : currentNote;
                      setRemarksMap({ ...remarksMap, [item.id]: combined });
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select Demo Report...</option>
                    <option value="Demo Done - Interested for Regular Classes">
                      Demo Done - Interested for Regular Classes
                    </option>
                    <option value="Demo Done - Not Interested for Regular Classes">
                      Demo Done - Not Interested for Regular Classes
                    </option>
                  </select>
                  <input
                    type="text"
                    placeholder="Optional short note for Admin..."
                    value={(remarksMap[item.id] || "")
                      .replace(/^Demo Done - (Not )?Interested for Regular Classes(?:\s*\|\s?)*/, "")
                      }
                    onChange={(e) => {
                      const note = e.target.value;
                      const existingChoice = (remarksMap[item.id] || "").startsWith(
                        "Demo Done - Not Interested for Regular Classes"
                      )
                        ? "Demo Done - Not Interested for Regular Classes"
                        : (remarksMap[item.id] || "").startsWith(
                            "Demo Done - Interested for Regular Classes"
                          )
                        ? "Demo Done - Interested for Regular Classes"
                        : "";
                      const combined = existingChoice
                        ? note
                          ? `${existingChoice} | ${note}`
                          : existingChoice
                        : note;
                      setRemarksMap({ ...remarksMap, [item.id]: combined });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={savingId === item.id}
                    onClick={() => handleSaveRemarks(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingId === item.id ? "Saving..." : "Submit Report"}</span>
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
