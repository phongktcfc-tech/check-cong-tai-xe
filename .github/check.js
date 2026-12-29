// kiểm tra cú pháp mọi đoạn script trong index.html trước khi cho duyệt
const fs = require("fs"), vm = require("vm");
const html = fs.readFileSync("index.html", "utf8");
let n = 0;
for (const [, attr, code] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/\bsrc=/.test(attr) || /type="(?!module|text\/javascript)/.test(attr)) continue;
  new vm.Script(code);
  n++;
}
if (!n) throw new Error("Không thấy đoạn script nào");
console.log("OK", n);
