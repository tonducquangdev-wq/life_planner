const fs = require("fs");
const p = "D:/laragon/laragon/www/test_backend/Controller/api/duAnController.js";
let lines = fs.readFileSync(p, "utf8").split("\n");

// 1) Xóa try/catch quanh SuKien.updateOne trong vòng lặp lương của updateDuAn
let saveIdx = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === "await ca.save();") { saveIdx = i; break; }
}
if (saveIdx !== -1) {
  let j = saveIdx + 1;
  while (lines[j].trim() !== "}") j++;
  lines.splice(saveIdx + 1, j - saveIdx);
}

// 2) Xóa block "Đồng bộ cập nhật sự kiện lịch của Dự án" trong updateDuAn
let k = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("const suKien = await SuKien.findOne({ du_an_id: duAn._id, cong_viec_id: null, ca_lam_viec_id: null, is_deleted: false });")) { k = i; break; }
}
if (k !== -1) {
  let s = k;
  while (lines[s].trim() !== "try {") s--;
  if (lines[s - 1].includes("Đồng bộ cập nhật")) s--;
  let e = k;
  while (lines[e].trim() !== "} catch (eventErr) {") e++;
  e++;
  while (lines[e].trim() !== "}") e++;
  lines.splice(s, e - s + 1);
}

fs.writeFileSync(p, lines.join("\n"));
console.log("done");
