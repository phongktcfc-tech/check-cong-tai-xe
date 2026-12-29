// báo kết quả về Telegram, kèm nút Duyệt / Bỏ khi có bản sửa
const fs = require("fs");
const e = process.env;
let summary = "";
try {
  const log = JSON.parse(fs.readFileSync(e.EXEC_FILE, "utf8"));
  summary = log.filter((x) => x.type === "result").pop()?.result ?? "";
} catch {}
const body = { chat_id: e.CHAT_ID, text: "" };
if (e.STATE === "plan") {
  body.text = `📝 Yêu cầu:\n${e.REQ}\n\nEm chốt lại:\n${summary.slice(0, 1500)}\n\nĐúng chưa anh?`;
  body.reply_markup = { inline_keyboard: [[
    { text: "✅ Đúng, sửa đi", callback_data: "go" },
    { text: "❌ Chưa đúng", callback_data: "skip" },
  ]] };
  if (e.MSG_ID) body.reply_parameters = { message_id: Number(e.MSG_ID), allow_sending_without_reply: true };
} else if (e.STATE === "none") body.text = `Claude không sửa gì.\n\n${summary}`;
else if (e.STATE !== "ok") body.text = `⚠ Claude chưa sửa được. Chi tiết: ${e.RUN_URL}`;
else {
  body.text = `Claude đã sửa xong:\n\n${summary.slice(0, 3000)}\n\nXem thay đổi: ${e.DIFF_URL}`;
  body.reply_markup = { inline_keyboard: [[
    { text: "✅ Duyệt", callback_data: `ok:${e.RUN_ID}:${e.SHA}` },
    { text: "❌ Bỏ", callback_data: `no:${e.RUN_ID}:${e.SHA}` },
  ]] };
}
body.text = body.text.slice(0, 4000);
fetch(`https://api.telegram.org/bot${e.BOT_TOKEN}/sendMessage`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
}).then(async (r) => {
  if (!r.ok) { console.error("Telegram", r.status, await r.text()); process.exit(1); }
  // ghim bản chốt ý để bot nhớ: tin nhắn tiếp theo được hiểu là nói thêm
  if (e.STATE === "plan") await fetch(`https://api.telegram.org/bot${e.BOT_TOKEN}/pinChatMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: e.CHAT_ID, message_id: (await r.json()).result.message_id, disable_notification: true }),
  });
});
