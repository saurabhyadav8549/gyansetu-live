"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { siteConfig } from "@/config/siteConfig";
import { CheckCircle2, Loader2, Send, GraduationCap, ArrowLeft } from "lucide-react";

const classGroups = [
  "Classes 1st–5th (Primary)",
  "Classes 6th–8th (Middle)",
  "Classes 9th–10th (High School)",
  "Classes 11th–12th (Senior Secondary)",
];

const subjectChoices = [
  "All Subjects (Classes 1st–5th)",
  "Mathematics",
  "Science",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Hindi",
  "Social Science",
  "Accountancy",
  "Economics",
  "Business Studies",
  "Computer / Coding (Python, Java, C)"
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
  const [teachingMode, setTeachingMode] = useState("Online Live Only");
  const [availableSlots, setAvailableSlots] = useState<string[]>(["Evening (5:30 PM – 7:30 PM)"]);
  const [teacherAddress, setTeacherAddress] = useState("");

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

  const timeSlotOptions = [
    "Afternoon (3:30 PM – 5:30 PM)",
    "Evening (5:30 PM – 7:30 PM)",
    "Night (7:30 PM – 9:30 PM)",
    "Early Morning (6:00 AM – 7:15 AM)",
  ];

  const toggleSlot = (slot: string) => {
    if (availableSlots.includes(slot)) {
      if (availableSlots.length > 1) {
        setAvailableSlots(availableSlots.filter((s) => s !== slot));
      }
    } else {
      setAvailableSlots([...availableSlots, slot]);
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
          experience: `${experience} [Slots: ${availableSlots.join(", ")}]`,
          classes: selectedClasses,
          subjects: selectedSubjects,
          medium,
          city: siteConfig.enableOfflineTuition
            ? teachingMode !== "Online Live Only" && teacherAddress.trim()
              ? `${city} — ${teacherAddress.trim()} (${teachingMode})`
              : `${city} (${teachingMode})`
            : city,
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

  
  const extractSlots = (t: any) => {
    const combined = `${t?.bio || ""} ${t?.experience || ""}`;
    const match = combined.match(/\[(?:Available )?Slots:\s*([^\]]+)\]/i);
    return match ? ` | ⏰ ${match[1].trim()}` : "";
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
                    Teach 1-on-1 live classes from home for Classes 1st to 12th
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
                  <div className="grid sm:grid-cols-2 gap-2">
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
                  <div className="grid sm:grid-cols-2 gap-2">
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

                {siteConfig.enableOfflineTuition && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Preferred Teaching Mode *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {["Online Live Only", "Offline Home Visit", "Both (Online + Offline)"].map((mOpt) => (
                        <button
                          key={mOpt}
                          type="button"
                          onClick={() => setTeachingMode(mOpt)}
                          className={[
                            "py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer text-center",
                            teachingMode === mOpt
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                          ].join(" ")}
                        >
                          {mOpt}
                        </button>
                      ))}
                    </div>
                    {teachingMode !== "Online Live Only" && (
                      <div className="mt-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Current Locality / Full Address (For Nearby Home Tuition Matching) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Lanka, Sigra, DDU Nagar, Chandauli Bazar..."
                          value={teacherAddress}
                          onChange={(e) => setTeacherAddress(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Available Teaching Time Slots * (Select all that apply)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {timeSlotOptions.map((slot) => {
                      const active = availableSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleSlot(slot)}
                          className={[
                            "py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center",
                            active
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                          ].join(" ")}
                        >
                          {slot}
                        </button>
                      );
                    })}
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
