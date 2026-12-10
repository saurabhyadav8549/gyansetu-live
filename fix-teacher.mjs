import fs from "fs";

let code = fs.readFileSync("src/app/join-teacher/page.tsx", "utf8");

code = code.replace(
  'const [city: siteConfig.enableOfflineTuition ? `${city} (${teachingMode})` : city, setCity]',
  "const [city, setCity]"
);

code = code.replace(
  "          city,\n",
  '          city: siteConfig.enableOfflineTuition ? `${city} (${teachingMode})` : city,\n'
);

code = code.replace(
  "          city,\r\n",
  '          city: siteConfig.enableOfflineTuition ? `${city} (${teachingMode})` : city,\r\n'
);

fs.writeFileSync("src/app/join-teacher/page.tsx", code, "utf8");
console.log("✅ Fixed src/app/join-teacher/page.tsx successfully!");