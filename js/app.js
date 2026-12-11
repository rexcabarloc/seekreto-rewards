// ===== PASTE YOUR TWO VALUES HERE (Supabase > Project Settings > API) =====
// ===== PASTE YOUR TWO VALUES HERE (Supabase > Project Settings > API) =====
const SUPABASE_URL = "https://cnnmiksnmoyxfaifqsnk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_CkXuUbl0YZnsM9HKugHaUw_mdwqKAYc";
// ========================================================================
const GOAL = 10, DAILY = 2;
const app = document.getElementById("app");
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let stream = null;
const base = () => location.href.split("#")[0];
const phone10 = s => String(s || "").replace(/\D/g, "").slice(-10);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const getMine = () => {
  try {
    const cookie = document.cookie.split("; ").find(item => item.startsWith("sk_card="));
    if (cookie) return decodeURIComponent(cookie.slice("sk_card=".length));
    const stored = localStorage.getItem("sk_card");
    if (stored) setMine(stored);
    return stored;
  } catch (e) { return null }
};
const setMine = v => {
  try {
    document.cookie = `sk_card=${encodeURIComponent(v)}; Max-Age=2592000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    if (document.cookie.split("; ").some(item => item === `sk_card=${encodeURIComponent(v)}`)) {
      try { localStorage.removeItem("sk_card") } catch (e) {}
      return;
    }
  } catch (e) {}
  try { localStorage.setItem("sk_card", v) } catch (e) {}
};
const clearMine = () => {
  try { document.cookie = `sk_card=; Max-Age=0; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}` } catch (e) {}
  try { localStorage.removeItem("sk_card") } catch (e) {}
};
function qr(el, text, size = 180) { el.innerHTML = ""; new QRCode(el, { text, width: size, height: size, correctLevel: QRCode.CorrectLevel.M }) }
function stop() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null } }

function badgeForStamps(stamps) {
  if (stamps >= 21) return "Drink Legend 👑";
  if (stamps >= 16) return "Gold Member ✨";
  if (stamps >= 11) return "Stamp Master 🎯";
  if (stamps >= 7) return "Flavor Hunter 🍹";
  if (stamps >= 4) return "Daily Drinker ☕";
  if (stamps >= 1) return "Newbie Sipper 🧋";
  return "No badge yet";
}

async function showNote() {
  try {
    const { data } = await sb.from("announcement").select("text").eq("id", 1).maybeSingle();
    const anchor = app.querySelector(".reward-card") || app.querySelector("h1");
    if (!data || !data.text || !anchor) return;
    const note = document.createElement("div");
    note.className = "card note";
    note.textContent = data.text;
    anchor.insertAdjacentElement("afterend", note);
  } catch (e) {}
}

function home() {
  app.innerHTML = `<section class="splash">
  <h1 class="brand"><img src="images/logo-alt.png" alt="Seekreto Steak & Coffee Bar"></h1>
  <a class="btn" href="#join">Register</a>
  <a class="btn alt" href="#login">Member Login</a>
  </section>`;
}

function pinField(id, auto) {
  return `<label>${id === "pin" ? "4-digit PIN" : ""}</label><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="${auto}">`;
}

function join() {
  app.innerHTML = `<h1>Join rewards</h1><p>Name, mobile number and a 4-digit PIN.</p>
  <div class="card"><label>Name</label><input id="n" autocomplete="name">
  <label>Mobile number</label><input id="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="09XX XXX XXXX">
  ${pinField("pin", "new-password")}
  <button id="go">Register</button><div class="msg" id="m"></div></div>
  <a class="btn alt" href="#login">Already a member? Log in</a>`;
  document.getElementById("go").onclick = async () => {
    const name = document.getElementById("n").value.trim(), ph = phone10(document.getElementById("p").value), pin = document.getElementById("pin").value, m = document.getElementById("m");
    if (!name || ph.length < 10) { m.textContent = "Enter your name and a valid mobile number."; return }
    if (!/^\d{4}$/.test(pin)) { m.textContent = "The PIN must be 4 digits."; return }
    m.textContent = "Registering...";
    const { data, error } = await sb.rpc("register_member", { p_name: name, p_phone: ph, p_pin: pin });
    if (error) { m.textContent = /already_registered/.test(error.message) ? "This number is already registered. Use Log in below." : "Something went wrong. Try again."; return }
    setMine(data); location.hash = "card";
  };
}

function login() {
  app.innerHTML = `<h1>Member log in</h1><p>Use the mobile number and PIN you registered with.</p>
  <div class="card"><label>Mobile number</label><input id="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="09XX XXX XXXX">
  ${pinField("pin", "current-password")}
  <button id="go">Log in</button><div class="msg" id="m"></div></div>
  <a class="btn alt" href="#join">New here? Register</a>`;
  document.getElementById("go").onclick = async () => {
    const ph = phone10(document.getElementById("p").value), pin = document.getElementById("pin").value, m = document.getElementById("m");
    if (ph.length < 10 || !/^\d{4}$/.test(pin)) { m.textContent = "Enter your mobile number and 4-digit PIN."; return }
    m.textContent = "Logging in...";
    const { data, error } = await sb.rpc("login_member", { p_phone: ph, p_pin: pin });
    if (error || !data) { m.textContent = "Wrong number or PIN. After 5 wrong tries you must wait 15 minutes."; return }
    setMine(data); location.hash = "card";
  };
}

async function card() {
  const id = getMine(); if (!id || !UUID.test(id)) { location.hash = "login"; return }
  const { data, error } = await sb.rpc("get_card", { p_id: id });
  const m = data && data[0];
  if (error || !m) { app.innerHTML = `<h1>Card not found</h1><p>Register again or ask staff.</p><a class="btn" href="#join">Register</a>`; return }
  const stamps = Math.min(GOAL, Math.max(0, Number(m.stamps) || 0));
  const dots = Array.from({ length: GOAL }, (_, i) => `<div class="stamp ${i < stamps ? "is-earned" : ""}"${i < stamps ? ` aria-label="Stamp ${i + 1} collected"` : ` aria-label="Stamp ${i + 1} not yet collected"`}><img src="images/${i < stamps ? "logo-eye-alt.png" : "logo-eye.png"}" alt=""></div>`).join("");
  app.innerHTML = `<header class="wallet-header"><h1>Wallet</h1><span class="member-badge" id="member-badge" aria-live="polite">Loading badge...</span></header>
  <section class="reward-card" aria-label="Seekreto rewards card">
    <div class="reward-card-top">
      <div class="merchant"><img src="images/logo-alt.png" alt="Seekreto Steak & Coffee Bar"></div>
      <div class="stamp-count"><span>Stamps</span><strong>${stamps}/${GOAL}</strong></div>
    </div>
    <div class="stamp-grid" aria-label="${stamps} of ${GOAL} stamps collected">${dots}</div>
    <div class="reward-details">
      <div><span class="detail-label">Cardholder</span><strong>${esc(m.name)}</strong></div>
      <div class="reward-name"><span class="detail-label">Reward</span><strong>Free drink</strong></div>
    </div>
    <div class="qr-panel"><div id="qr"></div><span>Powered by Seekreto</span></div>
  </section>
  <div class="wallet-actions"><button class="alt" id="rf">Refresh stamps</button><button class="alt" id="lo">Log out</button></div>`;
  qr(document.getElementById("qr"), id, 116);
  const badge = document.getElementById("member-badge");
  const { data: badgeData, error: badgeError } = await sb.rpc("get_lifetime_stamps", { p_id: id });
  const lifetimeStamps = Array.isArray(badgeData) && badgeData.length
    ? Number(badgeData[0].total_stamps)
    : NaN;
  if (badgeError || !Number.isFinite(lifetimeStamps)) {
    badge.textContent = "Badge setup needed";
    badge.title = "Run supabase/lifetime-badge.sql in the Supabase SQL Editor.";
    console.error("Could not load lifetime stamp count.", badgeError || "Count was not returned.");
  } else {
    badge.textContent = badgeForStamps(Math.max(lifetimeStamps, stamps));
  }
  await showNote();
  document.getElementById("rf").onclick = card;
  document.getElementById("lo").onclick = () => { clearMine(); location.hash = "home" };
}

async function staff() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    app.innerHTML = `<h1>Staff login</h1><div class="card"><label>Email</label><input id="e" type="email" autocomplete="username">
    <label>Password</label><input id="pw" type="password" autocomplete="current-password"><button id="ok">Sign in</button><div class="msg" id="m"></div></div>`;
    document.getElementById("ok").onclick = async () => {
      const { error } = await sb.auth.signInWithPassword({ email: document.getElementById("e").value.trim(), password: document.getElementById("pw").value });
      if (error) document.getElementById("m").textContent = "Wrong email or password."; else staff();
    };
    return;
  }
  app.innerHTML = `<h1>Scan member</h1>
  <div class="card"><video id="v" playsinline muted></video><canvas id="c" hidden></canvas>
  <button class="alt" id="cam">Start camera</button><div class="small" id="cs"></div></div>
  <div class="card"><label>Or type mobile number</label><input id="ph" type="tel" inputmode="tel"><button class="alt" id="find">Find member</button></div>
  <div id="res"></div>
  <div class="card"><b>Transaction log</b><div id="log" class="small">Loading...</div></div>
  <div class="card"><b>Announcement</b><p class="small tight">Shown to members on their card.</p>
  <textarea id="an" rows="3" maxlength="300"></textarea>
  <button id="ansave">Publish</button><button class="alt" id="anclr">Clear</button><div class="msg" id="anm"></div></div>
  <button class="alt" id="out">Sign out</button>`;
  const announcementLoad = sb.from("announcement").select("text").eq("id", 1).maybeSingle().then(({ data }) => {
    const field = document.getElementById("an");
    if (data && field) field.value = data.text;
  });
  const publishAnnouncement = async text => {
    const { error } = await sb.from("announcement").upsert({ id: 1, text, updated_at: new Date().toISOString() });
    document.getElementById("anm").textContent = error ? "Could not save. Sign in again." : (text ? "Published." : "Cleared.");
  };
  document.getElementById("ansave").onclick = () => publishAnnouncement(document.getElementById("an").value.trim());
  document.getElementById("anclr").onclick = () => {
    document.getElementById("an").value = "";
    publishAnnouncement("");
  };
  document.getElementById("cam").onclick = scan;
  document.getElementById("find").onclick = () => lookup("phone", phone10(document.getElementById("ph").value));
  document.getElementById("out").onclick = async () => { await sb.auth.signOut(); location.hash = "home" };
  await Promise.all([announcementLoad, loadLog()]);
}

async function scan() {
  const v = document.getElementById("v"), c = document.getElementById("c"), cs = document.getElementById("cs");
  if (typeof jsQR === "undefined") { cs.textContent = "Scanner failed to load. Check your connection and reload."; return }
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } }) }
  catch (e) { cs.textContent = "Camera blocked. Allow camera access in the browser, or type the number."; return }
  v.srcObject = stream; await v.play(); cs.textContent = "Point at the member code.";
  const ctx = c.getContext("2d", { willReadFrequently: true });
  (function tick() {
    if (!stream) return;
    if (v.videoWidth) {
      const s = Math.min(1, 640 / v.videoWidth);
      c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); ctx.drawImage(v, 0, 0, c.width, c.height);
      const r = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" });
      if (r) {
        if (UUID.test(r.data)) { stop(); lookup("id", r.data); return }
        cs.textContent = "Read a code, but it is not a member card: " + r.data.slice(0, 40);
      }
    }
    requestAnimationFrame(tick);
  })();
}

async function loadLog() {
  const el = document.getElementById("log");
  if (!el) return;
  const { data, error } = await sb.from("transactions").select("*").order("created_at", { ascending: false }).limit(30);
  if (error) { el.textContent = "Could not load the log."; return }
  if (!data.length) { el.textContent = "No transactions yet."; return }
  const fmt = value => new Date(value).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  el.innerHTML = data.map(row => `<div class="row"><div><b>${esc(row.member_name)}</b> ${row.action === "redeem" ? "redeemed a free drink" : `+1 stamp (${row.stamps_after}/${GOAL})`}<div class="small">Approved by ${esc(row.staff_email || "unknown")}</div></div><div class="small">${esc(fmt(row.created_at))}</div></div>`).join("");
}

const todayPH = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

async function lookup(col, val) {
  const res = document.getElementById("res");
  const { data: m, error: qe } = await sb.from("members").select("*").eq(col, val).maybeSingle();
  if (qe) { res.innerHTML = `<div class="card msg">Lookup error: ${esc(qe.message)}</div>`; return }
  if (!m) { res.innerHTML = `<div class="card msg">No member found.</div>`; return }
  const draw = (msg = "") => {
    const full = m.stamps >= GOAL;
    const today = m.stamp_day === todayPH() ? m.stamps_today : 0;
    const capped = today >= DAILY;
    res.innerHTML = `<div class="card"><b>${esc(m.name)}</b><div class="small">${esc(m.phone)}</div>
    <h1>${m.stamps} / ${GOAL} stamps</h1>
    <div class="small">Stamped today: ${today} / ${DAILY}</div>
    ${full ? `<button id="red">Redeem free drink</button>` : capped ? `<button disabled>Daily limit reached</button>` : `<button id="add">Add stamp</button>`}
    <div class="msg" id="m2">${esc(msg)}</div></div>`;
    const call = async (fn, successMessage) => {
      const { data, error } = await sb.rpc(fn, { p_id: m.id });
      if (error) {
        const message = error.message;
        draw(/daily_limit/.test(message) ? `Daily limit of ${DAILY} stamps reached.` : /card_full/.test(message) ? "Card is full. Redeem first." : /not_full/.test(message) ? "Card is not full yet." : "Failed. Sign in again.");
        return;
      }
      Object.assign(m, data);
      draw(successMessage);
      loadLog();
    };
    const add = document.getElementById("add"), redeem = document.getElementById("red");
    if (add) add.onclick = () => call("add_stamp", "Stamp added.");
    if (redeem) redeem.onclick = () => call("redeem_stamp", "Redeemed. Card reset.");
  };
  draw();
}

let routeVersion = 0;

async function route() {
  const version = ++routeVersion;
  const startedAt = performance.now();
  const loader = document.getElementById("loader");
  document.body.classList.toggle("wallet-view", location.hash.slice(1) === "card");
  stop();
  loader.classList.remove("is-hidden");
  try {
    if (SUPABASE_URL.startsWith("PASTE")) { app.innerHTML = `<h1>Setup needed</h1><p>Paste your Supabase URL and anon key at the top of this file.</p>`; return }
    const v = location.hash.slice(1) || "home";
    const memberId = getMine();
    if (v !== "staff" && v !== "card" && memberId && UUID.test(memberId)) {
      location.hash = "card";
      return;
    }
    await ({ home, join, login, card, staff }[v] || home)();
  } finally {
    const remaining = Math.max(0, 1000 - (performance.now() - startedAt));
    if (remaining) await new Promise(resolve => setTimeout(resolve, remaining));
    if (version === routeVersion) loader.classList.add("is-hidden");
  }
}
window.addEventListener("hashchange", route);
route();
