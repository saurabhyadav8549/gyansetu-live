import fs from "fs";

const filePath = "src/app/join-teacher/page.tsx";
let code = fs.readFileSync(filePath, "utf8");

if (!code.includes("teacherAddress")) {
  // 1. Add teacherAddress state right after teachingMode
  code = code.replace(
    'const [teachingMode, setTeachingMode] = useState("Online Live Only");',
    `const [teachingMode, setTeachingMode] = useState("Online Live Only");
  const [teacherAddress, setTeacherAddress] = useState("");`
  );

  // 2. Include locality/address in city payload when offline mode is selected
  code = code.replace(
    'city: siteConfig.enableOfflineTuition ? `${city} (${teachingMode})` : city,',
    `city: siteConfig.enableOfflineTuition
            ? teachingMode !== "Online Live Only" && teacherAddress.trim()
              ? \`\${city} — \${teacherAddress.trim()} (\${teachingMode})\`
              : \`\${city} (\${teachingMode})\`
            : city,`
  );

  // 3. Show Full Address / Locality input box when Offline or Both is chosen
  const targetBlock = `                    </div>
                  </div>
                )}`;

  const replacementBlock = `                    </div>
                    {teachingMode !== "Online Live Only" && (
                      <div className="mt-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Current Locality / Full Address (For Nearby Home Tuition Matching) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Lanka, Sigra, DDU Nagar, Chandauli Bazar..."
                          value={teacherAddress}
                          onChange={(e) => setTeacherAddress(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    )}
                  </div>
                )}`;

  code = code.replace(targetBlock, replacementBlock);

  fs.writeFileSync(filePath, code, "utf8");
  console.log("✅ Added conditional Full Address / Locality field for offline tutors!");
} else {
  console.log("ℹ️ teacherAddress already exists in join-teacher page.");
}