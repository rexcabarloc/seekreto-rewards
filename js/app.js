// ===== PASTE YOUR TWO VALUES HERE (Supabase > Project Settings > API) =====
// ===== PASTE YOUR TWO VALUES HERE (Supabase > Project Settings > API) =====
const SUPABASE_URL = "https://cnnmiksnmoyxfaifqsnk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_CkXuUbl0YZnsM9HKugHaUw_mdwqKAYc";
// ========================================================================
const GOAL = 10, DAILY = 2;
const app = document.getElementById("app");
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let stream = null;
let cardTiltCleanup = null;
const base = () => location.href.split("#")[0];
const phone10 = s => String(s || "").replace(/\D/g, "").slice(-10);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const observedCardProgress = new Map();
const observedRewardCycles = new Map();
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

function shouldCelebrateReward(memberId, stamps, lifetimeStamps) {
  const progressKey = `seekretoRewardProgress:${memberId}`;
  let previousStamps = observedCardProgress.get(memberId) ?? null;
  try {
    const stored = localStorage.getItem(progressKey);
    const parsed = Number(stored);
    if (stored !== null && Number.isInteger(parsed) && parsed >= 0 && parsed <= GOAL) {
      previousStamps = parsed;
    }
  } catch (error) {
    console.warn("Could not read saved reward progress.", error);
  }

  observedCardProgress.set(memberId, stamps);
  try {
    localStorage.setItem(progressKey, String(stamps));
  } catch (error) {
    console.warn("Could not save reward progress.", error);
  }

  if (stamps !== GOAL) return false;
  const progressTransition = previousStamps === null || previousStamps < GOAL;
  if (!Number.isSafeInteger(lifetimeStamps) || lifetimeStamps < 0) return progressTransition;

  const cycleKey = `seekretoRewardCycle:${memberId}`;
  const rewardCycle = Math.max(1, Math.floor(lifetimeStamps / GOAL));
  let lastCelebratedCycle = observedRewardCycles.get(memberId) ?? 0;
  try {
    const stored = localStorage.getItem(cycleKey);
    const parsed = Number(stored);
    if (stored !== null && Number.isSafeInteger(parsed) && parsed >= 0) {
      lastCelebratedCycle = Math.max(lastCelebratedCycle, parsed);
    }
  } catch (error) {
    console.warn("Could not read saved reward cycle.", error);
  }
  if (rewardCycle <= lastCelebratedCycle) return false;

  observedRewardCycles.set(memberId, rewardCycle);
  try {
    localStorage.setItem(cycleKey, String(rewardCycle));
  } catch (error) {
    console.warn("Could not save reward cycle.", error);
  }
  return true;
}

// BEGIN tilt effect
function stopCardTilt() {
  if (cardTiltCleanup) {
    cardTiltCleanup();
    cardTiltCleanup = null;
  }
}

