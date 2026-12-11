import fs from "fs";

const filePath = "src/components/RequestForm.tsx";
let code = fs.readFileSync(filePath, "utf8");

if (code.includes("Parent WhatsApp Number *")) {
  code = code.replace(
    "Parent WhatsApp Number *",
    "Parent / Student WhatsApp Number *"
  );
  code = code.replace(
    'placeholder="10-digit mobile number"',
    'placeholder="10-digit active WhatsApp number"'
  );
  fs.writeFileSync(filePath, code, "utf8");
  console.log("✅ Updated label to 'Parent / Student WhatsApp Number *' in RequestForm.tsx!");
} else {
  console.log("ℹ️ Label already updated or not found in RequestForm.tsx.");
}