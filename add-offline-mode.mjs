import fs from "fs";
import path from "path";

// 1. Add enableOfflineTuition master switch & offlineServiceAreas to siteConfig.ts
const siteConfigPath = path.join(process.cwd(), "src/config/siteConfig.ts");
let siteConfigCode = fs.readFileSync(siteConfigPath, "utf8");

if (!siteConfigCode.includes("enableOfflineTuition")) {
  siteConfigCode = siteConfigCode.replace(
    'tagline: "1-on-1 Live Online Home Tuition",',
    `tagline: "1-on-1 Live Online & Home Tuition",
  enableOfflineTuition: true,
  offlineServiceAreas: "Varanasi, DDU Nagar (Mughalsarai) & Chandauli",`
  );
  fs.writeFileSync(siteConfigPath, siteConfigCode, "utf8");
  console.log("✅ Added master switch (enableOfflineTuition) to src/config/siteConfig.ts");
} else {
  console.log("ℹ️ enableOfflineTuition already present in src/config/siteConfig.ts");
}

// 2. Update RequestForm.tsx with Online / Offline toggle (controlled by siteConfig.enableOfflineTuition)
const requestFormCode = String.raw`"use client";

import { useState } from "react";
import { siteConfig } from "@/config/siteConfig";
import { CheckCircle2, Loader2, Send, Laptop, Home } from "lucide-react";

const primaryClasses = ["1st", "2nd", "3rd", "4th", "5th"];

export default function RequestForm() {
  const [studentName, setStudentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [tuitionMode, setTuitionMode] = useState<"Online Live" | "Offline Home Tuition">("Online Live");
  const [studentClass, setStudentClass] = useState("8th");
  const [board, setBoard] = useState("CBSE");
  const [medium, setMedium] = useState("English Medium");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([
    "Mathematics",
  ]);
  const [preferredTime, setPreferredTime] = useState("Evening (5 PM – 8 PM)");
  const [city, setCity] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isPrimary = primaryClasses.includes(studentClass);
  const isOffline = siteConfig.enableOfflineTuition && tuitionMode === "Offline Home Tuition";

  const availableSubjects = isPrimary
    ? [
        "All Subjects (Classes 1st–5th)",
        "Mathematics",
        "Science",
        "English",
        "Hindi",
        "Computer",
      ]
    : [
        "Mathematics",
        "Science",
        "English",
        "Hindi",
        "Social Science",
        "Computer / Coding (Python, Java, C)",
      ];

  const handleClassChange = (newClass: string) => {
    setStudentClass(newClass);
    if (primaryClasses.includes(newClass)) {
      setSelectedSubjects(["All Subjects (Classes 1st–5th)"]);
    } else {
      const validSenior = [
        "Mathematics",
        "Science",
        "English",
        "Hindi",
        "Social Science",
        "Computer / Coding (Python, Java, C)",
      ];
      const filtered = selectedSubjects.filter((s) => validSenior.includes(s));
      setSelectedSubjects(filtered.length > 0 ? filtered : ["Mathematics"]);
    }
  };

  const toggleSubject = (sub: string) => {
    if (selectedSubjects.includes(sub)) {
      if (selectedSubjects.length > 1) {
        setSelectedSubjects(selectedSubjects.filter((s) => s !== sub));
      }
    } else {
      setSelectedSubjects([...selectedSubjects, sub]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const modePrefix = isOffline
      ? "[Mode: Offline Home Tuition] | Address: " + homeAddress.trim()
      : "[Mode: Online Live 1-on-1]";
    const combinedNotes = notes.trim()
      ? modePrefix + " | Goal: " + notes.trim()
      : modePrefix;

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: studentName,
          parent_phone: parentPhone,
          student_class: studentClass,
          board,
          medium,
          subjects: selectedSubjects,
          preferred_time: preferredTime,
          city: isOffline ? city + " (Offline Home)" : city,
          notes: combinedNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit request");
      }

      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div
        id="demo-form"
        className="bg-white rounded-2xl border border-emerald-200 shadow-lg p-6 sm:p-8 text-center space-y-4"
      >
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900">
          Free Demo Request Received!
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Thank you! Our academic coordinator will call or WhatsApp you at{" "}
          <span className="font-semibold text-slate-900">{parentPhone}</span>{" "}
          shortly to schedule{" "}
          <span className="font-semibold text-slate-900">{studentName}</span>
          &apos;s 2-Day Free Demo Class ({isOffline ? "At Your Home" : "Online 1-on-1"}).
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setStudentName("");
            setHomeAddress("");
            setNotes("");
          }}
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
        >
          Book Another Student
        </button>
      </div>
    );
  }

  return (
    <div
      id="demo-form"
      className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 p-6 sm:p-8"
    >
      <div className="mb-5">
        <span className="inline-block px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-1.5">
          No Advance Payment
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
          Book Your 2-Day Free Demo
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Fill in your child&apos;s details. We will arrange a personalized 1-on-1 trial class.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {siteConfig.enableOfflineTuition && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tuition Mode *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTuitionMode("Online Live")}
                className={[
                  "py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer",
                  !isOffline
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                ].join(" ")}
              >
                <Laptop className="w-4 h-4 shrink-0" />
                <span>Online Live (All India)</span>
              </button>

              <button
                type="button"
                onClick={() => setTuitionMode("Offline Home Tuition")}
                className={[
                  "py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer",
                  isOffline
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                ].join(" ")}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>At Home (Offline)</span>
              </button>
            </div>
            {isOffline && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5">
                Offline Home Tuition is currently available in{" "}
                <span className="font-semibold">{siteConfig.offlineServiceAreas}</span>.
              </p>
            )}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Aarav Sharma"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Parent WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              pattern="[0-9]{10}"
              placeholder="10-digit mobile number"
              value={parentPhone}
              onChange={(e) => setParentPhone(e.target.value.replace(/\D/g, ""))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Class *
            </label>
            <select
              value={studentClass}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {siteConfig.classes.map((cls) => (
                <option key={cls} value={cls}>
                  Class {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Board *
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
              Medium *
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

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Subjects Needed * (Select one or more)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {availableSubjects.map((sub) => {
              const active = selectedSubjects.includes(sub);
              const isWide =
                sub.startsWith("All Subjects") || sub.startsWith("Computer / Coding");
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => toggleSubject(sub)}
                  className={[
                    "py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center",
                    active
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100",
                    isWide ? "col-span-2 sm:col-span-3" : "",
                  ].join(" ")}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              City / Area *
            </label>
            <input
              type="text"
              required
              placeholder={
                isOffline
                  ? "e.g., Varanasi, Mughalsarai, Chandauli"
                  : "e.g., Varanasi, Lucknow, Delhi"
              }
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Time Slot
            </label>
            <select
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Afternoon (3 PM – 5 PM)">Afternoon (3 PM – 5 PM)</option>
              <option value="Evening (5 PM – 8 PM)">Evening (5 PM – 8 PM)</option>
              <option value="Night (8 PM – 10 PM)">Night (8 PM – 10 PM)</option>
              <option value="Morning (7 AM – 10 AM)">Morning (7 AM – 10 AM)</option>
            </select>
          </div>
        </div>

        {isOffline && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Home Address / Colony / Landmark *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., House No., Colony Name, Near Landmark"
              value={homeAddress}
              onChange={(e) => setHomeAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Any Specific Goal or Weak Topic? (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="e.g., Needs help in Algebra, ICSE Java, CBSE Python, or Board exam prep..."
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
              <span>Book 2-Day Free Demo Class</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
`;

