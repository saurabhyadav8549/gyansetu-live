import fs from "fs";

const filePath = "src/components/RequestForm.tsx";
let code = fs.readFileSync(filePath, "utf8");

// 1. Update default preferredTime state
code = code.replace(
  'const [preferredTime, setPreferredTime] = useState("Evening (5 PM – 8 PM)");',
  'const [preferredTime, setPreferredTime] = useState("Evening (5:30 PM – 7:30 PM)");'
);

// 2. Replace old time slot options with practical non-school slots
const oldOptions = `<option value="Afternoon (3 PM – 5 PM)">Afternoon (3 PM – 5 PM)</option>
              <option value="Evening (5 PM – 8 PM)">Evening (5 PM – 8 PM)</option>
              <option value="Night (8 PM – 10 PM)">Night (8 PM – 10 PM)</option>
              <option value="Morning (7 AM – 10 AM)">Morning (7 AM – 10 AM)</option>`;

const newOptions = `<option value="Afternoon (3:30 PM – 5:30 PM)">Afternoon (3:30 PM – 5:30 PM)</option>
              <option value="Evening (5:30 PM – 7:30 PM)">Evening (5:30 PM – 7:30 PM)</option>
              <option value="Night (7:30 PM – 9:30 PM)">Night (7:30 PM – 9:30 PM)</option>
              <option value="Early Morning (6:00 AM – 7:15 AM)">Early Morning (6:00 AM – 7:15 AM)</option>`;

if (code.includes(oldOptions)) {
  code = code.replace(oldOptions, newOptions);
  fs.writeFileSync(filePath, code, "utf8");
  console.log("✅ Updated non-school preferred time slots in RequestForm.tsx!");
} else {
  console.log("⚠️ Could not match exact old options block. Please check RequestForm.tsx.");
}