import fs from "fs";

const filePath = "src/app/admin/page.tsx";
let code = fs.readFileSync(filePath, "utf8");

// 1. Fix the accidental circular replacement inside tabRequestsScheduled
code = code.replace(
  /const tabRequestsScheduled = \(currentTabLeads \|\| \[\]\)\.filter\(/g,
  "const tabRequestsScheduled = (leads || []).filter("
);
code = code.replace(
  /const tabRequestsScheduled = currentTabLeads\.filter\(/g,
  "const tabRequestsScheduled = (leads || []).filter("
);

// 2. Add "demo_ongoing" to LeadStatus union type & status badge/color maps if defined in this file
code = code.replace(
  /"demo_scheduled"\s*\|\s*"enrolled"/g,
  `"demo_scheduled" | "demo_ongoing" | "enrolled"`
);

// Add demo_ongoing entry to Record<LeadStatus, string> objects (labels / colors)
code = code.replace(
  /(demo_scheduled:\s*"[^"]+",)/g,
  `$1\n  demo_ongoing: "Demo Ongoing",`
);

fs.writeFileSync(filePath, code, "utf8");
console.log("✅ Fixed circular reference and LeadStatus types in src/app/admin/page.tsx!");