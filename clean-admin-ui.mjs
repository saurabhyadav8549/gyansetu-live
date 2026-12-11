import fs from "fs";

const filePath = "src/app/admin/page.tsx";
let code = fs.readFileSync(filePath, "utf8");

// 1. Remove any leftover code from earlier tab scripts cleanly
code = code.replace(
  /\n\s*const newRequests = \(leads \|\| \[\]\)\.filter[\s\S]*?console\.error\("Failed to update student stage:", err\);\s*\}\s*\};\s*/g,
  "\n"
);
code = code.replace(
  /\n\s*\/\/ Exact 3-Stage Student Grouping[\s\S]*?const baseTabLeads =[\s\S]*?: tab3ActiveDaily;\s*/g,
  "\n"
);
code = code.replace(
  /\{\/\* Clean 3-Stage Student Pipeline Tabs \*\/\}[\s\S]*?\{visibleStudents\.length === 0 \? \([\s\S]*?\) : visibleStudents\.map\(/g,
  "{filteredLeads.map("
);
code = code.replace(
  /\{\/\* 3 Exact Student Stage Tabs \*\/\}[\s\S]*?\{filteredLeads\.map\(/g,
  "{filteredLeads.map("
);

// Remove the misplaced orange button block inside the Assigned Tutors card
code = code.replace(
  /<div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100">[\s\S]*?Active Enrolled Student[\s\S]*?<\/span>\s*\)\}\s*<\/div>/g,
  ""
);

// 2. Ensure studentTab state has clean 3-stage values
if (code.includes("studentTab")) {
  code = code.replace(
    /const \[studentTab, setStudentTab\] = useState<[^>]+>\([^)]+\);/,
    `const [studentTab, setStudentTab] = useState<"requests_scheduled" | "ongoing_demo" | "active_daily">("requests_scheduled");`
  );
} else {
  code = code.replace(
    /(const\s*\[\s*leads\s*,\s*setLeads\s*\][^\n]*\n)/,
    `$1  const [studentTab, setStudentTab] = useState<"requests_scheduled" | "ongoing_demo" | "active_daily">("requests_scheduled");\n`
  );
}

// 3. Remove the redundant top-right "All Statuses" <select> filter so tabs are the single source of truth
code = code.replace(
  /<select[\s\S]*?All Statuses[\s\S]*?<\/select>/,
  ""
);

// 4. Add "Demo Ongoing" to each student's existing Status dropdown (right next to WhatsApp Parent button)
if (code.includes('value="demo_scheduled"') && !code.includes('value="demo_ongoing"')) {
  code = code.replace(
    /(<option value="demo_scheduled">[^<]*<\/option>)/,
    `$1\n                        <option value="demo_ongoing">Demo Ongoing</option>`
  );
}

// 5. Build clean 3-stage grouping & integrate with search query
const stageGroupingBlock = `
  const tabRequestsScheduled = (leads || []).filter((l: any) => {
    const st = (l.status || "new").toLowerCase();
    return st === "new" || st === "contacted" || st === "demo_scheduled";
  });

  const tabOngoingDemo = (leads || []).filter((l: any) => {
    const st = (l.status || "").toLowerCase();
    return st === "demo_ongoing" || st === "ongoing_demo";
  });

  const tabActiveDaily = (leads || []).filter((l: any) => {
    const st = (l.status || "").toLowerCase();
    return st === "enrolled" || st === "active";
  });

  const currentTabLeads =
    studentTab === "requests_scheduled"
      ? tabRequestsScheduled
      : studentTab === "ongoing_demo"
      ? tabOngoingDemo
      : tabActiveDaily;
`;

if (code.includes("const filteredLeads")) {
  code = code.replace("const filteredLeads", `${stageGroupingBlock}\n  const filteredLeads`);
  code = code.replace(/\(leads\s*\|\|\s*\[\]\)\.filter\(/, "currentTabLeads.filter(");
  code = code.replace(/leads\.filter\(/, "currentTabLeads.filter(");
}

// 6. Place the 3 clean tabs right above the student cards list
const threeTabsBar = `
        {/* Clean 3-Stage Student Workflow Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/80">
          <button
            type="button"
            onClick={() => setStudentTab("requests_scheduled")}
            className={\`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 \${
              studentTab === "requests_scheduled"
                ? "bg-white text-indigo-700 shadow-sm border border-slate-200/70"
                : "text-slate-600 hover:text-slate-900"
            }\`}
          >
            <span>📋 Requests &amp; Demo Scheduled</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-indigo-100 text-indigo-700">
              {tabRequestsScheduled.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab("ongoing_demo")}
            className={\`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 \${
              studentTab === "ongoing_demo"
                ? "bg-white text-amber-700 shadow-sm border border-slate-200/70"
                : "text-slate-600 hover:text-slate-900"
            }\`}
          >
            <span>🎯 Ongoing Demo</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-amber-100 text-amber-800">
              {tabOngoingDemo.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab("active_daily")}
            className={\`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 \${
              studentTab === "active_daily"
                ? "bg-white text-emerald-700 shadow-sm border border-slate-200/70"
                : "text-slate-600 hover:text-slate-900"
            }\`}
          >
            <span>🎓 Active / Daily Classes</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-100 text-emerald-800">
              {tabActiveDaily.length}
            </span>
          </button>
        </div>
`;

if (code.includes("{filteredLeads.map(")) {
  code = code.replace("{filteredLeads.map(", `${threeTabsBar}\n        {filteredLeads.map(`);
}

fs.writeFileSync(filePath, code, "utf8");
console.log("✅ Admin UI cleaned up with 3 focused Student Tabs and zero duplicate controls!");