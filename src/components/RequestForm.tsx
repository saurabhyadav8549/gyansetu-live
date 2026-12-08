"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send, CalendarCheck } from "lucide-react";
import { siteConfig } from "@/config/siteConfig";

export default function RequestForm() {
  const [studentName, setStudentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [studentClass, setStudentClass] = useState<string>("5th");
  const [board, setBoard] = useState<string>("CBSE");
  const [medium, setMedium] = useState<string>("English Medium");
  const [selectedSubject, setSelectedSubject] = useState<string>("All Subjects (Classes 1st–5th)");
  const [preferredTime, setPreferredTime] = useState<string>("Flexible Timings");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Auto-suggest appropriate subject when parent clicks a class
  const handleClassSelect = (cls: string) => {
    setStudentClass(cls);
    const primaryClasses = ["1st", "2nd", "3rd", "4th", "5th"];
    if (primaryClasses.includes(cls)) {
      setSelectedSubject("All Subjects (Classes 1st–5th)");
    } else if (selectedSubject === "All Subjects (Classes 1st–5th)") {
      setSelectedSubject("Both (Maths & Science)");
    }
  };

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
            onChange={(e) => setParentPhone(e.target.value.replace(/\D/g, ""))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        {/* Class Selection Pills (1st to 10th in clean 2 rows of 5) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Select Class (1st to 10th) *
          </label>
          <div className="grid grid-cols-5 gap-2">
            {siteConfig.classes.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => handleClassSelect(cls)}
                className={`py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  studentClass === cls
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {siteConfig.subjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubject(sub)}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition text-center cursor-pointer ${
                  selectedSubject === sub
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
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
            placeholder="e.g., Need help with basics, homework support, exam preparation..."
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