function setupCardTilt() {
  stopCardTilt();
  const cardElement = document.querySelector(".reward-card");
  const enableButton = document.getElementById("tilt-enable");
  if (!cardElement || !enableButton) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  enableButton.hidden = true;
  if (reducedMotion) return;

  const orientationEvent = window.DeviceOrientationEvent;
  const canRequestPermission = typeof orientationEvent?.requestPermission === "function";
  let permissionAttempted = false;
  if (canRequestPermission) {
    try {
      permissionAttempted = sessionStorage.getItem("seekretoTiltPermissionRequested") === "1";
    } catch (error) {
      console.warn("Could not read the tilt permission session flag.", error);
    }
  }

  let mode = "waiting";
  let timeoutId = 0;
  let animationId = 0;
  let pointerId = null;
  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;
  let returnStartedAt = null;
  let returnFromX = 0;
  let returnFromY = 0;
  let dragEnabled = false;
  let active = true;

  const clamp = value => Math.max(-1, Math.min(1, value));
  const setTarget = (x, y) => {
    returnStartedAt = null;
    targetX = clamp(x);
    targetY = clamp(y);
    if (!animationId) animationId = requestAnimationFrame(renderTilt);
  };
  const renderTilt = timestamp => {
    animationId = 0;
    if (returnStartedAt !== null) {
      const progress = Math.min(1, (timestamp - returnStartedAt) / 400);
      const eased = 1 - Math.pow(1 - progress, 3);
      currentX = returnFromX * (1 - eased);
      currentY = returnFromY * (1 - eased);
      if (progress === 1) returnStartedAt = null;
    } else {
      currentX += (targetX - currentX) * .22;
      currentY += (targetY - currentY) * .22;
      if (Math.abs(targetX - currentX) < .002) currentX = targetX;
      if (Math.abs(targetY - currentY) < .002) currentY = targetY;
    }
    const rotateX = -currentY * 10;
    const rotateY = currentX * 10;
    cardElement.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    if (returnStartedAt !== null || currentX !== targetX || currentY !== targetY) animationId = requestAnimationFrame(renderTilt);
  };
  const easeBackToCenter = () => {
    targetX = 0;
    targetY = 0;
    if (returnStartedAt !== null || (currentX === 0 && currentY === 0)) return;
    returnFromX = currentX;
    returnFromY = currentY;
    returnStartedAt = performance.now();
    if (!animationId) animationId = requestAnimationFrame(renderTilt);
  };

  const stopFallback = () => {
    if (!dragEnabled) return;
    dragEnabled = false;
    pointerId = null;
    cardElement.removeEventListener("pointerdown", onPointerDown);
    cardElement.removeEventListener("pointermove", onPointerMove);
    cardElement.removeEventListener("pointerleave", onPointerLeave);
    cardElement.removeEventListener("pointerup", onPointerEnd);
    cardElement.removeEventListener("pointercancel", onPointerEnd);
    cardElement.removeEventListener("lostpointercapture", onPointerEnd);
  };
  const startFallback = () => {
    if (!active || mode === "gyro" || dragEnabled) return;
    mode = "drag";
    dragEnabled = true;
    cardElement.addEventListener("pointerdown", onPointerDown);
    cardElement.addEventListener("pointermove", onPointerMove);
    cardElement.addEventListener("pointerleave", onPointerLeave);
    cardElement.addEventListener("pointerup", onPointerEnd);
    cardElement.addEventListener("pointercancel", onPointerEnd);
    cardElement.addEventListener("lostpointercapture", onPointerEnd);
  };
  const startOrientation = () => {
    mode = "waiting";
    if (timeoutId) window.clearTimeout(timeoutId);
    window.addEventListener("deviceorientation", onDeviceOrientation);
    timeoutId = window.setTimeout(startFallback, 1500);
  };
  const onDeviceOrientation = event => {
    if (!active) return;
    if (event.gamma == null || event.beta == null || !Number.isFinite(event.gamma) || !Number.isFinite(event.beta)) return;
    if (timeoutId) {
      window.clearTimeout(timeoutId);
      timeoutId = 0;
    }
    if (mode !== "gyro") {
      mode = "gyro";
      enableButton.hidden = true;
      stopFallback();
    }
    setTarget(event.gamma / 30, (event.beta - 45) / 30);
  };
  const pointerPosition = event => {
    const bounds = cardElement.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
      easeBackToCenter();
      return;
    }
    setTarget(((event.clientX - bounds.left) / bounds.width - .5) * 2, ((event.clientY - bounds.top) / bounds.height - .5) * 2);
  };
  const onPointerDown = event => {
    if (event.target.closest(".card-flip")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerId = event.pointerId;
    cardElement.setPointerCapture(event.pointerId);
    pointerPosition(event);
  };
  const onPointerMove = event => {
    if (event.target.closest(".card-flip")) {
      if (event.pointerType === "mouse" && pointerId === null) setTarget(currentX, currentY);
      return;
    }
    if (event.pointerType === "mouse" && pointerId === null) {
      pointerPosition(event);
      return;
    }
    if (event.pointerId === pointerId) pointerPosition(event);
  };
  const onPointerLeave = easeBackToCenter;
  const onPointerEnd = event => {
    if (event.target.closest(".card-flip")) return;
    if (pointerId !== null && event.pointerId !== pointerId) return;
    pointerId = null;
    easeBackToCenter();
  };
  const onEnableTilt = async () => {
    enableButton.hidden = true;
    try {
      sessionStorage.setItem("seekretoTiltPermissionRequested", "1");
    } catch (error) {
      console.warn("Could not save the tilt permission session flag.", error);
    }
    try {
      const permission = await orientationEvent.requestPermission();
      if (!active) return;
      if (permission === "granted") {
        stopFallback();
        setTarget(0, 0);
        window.removeEventListener("deviceorientation", onDeviceOrientation);
        startOrientation();
        return;
      }
      startFallback();
    } catch (error) {
      if (!active) return;
      console.warn("Device orientation permission request failed.", error);
      startFallback();
    }
  };
  const onPageHide = () => stopCardTilt();

  if (canRequestPermission && !permissionAttempted) {
    enableButton.hidden = false;
    enableButton.addEventListener("click", onEnableTilt);
    timeoutId = window.setTimeout(startFallback, 1500);
  } else {
    startOrientation();
  }

  window.addEventListener("pagehide", onPageHide);
  cardTiltCleanup = () => {
    active = false;
    if (timeoutId) window.clearTimeout(timeoutId);
    if (animationId) cancelAnimationFrame(animationId);
    window.removeEventListener("deviceorientation", onDeviceOrientation);
    window.removeEventListener("pagehide", onPageHide);
    enableButton.removeEventListener("click", onEnableTilt);
    stopFallback();
    cardElement.style.transform = "";
  };
}
// END tilt effect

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

