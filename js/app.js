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

const BADGE_TIERS = [
  {
    min: 1,
    title: "Newbie Sipper",
    emoji: "🌱",
    description: "You're just getting started on your drink journey. You've found something you love, but there's still a whole world of flavors waiting to be explored.",
    levelUp: "Keep collecting stamps and visiting regularly to become a Daily Drinker."
  },
  {
    min: 4,
    title: "Daily Drinker",
    emoji: "⚡",
    description: "Your drink runs are becoming a habit. The staff recognizes you, and your favorite order is becoming part of your daily routine.",
    levelUp: "Stay consistent and collect more stamps to unlock Flavor Hunter status."
  },
  {
    min: 7,
    title: "Flavor Hunter",
    emoji: "🧭",
    description: "You don't settle for ordinary. You're always searching for your next favorite drink and love exploring new flavors and specials.",
    levelUp: "Continue your flavor adventure and earn more badges to become a Stamp Master."
  },
  {
    min: 11,
    title: "Stamp Master",
    emoji: "🎯",
    description: "Most people stop after a reward. Not you. You've mastered the art of collecting stamps and know exactly how to maximize every visit.",
    levelUp: "Keep building your collection to earn exclusive Gold Member status."
  },
  {
    min: 16,
    title: "Gold Member",
    emoji: "✨",
    description: "Your loyalty shines bright. You've become one of our most valued customers and your dedication stands out from the crowd.",
    levelUp: "A few more badges and you'll reach legendary status."
  },
  {
    min: 21,
    title: "Drink Legend",
    emoji: "👑",
    description: "You've achieved ultimate status. Your dedication, countless visits, and passion for great drinks have earned you legendary recognition.",
    levelUp: "You've reached the top. Keep collecting stamps and enjoying your rewards as one of our legends."
  }
];

function badgeForStamps(stamps) {
  for (let i = BADGE_TIERS.length - 1; i >= 0; i--) {
    if (stamps >= BADGE_TIERS[i].min) return BADGE_TIERS[i];
  }
  return null;
}

function showBadgePopup(totalStamps, trigger) {
  const tier = badgeForStamps(totalStamps);
  const tierIndex = tier ? BADGE_TIERS.indexOf(tier) : -1;
  const nextTier = BADGE_TIERS[tierIndex + 1] || null;
  const modal = document.getElementById("badge-modal");
  const closeButton = document.getElementById("badge-popup-close");
  const nextBadge = document.getElementById("badge-next");
  const maxBadge = document.getElementById("badge-max");
  const shareButton = document.getElementById("badge-share");
  const shareStatus = document.getElementById("badge-share-status");

  document.getElementById("badge-popup-icon").textContent = tier ? tier.emoji : "✨";
  document.getElementById("badge-popup-title").textContent = tier ? tier.title : "Your first badge awaits";
  document.getElementById("badge-popup-kicker").textContent = `${totalStamps} lifetime ${totalStamps === 1 ? "stamp" : "stamps"} earned`;
  document.getElementById("badge-popup-description").textContent = tier
    ? tier.description
    : "Every great drink journey starts somewhere. Your first stamp is the start of a whole world of flavors to explore.";
  document.getElementById("badge-level-up").textContent = tier
    ? tier.levelUp
    : "Make a purchase, collect your first stamp, and unlock Newbie Sipper.";
  const unlockedTiers = BADGE_TIERS.filter(badgeTier => totalStamps >= badgeTier.min);
  const badgeTierSection = document.getElementById("badge-tier-section");
  badgeTierSection.hidden = unlockedTiers.length === 0;
  document.getElementById("badge-tier-list").innerHTML = unlockedTiers.map(badgeTier => {
    const isCurrent = badgeTier === tier;
    const status = isCurrent ? "Current" : "Unlocked";
    const stateClass = isCurrent ? "is-current" : "is-earned";
    return `<li class="badge-tier ${stateClass}"${isCurrent ? ' aria-current="step"' : ""}>
      <span class="badge-tier-icon" aria-hidden="true">${badgeTier.emoji}</span>
      <span class="badge-tier-name"><strong>${badgeTier.title}</strong><small>Unlocks at ${badgeTier.min} lifetime ${badgeTier.min === 1 ? "stamp" : "stamps"}</small></span>
      <span class="badge-tier-status">${status}</span>
    </li>`;
  }).join("");
  shareButton.hidden = !tier;
  shareStatus.textContent = "";
  shareButton.onclick = () => shareBadge(tier, totalStamps, shareButton, shareStatus);

  if (nextTier) {
    document.getElementById("badge-next-name").textContent = `${nextTier.emoji} ${nextTier.title}`;
    const remaining = Math.max(0, nextTier.min - totalStamps);
    document.getElementById("badge-next-progress").textContent = `${remaining} more ${remaining === 1 ? "stamp" : "stamps"} to unlock`;
    nextBadge.hidden = false;
    maxBadge.hidden = true;
  } else {
    nextBadge.hidden = true;
    maxBadge.hidden = false;
  }

  modal.hidden = false;
  document.body.classList.add("badge-modal-open");
  closeButton.focus();

  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("badge-modal-open");
    document.removeEventListener("keydown", onKeydown);
    trigger.focus();
  };
  const onKeydown = event => {
    if (event.key === "Escape") close();
    if (event.key === "Tab") {
      event.preventDefault();
      closeButton.focus();
    }
  };

  closeButton.onclick = close;
  modal.onclick = event => {
    if (event.target === modal) close();
  };
  document.addEventListener("keydown", onKeydown);
}

