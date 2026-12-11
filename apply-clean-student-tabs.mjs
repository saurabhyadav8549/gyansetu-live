import fs from "fs";
import path from "path";

// Find the Admin file rendering leads
function findAdminFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findAdminFiles(fullPath, results);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      const content = fs.readFileSync(fullPath, "utf8");
      if (content.includes("leads") && (content.includes("parent_phone") || content.includes("student_name"))) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

const files = findAdminFiles(path.join(process.cwd(), "src"));

if (files.length === 0) {
  console.log("⚠️ Admin leads file not found.");
  process.exit(1);
}

for (const filePath of files) {
  const original = fs.readFileSync(filePath, "utf8");

  if (original.includes("studentTab")) {
    console.log(`ℹ️ Clean 3-tab workflow already present in ${filePath}`);
    continue;
  }

  // Save safe backup before modifying
  fs.writeFileSync(`${filePath}.bak`, original, "utf8");
  let code = original;

  // 1. Safely insert studentTab state on a brand-new line after leads useState
  const leadsStateRegex = /(const\s*\[\s*leads\s*,\s*setLeads\s*\][^\n]*\n)/;
  if (leadsStateRegex.test(code)) {
    code = code.replace(
      leadsStateRegex,
      `$1  const [studentTab, setStudentTab] = useState<"new" | "demo" | "active">("new");\n`
    );
  } else {
    console.log(`⚠️ Could not locate leads useState safely in ${filePath}. Backup preserved.`);
    continue;
  }

  // 2. Add clean stage filters & status update function right before return (
  const helperBlock = `
  const newRequests = (leads || []).filter((l: any) => !l.status || l.status === "new");
  const demoStudents = (leads || []).filter((l: any) => l.status === "contacted" || l.status === "demo_scheduled");
  const enrolledStudents = (leads || []).filter((l: any) => l.status === "enrolled" || l.status === "active");

  const visibleStudents =
    studentTab === "new"
      ? newRequests
      : studentTab === "demo"
      ? demoStudents
      : enrolledStudents;

  const changeStudentStage = async (leadId: string, nextStatus: string) => {
    try {
      const res = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, status: nextStatus }),
      });
      if (res.ok) {
        setLeads((prev: any[]) =>
          prev.map((item) => (item.id === leadId ? { ...item, status: nextStatus } : item))
        );
      }
    } catch (err) {
      console.error("Failed to update student stage:", err);
    }
  };
`;

  code = code.replace(/(\n\s*return\s*\()/, `\n${helperBlock}$1`);

  // 3. Inject 3-Tab Filter Bar & switch leads.map -> visibleStudents.map
  const tabBarJSX = `
        {/* Clean 3-Stage Student Pipeline Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-4 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setStudentTab("new")}
            className={\`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 \${
              studentTab === "new"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }\`}
          >
            🆕 New Requests
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-indigo-100 text-indigo-700">
              {newRequests.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab("demo")}
            className={\`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 \${
              studentTab === "demo"
                ? "bg-white text-amber-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }\`}
          >
            🎯 Demo Scheduled
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-amber-100 text-amber-800">
              {demoStudents.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab("active")}
            className={\`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 \${
              studentTab === "active"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }\`}
          >
            🎓 Active Students
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-emerald-100 text-emerald-800">
              {enrolledStudents.length}
            </span>
          </button>
        </div>
`;

  if (code.includes("{leads.map(")) {
    code = code.replace(
      "{leads.map(",
      `${tabBarJSX}\n        {visibleStudents.length === 0 ? (\n          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">\n            Is stage mein abhi koi student nahi hai.\n          </div>\n        ) : visibleStudents.map(`
    );
  }

  // 4. Add stage-specific action buttons cleanly inside each lead card (before closing </div> of the card)
  code = code.replace(
    /(\{lead\.status\s*!==\s*["']enrolled["'][\s\S]*?\)\s*\})?\s*(<\/div>\s*\)\)\s*\})/,
    `
                <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100">
                  {studentTab === "new" && (
                    <button
                      type="button"
                      onClick={() => changeStudentStage(lead.id, "demo_scheduled")}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition cursor-pointer"
                    >
                      🎯 Move to Demo Scheduled
                    </button>
                  )}
                  {studentTab === "demo" && (
                    <>
                      <button
                        type="button"
                        onClick={() => changeStudentStage(lead.id, "enrolled")}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                      >
                        ✅ Confirm Admission
                      </button>
                      <button
                        type="button"
                        onClick={() => changeStudentStage(lead.id, "closed")}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      >
                        ❌ Drop
                      </button>
                    </>
                  )}
                  {studentTab === "active" && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      🎓 Active Enrolled Student
                    </span>
                  )}
                </div>
              $2`
  );

  fs.writeFileSync(filePath, code, "utf8");
  console.log(`✅ Safely applied 3-stage student tabs in: ${filePath} (Backup saved at ${filePath}.bak)`);
}