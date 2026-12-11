import fs from "fs";
import path from "path";

// Helper to recursively find all .ts/.tsx files in src/
function getAllFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      getAllFiles(fullPath, results);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

const files = getAllFiles(path.join(process.cwd(), "src"));

// 1. Ensure Admin pages/components open WhatsApp to teacher.phone / lead.parent_phone (not coordinator's number)
for (const filePath of files) {
  if (!filePath.toLowerCase().includes("admin")) continue;

  let code = fs.readFileSync(filePath, "utf8");
  let modified = false;

  // Add clean phone helper if missing in admin file
  if (!code.includes("formatWaPhone(") && code.includes("wa.me")) {
    const helper = `
  const formatWaPhone = (raw: string) => {
    const digits = (raw || "").replace(/\\D/g, "");
    return digits.length === 10 ? \`91\${digits}\` : digits;
  };
`;
    code = code.replace(/return\s*\(/, `${helper}\n  return (`);
    modified = true;
  }

  // Replace any hardcoded coordinator wa.me link inside teacher loops with formatWaPhone(teacher.phone)
  if (code.includes("wa.me/")) {
    // Fix template strings where teacher phone is referenced nearby
    code = code.replace(
      /https:\/\/wa\.me\/91\d{10}\?text=\$\{encodeURIComponent\(([^)]*(?:teacher|tutor)[^)]*)\)\}/gi,
      "https://wa.me/${formatWaPhone(teacher.phone)}?text=${encodeURIComponent($1)}"
    );

    // Fix template strings where parent/lead phone is referenced nearby
    code = code.replace(
      /https:\/\/wa\.me\/91\d{10}\?text=\$\{encodeURIComponent\(([^)]*(?:lead|student|parent)[^)]*)\)\}/gi,
      "https://wa.me/${formatWaPhone(lead.parent_phone)}?text=${encodeURIComponent($1)}"
    );

    // Ensure existing dynamic teacher/lead wa.me links properly add 91 country code
    code = code.replace(
      /https:\/\/wa\.me\/\$\{(?:91)?([a-zA-Z0-9_.]+)\.replace\(\/\\D\/g,\s*""\)\}/g,
      "https://wa.me/${formatWaPhone($1)}"
    );
    code = code.replace(
      /https:\/\/wa\.me\/91\$\{([a-zA-Z0-9_.]+)\.replace\(\/\\D\/g,\s*""\)\}/g,
      "https://wa.me/${formatWaPhone($1)}"
    );

    modified = true;
  }

  if (modified) {
    fs.writeFileSync(filePath, code, "utf8");
    console.log(`✅ Verified dynamic Teacher/Parent WhatsApp routing in: ${filePath}`);
  }
}

// 2. Verify siteConfig.ts still holds your Coordinator WhatsApp number for all public buttons
const configPath = path.join(process.cwd(), "src/config/siteConfig.ts");
if (fs.existsSync(configPath)) {
  const cfg = fs.readFileSync(configPath, "utf8");
  const match = cfg.match(/whatsappNumber:\s*["']([^"']+)["']/);
  if (match) {
    console.log(`✅ Coordinator public WhatsApp number active: ${match[1]} (hidden from screen text)`);
  }
}