function badgeImageData(tier, totalStamps) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the badge image.");

  const background = context.createRadialGradient(540, 420, 80, 540, 540, 760);
  background.addColorStop(0, "#35225f");
  background.addColorStop(.58, "#1b1231");
  background.addColorStop(1, "#08070d");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.beginPath();
  context.moveTo(98, 56);
  context.arcTo(1024, 56, 1024, 98, 42);
  context.arcTo(1024, 1024, 982, 1024, 42);
  context.arcTo(56, 1024, 56, 982, 42);
  context.arcTo(56, 56, 98, 56, 42);
  context.closePath();
  context.strokeStyle = "rgba(201, 184, 255, .36)";
  context.lineWidth = 3;
  context.stroke();

  const logo = document.querySelector(".merchant img");
  if (!logo || !logo.complete || !logo.naturalWidth) throw new Error("The Seekreto logo is not ready yet.");
  const logoScale = Math.min(500 / logo.naturalWidth, 135 / logo.naturalHeight);
  const logoWidth = logo.naturalWidth * logoScale;
  const logoHeight = logo.naturalHeight * logoScale;
  context.drawImage(logo, (canvas.width - logoWidth) / 2, 145, logoWidth, logoHeight);

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#c9b8ff";
  context.font = "700 26px 'Space Grotesk', sans-serif";
  context.fillText("BADGE UNLOCKED", 540, 330);

  const medallion = context.createRadialGradient(500, 420, 10, 540, 470, 160);
  medallion.addColorStop(0, "#7652d9");
  medallion.addColorStop(1, "#39216e");
  context.beginPath();
  context.arc(540, 480, 128, 0, Math.PI * 2);
  context.fillStyle = medallion;
  context.fill();
  context.strokeStyle = "rgba(221, 207, 255, .72)";
  context.lineWidth = 3;
  context.stroke();
  context.font = "112px sans-serif";
  context.fillStyle = "#fff";
  context.fillText(tier.emoji, 540, 480);

  let titleSize = 66;
  context.font = `700 ${titleSize}px 'Space Grotesk', sans-serif`;
  while (context.measureText(tier.title).width > 860 && titleSize > 42) {
    titleSize -= 2;
    context.font = `700 ${titleSize}px 'Space Grotesk', sans-serif`;
  }
  context.fillStyle = "#fff";
  context.fillText(tier.title, 540, 690);
  context.fillStyle = "#d2c9e6";
  context.font = "600 30px 'Space Grotesk', sans-serif";
  context.fillText(`${totalStamps} LIFETIME ${totalStamps === 1 ? "STAMP" : "STAMPS"} EARNED`, 540, 770);
  context.fillStyle = "#aaa0bd";
  context.font = "500 24px 'Space Grotesk', sans-serif";
  context.fillText("Collect. Sip. Repeat.", 540, 900);

  return canvas.toDataURL("image/png");
}

