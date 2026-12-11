import fs from "fs";

const filePath = "src/app/join-teacher/page.tsx";
let code = fs.readFileSync(filePath, "utf8");

// 1. Fix the broken useState line (line 29)
code = code.replace(
  /const \[experience:\s*`\$\{experience\} \[Slots: \$\{availableSlots\.join\(", "\)\}\]`,\s*setExperience\]/,
  "const [experience, setExperience]"
);

// 2. Also revert any accidental replace inside JSON.stringify and re-apply cleanly ONLY inside body: JSON.stringify({...})
code = code.replace(
  /experience:\s*`\$\{experience\} \[Slots: \$\{availableSlots\.join\(", "\)\}\]`,/g,
  "experience,"
);

// Safely attach [Slots: ...] ONLY inside the JSON payload sent to API
code = code.replace(
  /body:\s*JSON\.stringify\(\{([\s\S]*?)\}\)/,
  (match, inner) => {
    if (inner.includes("experience,")) {
      const fixedInner = inner.replace(
        "experience,",
        'experience: `${experience} [Slots: ${availableSlots.join(", ")}]`,'
      );
      return `body: JSON.stringify({${fixedInner}})`;
    }
    return match;
  }
);

fs.writeFileSync(filePath, code, "utf8");
console.log("✅ Fixed useState syntax error in src/app/join-teacher/page.tsx!");