function stampRankDetail(memberRank, totalMembers) {
  const population = totalMembers > 100 ? ` · ${totalMembers} members` : "";
  return memberRank === 1
    ? `Leading the stamp race${population}`
    : `#${memberRank} in the stamp race${population}`;
}

function showBadgePopup(totalStamps, trigger) {
  document.querySelector(".wallet-content-inner")?.classList.remove("is-entering");
  const tier = badgeForStamps(totalStamps);
  const tierIndex = tier ? BADGE_TIERS.indexOf(tier) : -1;
  const nextTier = BADGE_TIERS[tierIndex + 1] || null;
  const modal = document.getElementById("badge-modal");
  const closeButton = document.getElementById("badge-popup-close");
  const nextBadge = document.getElementById("badge-next");
  const maxBadge = document.getElementById("badge-max");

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

function showRewardCelebration(returnFocusTo) {
  const modal = document.getElementById("reward-celebration");
  const closeButton = document.getElementById("reward-celebration-close");
  const trigger = returnFocusTo || document.getElementById("rf");
  modal.hidden = false;
  document.body.classList.add("badge-modal-open");
  closeButton.focus();

  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("badge-modal-open");
    document.removeEventListener("keydown", onKeydown);
    trigger?.focus();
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

function animateWalletEntrance() {
  const content = document.querySelector(".wallet-content-inner");
  if (content) requestAnimationFrame(() => content.classList.add("is-entering"));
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
  stopCardTilt();
  const id = getMine(); if (!id || !UUID.test(id)) { location.hash = "login"; return }
  const { data, error } = await sb.rpc("get_card", { p_id: id });
  const m = data && data[0];
  if (error || !m) { app.innerHTML = `<h1>Card not found</h1><p>Register again or ask staff.</p><a class="btn" href="#join">Register</a>`; return }
  const rawStamps = Number(m.stamps);
  const currentStamps = Number.isFinite(rawStamps) ? Math.max(0, rawStamps) : 0;
  const stamps = Math.min(GOAL, currentStamps);
  const dots = Array.from({ length: GOAL }, (_, i) => `<div class="stamp ${i < stamps ? "is-earned" : ""}"${i < stamps ? ` aria-label="Stamp ${i + 1} collected"` : ` aria-label="Stamp ${i + 1} not yet collected"`}><img src="images/${i < stamps ? "logo-eye-alt.png" : "logo-eye.png"}" alt=""></div>`).join("");
  app.innerHTML = `<div class="wallet-content">
  <div class="wallet-content-inner">
  <header class="wallet-header"><h1>Wallet</h1><button class="member-badge" id="member-badge" type="button" aria-live="polite">Loading badge...</button></header>
  <section class="reward-card" id="reward-card" aria-label="Seekreto rewards card">
    <div class="reward-card-inner" id="reward-card-inner">
      <div class="reward-card-front" id="reward-card-front" aria-hidden="false">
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
        <button class="card-flip" type="button" aria-controls="reward-card-inner" aria-label="Show member badge" title="Show member badge" aria-pressed="false">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 4H4v4M4 8a8 8 0 0 1 13.66-2.34L20 8M16 20h4v-4M20 16a8 8 0 0 1-13.66 2.34L4 16"/></svg>
        </button>
      </div>
      <div class="reward-card-back" id="reward-card-back" aria-hidden="true">
        <span class="reward-card-back-label">Seekreto rewards <span>Member badge</span></span>
        <div class="reward-card-medallion">
          <div class="reward-card-back-icon" id="badge-back-icon" aria-hidden="true">✨</div>
        </div>
        <div class="reward-card-back-copy">
          <h2 id="badge-back-title">Loading badge...</h2>
          <p id="badge-back-description">Your badge details are loading.</p>
        </div>
        <div class="reward-card-back-divider" aria-hidden="true"></div>
        <div class="reward-card-back-count">
          <strong id="badge-back-stamps">—</strong>
          <span>Lifetime stamps</span>
        </div>
        <p class="reward-card-back-rank" id="badge-back-rank" aria-live="polite" aria-atomic="true">
          <strong id="badge-back-rank-title">Calculating rank...</strong>
          <span id="badge-back-rank-detail"></span>
        </p>
        <button class="card-flip" type="button" aria-controls="reward-card-inner" aria-label="Show member badge" title="Show member badge" aria-pressed="false">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 4H4v4M4 8a8 8 0 0 1 13.66-2.34L20 8M16 20h4v-4M20 16a8 8 0 0 1-13.66 2.34L4 16"/></svg>
        </button>
      </div>
    </div>
  </section>
  <div class="wallet-actions">
    ${stamps === GOAL ? `<button class="member-redeem" id="member-redeem" type="button">Redeem free drink</button>` : ""}
    <button class="alt" id="rf">Refresh stamps</button><button class="alt" id="lo">Log out</button>
    <!-- BEGIN card controls -->
    <button class="alt tilt-enable" id="tilt-enable" type="button" hidden>Enable tilt</button>
    <!-- END card controls -->
  </div>
  </div>
  </div>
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
    </section>
  </div>`;
  app.insertAdjacentHTML("beforeend", `<div class="reward-celebration" id="reward-celebration" hidden>
    <section class="reward-celebration-dialog" role="dialog" aria-modal="true" aria-labelledby="reward-celebration-title" aria-describedby="reward-celebration-description">
      <div class="reward-celebration-confetti" aria-hidden="true">${Array.from({ length: 12 }, () => "<span></span>").join("")}</div>
      <div class="reward-celebration-icon" aria-hidden="true">🎉</div>
      <p class="reward-celebration-kicker">REWARD UNLOCKED</p>
      <h2 id="reward-celebration-title">Congratulations!</h2>
      <p id="reward-celebration-description">You've filled your stamp card. Your free drink is ready!</p>
      <p class="reward-celebration-hint">Show your full card to staff. They'll scan it and complete the redemption.</p>
      <button class="reward-celebration-close" id="reward-celebration-close" type="button">Awesome!</button>
    </section>
  </div>`);
  if (document.getElementById("loader").classList.contains("is-hidden")) animateWalletEntrance();
  qr(document.getElementById("qr"), id, 116);
  setupCardTilt();
  const rewardCard = document.getElementById("reward-card");
  const flipButtons = [...document.querySelectorAll(".card-flip")];
  const cardFront = document.getElementById("reward-card-front");
  const cardBack = document.getElementById("reward-card-back");
  const flipCard = () => {
    const flipped = rewardCard.classList.toggle("is-flipped");
    const flipLabel = flipped ? "Show stamp card" : "Show member badge";
    flipButtons.forEach(button => {
      button.setAttribute("aria-label", flipLabel);
      button.title = flipLabel;
      button.setAttribute("aria-pressed", String(flipped));
    });
    rewardCard.setAttribute("aria-label", flipped ? "Member badge" : "Seekreto rewards card");
    cardFront.setAttribute("aria-hidden", String(flipped));
    cardBack.setAttribute("aria-hidden", String(!flipped));
    if (flipButtons.includes(document.activeElement)) {
      const visibleButton = flipButtons.find(button => Boolean(button.closest(".reward-card-back")) === flipped);
      visibleButton.focus({ preventScroll: true });
    }
  };
  flipButtons.forEach(button => { button.onclick = flipCard });
  const badge = document.getElementById("member-badge");
  const badgeBackIcon = document.getElementById("badge-back-icon");
  const badgeBackTitle = document.getElementById("badge-back-title");
  const badgeBackDescription = document.getElementById("badge-back-description");
  const badgeBackStamps = document.getElementById("badge-back-stamps");
  const badgeBackRankTitle = document.getElementById("badge-back-rank-title");
  const badgeBackRankDetail = document.getElementById("badge-back-rank-detail");
  const [
    { data: badgeData, error: badgeError },
    { data: rankData, error: rankError }
  ] = await Promise.all([
    sb.rpc("get_lifetime_stamps", { p_id: id }),
    sb.rpc("get_member_stamp_rank", { p_id: id })
  ]);
  const lifetimeStamps = Array.isArray(badgeData) && badgeData.length
    ? Number(badgeData[0].total_stamps)
    : NaN;
  const celebrateReward = shouldCelebrateReward(id, stamps, lifetimeStamps);
  const rankRow = Array.isArray(rankData) && rankData.length ? rankData[0] : null;
  const memberRank = Number(rankRow?.member_rank);
  const totalMembers = Number(rankRow?.total_members);
  if (rankError || !Number.isSafeInteger(memberRank) || memberRank < 1 || !Number.isSafeInteger(totalMembers) || totalMembers < 1) {
    badgeBackRankTitle.textContent = "Rank unavailable";
    badgeBackRankDetail.textContent = "";
    console.error("Could not load lifetime stamp rank.", rankError || "Rank was not returned.");
  } else {
    badgeBackRankTitle.textContent = memberRank === 1
      ? "Seekreto's Top Sipper 🏆"
      : memberRank === 2
        ? "Silver Sipster 🥈"
        : memberRank === 3
          ? "Bronze Sipper 🥉"
          : "Stamp Star ✨";
    badgeBackRankDetail.textContent = stampRankDetail(memberRank, totalMembers);
  }
  if (badgeError || !Number.isFinite(lifetimeStamps)) {
    badge.textContent = "Badge setup needed";
    badge.title = "Run supabase/lifetime-badge.sql in the Supabase SQL Editor.";
    badge.disabled = true;
    badgeBackIcon.textContent = "⚠️";
    badgeBackTitle.textContent = "Badge setup needed";
    badgeBackDescription.textContent = "Run supabase/lifetime-badge.sql in the Supabase SQL Editor to load badge details.";
    badgeBackStamps.textContent = "Unavailable";
    console.error("Could not load lifetime stamp count.", badgeError || "Count was not returned.");
  } else {
    const totalStamps = Math.max(lifetimeStamps, currentStamps);
    const tier = badgeForStamps(totalStamps);
    badge.textContent = tier ? `${tier.emoji} ${tier.title}` : "No badge yet";
    badge.setAttribute("aria-label", tier ? `View ${tier.title} badge details` : "View badge details");
    badge.onclick = () => showBadgePopup(totalStamps, badge);
    badgeBackIcon.textContent = tier ? tier.emoji : "✨";
    badgeBackTitle.textContent = tier ? tier.title : "No badge yet";
    badgeBackDescription.textContent = tier ? tier.description : "Collect your first stamp to unlock a badge.";
    badgeBackStamps.textContent = String(totalStamps);
  }
  await showNote();
  if (celebrateReward) showRewardCelebration();
  const redeemButton = document.getElementById("member-redeem");
  if (redeemButton) redeemButton.onclick = () => showRewardCelebration(redeemButton);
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
        draw(/stamp_cooldown/.test(message) ? "This member must wait 10 minutes between stamps." : /daily_limit/.test(message) ? `Daily limit of ${DAILY} stamps reached.` : /card_full/.test(message) ? "Card is full. Redeem first." : /not_full/.test(message) ? "Card is not full yet." : "Failed. Sign in again.");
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
  stopCardTilt();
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
    if (version === routeVersion) {
      loader.classList.add("is-hidden");
      if (routeName === "card") animateWalletEntrance();
    }
  }
}
window.addEventListener("hashchange", route);
route();
