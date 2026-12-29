// báo kết quả về Telegram, kèm nút Duyệt / Bỏ khi có bản sửa
const fs = require("fs"), path = require("path");
const e = process.env;
let summary = "";
try {
  const log = JSON.parse(fs.readFileSync(e.EXEC_FILE, "utf8"));
  summary = log.filter((x) => x.type === "result").pop()?.result ?? "";
} catch {}
summary = summary.replace(/^\W*CHUP:.*$/m, "").trim();
let files = [];
try { files = JSON.parse(fs.readFileSync(path.join(e.SHOTS, "ketqua.json"), "utf8")).files; } catch {}
const api = (method, init) => fetch(`https://api.telegram.org/bot${e.BOT_TOKEN}/${method}`, { method: "POST", ...init });

// gửi ảnh trước, tin có nút Duyệt sau; trả về false nếu không gửi được ảnh nào
async function sendShots() {
  if (!files.length) return false;
  const f = new FormData();
  f.append("chat_id", e.CHAT_ID);
  files.forEach((x, i) => f.append("p" + i, new Blob([fs.readFileSync(path.join(e.SHOTS, x.f))], { type: "image/png" }), x.f));
  if (files.length === 1) { f.append("photo", "attach://p0"); f.append("caption", files[0].caption); }
  else f.append("media", JSON.stringify(files.map((x, i) => ({ type: "photo", media: "attach://p" + i, caption: x.caption }))));
  const r = await api(files.length === 1 ? "sendPhoto" : "sendMediaGroup", { body: f });
  if (!r.ok) console.error("Ảnh", r.status, await r.text());
  return r.ok;
}
const body = { chat_id: e.CHAT_ID, text: "" };
if (e.STATE === "plan") {
  body.text = `📝 Yêu cầu:\n${e.REQ}\n\nEm chốt lại:\n${summary.slice(0, 1500)}\n\nĐúng chưa anh?`;
  body.reply_markup = { inline_keyboard: [[
    { text: "✅ Đúng, sửa đi", callback_data: "go" },
    { text: "❌ Chưa đúng", callback_data: "skip" },
  ]] };
  if (e.MSG_ID) body.reply_parameters = { message_id: Number(e.MSG_ID), allow_sending_without_reply: true };
} else if (e.STATE === "none") body.text = `Claude không sửa gì.\n\n${summary}`;
else if (e.STATE === "err") body.text = `⚠ Em đã sửa nhưng mở thử thì app báo lỗi, nên em không đưa anh duyệt. App của anh vẫn như cũ. Anh nhắn lại yêu cầu để em làm lại.\n\nChi tiết: ${e.RUN_URL}`;
else if (e.STATE !== "ok") body.text = `⚠ Claude chưa sửa được. Chi tiết: ${e.RUN_URL}`;
else {
  body.text = `Claude đã sửa xong:\n\n${summary.slice(0, 3000)}\n\nXem thay đổi: ${e.DIFF_URL}`;
  body.reply_markup = { inline_keyboard: [[
    { text: "✅ Duyệt", callback_data: `ok:${e.RUN_ID}:${e.SHA}` },
    { text: "❌ Bỏ", callback_data: `no:${e.RUN_ID}:${e.SHA}` },
  ]] };
}
(async () => {
  if (e.STATE === "ok") {
    const sent = await sendShots().catch((x) => (console.error(x), false));
    body.text = body.text.replace("\n\nXem thay đổi:", sent
      ? "\n\n📸 Ảnh ở trên là app chạy với dữ liệu giả, khung đỏ (nếu có) là chỗ thay đổi.\n\nXem thay đổi:"
      : "\n\n⚠ Lần này không có ảnh chụp, anh xem kỹ trước khi duyệt.\n\nXem thay đổi:");
  }
  body.text = body.text.slice(0, 4000);
  const r = await api("sendMessage", { headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) { console.error("Telegram", r.status, await r.text()); process.exit(1); }
  // ghim bản chốt ý để bot nhớ: tin nhắn tiếp theo được hiểu là nói thêm
  if (e.STATE === "plan") await api("pinChatMessage", {
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: e.CHAT_ID, message_id: (await r.json()).result.message_id, disable_notification: true }),
  });
})();
