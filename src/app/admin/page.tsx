"use client";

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
    if (!confirm(`Delete tuition request for ${studentName}?`)) return;

    const previousLeads = [...leads];
    setLeads((prev) => prev.filter((lead) => lead.id !== id));

    const res = await fetch(`/api/admin/leads?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-pin": authenticatedPin },
    });

    if (!res.ok) {
      setLeads(previousLeads);
      alert("Failed to delete record.");
    }
  };

  const openWhatsApp = (lead: TuitionLead) => {
    const message = `Hello! Thank you for requesting a Free 1-on-1 Online Demo Class at ${siteConfig.brandName} for ${lead.student_name} (Class ${lead.student_class}, ${lead.board} - ${lead.subjects.join(" & ")}). When would be a convenient time for a quick call to schedule the demo?`;
    const url = `https://wa.me/91${lead.parent_phone}?text=${encodeURIComponent(message)}`;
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
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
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
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        lead.status === "New"
                          ? "bg-amber-100 text-amber-800"
                          : lead.status === "Enrolled"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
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