function downloadBadgeImage(dataUrl, fileName) {
  const imageUrl = URL.createObjectURL(badgeBlobFromDataUrl(dataUrl));
  const link = document.createElement("a");
  link.href = imageUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(imageUrl), 60000);
}

function badgeBlobFromDataUrl(dataUrl) {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}

function shareBadge(tier, totalStamps, button, status) {
  const fileName = `seekreto-${tier.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-badge.png`;
  button.disabled = true;
  status.textContent = "Preparing your badge image...";
  try {
    const dataUrl = badgeImageData(tier, totalStamps);
    if (typeof File === "function" && typeof navigator.share === "function" && typeof navigator.canShare === "function") {
      const file = new File([badgeBlobFromDataUrl(dataUrl)], fileName, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        try {
          navigator.share({
            files: [file],
            title: "My Seekreto Rewards Badge",
            text: `I'm a ${tier.title} with ${totalStamps} lifetime stamps at Seekreto Rewards!`
          }).then(() => {
            status.textContent = "";
          }).catch(error => {
            if (error.name === "AbortError") {
              status.textContent = "";
              return;
            }
            console.error("Could not open the badge share sheet.", error);
            downloadBadgeImage(dataUrl, fileName);
            status.textContent = "Sharing isn't available here. Downloading your badge image instead.";
          }).finally(() => {
            button.disabled = false;
          });
          return;
        } catch (error) {
          if (error.name === "AbortError") {
            status.textContent = "";
            button.disabled = false;
            return;
          }
          console.error("Could not open the badge share sheet.", error);
          status.textContent = "Sharing isn't available here. Downloading your badge image instead.";
        }
      } else {
        status.textContent = "Your badge image is downloading. Share it from your photos.";
      }
      downloadBadgeImage(dataUrl, fileName);
      return;
    }

    status.textContent = "Your badge image is downloading. Share it from your photos.";
    downloadBadgeImage(dataUrl, fileName);
  } catch (error) {
    console.error("Could not create or share the badge image.", error);
    status.textContent = "Could not prepare your badge image. Please try again.";
  }
  button.disabled = false;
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
    <div class="home-content">
      <div class="home-brand">
        <img class="home-logo" src="images/logo-alt.png" alt="Seekreto Steak & Coffee Bar">
      </div>
      <p class="home-eyebrow">SEEKRETO REWARDS</p>
      <h1>Great drinks.<br>Worth coming back for.</h1>
      <p class="home-copy">Collect stamps with every visit and unlock your next favorite reward.</p>
      <div class="home-actions">
        <a class="btn" href="#join">Join the rewards club</a>
        <a class="btn alt" href="#login">Already a member? Log in</a>
      </div>
      <p class="home-footnote">Every stamp brings you closer to a free drink.</p>
    </div>
  </section>`;
}

function pinField(id, auto) {
  return `<label for="pin">${id === "pin" ? "4-digit PIN" : ""}</label><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="${auto}">`;
}

function join() {
  app.innerHTML = `<section class="auth-page">
    <a class="auth-brand" href="#home" aria-label="Seekreto home"><img src="images/logo-alt.png" alt="Seekreto Steak & Coffee Bar"></a>
    <div class="auth-content">
      <p class="home-eyebrow">SEEKRETO REWARDS</p>
      <h1>Join the rewards club</h1>
      <p class="auth-intro">Create your account and start collecting stamps with every visit.</p>
      <div class="card auth-form-card">
        <label for="n">Name</label><input id="n" autocomplete="name">
        <label for="p">Mobile number</label><input id="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="09XX XXX XXXX">
        ${pinField("pin", "new-password")}
        <button id="go">Create my account</button><div class="msg" id="m" aria-live="polite"></div>
      </div>
      <p class="auth-switch">Already a member? <a href="#login">Log in</a></p>
    </div>
  </section>`;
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
  app.innerHTML = `<section class="auth-page">
    <a class="auth-brand" href="#home" aria-label="Seekreto home"><img src="images/logo-alt.png" alt="Seekreto Steak & Coffee Bar"></a>
    <div class="auth-content">
      <p class="home-eyebrow">SEEKRETO REWARDS</p>
      <h1>Welcome back</h1>
      <p class="auth-intro">Log in with the mobile number and PIN you registered with.</p>
      <div class="card auth-form-card">
        <label for="p">Mobile number</label><input id="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="09XX XXX XXXX">
        ${pinField("pin", "current-password")}
        <button id="go">Log in</button><div class="msg" id="m" aria-live="polite"></div>
      </div>
      <p class="auth-switch">New to Seekreto? <a href="#join">Create an account</a></p>
    </div>
  </section>`;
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
  app.innerHTML = `<header class="wallet-header"><h1>Wallet</h1><button class="member-badge" id="member-badge" type="button" aria-live="polite">Loading badge...</button></header>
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
  <div class="wallet-actions"><button class="alt" id="rf">Refresh stamps</button><button class="alt" id="lo">Log out</button></div>
  <div class="badge-modal" id="badge-modal" hidden>
    <section class="badge-dialog" role="dialog" aria-modal="true" aria-labelledby="badge-popup-title" aria-describedby="badge-popup-description">
      <button class="badge-popup-close" id="badge-popup-close" type="button" aria-label="Close badge details">×</button>
      <div class="badge-popup-icon" id="badge-popup-icon" aria-hidden="true"></div>
      <h2 id="badge-popup-title"></h2>
      <p class="badge-popup-kicker" id="badge-popup-kicker"></p>
      <p class="badge-popup-description" id="badge-popup-description"></p>
      <section class="badge-popup-section">
        <h3>How to Level Up</h3>
        <p id="badge-level-up"></p>
      </section>
      <section class="badge-popup-section badge-tier-section" id="badge-tier-section">
        <h3>Unlocked Badges</h3>
        <ol class="badge-tier-list" id="badge-tier-list"></ol>
      </section>
      <section class="badge-popup-section badge-next" id="badge-next">
        <span class="badge-section-label">Next Badge</span>
        <strong id="badge-next-name"></strong>
        <span class="badge-next-progress" id="badge-next-progress"></span>
      </section>
      <section class="badge-max" id="badge-max" hidden>🏆 MAX LEVEL ACHIEVED</section>
      <button class="badge-share" id="badge-share" type="button">Share Badge</button>
      <p class="badge-share-status" id="badge-share-status" role="status" aria-live="polite"></p>
    </section>
  </div>`;
  qr(document.getElementById("qr"), id, 116);
  const badge = document.getElementById("member-badge");
  const { data: badgeData, error: badgeError } = await sb.rpc("get_lifetime_stamps", { p_id: id });
  const lifetimeStamps = Array.isArray(badgeData) && badgeData.length
    ? Number(badgeData[0].total_stamps)
    : NaN;
  if (badgeError || !Number.isFinite(lifetimeStamps)) {
    badge.textContent = "Badge setup needed";
    badge.title = "Run supabase/lifetime-badge.sql in the Supabase SQL Editor.";
    badge.disabled = true;
    console.error("Could not load lifetime stamp count.", badgeError || "Count was not returned.");
  } else {
    const totalStamps = Math.max(lifetimeStamps, stamps);
    const tier = badgeForStamps(totalStamps);
    badge.textContent = tier ? `${tier.emoji} ${tier.title}` : "No badge yet";
    badge.setAttribute("aria-label", tier ? `View ${tier.title} badge details` : "View badge details");
    badge.onclick = () => showBadgePopup(totalStamps, badge);
  }
  await showNote();
  document.getElementById("rf").onclick = card;
  document.getElementById("lo").onclick = () => { clearMine(); location.hash = "home" };
}

async function staff() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    app.innerHTML = `<section class="staff-login">
      <img src="images/logo-alt.png" alt="Seekreto Steak & Coffee Bar">
      <h1>Staff sign in</h1>
      <p>Access the rewards dashboard to manage member stamps.</p>
      <div class="card"><label>Email</label><input id="e" type="email" autocomplete="username">
      <label>Password</label><input id="pw" type="password" autocomplete="current-password"><button id="ok">Sign in</button><div class="msg" id="m"></div></div>
    </section>`;
    document.getElementById("ok").onclick = async () => {
      const { error } = await sb.auth.signInWithPassword({ email: document.getElementById("e").value.trim(), password: document.getElementById("pw").value });
      if (error) document.getElementById("m").textContent = "Wrong email or password."; else staff();
    };
    return;
  }
  const canManageAnnouncement = session.user.app_metadata?.role === "admin";
  app.innerHTML = `<header class="staff-header">
    <div><span class="staff-eyebrow">Seekreto Rewards · Staff</span><h1>Staff dashboard</h1>
    <p>Scan a member card or look them up to manage stamps.</p></div>
    <button class="alt staff-logout" id="out" type="button" aria-label="Sign out" title="Sign out">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5M14 8l4 4-4 4m4-4H9" /></svg>
    </button>
  </header>
  <div class="staff-dashboard">
    <section class="staff-workspace" aria-label="Member tools">
      <div class="card staff-panel">
        <div class="staff-panel-heading"><span class="staff-step">01</span><div><h2>Scan member card</h2><p>Use the member's QR code to find their account.</p></div></div>
        <video id="v" playsinline muted></video><canvas id="c" hidden></canvas>
        <button class="alt" id="cam">Start camera</button><div class="small" id="cs" aria-live="polite"></div>
      </div>
      <div class="card staff-panel staff-lookup">
        <div class="staff-panel-heading"><span class="staff-step">02</span><div><h2>Find a member</h2><p>Or search using their mobile number.</p></div></div>
        <label for="ph">Mobile number</label><div class="staff-search"><input id="ph" type="tel" inputmode="tel" autocomplete="tel"><button class="alt" id="find">Find</button></div>
      </div>
      <div id="res" class="staff-result"></div>
    </section>
    <aside class="staff-management" aria-label="Rewards management">
      <section class="card staff-panel">
        <div class="staff-panel-heading"><span class="staff-step">03</span><div><h2>Recent activity</h2><p>Latest member stamp transactions.</p></div></div>
        <div id="log" class="small" role="log" aria-label="Recent transactions">Loading...</div>
      </section>
      <section class="card staff-panel">
        <div class="staff-panel-heading"><span class="staff-step">04</span><div><h2>Member announcement</h2><p>${canManageAnnouncement ? "Shown on every member's rewards card." : "Only designated admins can edit this announcement."}</p></div></div>
        <fieldset class="staff-announcement-settings"${canManageAnnouncement ? "" : " disabled"}>
          <label for="an">Announcement message</label>
          <textarea id="an" rows="3" maxlength="300"></textarea>
          <div class="staff-announcement-actions"><button id="ansave">Publish</button><button class="alt" id="anclr">Clear</button></div>
        </fieldset>
        <div class="msg" id="anm" aria-live="polite"></div>
      </section>
    </aside>
  </div>`;
  const announcementLoad = sb.from("announcement").select("text").eq("id", 1).maybeSingle().then(({ data }) => {
    const field = document.getElementById("an");
    if (data && field) field.value = data.text;
  });
  const publishAnnouncement = async text => {
    if (!canManageAnnouncement) {
      document.getElementById("anm").textContent = "Only designated admins can edit the announcement.";
      return;
    }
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
  const routeName = location.hash.slice(1);
  const v = routeName || "home";
  const isHome = v === "home";
  const isAuth = v === "join" || v === "login";
  document.body.classList.toggle("wallet-view", routeName === "card");
  document.body.classList.toggle("staff-view", routeName === "staff");
  document.body.classList.toggle("home-view", isHome);
  document.body.classList.toggle("auth-view", isAuth);
  stop();
  loader.classList.toggle("is-hidden", isHome);
  try {
    if (SUPABASE_URL.startsWith("PASTE")) { app.innerHTML = `<h1>Setup needed</h1><p>Paste your Supabase URL and anon key at the top of this file.</p>`; return }
    const memberId = getMine();
    if (v !== "staff" && v !== "card" && memberId && UUID.test(memberId)) {
      location.hash = "card";
      return;
    }
    await ({ home, join, login, card, staff }[v] || home)();
  } finally {
    if (!isHome && version === routeVersion) {
      const remaining = Math.max(0, 1000 - (performance.now() - startedAt));
      if (remaining) await new Promise(resolve => setTimeout(resolve, remaining));
    }
    if (version === routeVersion) loader.classList.add("is-hidden");
  }
}
window.addEventListener("hashchange", route);
route();