fs.writeFileSync(
  path.join(process.cwd(), "src/components/RequestForm.tsx"),
  requestFormCode,
  "utf8"
);
console.log("✅ Updated: src/components/RequestForm.tsx with Online / Offline Home Tuition option");

// 3. Update JoinTeacherPage so tutors can choose Online, Offline Home Visit, or Both
const joinTeacherPath = path.join(process.cwd(), "src/app/join-teacher/page.tsx");
if (fs.existsSync(joinTeacherPath)) {
  let jtCode = fs.readFileSync(joinTeacherPath, "utf8");
  if (!jtCode.includes("teachingMode")) {
    jtCode = jtCode.replace(
      'const [city, setCity] = useState("");',
      'const [city, setCity] = useState("");\n  const [teachingMode, setTeachingMode] = useState("Online Live Only");'
    );
    jtCode = jtCode.replace(
      "city,",
      'city: siteConfig.enableOfflineTuition ? `${city} (${teachingMode})` : city,'
    );
    jtCode = jtCode.replace(
      '<button\n                  type="submit"',
      `{siteConfig.enableOfflineTuition && (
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
                  </div>
                )}

                <button
                  type="submit"`
    );
    fs.writeFileSync(joinTeacherPath, jtCode, "utf8");
    console.log("✅ Updated: src/app/join-teacher/page.tsx with Teaching Mode selector");
  }
}