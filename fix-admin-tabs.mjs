import fs from "fs";

const filePath = "src/app/admin/page.tsx";
let code = fs.readFileSync(filePath, "utf8");

// 1. Remove the misplaced helper block if it landed inside an inner return
code = code.replace(
  /\n\s*const newRequests = \(leads \|\| \[\]\)\.filter[\s\S]*?console\.error\("Failed to update student stage:", err\);\s*\}\s*\};\s*/g,
  "\n"
);

// 2. Insert the helper block cleanly right below `studentTab` useState (guaranteed top-level of Admin component)
const cleanHelpers = `  const [studentTab, setStudentTab] = useState<"new" | "demo" | "active">("new");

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
  };`;

code = code.replace(
  /const \[studentTab, setStudentTab\] = useState<"new" \| "demo" \| "active">\("new"\);/,
  cleanHelpers
);

fs.writeFileSync(filePath, code, "utf8");
console.log("✅ Moved changeStudentStage & tab filters to top-level of Admin component!");