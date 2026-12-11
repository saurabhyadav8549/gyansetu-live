import fs from "fs";
import path from "path";

const MY_NUMBER = "7991548549"; // <-- यहाँ अपना 10 अंकों का नंबर डालें (जैसे "9876543210")

if (!/^\d{10}$/.test(MY_NUMBER)) {
  console.error("❌ कृपया MY_NUMBER में सही 10 अंकों का मोबाइल नंबर डालें!");
  process.exit(1);
}

// 1. Update siteConfig.ts: keep whatsappNumber active for wa.me links, hide visible phoneDisplay
const siteConfigPath = path.join(process.cwd(), "src/config/siteConfig.ts");
let configCode = fs.readFileSync(siteConfigPath, "utf8");

configCode = configCode
  .replace(/whatsappNumber:\s*["'][^"']+["']/, `whatsappNumber: "91${MY_NUMBER}"`)
  .replace(/phoneDisplay:\s*["'][^"']+["']/, `phoneDisplay: "Chat on WhatsApp"`);

fs.writeFileSync(siteConfigPath, configCode, "utf8");
console.log("✅ Updated siteConfig.ts: Hidden visible phone number, kept direct wa.me redirect");

// 2. Scan src/ files: keep wa.me/91XXXXXXXXXX intact, replace any visible +91-XXXXXXXXXX text
function cleanVisibleNumbers(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      cleanVisibleNumbers(fullPath);
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      let content = fs.readFileSync(fullPath, "utf8");
      const updated = content
        .replace(new RegExp(`\\+91[-\\s]?${MY_NUMBER}`, "g"), "Chat on WhatsApp")
        .replace(/\+91[-\s]?9876543210/g, "Chat on WhatsApp")
        .replace(/919876543210/g, `91${MY_NUMBER}`);

      if (updated !== content) {
        fs.writeFileSync(fullPath, updated, "utf8");
        console.log(`✅ Cleaned visible number in ${fullPath}`);
      }
    }
  }
}

cleanVisibleNumbers(path.join(process.cwd(), "src"));
console.log("🎉 Done! अब वेबसाइट पर नंबर नहीं दिखेगा, सिर्फ़ WhatsApp बटन दबाने पर सीधी चैट खुलेगी।");