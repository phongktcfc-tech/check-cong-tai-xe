// mở bản cũ và bản mới bằng dữ liệu giả, bắt lỗi, chụp những màn hình có thay đổi để chủ app xem trước khi duyệt
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const { chromium } = require("playwright-core");
const OUT = process.env.OUT, NOW = Date.now(), URL0 = "https://app.test/";
const SIZES = { "Máy tính": { width: 1280, height: 900 }, "Điện thoại": { width: 390, height: 844 } };

// dòng cuối câu trả lời của Claude: CHUP: tab=maint; bam=#nut
let hint = {};
try {
  const log = JSON.parse(fs.readFileSync(process.env.EXEC_FILE, "utf8"));
  const m = /^\W*CHUP:\s*tab=(\w+)(?:\s*;\s*bam=([^\n`]+))?/m.exec(log.filter((x) => x.type === "result").pop()?.result ?? "");
  if (m) hint = { tab: m[1], click: m[2]?.trim() };
} catch {}

const day = (n) => new Date(NOW + n * 864e5).toISOString().slice(0, 10);
function fakeData() {
  const S = { roster: {}, days: {}, phones: {}, k: 0.85, low: 50, types: {}, typesFrom: "dữ liệu giả", maint: {}, dk: {}, budget: {} };
  const names = ["An", "Bình", "Chi", "Dũng", "Giang", "Hà", "Khoa", "Lan", "Minh", "Nga", "Phúc", "Quân"];
  const dates = Array.from({ length: 10 }, (_, i) => day(i - 10));
  dates.forEach((d) => (S.days[d] = {}));
  names.forEach((n, i) => {
    const id = String(90000001 + i), ten = "Tài xế " + n, bks = `65Z-000.${String(i + 1).padStart(2, "0")}`, k = bks.replace(/\W/g, "").toLowerCase();
    const rto = i > 9, model = i % 3 ? "VF5" : "LIMOGREEN";
    S.roster[id] = { ten, bks, model, ...(rto && { rto: 1 }) };
    S.phones[id] = "09000000" + String(i + 1).padStart(2, "0");
    S.types[id] = { t: rto ? "rto" : "car", ten, phone: S.phones[id], bks, depot: "Depot mẫu", team: "Tổ xe mẫu", con: "Hoạt động", acc: "Hoạt động" };
    dates.forEach((d, j) => {
      const off = (i + j) % 7 === 0, bad = i < 5 && j > 9 - i;
      const ds = off ? 0 : bad ? 120000 + i * 9000 : 650000 + ((i * 7 + j * 13) % 10) * 40000;
      S.days[d][id] = { bks, model, mh: rto ? "RTO" : "Hữu cơ", ma: off ? "OFF" : bad ? "KL" : "X", ten: off ? "Nghỉ" : bad ? "Không lương" : "Đi làm", ds,
        cong: off || bad ? 0 : 1, ar: 92, cr: 90, cuoc: off ? 0 : 12, online: off ? "" : bad ? "5h20" : "9h30", vd: off ? "" : "7h10" };
    });
    const since = [15600, 14700, 3000, 9000][i % 4], done = 30000;
    if (i < 11) S.maint[k] = { plate: bks, model, odo: done + since, date: day(-2), avg: 180, done, ...(i % 4 === 1 && { plan: { date: day(3), level: 45000, cost: 1500000 } }) };
    if (i < 11) S.dk[k] = { plate: bks, exp: day([-5, 12, 200, 90][i % 4]) };
    if (i % 4 === 1) (S.budget[day(0).slice(0, 7)] ??= {})[k] = 1500000;
  });
  S.sel = dates.at(-1);
  S.wallet = { day: day(0), items: { 90000011: 350000 } };
  const cars = {};
  ["", "", "Tài xế An"].forEach((driver, i) => (cars["VINMAU" + i] = { vin: "VINMAU" + i, plate: "65Z-001.0" + i, driver, model: "VF5", l1: "Xe chờ làm thủ tục", l2: i ? "Xe vận doanh" : "Xe đang làm thủ tục", l3: i ? "" : "Xe chờ đăng kiểm", team: "Tổ xe mẫu" }));
  S.fleetIn = { file: "dữ liệu giả", at: day(0), cars };
  S.handover = { file: "dữ liệu giả", date: day(0), rows: [{ sap: "", name: "Khách mẫu", phone: "0900000099", model: "VF5", color: "Trắng", plate: "65Z-001.00", vin: "VINMAU0", seller: "", sign1: "Đã ký", sign2: "" }] };
  return JSON.stringify(S);
}

// trả về { errors, tabs, shots: { "tab|cỡ": ảnh } }
async function visit(browser, html, only) {
  const errors = new Set(), shots = {}, tabs = {}, data = fakeData();
  for (const [size, viewport] of Object.entries(SIZES)) {
    const ctx = await browser.newContext({ viewport, locale: "vi-VN", timezoneId: "Asia/Ho_Chi_Minh", serviceWorkers: "block", reducedMotion: "reduce" });
    await ctx.route("**/*", (r) => {
      const u = r.request().url();
      if (u === URL0) return r.fulfill({ contentType: "text/html; charset=utf-8", body: html });
      // tài khoản giả: trả dữ liệu mẫu, còn lại không cho ra mạng
      if (u.includes("/rest/v1/checkcong_data")) return r.fulfill({ json: [{ data: JSON.parse(data), updated_at: "2026-01-01T00:00:00Z" }], headers: { "access-control-allow-origin": "*" } });
      return r.abort();
    });
    const open = async (login) => {
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.add(e.message));
      await page.clock.setFixedTime(NOW);
      await page.addInitScript(([login, exp]) => {
        localStorage.clear();
        if (!login) return;
        localStorage.setItem("checkcong.auth", JSON.stringify({ access: "gia", refresh: "gia", exp, email: "mau@checkcong.local", uid: "gia" }));
      }, [login, NOW + 9e8]);
      await page.goto(URL0);
      // dòng ngoài màn hình được trình duyệt đoán chiều cao, làm trang dài ngắn thất thường: tắt đi khi chụp
      await page.addStyleTag({ content: "*{content-visibility:visible!important}" });
      await page.waitForTimeout(400);
      return page;
    };
    // kéo khung nhìn dài bằng trang rồi chụp tới khi hai lần liền giống nhau, để thanh đáy không nhảy chỗ
    const snap = async (page) => {
      // vừa bấm mở hộp thì chụp đúng khung nhìn như người dùng thấy
      if (!only) await page.setViewportSize({ width: viewport.width, height: Math.min(8000, Math.max(viewport.height, await page.evaluate(() => document.documentElement.scrollHeight))) });
      let last, img;
      for (let i = 0; i < 5 && !(last && last.equals(img)); i++) {
        last = img;
        await page.waitForTimeout(80);
        img = await page.screenshot({ animations: "disabled", caret: "hide" });
      }
      await page.setViewportSize(viewport);
      return img;
    };
    if (!only) {
      const p = await open(false);
      tabs.dangnhap = "Đăng nhập";
      shots["dangnhap|" + size] = await snap(p);
      await p.close();
    }
    const page = await open(true);
    const list = await page.$$eval("#tabs [data-t]", (b) => b.map((x) => [x.dataset.t, x.textContent.replace(/\d+\s*$/, "").trim()]));
    if (!list.length) errors.add("Không hiện được các tab");
    for (const [t, name] of list) {
      if (only && t !== only.tab) continue;
      tabs[t] = name;
      await page.click(`#tabs [data-t="${t}"]`, { timeout: 5000 }).catch(() => errors.add("Không bấm được tab " + name));
      if (only) await page.click(only.click, { timeout: 3000 }).then(() => page.waitForTimeout(300), () => {});
      shots[t + "|" + size] = await snap(page);
    }
    await ctx.close();
  }
  return { errors, tabs, shots };
}

// khoanh đỏ chỗ khác nhau, cắt quanh chỗ đó; null = giống hệt
const mark = (page, a, b) => page.evaluate(async ([a, b]) => {
  const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "data:image/png;base64," + s; });
  const n = await load(b), o = a && (await load(a)), W = n.width, H = Math.max(n.height, o ? o.height : 0);
  const px = (i) => { const c = new OffscreenCanvas(W, H).getContext("2d"); c.drawImage(i, 0, 0); return new Uint32Array(c.getImageData(0, 0, W, H).data.buffer); };
  // chia ô 16px, ô khác nhau nằm gần nhau thì gộp thành một khung
  const C = 16, cols = Math.ceil(W / C), cells = new Set(), boxes = [];
  let y0 = 0, y1 = 0;
  if (o) {
    const p = px(o), q = px(n);
    for (let i = 0; i < q.length; i++) if (p[i] !== q[i]) cells.add(((i / W / C) | 0) * cols + (((i % W) / C) | 0));
    if (!cells.size) return null;
    while (cells.size) {
      const [first] = cells, todo = [first], x = [], y = [];
      cells.delete(first);
      while (todo.length) {
        const c = todo.pop(), cx = c % cols, cy = (c / cols) | 0;
        x.push(cx); y.push(cy);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
          const k = (cy + dy) * cols + cx + dx;
          if (cx + dx >= 0 && cx + dx < cols && cells.delete(k)) todo.push(k);
        }
      }
      const lo = (v) => v.reduce((m, t) => Math.min(m, t)), hi = (v) => v.reduce((m, t) => Math.max(m, t));
      boxes.push([lo(x) * C, lo(y) * C, (hi(x) + 1) * C, (hi(y) + 1) * C]);
    }
    y0 = Math.min(...boxes.map((v) => v[1]));
    y1 = Math.max(...boxes.map((v) => v[3]));
  }
  const h = Math.min(n.height, Math.max(800, Math.min(1500, y1 - y0 + 300)));
  const top = Math.max(0, Math.min(y0 - 150, n.height - h));
  const c = document.createElement("canvas"); c.width = W; c.height = h;
  const g = c.getContext("2d"); g.drawImage(n, 0, -top);
  g.strokeStyle = "#e11"; g.lineWidth = 3;
  for (const [l, t, r, d] of boxes) if ((r - l) * (d - t) < W * h * 0.6) g.strokeRect(Math.max(2, l - 4), t - top - 4, Math.min(W - 4, r - l + 8), d - t + 8);
  return c.toDataURL("image/png").split(",")[1];
}, [a && a.toString("base64"), b.toString("base64")]);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const before = process.env.OLD_HTML ? fs.readFileSync(process.env.OLD_HTML, "utf8") : execSync("git show HEAD:index.html", { maxBuffer: 1e8 }).toString();
  const after = fs.readFileSync("index.html", "utf8");
  const browser = await chromium.launch({ channel: process.env.CHANNEL || "chrome" });
  const old = await visit(browser, before), now = await visit(browser, after);
  const errors = [...now.errors].filter((e) => !old.errors.has(e));
  const changed = Object.keys(now.tabs).filter((t) => Object.keys(SIZES).some((s) => !old.shots[t + "|" + s]?.equals(now.shots[t + "|" + s])));
  // thay đổi hiện ở khắp nơi (ví dụ nút nổi) thì chụp một tab là đủ
  let pick = changed.length > 3 ? [changed.find((t) => t === "today") ?? changed[0]] : changed;
  if (now.tabs[hint.tab]) pick = [hint.tab, ...(changed.length > 3 && changed.includes(hint.tab) ? [] : pick)];
  const page = await browser.newPage(), files = [], done = new Set();
  const add = async (a, b, caption) => {
    const img = await mark(page, a, b);
    if (!img || files.length >= 8 || done.has(img)) return;
    done.add(img);
    const f = `${files.length}.png`;
    fs.writeFileSync(path.join(OUT, f), Buffer.from(img, "base64"));
    files.push({ f, caption });
  };
  if (hint.click && now.tabs[hint.tab]) {
    const o = await visit(browser, before, hint), n = await visit(browser, after, hint);
    n.errors.forEach((e) => o.errors.has(e) || old.errors.has(e) || errors.includes(e) || errors.push(e));
    for (const s in SIZES) await add(o.shots[hint.tab + "|" + s], n.shots[hint.tab + "|" + s], `${s} · ${now.tabs[hint.tab]} (sau khi bấm)`);
  }
  for (const t of new Set(pick)) for (const s in SIZES) await add(old.shots[t + "|" + s], now.shots[t + "|" + s], `${s} · ${now.tabs[t]}`);
  await browser.close();
  fs.writeFileSync(path.join(OUT, "ketqua.json"), JSON.stringify({ errors, files }));
  console.log("Lỗi mới:", errors, "Đổi:", changed, "Ảnh:", files.map((x) => x.caption));
})().catch((e) => { console.error(e); process.exit(1); });
