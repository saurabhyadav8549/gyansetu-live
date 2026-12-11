import fs from "fs";

const filePath = "src/app/admin/page.tsx";
let code = fs.readFileSync(filePath, "utf8");

// 1. Replace tab grouping & filteredLeads block so counts & search work accurately
const cleanFilteringBlock = `
  const tabOngoingDemo = (leads || []).filter((l: any) => {
    const st = String(l.status || "").trim().toLowerCase();
    return st === "demo_ongoing" || st === "ongoing_demo";
  });

  const tabActiveDaily = (leads || []).filter((l: any) => {
    const st = String(l.status || "").trim().toLowerCase();
    return st === "enrolled" || st === "active";
  });

  const tabRequestsScheduled = (leads || []).filter((l: any) => {
    const st = String(l.status || "new").trim().toLowerCase();
    return (
      st !== "demo_ongoing" &&
      st !== "ongoing_demo" &&
      st !== "enrolled" &&
      st !== "active" &&
      st !== "closed"
    );
  });

  const currentTabLeads =
    studentTab === "requests_scheduled"
      ? tabRequestsScheduled
      : studentTab === "ongoing_demo"
      ? tabOngoingDemo
      : tabActiveDaily;

  const filteredLeads = currentTabLeads.filter((lead: any) => {
    const q = (typeof searchQuery !== "undefined" ? searchQuery : "").trim().toLowerCase();
    if (!q) return true;
    const assignedText = Array.isArray(lead.assignments)
      ? lead.assignments.map((a: any) => a?.teacher?.name || "").join(" ").toLowerCase()
      : "";
    return (
      String(lead.student_name || "").toLowerCase().includes(q) ||
      String(lead.parent_phone || "").toLowerCase().includes(q) ||
      String(lead.city || "").toLowerCase().includes(q) ||
      String(lead.class_grade || "").toLowerCase().includes(q) ||
      assignedText.includes(q)
    );
  });
`;

const blockRegex = /const tabRequestsScheduled =[\s\S]*?const filteredLeads =[\s\S]*?\n  \}\);/;
if (blockRegex.test(code)) {
  code = code.replace(blockRegex, cleanFilteringBlock.trim());
}

// 2. Ensure "Demo Ongoing" is available in your fixed status dropdown
if (code.includes('value="demo_scheduled"') && !code.includes('value="demo_ongoing"')) {
  code = code.replace(
    /(<option value="demo_scheduled">[^<]*<\/option>)/,
    `$1\n                        <option value="demo_ongoing">Demo Ongoing</option>`
  );
}

fs.writeFileSync(filePath, code, "utf8");
console.log("✅ Finalized 3-tab student filtering and fixed status dropdown options!");