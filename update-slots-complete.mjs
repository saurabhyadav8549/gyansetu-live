import fs from "fs";
import path from "path";

// PART 1: Add Available Time Slots selector to Tutor Registration Form (join-teacher)
const teacherFormPath = path.join(process.cwd(), "src/app/join-teacher/page.tsx");
if (fs.existsSync(teacherFormPath)) {
  let code = fs.readFileSync(teacherFormPath, "utf8");

  if (!code.includes("availableSlots")) {
    // 1. Add availableSlots state right after teachingMode
    code = code.replace(
      'const [teachingMode, setTeachingMode] = useState("Online Live Only");',
      `const [teachingMode, setTeachingMode] = useState("Online Live Only");
  const [availableSlots, setAvailableSlots] = useState<string[]>(["Evening (5:30 PM – 7:30 PM)"]);`
    );

    // 2. Add timeSlotOptions and toggleSlot right before handleSubmit
    code = code.replace(
      "const handleSubmit = async",
      `const timeSlotOptions = [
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

  const handleSubmit = async`
    );

    // 3. Save selected slots inside bio or experience without needing any new SQL column
    if (code.includes("bio,")) {
      code = code.replace(
        "bio,",
        'bio: `[Available Slots: ${availableSlots.join(", ")}]${bio.trim() ? " | " + bio.trim() : ""}`,'
      );
    } else if (code.includes("experience,")) {
      code = code.replace(
        "experience,",
        'experience: `${experience} [Slots: ${availableSlots.join(", ")}]`,'
      );
    }

    // 4. Add Time Slots UI buttons right before submit button
    const slotSelectorJSX = `<div>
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
                  type="submit"`;

    code = code.replace('<button\n                  type="submit"', slotSelectorJSX);
    fs.writeFileSync(teacherFormPath, code, "utf8");
    console.log("✅ Part 1 Done: Added Available Time Slots to Tutor Form!");
  } else {
    console.log("ℹ️ Part 1: availableSlots already exists in Tutor Form.");
  }
}

// PART 2: Show Teacher's Time Slots & Locality inside Admin Assignment Dropdown
function findAdminFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findAdminFiles(fullPath, results);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      const content = fs.readFileSync(fullPath, "utf8");
      if (content.includes("<select") && (content.includes("teachers") || content.includes("tutors"))) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

const adminFiles = findAdminFiles(path.join(process.cwd(), "src"));
for (const filePath of adminFiles) {
  let code = fs.readFileSync(filePath, "utf8");

  if (!code.includes("extractSlots(")) {
    const helperFn = `
  const extractSlots = (t: any) => {
    const combined = \`\${t?.bio || ""} \${t?.experience || ""}\`;
    const match = combined.match(/\\[(?:Available )?Slots:\\s*([^\\]]+)\\]/i);
    return match ? \` | ⏰ \${match[1].trim()}\` : "";
  };
`;
    code = code.replace(/return\s*\(/, `${helperFn}\n  return (`);

    code = code.replace(
      /\{([a-zA-Z0-9_]+)\.name\}\s*\(\{([a-zA-Z0-9_]+)\.subjects\}\)/g,
      `{$1.name} ({$2.subjects}{$1.city ? \` • \${$1.city}\` : ""}{extractSlots($1)})`
    );

    code = code.replace(
      /\{([a-zA-Z0-9_]+)\.name\}\s*[—-]\s*\{([a-zA-Z0-9_]+)\.subjects\}/g,
      `{$1.name} — {$2.subjects}{$1.city ? \` (\${$1.city})\` : ""}{extractSlots($1)}`
    );

    fs.writeFileSync(filePath, code, "utf8");
    console.log(`✅ Part 2 Done: Added Time Slots to Admin Dropdown in ${filePath}`);
  } else {
    console.log(`ℹ️ Part 2: extractSlots already exists in ${filePath}`);
  }
}

console.log("🎉 दोनों अपडेट एक साथ पूरे हो गए हैं!");