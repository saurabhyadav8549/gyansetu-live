import fs from "fs";
import path from "path";

const adminPage = String.raw`"use client";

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
  };

  const activeTeachers = teachers.filter((t) => t.status === "Active");
  const pendingTeachersCount = teachers.filter((t) => t.status === "Pending").length;

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === "All" || lead.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      lead.student_name.toLowerCase().includes(q) ||
      lead.parent_phone.includes(q) ||
      lead.city.toLowerCase().includes(q) ||
      (lead.teachers?.name || "").toLowerCase().includes(q);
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
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-900 text-lg">
              {siteConfig.brandName} <span className="text-indigo-600">Admin</span>
            </span>
          </div>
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
            <span>Student Requests & Demos ({leads.length})</span>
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
            <span>Tutors & Applications ({teachers.length})</span>
            {pendingTeachersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold">
                {pendingTeachersCount} New
              </span>
            )}
          </button>
        </div>

        {activeTab === "students" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Total Requests</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">{leads.length}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">New Unassigned</span>
                <p className="text-2xl font-bold text-blue-600 mt-1">
                  {leads.filter((l) => l.status === "New").length}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Demos Active</span>
                <p className="text-2xl font-bold text-purple-600 mt-1">
                  {leads.filter((l) => l.demo_outcome === "Pending Demo" && l.assigned_teacher_id).length}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Confirmed Enrolled</span>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  {leads.filter((l) => l.demo_outcome === "Confirmed").length}
                </p>
              </div>
            </div>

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
              {filteredLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
                >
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
                        <strong>Subjects:</strong> {lead.subjects.join(", ")} •{" "}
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
                        onChange={(e) =>
                          updateLead({ id: lead.id, status: e.target.value })
                        }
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

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50/70 p-3.5 rounded-xl">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Assigned Tutor (For Demo/Class)
                      </label>
                      <select
                        value={lead.assigned_teacher_id || ""}
                        onChange={(e) =>
                          updateLead({
                            id: lead.id,
                            assigned_teacher_id: e.target.value || null,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white"
                      >
                        <option value="">-- Not Assigned Yet --</option>
                        {activeTeachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.subjects.join(", ")})
                          </option>
                        ))}
                      </select>
                      {lead.demo_assigned_at && (
                        <p className="text-[11px] text-indigo-700 font-medium mt-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Demo Assigned: {formatDate(lead.demo_assigned_at)}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Demo Result / Confirmation
                      </label>
                      <select
                        disabled={!lead.assigned_teacher_id}
                        value={lead.demo_outcome}
                        onChange={(e) =>
                          updateLead({
                            id: lead.id,
                            demo_outcome: e.target.value as DemoOutcome,
                          })
                        }
                        className={[
                          "w-full px-3 py-2 rounded-lg border text-xs font-bold",
                          lead.demo_outcome === "Confirmed"
                            ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                            : lead.demo_outcome === "Not Confirmed"
                            ? "bg-red-50 border-red-300 text-red-700"
                            : "bg-white border-slate-300 text-slate-800",
                        ].join(" ")}
                      >
                        <option value="Pending Demo">⏳ Pending Demo</option>
                        <option value="Confirmed">✅ Confirmed (Finalized)</option>
                        <option value="Not Confirmed">❌ Not Confirmed (Rejected)</option>
                      </select>
                      {lead.final_enrolled_at && (
                        <p className="text-[11px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Final Confirmed Date: {formatDate(lead.final_enrolled_at)}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Google Meet / Class Link
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          placeholder="https://meet.google.com/..."
                          value={meetInputs[lead.id] || ""}
                          onChange={(e) =>
                            setMeetInputs({ ...meetInputs, [lead.id]: e.target.value })
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateLead({ id: lead.id, meet_link: meetInputs[lead.id] })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                      {lead.teacher_remarks && (
                        <p className="text-[11px] text-slate-600 mt-1">
                          <strong>Tutor Note:</strong> {lead.teacher_remarks}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "teachers" && (
          <div className="space-y-4">
            {teachers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                No tutor applications yet. Share <strong>/join-teacher</strong> link to onboard tutors.
              </div>
            ) : (
              teachers.map((t) => {
                const assignedCount = leads.filter(
                  (l) => l.assigned_teacher_id === t.id
                ).length;

                return (
                  <div
                    key={t.id}
                    className={[
                      "bg-white rounded-2xl border p-5 shadow-xs space-y-4",
                      t.status === "Blocked"
                        ? "border-red-200 bg-red-50/20"
                        : t.status === "Pending"
                        ? "border-amber-200"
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
                                : t.status === "Blocked"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800",
                            ].join(" ")}
                          >
                            {t.status}
                          </span>
                          <span className="text-xs text-indigo-600 font-semibold">
                            • {assignedCount} Students Assigned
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
                            placeholder="Set PIN (e.g. 4521)"
                            value={pinInputs[t.id] || ""}
                            onChange={(e) =>
                              setPinInputs({ ...pinInputs, [t.id]: e.target.value })
                            }
                            className="w-28 text-xs font-bold text-slate-900 bg-transparent focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateTeacher({
                                id: t.id,
                                pin: pinInputs[t.id],
                                status: t.status === "Pending" ? "Active" : t.status,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 cursor-pointer"
                          >
                            Save & Activate
                          </button>
                        </div>

                        {t.status !== "Active" ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!pinInputs[t.id]) {
                                alert("Please set a Login PIN for this tutor first.");
                                return;
                              }
                              updateTeacher({
                                id: t.id,
                                status: "Active",
                                pin: pinInputs[t.id],
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateTeacher({ id: t.id, status: "Blocked" })}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Block</span>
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
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
`;

const fullPath = path.join(process.cwd(), "src/app/admin/page.tsx");
fs.mkdirSync(path.dirname(fullPath), { recursive: true });
fs.writeFileSync(fullPath, adminPage, "utf8");
console.log("✅ Part 3 Created: src/app/admin/page.tsx");