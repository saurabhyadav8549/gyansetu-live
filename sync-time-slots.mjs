import fs from "fs";
import path from "path";

function syncSlotsInDir(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      syncSlotsInDir(fullPath);
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      let content = fs.readFileSync(fullPath, "utf8");
      const updated = content
        .replace(/Morning \(7 AM – 10 AM\)/g, "Early Morning (6:00 AM – 7:15 AM)")
        .replace(/Afternoon \(3 PM – 5 PM\)/g, "Afternoon (3:30 PM – 5:30 PM)")
        .replace(/Evening \(5 PM – 8 PM\)/g, "Evening (5:30 PM – 7:30 PM)")
        .replace(/Night \(8 PM – 10 PM\)/g, "Night (7:30 PM – 9:30 PM)");

      if (updated !== content) {
        fs.writeFileSync(fullPath, updated, "utf8");
        console.log(`✅ Synced time slots in: ${fullPath}`);
      }
    }
  }
}

syncSlotsInDir(path.join(process.cwd(), "src"));
console.log("🎉 पूरी वेबसाइट (Student और Tutor दोनों फॉर्म) में नए टाइम स्लॉट्स सिंक हो गए हैं!");