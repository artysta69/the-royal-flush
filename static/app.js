function getOrCreateGuestName() {
  let g = localStorage.getItem("tr_guest_name");
  if (!g) {
    g = "Guest" + Math.floor(1000 + Math.random() * 9000);
    localStorage.setItem("tr_guest_name", g);
  }
  return g;
}

const state = {
  data: null,
  sort: "newest",
  feedDivision: "all",
  uploadDivision: "poop",
  arenaDivision: "all",
  lbDivision: "all",
  lbAgeBracket: "all",
  rubricDivision: "poop",
  judgePersona: "sports",
  selectedFuel: new Set(),
  selectedFartLocs: new Set(),
  currentBattlePair: [],
  activeCardSub: null,
  adminToken: sessionStorage.getItem("tr_admin_token") || "",
  playerToken: localStorage.getItem("tr_player_token") || "",
  safeBlur: true,
  revealedIds: new Set(),
  openCommentIds: new Set(),
  uploadDataUrl: null,
  audioDataUrl: null,
  audioRecordedLive: false,
  audioDurationSec: 0,
  rubricDraft: [],
  fartRubricDraft: [],
  lang: localStorage.getItem("tr_lang") || "en",
  leagueMode: localStorage.getItem("tr_league_mode") || "",
  profile: {
    username: localStorage.getItem("tr_username") || getOrCreateGuestName(),
    avatar: localStorage.getItem("tr_avatar") || "🚽",
    age: localStorage.getItem("tr_age") || "",
  },
};

let mediaRecorder = null;
let recordChunks = [];
let recordInterval = null;
let recordStartTime = 0;

function t(key) {
  const dict = (window.TRANSLATIONS && window.TRANSLATIONS[state.lang]) || window.TRANSLATIONS.en;
  if (key in dict) return dict[key];
  if (key in window.TRANSLATIONS.en) return window.TRANSLATIONS.en[key];
  return key;
}

function trSaved(text) {
  return window.translateSavedText ? window.translateSavedText(text, state.lang) : text;
}

function trBonusChip(label) {
  if (!label) return "";
  const s = String(label);
  if (state.lang === "es") {
    return s
      .replace("Early Bird", "Madrugador")
      .replace("Midnight Drop", "Entrega de Medianoche")
      .replace("Secret Company Bonus", "Bono Secreto de Oficina")
      .replace("Company Time", "Horario Laboral")
      .replace("Live Mic", "Micrófono en Vivo")
      .replace("Secret Location Bonus", "Bono Secreto de Lugar")
      .replace("Senior Wisdom", "Sabiduría Senior")
      .replace("Out in the Wild", "En la Naturaleza")
      .replace("ROYAL FLUSH COMBO", "COMBO ROYAL FLUSH")
      .replace("Full House Combo", "Combo Full House");
  }
  if (state.lang === "ru") {
    return s
      .replace("Early Bird", "Ранняя Пташка")
      .replace("Midnight Drop", "Полуночник")
      .replace("Secret Company Bonus", "Секретный Бонус Офиса")
      .replace("Company Time", "Рабочее Время")
      .replace("Live Mic", "Живой Микрофон")
      .replace("Secret Location Bonus", "Секретный Бонус Места")
      .replace("Senior Wisdom", "Мудрость Сеньора")
      .replace("Out in the Wild", "На Природе")
      .replace("ROYAL FLUSH COMBO", "КОМБО ROYAL FLUSH")
      .replace("Full House Combo", "Комбо Full House");
  }
  return s;
}

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 3200);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function trMedal(key, fallbackName, fallbackDesc = "") {
  return window.translateMedal
    ? window.translateMedal(key, fallbackName, fallbackDesc, state.lang)
    : { name: fallbackName, desc: fallbackDesc };
}

function getFuelLabel(tag) {
  return t(`fuel_${tag}`) || tag;
}

function timeAgo(iso) {
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return "";
  const diff = Math.max(0, (Date.now() - ts) / 1000);
  if (diff < 60) return t("justNow");
  const isEs = state.lang === "es";
  const isRu = state.lang === "ru";
  const unit =
    diff < 3600
      ? `${Math.floor(diff / 60)}${isRu ? "м" : "m"}`
      : diff < 86400
      ? `${Math.floor(diff / 3600)}${isRu ? "ч" : "h"}`
      : `${Math.floor(diff / 86400)}${isRu ? "д" : "d"}`;
  return isEs ? `hace ${unit}` : isRu ? `${unit} назад` : `${unit} ago`;
}

function formatCountdown(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${d}d ${h}h ${m}m ${t("timeLeft")}`;
}

async function fetchState() {
  const qs = `?username=${encodeURIComponent(state.profile.username)}`;
  const res = await fetch(`/api/state${qs}`);
  state.data = await res.json();
  state.rubricDraft = JSON.parse(JSON.stringify(state.data.settings.rubric));
  state.fartRubricDraft = JSON.parse(JSON.stringify(state.data.settings.fart_rubric || []));
  renderAll();
}

function isMobileView() {
  return window.innerWidth <= 768;
}

function applyStaticTranslations() {
  $("#langSelect").value = state.lang;
  $(".brand-sub").textContent = t("brandSub");
  const mobile = isMobileView();
  const tabs = $$(".tab");
  if (tabs[0]) tabs[0].innerHTML = mobile ? `<span class="tab-ico">🏆</span><span class="tab-lbl">${t("tabFeedShort")}</span>` : t("tabFeed");
  if (tabs[1]) tabs[1].innerHTML = mobile ? `<span class="tab-ico">📸</span><span class="tab-lbl">${t("tabUploadShort")}</span>` : t("tabUpload");
  if (tabs[2]) tabs[2].innerHTML = mobile ? `<span class="tab-ico">⚔️</span><span class="tab-lbl">${t("tabArenaShort")}</span>` : t("tabArena");
  if (tabs[3]) tabs[3].innerHTML = mobile ? `<span class="tab-ico">🥇</span><span class="tab-lbl">${t("tabLeaderboardShort")}</span>` : t("tabLeaderboard");
  if (tabs[4]) tabs[4].innerHTML = mobile ? `<span class="tab-ico">🏅</span><span class="tab-lbl">${t("tabTrophiesShort")}</span>` : t("tabTrophies");
  if (tabs[5]) tabs[5].innerHTML = mobile ? `<span class="tab-ico">🛡️</span><span class="tab-lbl">${t("tabAdminShort")}</span>` : t("tabAdmin");

  const feedH2 = $("#tab-feed .section-header h2");
  if (feedH2) feedH2.textContent = t("latestDrops");
  const sortNewest = $('.chip-btn[data-sort="newest"]');
  const sortTop = $('.chip-btn[data-sort="top"]');
  if (sortNewest) sortNewest.textContent = t("sortNewest");
  if (sortTop) sortTop.textContent = t("sortTop");

  const uploadH2 = $("#tab-upload .card-header h2");
  if (uploadH2) {
    uploadH2.textContent =
      state.uploadDivision === "fart" ? t("submitWindHeader") : t("submitTitleHeader");
  }
  const dzP = $("#dropzonePlaceholder p strong");
  const dzSmall = $("#dropzonePlaceholder small");
  if (dzP) dzP.textContent = t("dropzoneTitle");
  if (dzSmall) dzSmall.textContent = t("dropzoneSub");
  $("#choosePhotoBtn").textContent = t("choosePhoto");
  $("#pastePhotoBtn").textContent = t("pasteImage");

  const uploadFields = $$("#uploadForm .field > div > span, #uploadForm .field > span");
  if (uploadFields[0]) uploadFields[0].textContent = t("labelTitle");
  if (uploadFields[1]) uploadFields[1].textContent = t("labelCaption");
  if ($("#randomBothBtn")) $("#randomBothBtn").textContent = t("randomBothBtn");
  $("#titleInput").placeholder = t("placeholderTitle");
  $("#captionInput").placeholder = t("placeholderCaption");
  if ($("#companyTimeQuestion")) $("#companyTimeQuestion").textContent = t("companyTimeTitle");
  if ($("#companyYesBtn")) $("#companyYesBtn").textContent = t("companyTimeYes");
  if ($("#companyNoBtn")) $("#companyNoBtn").textContent = t("companyTimeNo");
  if ($("#fartLocLabel")) $("#fartLocLabel").textContent = t("fartLocLabel");
  $$("[data-floc-lbl]").forEach((el) => {
    const k = el.getAttribute("data-floc-lbl");
    el.textContent = t(`floc_${k}`);
  });
  if (typeof updateFartLocSummary === "function") updateFartLocSummary();
  if (!$("#submitBtn").disabled) $("#submitBtn").textContent = t("submitBtn");

  const lbH2 = $("#tab-leaderboard .card-header h2");
  if (lbH2) lbH2.textContent = t("weeklyStandings");
  const lbGold = $("#tab-leaderboard .badge-pill.gold");
  if (lbGold) lbGold.textContent = t("weeklyWinnerBonus");
  const guideH3 = $(".points-guide h3");
  if (guideH3) guideH3.textContent = t("pointsBreakdown");

  const settingsH2s = $$("#tab-settings .card-header h2");
  if (settingsH2s[0]) settingsH2s[0].textContent = t("aiVisionTitle");
  if (settingsH2s[1]) settingsH2s[1].textContent = t("rubricTitle");
  $("#testOllamaBtn").textContent = t("testOllama");
  const rubricSub = $("#tab-settings .card:nth-child(2) .card-header p");
  if (rubricSub) rubricSub.textContent = t("rubricSub");
  const aiFields = $$("#tab-settings .field > span");
  if (aiFields[0]) aiFields[0].textContent = t("aiModeLabel");
  if (aiFields[1]) aiFields[1].textContent = t("ollamaModelLabel");
  if (aiFields[2]) aiFields[2].textContent = t("ollamaUrlLabel");
  const aiOpts = $$("#aiModeSelect option");
  if (aiOpts[0]) aiOpts[0].textContent = t("aiModeAuto");
  if (aiOpts[1]) aiOpts[1].textContent = t("aiModeOllama");
  if (aiOpts[2]) aiOpts[2].textContent = t("aiModeDemo");
  $("#addCategoryBtn").textContent = t("addCategory");
  $("#resetRubricBtn").textContent = t("resetDefaults");
  if ($("#reevaluateAllBtn")) $("#reevaluateAllBtn").textContent = t("reevaluateAllBtn");
  $("#saveSettingsBtn").textContent = t("saveSettings");

  const modalH3 = $("#profileModal h3");
  const modalP = $("#profileModal p.muted");
  if (modalH3) modalH3.textContent = t("profileTitle");
  if (modalP) modalP.textContent = t("profileSub");
  const modalSpans = $$("#profileModal .field > span");
  if (modalSpans[0]) modalSpans[0].textContent = t("usernameLabel");
  if (modalSpans[1]) modalSpans[1].textContent = t("pickAvatar");
  $("#closeProfileBtn").textContent = t("cancel");
  $("#saveProfileBtn").textContent = t("saveProfile");

  // Division bars & audio studio labels
  const fDivs = $$("#feedDivisionBar .div-pill");
  if (fDivs[0]) fDivs[0].textContent = mobile ? t("divAllShort") : t("divAll");
  if (fDivs[1]) fDivs[1].textContent = mobile ? t("divPoopMini") : t("divPoop");
  if (fDivs[2]) fDivs[2].textContent = mobile ? t("divFartMini") : t("divFart");

  const uDivs = $$("#uploadDivisionBar .div-pill");
  if (uDivs[0]) uDivs[0].textContent = t("uploadThroneBtn");
  if (uDivs[1]) uDivs[1].textContent = t("uploadWindBtn");

  const lDivs = $$("#lbDivisionBar .div-pill");
  if (lDivs[0]) lDivs[0].textContent = t("divOverall");
  if (lDivs[1]) lDivs[1].textContent = t("divPoopShort");
  if (lDivs[2]) lDivs[2].textContent = t("divFartShort");

  const rDivs = $$("#rubricDivisionBar .div-pill");
  if (rDivs[0]) rDivs[0].textContent = t("throneRubric");
  if (rDivs[1]) rDivs[1].textContent = t("windRubric");

  if (!mediaRecorder || mediaRecorder.state !== "recording") {
    $("#recordBtn").textContent = t("recordStart");
  }
  $("#chooseAudioBtn").textContent = t("uploadAudioBtn");
  if ($("#quickFartShortcutBtn")) $("#quickFartShortcutBtn").textContent = t("quickFartShortcutBtn");
  if ($("#qfTitle")) $("#qfTitle").textContent = t("qfTitle");
  if ($("#qfCancelBtn")) $("#qfCancelBtn").textContent = t("qfCancel");
  $("#audioHint").textContent = t("audioHint");

  const ageBtns = $$("#lbAgeBar .div-pill");
  if (ageBtns[0]) ageBtns[0].textContent = t("ageAll");
  if (ageBtns[1]) ageBtns[1].textContent = t("ageRookie");
  if (ageBtns[2]) ageBtns[2].textContent = t("agePrime");
  if (ageBtns[3]) ageBtns[3].textContent = t("ageVeteran");
  if (ageBtns[4]) ageBtns[4].textContent = t("ageSenior");
  if ($("#profileAgeLabel")) $("#profileAgeLabel").textContent = t("ageLabel");
  if ($("#profileAgeHint")) $("#profileAgeHint").textContent = t("ageHint");
  if ($("#arenaTitle")) $("#arenaTitle").textContent = t("arenaTitle");
  if ($("#arenaSub")) $("#arenaSub").textContent = t("arenaSub");
  if ($("#nextBattleBtn")) $("#nextBattleBtn").textContent = t("nextMatchup");
  if ($("#judgePersonaLabel")) $("#judgePersonaLabel").textContent = t("judgePersonaLabel");
  if ($("#fuelTagsLabel")) $("#fuelTagsLabel").textContent = t("fuelTagsLabel");
  if ($("#fuelAnalyticsTitle")) $("#fuelAnalyticsTitle").textContent = t("fuelAnalyticsTitle");
  if ($("#fuelAnalyticsSub")) $("#fuelAnalyticsSub").textContent = t("fuelAnalyticsSub");
  if ($("#adminPanelTitle")) $("#adminPanelTitle").textContent = t("adminPanelTitle");
  if ($("#adminPanelSub")) $("#adminPanelSub").textContent = t("adminPanelSub");
  if ($("#modQueueTitle")) $("#modQueueTitle").textContent = t("modQueueTitle");
  if ($("#modQueueSub")) $("#modQueueSub").textContent = t("modQueueSub");
  if ($("#medalsTitle")) $("#medalsTitle").textContent = t("medalsTitle");
  if ($("#medalsSub")) $("#medalsSub").textContent = t("medalsSub");
  if ($("#myDropsTitle")) $("#myDropsTitle").textContent = t("myDropsTitle");
  if ($("#copyCardBtn")) $("#copyCardBtn").textContent = t("copyCardBtn");
  if ($("#logoutProfileBtn")) $("#logoutProfileBtn").textContent = t("logoutBtn");
  if ($("#openLeagueSwitchBtn")) $("#openLeagueSwitchBtn").textContent = t("switchLeagueBtn");
  if ($("#leagueModalTitle")) $("#leagueModalTitle").textContent = t("leagueModalTitle");
  if ($("#leagueModalSub")) $("#leagueModalSub").textContent = t("leagueModalSub");
  if ($("#leagueNickLabel")) $("#leagueNickLabel").textContent = t("leagueNickLabel");
  if ($("#leagueAgeLabel")) $("#leagueAgeLabel").textContent = t("leagueAgeLabel");
  if ($("#leagueFartsTitle")) $("#leagueFartsTitle").textContent = t("leagueFartsTitle");
  if ($("#leagueFartsDesc")) $("#leagueFartsDesc").textContent = t("leagueFartsDesc");
  if ($("#leagueBothTitle")) $("#leagueBothTitle").textContent = t("leagueBothTitle");
  if ($("#leagueBothDesc")) $("#leagueBothDesc").textContent = t("leagueBothDesc");
  if ($("#adminVisitorsTitle")) $("#adminVisitorsTitle").textContent = t("adminVisitorsTitle");
  if ($("#adminVisitorsSub")) $("#adminVisitorsSub").textContent = t("adminVisitorsSub");
  if ($("#resetVisitorsBtn")) $("#resetVisitorsBtn").textContent = t("resetVisitorsBtn");
  const adminH3 = $("#adminModal h3");
  if (adminH3) adminH3.textContent = t("adminModalTitle");
  const adminP = $("#adminModal p.muted");
  if (adminP) adminP.textContent = t("adminModalSub");
  const adminSpan = $("#adminModal .field span");
  if (adminSpan) adminSpan.textContent = t("adminPwLabel");
  if ($("#closeAdminModalBtn")) $("#closeAdminModalBtn").textContent = t("cancel");
  if ($("#adminLoginBtn")) $("#adminLoginBtn").textContent = t("adminUnlockBtn");
  $$(".league-lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.setLang === state.lang);
  });
  if ($("#waShareCardBtn")) $("#waShareCardBtn").textContent = t("waShareCardBtn");
  if ($("#waChallengeCardBtn")) $("#waChallengeCardBtn").textContent = t("waChallengeCardBtn");
  if ($("#wildTitle")) $("#wildTitle").textContent = t("wildTitle");
  if ($("#wildSub")) $("#wildSub").textContent = t("wildSub");
  if ($("#cardModalTitle")) $("#cardModalTitle").textContent = t("cardModalTitle");
  if ($("#closeCardBtn")) $("#closeCardBtn").textContent = t("closeWord");
  if ($("#downloadCardBtn")) $("#downloadCardBtn").textContent = t("downloadPng");
  if ($("#adminLogoutBtn")) $("#adminLogoutBtn").textContent = t("lockAdmin");
  if ($("#changeAdminPwBtn")) $("#changeAdminPwBtn").textContent = t("updatePw");
  if ($("#resetCompetitionBtn")) $("#resetCompetitionBtn").textContent = t("resetCompBtn");
  if ($("#restoreDemoBtn")) $("#restoreDemoBtn").textContent = t("restoreDemoBtn");
  if ($("#adminUsersTitle")) $("#adminUsersTitle").textContent = t("adminUsersTitle");
  if ($("#adminUsersSub")) $("#adminUsersSub").textContent = t("adminUsersSub");
  if ($("#hofTitle")) $("#hofTitle").textContent = t("hofTitle");
  if ($("#hofSub")) $("#hofSub").textContent = t("hofSub");
  if ($("#crownWeeklyBtn")) $("#crownWeeklyBtn").textContent = t("crownWeeklyBtn");
  if ($("#profilePinLabel")) $("#profilePinLabel").textContent = t("pinLabel");
  if ($("#profilePinHint")) $("#profilePinHint").textContent = t("pinHint");
  if ($("#gateTitle")) $("#gateTitle").textContent = t("gateTitle");
  if ($("#gateBody")) $("#gateBody").textContent = t("gateBody");
  if ($("#acceptAgeGateBtn")) $("#acceptAgeGateBtn").textContent = t("gateBtn");
  const cardBlurStrong = $("#cardModal .checkbox-card strong");
  if (cardBlurStrong) cardBlurStrong.textContent = t("cardKeepBlur");

  // Arena division pills, Persona buttons & Fuel picker chips
  const aDivs = $$("#arenaDivisionBar .div-pill");
  if (aDivs[0]) aDivs[0].textContent = mobile ? t("divAllShort") : t("arenaAnyDiv");
  if (aDivs[1]) aDivs[1].textContent = mobile ? t("divPoopMini") : t("divPoopShort");
  if (aDivs[2]) aDivs[2].textContent = mobile ? t("divFartMini") : t("divFartShort");

  const pMap = {
    sports: t("personaSports"),
    ramsay: t("personaRamsay"),
    karen: t("personaKaren"),
    attenborough: t("personaAttenborough"),
    art_critic: t("personaArt"),
    grandma: t("personaGrandma"),
    cowboy: t("personaCowboy"),
    alien: t("personaAlien"),
    pirate: t("personaPirate"),
    noir: t("personaNoir"),
  };
  $$("#personaSelect option").forEach((opt) => {
    if (pMap[opt.value]) opt.textContent = pMap[opt.value];
  });

  $$("[data-fuel-lbl]").forEach((el) => {
    el.textContent = getFuelLabel(el.dataset.fuelLbl);
  });
  updateFuelSummary();
}

function formatAgeBracketBadge(bracket) {
  if (!bracket || bracket === "open") return "";
  const map = {
    rookie: t("ageRookie"),
    prime: t("agePrime"),
    veteran: t("ageVeteran"),
    senior: t("ageSenior"),
  };
  const label = map[bracket];
  return label ? `<span class="age-pill">${label}</span>` : "";
}

function renderProfileHeader() {
  const mobile = isMobileView();
  $("#currentAvatar").textContent = state.profile.avatar;
  $("#currentUsername").textContent = state.profile.username;
  $("#blurToggleBtn").textContent = mobile
    ? (state.safeBlur ? "🙈" : "👀")
    : (state.safeBlur ? t("safeBlurOn") : t("safeBlurOff"));
  $("#blurToggleBtn").classList.toggle("active", state.safeBlur);
  if (window.RoyalExtras && $("#sfxToggleBtn")) {
    const on = window.RoyalExtras.isSfxEnabled();
    $("#sfxToggleBtn").textContent = mobile
      ? (on ? "🔊" : "🔇")
      : (on ? t("sfxOn") : t("sfxOff"));
    $("#sfxToggleBtn").classList.toggle("active", on);
  }
  const ageOk = localStorage.getItem("tr_age_ok") === "1";
  const leagueChosen = Boolean(state.leagueMode);
  document.body.classList.remove("has-profile-hint");
  const showDropHint = ageOk && leagueChosen && localStorage.getItem("tr_drop_hint_seen") !== "1";
  if ($("#dropHintText")) {
    $("#dropHintText").textContent = mobile ? t("dropHintMobile") : t("dropHintDesktop");
  }
  if ($("#dropHintBubble")) {
    $("#dropHintBubble").classList.toggle("hidden", !showDropHint);
  }
  const isAdmin = Boolean(state.adminToken);
  $("#adminTabBtn").classList.toggle("hidden", !isAdmin);
  $("#adminToggleBtn").textContent = mobile
    ? (isAdmin ? "🛡️" : "🔐")
    : (isAdmin ? t("adminBtnUnlocked") : t("adminBtnLocked"));
  $("#adminToggleBtn").classList.toggle("active", isAdmin);
  if (!isAdmin && $("#tab-settings").classList.contains("active")) {
    switchToTab("feed");
  }
}

window.addEventListener("resize", () => {
  applyStaticTranslations();
  renderProfileHeader();
});

function renderAll() {
  applyStaticTranslations();
  renderProfileHeader();
  if (!state.data) return;
  renderHero();
  renderFeed();
  renderLeaderboard();
  renderTrophies();
  renderSettings();
}

function shouldBlur(sub) {
  if (!state.safeBlur) return false;
  if (sub.is_demo_svg) return false;
  return !state.revealedIds.has(sub.id);
}

function renderHero() {
  const picks = state.data.picks_of_the_day || {};
  const potd =
    state.feedDivision === "fart"
      ? picks.fart
      : state.feedDivision === "poop"
      ? picks.poop
      : (picks.poop && picks.fart
          ? (picks.fart.total_points > picks.poop.total_points ? picks.fart : picks.poop)
          : picks.poop || picks.fart);
  const leader = state.data.weekly_leader;

  if (potd) {
    const isFart = potd.division === "fart" || potd.media_type === "audio";
    const blur = !isFart && shouldBlur(potd);
    const mediaHtml = isFart
      ? `<div class="audio-card-stage" style="border-radius:12px;padding:16px 12px;">
           <div class="wave-visual">${[16,32,22,40,28,36,18,30,24].map((h) => `<span style="height:${h}px"></span>`).join("")}</div>
           <audio controls src="${potd.image_path}"></audio>
         </div>`
      : `<div class="potd-img-wrap ${blur ? "blurred" : ""}" data-reveal-id="${potd.id}">
           <img src="${potd.image_path}" alt="${escapeHtml(potd.title)}" />
           ${blur ? `<div class="blur-overlay">${t("clickToReveal")}</div>` : ""}
         </div>`;

    $("#pickOfTheDayCard").innerHTML = `
      <span class="hero-tag">${t("potdTag")} ${isFart ? "• 💨" : "• 💩"}</span>
      <div class="potd-body">
        ${mediaHtml}
        <div>
          <h3>${escapeHtml(trSaved(potd.title))}</h3>
          <p class="muted" style="margin:4px 0 8px;">${t("byWord")} <strong>${potd.avatar_emoji} ${escapeHtml(potd.username)}</strong> • ${timeAgo(potd.created_at)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;align-items:center;">
            <span class="badge-pill gold">⭐ ${potd.total_points} ${t("totalPts")}</span>
            <span class="badge-pill">AI: ${potd.ai_total_score}</span>
            ${isFart ? `<span class="badge-pill">${t("windBadge")}</span>` : `<span class="badge-pill">${t("bristolWord")} ${potd.ai_bristol_type}</span>`}
            <button type="button" class="card-export-btn" style="padding:4px 10px;font-size:0.76rem;" data-card-id="${potd.id}">${t("exportCard")}</button>
          </div>
          <p style="font-size:0.84rem;color:#cbd5e1;">"${escapeHtml(trSaved(potd.ai_commentary))}"</p>
          ${
            window.RoyalExtras && window.RoyalExtras.getPressQuotes
              ? `<div class="potd-press-list">
                  ${window.RoyalExtras.getPressQuotes(potd, state.lang, 3)
                    .map(
                      (p) => `
                      <div class="potd-press-item">
                        <div class="potd-press-head">
                          <span>📰 ${escapeHtml(p.paper)}</span>
                          <span class="potd-press-stars">${p.stars}</span>
                        </div>
                        <div class="potd-press-quote">"${escapeHtml(p.quote)}"</div>
                      </div>`
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${renderCelebQuoteBox(potd, 1)}
          ${renderThemeSongBox(potd)}
        </div>
      </div>
    `;
  } else {
    $("#pickOfTheDayCard").innerHTML = `<span class="hero-tag">${t("potdTag")}</span><p class="muted">${t("noSubmissions")}</p>`;
  }

  if (leader) {
    const badgesHtml = (leader.badges || [])
      .map((b) => {
        const tm = trMedal(b.badge_key, b.badge_name);
        return `<span class="bonus-chip">${b.badge_emoji} ${escapeHtml(tm.name)}</span>`;
      })
      .join("");
    $("#weeklyLeaderCard").innerHTML = `
      <span class="hero-tag purple">${t("weeklyLeaderTag")}</span>
      <div style="display:flex;align-items:center;gap:12px;margin:6px 0 10px;">
        <div style="font-size:2.4rem;">${leader.avatar_emoji}</div>
        <div>
          <h3 style="font-size:1.2rem;">${escapeHtml(leader.username)}</h3>
          <div class="muted">${leader.weekly_uploads} ${t("drops")} • 🧻 ${leader.tp_rolls || 0} ${t("rollsWord")} • 🔥 ${leader.streak_days} ${t("dayStreak")}</div>
        </div>
      </div>
      <div style="font-size:1.8rem;font-weight:800;color:var(--gold);margin-bottom:8px;">
        ${leader.total_weekly_points} ${t("pts")}
      </div>
      <div class="bonus-chips" style="margin-bottom:10px;">${badgesHtml || `<span class="muted">${t("noBadges")}</span>`}</div>
      <div class="muted">⏱ ${t("weeklyReset")} <strong>${formatCountdown(state.data.seconds_to_weekly_reset)}</strong></div>
    `;
  } else {
    $("#weeklyLeaderCard").innerHTML = `<span class="hero-tag purple">${t("weeklyLeaderTag")}</span><p class="muted">${t("noSubmissions")}</p>`;
  }
}

function getCategoryLabel(cat) {
  const trKey = `cat_${cat.key}`;
  const dict = (window.TRANSLATIONS && window.TRANSLATIONS[state.lang]) || {};
  return dict[trKey] || cat.name;
}

function renderDrFlushBox(bristolType, seedStr = "", isFart = false, aiScores = null, totalScore = 0) {
  let d = null;
  if (isFart) {
    if (!window.getDrFlushWindDiagnosis) return "";
    d = window.getDrFlushWindDiagnosis(aiScores, totalScore, state.lang, seedStr);
  } else {
    if (!window.getDrFlushDiagnosis || !bristolType) return "";
    d = window.getDrFlushDiagnosis(bristolType, state.lang, seedStr);
  }
  return `
    <div class="dr-flush-box">
      <div class="dr-flush-head">
        <strong>${escapeHtml(d.header)}</strong>
        <span class="dr-status ${d.level}">${escapeHtml(d.status)}</span>
      </div>
      <div style="color:#e2e8f0;">${escapeHtml(d.dx)}</div>
      <div class="dr-flush-rx">${escapeHtml(d.rx)}</div>
      <div class="dr-flush-disclaimer">${escapeHtml(d.disclaimer)}</div>
    </div>
  `;
}

function renderCelebQuoteBox(sub, count = 1) {
  if (!window.RoyalExtras || !window.RoyalExtras.getCelebQuotes || !sub) return "";
  const quotes = window.RoyalExtras.getCelebQuotes(sub, state.lang, count);
  if (!quotes.length) return "";
  return `
    <div class="celeb-quote-list">
      ${quotes
        .map(
          (q) => `
          <div class="celeb-quote-box">
            <div class="celeb-quote-who"><span>${q.emoji}</span><span>${escapeHtml(q.who)}</span></div>
            <div class="celeb-quote-text">"${escapeHtml(q.quote)}"</div>
          </div>`
        )
        .join("")}
    </div>
  `;
}

function renderThemeSongBox(sub) {
  if (!window.RoyalExtras || !window.RoyalExtras.getThemeSong || !sub) return "";
  const s = window.RoyalExtras.getThemeSong(sub, state.lang);
  if (!s) return "";
  return `
    <div class="theme-song-box">
      <div class="theme-song-head">
        <span class="theme-song-label">${escapeHtml(s.label)}</span>
        <span class="theme-song-artist">🎤 ${escapeHtml(s.artist)}</span>
      </div>
      <div class="theme-song-line">"${escapeHtml(s.line)}"</div>
    </div>
  `;
}

function renderScoreBars(aiScores, rubric) {
  return rubric
    .map((cat) => {
      const val = aiScores[cat.key] ?? 0;
      const pct = Math.min(100, Math.round((val / cat.max_points) * 100));
      return `
        <div class="score-bar-item">
          <div class="score-bar-label">
            <span>${escapeHtml(getCategoryLabel(cat))}</span>
            <strong>${val}/${cat.max_points}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join("");
}

const FUEL_EMOJI = {
  coffee: "☕ Coffee",
  tacos: "🌮 Tacos",
  salad: "🥗 Salad",
  beer: "🍺 Beer",
  spicy: "🌶️ Spicy",
  cheese: "🧀 Cheese",
};

function renderFeed() {
  const poopRubric = state.data.settings.rubric;
  const fartRubric = state.data.settings.fart_rubric || [];
  const userVotes = state.data.user_votes || {};
  let subs = [...state.data.submissions];
  if (state.feedDivision !== "all") {
    subs = subs.filter((s) => (s.division || "poop") === state.feedDivision);
  }
  if (state.sort === "top") {
    subs.sort((a, b) => b.total_points - a.total_points);
  }

  $("#feedList").innerHTML = subs
    .map((s) => {
      const isFart = s.division === "fart" || s.media_type === "audio";
      const rubric = isFart ? fartRubric : poopRubric;
      const blur = !isFart && shouldBlur(s);
      const myVotes = userVotes[String(s.id)] || [];
      const upvoted = myVotes.includes("upvote");
      const plunged = myVotes.includes("golden_plunger");
      const bonusChips = [
        ...(s.timing_bonus_labels || []).map((lbl) => trBonusChip(trSaved(lbl))),
        s.streak_bonus_points > 0 ? `🔥 ${t("streakWord")} (+${s.streak_bonus_points})` : null,
        ...(s.fuel_tags || []).map((f) => getFuelLabel(f)),
        `⚔️ ELO ${s.elo_rating || 1200}`,
      ].filter(Boolean);

      const topMedia = isFart
        ? `<div class="audio-card-stage">
             <span class="division-badge">${t("windBadge")}</span>
             <span class="score-float">⭐ ${s.total_points} ${t("pts")}</span>
             <div class="wave-visual">
               ${[14,28,42,20,38,44,26,34,18,30,40,22,16].map((h) => `<span style="height:${h}px"></span>`).join("")}
             </div>
             <audio controls preload="none" src="${s.image_path}"></audio>
           </div>`
        : `<div class="sub-img-wrap ${blur ? "blurred" : ""}" data-reveal-id="${s.id}">
             <img src="${s.image_path}" alt="${escapeHtml(s.title)}" loading="lazy" />
             ${blur ? `<div class="blur-overlay">${t("safeBlurReveal")}</div>` : ""}
             <span class="score-float">⭐ ${s.total_points} ${t("pts")}</span>
             <span class="bristol-float">${t("bristolWord")} ${s.ai_bristol_type}</span>
           </div>`;

      return `
        <article class="sub-card">
          ${topMedia}

          <div class="sub-body">
            <div class="sub-meta">
              <span class="user-tag">${s.avatar_emoji} ${escapeHtml(s.username)} ${formatAgeBracketBadge(s.age_bracket)}</span>
              <span>${timeAgo(s.created_at)}</span>
            </div>

            <div class="sub-title">${escapeHtml(trSaved(s.title))}</div>
            ${s.caption ? `<div class="sub-caption">${escapeHtml(trSaved(s.caption))}</div>` : ""}

            <div class="ai-box">
              <div class="ai-box-header">
                <strong>${t("aiJudgeLabel")} ${s.ai_total_score} ${t("pts")}</strong>
                <span class="award-pill">🏅 ${escapeHtml(trSaved(s.ai_title_award))}</span>
              </div>
              <p style="color:#cbd5e1;font-size:0.8rem;">${escapeHtml(trSaved(s.ai_commentary))}</p>
              <div class="score-bars">${renderScoreBars(s.ai_scores, rubric)}</div>
            </div>

            ${renderDrFlushBox(s.ai_bristol_type, `${s.id}:${s.title}:${s.created_at}`, isFart, s.ai_scores, s.ai_total_score)}
            ${renderCelebQuoteBox(s, 1)}
            ${renderThemeSongBox(s)}

            ${
              bonusChips.length
                ? `<div class="bonus-chips">${bonusChips
                    .map((c) => `<span class="bonus-chip">${escapeHtml(c)}</span>`)
                    .join("")}</div>`
                : ""
            }

            <div class="reactions-bar">
              ${["🔥", "😂", "💀", "🤢", "🫡"]
                .map((em) => {
                  const cnt = (s.reactions && s.reactions[em]) || 0;
                  const mine = (s.my_reactions || []).includes(em);
                  return `<button type="button" class="react-btn ${mine ? "active" : ""}" data-react-id="${s.id}" data-react-emoji="${em}">${em}${cnt ? ` <span>${cnt}</span>` : ""}</button>`;
                })
                .join("")}
              <button type="button" class="comments-toggle-btn" data-toggle-comments="${s.id}">
                💬 ${(s.comments || []).length}
              </button>
            </div>

            <div class="comments-box ${state.openCommentIds.has(s.id) ? "" : "hidden"}" id="comments-box-${s.id}">
              ${
                (s.comments || []).length
                  ? s.comments
                      .map(
                        (cm) => `
                        <div class="comment-item">
                          <div>
                            <strong>${cm.avatar_emoji || "🚽"} ${escapeHtml(cm.username)}</strong>
                            <span class="muted" style="font-size:0.7rem;margin-left:4px;">${timeAgo(cm.created_at)}</span>
                            <div style="color:#e2e8f0;margin-top:2px;">${escapeHtml(cm.body)}</div>
                          </div>
                          ${
                            state.adminToken
                              ? `<button type="button" class="btn-ghost" style="padding:2px 6px;font-size:0.75rem;" data-del-comment="${cm.id}" title="Delete comment">🗑️</button>`
                              : ""
                          }
                        </div>`
                      )
                      .join("")
                  : `<div class="muted" style="font-size:0.78rem;">${t("noCommentsYet")}</div>`
              }
              <form class="comment-form" data-comment-sub="${s.id}">
                <input type="text" placeholder="${escapeHtml(t("commentPlaceholder"))}" maxlength="220" required />
                <button type="submit" class="btn-primary">${t("sendWord")}</button>
              </form>
            </div>

            <div class="vote-bar">
              <button class="vote-btn ${upvoted ? "voted" : ""}" data-vote="upvote" data-id="${s.id}">
                🧻 ${t("upvote")} (${s.upvotes}) <small>+2</small>
              </button>
              <button class="vote-btn plunger ${plunged ? "voted" : ""}" data-vote="golden_plunger" data-id="${s.id}">
                🪠 ${t("golden")} (${s.golden_plungers}) <small>+5</small>
              </button>
              <button class="card-export-btn" data-card-id="${s.id}" title="Export Royal Trading Card">
                ${t("exportCard")}
              </button>
              <button class="btn-ghost" style="padding:6px 8px;font-size:0.85rem;" data-report-id="${s.id}" title="Report fake or inappropriate entry">🚩</button>
              ${
                state.adminToken
                  ? `<button class="btn-danger" style="padding:8px 10px;" data-admin-delete="${s.id}" title="Admin: Delete entry">🗑️</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderLeaderboard() {
  const rawLb = state.data.leaderboard || [];
  const filtered =
    state.lbAgeBracket === "all"
      ? rawLb
      : rawLb.filter((u) => u.age_bracket === state.lbAgeBracket);

  const lb = filtered
    .map((u) => {
      const pts =
        state.lbDivision === "poop"
          ? u.poop_points || 0
          : state.lbDivision === "fart"
          ? u.fart_points || 0
          : u.total_weekly_points;
      const uploads =
        state.lbDivision === "poop"
          ? u.poop_uploads || 0
          : state.lbDivision === "fart"
          ? u.fart_uploads || 0
          : u.weekly_uploads;
      return { ...u, display_points: pts, display_uploads: uploads };
    })
    .sort((a, b) => b.display_points - a.display_points)
    .map((u, idx) => ({ ...u, display_rank: idx + 1 }));

  $("#resetCountdown").textContent = formatCountdown(state.data.seconds_to_weekly_reset);

  // Render Weekly Bracket Champions strip when viewing All Ages
  const champs = state.data.bracket_champions || {};
  const champKeys = [
    ["rookie", t("ageRookie")],
    ["prime", t("agePrime")],
    ["veteran", t("ageVeteran")],
    ["senior", t("ageSenior")],
  ];
  $("#bracketChampionsGrid").innerHTML =
    state.lbAgeBracket === "all"
      ? champKeys
          .filter(([k]) => champs[k])
          .map(
            ([k, label]) => `
            <div class="bracket-champ-card">
              <div class="champ-label">${label} • ${t("bracketLeader")}</div>
              <strong>${champs[k].avatar_emoji} ${escapeHtml(champs[k].username)}</strong>
              <span style="color:var(--gold);font-weight:800;margin-left:6px;">${champs[k].total_weekly_points} ${t("pts")}</span>
            </div>`
          )
          .join("")
      : "";

  const medals = ["🥇", "🥈", "🥉"];
  $("#podium").innerHTML = lb
    .slice(0, 3)
    .map(
      (u, idx) => `
      <div class="podium-card rank-${idx + 1}">
        <div class="podium-rank">${medals[idx]}</div>
        <div style="font-size:1.8rem;">${u.avatar_emoji}</div>
        <strong>${escapeHtml(u.username)}</strong>
        <div style="margin-top:4px;">${formatAgeBracketBadge(u.age_bracket)}</div>
        <div class="podium-pts">${u.display_points} ${t("pts")}</div>
        <div class="muted">${u.display_uploads} ${t("drops")} • 🧻 ${u.tp_rolls || 0} ${t("rollsWord")}</div>
      </div>
    `
    )
    .join("");

  $("#leaderboardTable").innerHTML = lb.length
    ? lb
        .map(
          (u) => `
      <div class="leaderboard-row">
        <strong>#${u.display_rank}</strong>
        <div>
          <strong>${u.avatar_emoji} ${escapeHtml(u.username)} ${formatAgeBracketBadge(u.age_bracket)}</strong>
          <div class="muted">${u.display_uploads} ${t("weeklyDrops")} • 🧻 ${u.tp_rolls || 0} ${t("rollsWord")} • 🔥 ${u.streak_days}d • +${u.bonus_points} ${t("badgePts")}</div>
        </div>
        <div class="bonus-chips">
          ${(u.badges || []).map((b) => `<span class="bonus-chip" title="${escapeHtml(trMedal(b.badge_key, b.badge_name).name)}">${b.badge_emoji}</span>`).join("")}
        </div>
        <strong style="color:var(--gold);font-size:1.05rem;">${u.display_points} ${t("pts")}</strong>
      </div>
    `
        )
        .join("")
    : `<p class="muted" style="padding:12px;">${t("noSubmissions")}</p>`;

  const pts = state.data.settings.points;
  const maxAi = state.data.settings.rubric.reduce((s, c) => s + Number(c.max_points), 0);
  const guideItems = [
    [t("guideAiTitle"), t("guideAiDesc").replace("{max}", maxAi).replace("{n}", state.data.settings.rubric.length)],
    [t("guideComboTitle"), t("guideComboDesc")],
    [t("guideUpvoteTitle"), `+${pts.upvote} ${t("pts")}`],
    [t("guidePlungerTitle"), `+${pts.golden_plunger} ${t("pts")} ${t("guidePerDay")}`],
    [t("guideStreakTitle"), `+${pts.streak_per_day} ${t("pts")}${t("guideStreakDesc")}`],
    [t("guideTimingTitle"), `+${pts.early_bird} ${t("pts")} (5–8 AM / 12–3 AM)`],
    [t("guidePotdTitle"), `+${pts.pick_of_day} ${t("pts")} (24h #1)`],
    [t("guideWeeklyTitle"), `+${pts.weekly_champion} ${t("pts")} ${t("guideMondayDesc")}`],
  ];

  $("#pointsGuideGrid").innerHTML = guideItems
    .map(([title, desc]) => `<div class="guide-item"><strong>${title}</strong><span class="muted">${desc}</span></div>`)
    .join("");

  // Weekly Hall of Fame
  const hof = state.data.hall_of_fame || [];
  $("#hallOfFameGrid").innerHTML = hof.length
    ? hof
        .map(
          (c) => `
          <div class="guide-item" style="border-color:rgba(251,191,36,0.45);">
            <strong>👑 ${escapeHtml(c.week_label)}</strong>
            <div style="font-size:1.05rem;font-weight:800;margin:4px 0;">${c.avatar_emoji} ${escapeHtml(c.username)}</div>
            <div class="muted">⭐ ${c.total_points} ${t("pts")} ${c.potd_title ? `• 🏆 ${escapeHtml(c.potd_title)}` : ""}</div>
          </div>`
        )
        .join("")
    : `<p class="muted">${t("noSubmissions")}</p>`;

  // Fuel Source Analytics
  const fStats = state.data.fuel_stats || [];
  $("#fuelStatsGrid").innerHTML = fStats.length
    ? fStats
        .map(
          (f) => `
          <div class="guide-item">
            <strong>${getFuelLabel(f.tag)}</strong>
            <div style="font-size:1.15rem;font-weight:800;color:var(--green);margin:2px 0;">${t("avgWord")} ${f.avg_total} ${t("pts")}</div>
            <span class="muted">${t("aiAvgWord")} ${f.avg_ai} • ${f.count} ${t("drops")}</span>
          </div>`
        )
        .join("")
    : `<p class="muted">${t("noSubmissions")}</p>`;
}

const MEDALS_CATALOG = [
  // Legendary (5)
  { key: "streak_30", emoji: "💎", name: "Porcelain Immortal", pts: 100, tier: "legendary", desc: "Log submissions 30 consecutive days in a row." },
  { key: "royal_flush_combo", emoji: "👑", name: "ROYAL FLUSH", pts: 50, tier: "legendary", desc: "Hit a Full House while on a 5+ day streak." },
  { key: "perfect_score", emoji: "🌟", name: "The Chosen One", pts: 50, tier: "legendary", desc: "Score 95+ raw AI points on a single drop." },
  { key: "grand_collector", emoji: "🏰", name: "Throne Legend", pts: 40, tier: "legendary", desc: "Reach 25 total career submissions." },
  { key: "streak_7", emoji: "🌋", name: "7-Day Iron Bowel", pts: 35, tier: "legendary", desc: "Log submissions 7 consecutive days in a row." },
  // Epic (11)
  { key: "century_club", emoji: "💯", name: "The Century Club", pts: 25, tier: "epic", desc: "Score 100+ total points on a single drop." },
  { key: "judge_collector", emoji: "🎭", name: "The Four Horsemen", pts: 25, tier: "epic", desc: "Get judged by all 4 AI Judge personalities." },
  { key: "streak_3", emoji: "🔥", name: "3-Day Streak", pts: 20, tier: "epic", desc: "Log submissions 3 consecutive days in a row." },
  { key: "hat_trick", emoji: "🎩", name: "Daily Hat Trick", pts: 20, tier: "epic", desc: "Log 3 or more drops in a single day." },
  { key: "veteran_logger", emoji: "📚", name: "Throne Regular", pts: 20, tier: "epic", desc: "Reach 10 total career submissions." },
  { key: "dual_threat", emoji: "☯️", name: "Dual Threat", pts: 20, tier: "epic", desc: "Log at least 3 Throne drops AND 3 Wind drops." },
  { key: "full_house_combo", emoji: "🃏", name: "Full House", pts: 15, tier: "epic", desc: "Log both a Throne & Wind drop on the same day." },
  { key: "arena_gladiator", emoji: "⚔️", name: "Arena Gladiator", pts: 15, tier: "epic", desc: "Win 3+ head-to-head Flush-Off Arena battles with one entry." },
  { key: "weekend_warrior", emoji: "🎉", name: "Weekend Warrior", pts: 15, tier: "epic", desc: "Log a submission on Saturday or Sunday." },
  { key: "monday_survivor", emoji: "😵", name: "Monday Survivor", pts: 15, tier: "epic", desc: "Log a submission on Monday before 10:00 AM." },
  { key: "friday_feeling", emoji: "🕺", name: "TGIF Flush", pts: 15, tier: "epic", desc: "Log a submission on a Friday afternoon (12–6 PM)." },
  // Rare (17)
  { key: "type4_purist", emoji: "🎯", name: "Type 4 Purist", pts: 15, tier: "rare", desc: "Score 18+/20 on Bristol Scale Type 4." },
  { key: "splash_zone", emoji: "🌊", name: "Splash Zone", pts: 15, tier: "rare", desc: "Bravely submit a Bristol Type 6 or 7 photo." },
  { key: "diamond_hard", emoji: "🪨", name: "The Pebble King", pts: 15, tier: "rare", desc: "Submit a Bristol Type 1 or 2 photo." },
  { key: "michelangelo", emoji: "🎨", name: "The Michelangelo", pts: 15, tier: "rare", desc: "Score 14+/15 on Artistic Composition." },
  { key: "heavyweight", emoji: "🏋️", name: "Heavyweight Champ", pts: 15, tier: "rare", desc: "Score 18+/20 on Volume & Mass." },
  { key: "structural_titan", emoji: "🏗️", name: "Structural Engineer", pts: 15, tier: "rare", desc: "Score 14+/15 on Structural Integrity." },
  { key: "x_factor_god", emoji: "✨", name: "Main Character Aura", pts: 15, tier: "rare", desc: "Score 14+/15 on X-Factor / Aura." },
  { key: "brass_section", emoji: "🎺", name: "Brass Section", pts: 15, tier: "rare", desc: "Score 17+/20 on Resonance & Bass in Wind Division." },
  { key: "maestro_pitch", emoji: "🎻", name: "Wind Maestro", pts: 15, tier: "rare", desc: "Score 18+/20 on Musicality & Pitch in Wind Division." },
  { key: "endurance_lung", emoji: "⏱️", name: "Marathon Toot", pts: 15, tier: "rare", desc: "Score 18+/20 on Duration & Sustain in Wind Division." },
  { key: "acoustic_gold", emoji: "🎧", name: "Studio Quality", pts: 15, tier: "rare", desc: "Score 14+/15 on Acoustic Clarity in Wind Division." },
  { key: "comedy_gold", emoji: "🤡", name: "Stand-Up Legend", pts: 15, tier: "rare", desc: "Score 14+/15 on Comedic Timing in Wind Division." },
  { key: "survived_ramsay", emoji: "👨‍🍳", name: "Survived Chef Ramsay", pts: 15, tier: "rare", desc: "Score 80+ AI pts when judged by Chef Ramsay." },
  { key: "nature_doc", emoji: "🎙️", name: "National Geographic", pts: 15, tier: "rare", desc: "Have a specimen narrated by David Attenborough." },
  { key: "art_gallery", emoji: "🖼️", name: "Louvre Worthy", pts: 15, tier: "rare", desc: "Score 80+ AI pts when judged by the Art Critic." },
  { key: "senior_hall_of_fame", emoji: "🏛️", name: "Senior Hall of Famer", pts: 15, tier: "rare", desc: "Compete in the Senior (55+) Age Bracket." },
  { key: "call_of_the_wild", emoji: "🏕️", name: "Call of the Wild", pts: 15, tier: "rare", desc: "Log a drop out in nature, camping, or far from porcelain." },
  // Common (17)
  { key: "first_drop", emoji: "👶", name: "First Flush", pts: 5, tier: "common", desc: "Submit your very first entry to the league." },
  { key: "live_mic", emoji: "🎤", name: "Live Mic Legend", pts: 10, tier: "common", desc: "Record a Wind Division audio live with your microphone." },
  { key: "paid_to_poop", emoji: "💼", name: "Boss Makes a Dollar", pts: 10, tier: "common", desc: "Submit an entry tagged On Company Time." },
  { key: "early_riser", emoji: "🌅", name: "Early Bird Champion", pts: 10, tier: "common", desc: "Log a submission between 5:00 AM and 8:00 AM." },
  { key: "midnight_owl", emoji: "🌙", name: "Midnight Phantom", pts: 10, tier: "common", desc: "Log a submission between 12:00 AM and 3:00 AM." },
  { key: "lunch_break", emoji: "🥪", name: "Lunch Break Bandit", pts: 10, tier: "common", desc: "Log a submission between 12:00 PM and 2:00 PM." },
  { key: "dinner_digest", emoji: "🍽️", name: "Post-Dinner Digestif", pts: 10, tier: "common", desc: "Log a submission between 8:00 PM and 11:00 PM." },
  { key: "playing_with_fire", emoji: "🌶️", name: "Playing With Fire", pts: 10, tier: "common", desc: "Tag a submission with both 🌶️ Spicy and 🌮 Tacos." },
  { key: "fiber_overlord", emoji: "🥦", name: "Fiber Overlord", pts: 10, tier: "common", desc: "Tag a submission with 🥗 Salad and score 80+ AI pts." },
  { key: "espresso_rocket", emoji: "☕", name: "Espresso Rocket", pts: 10, tier: "common", desc: "Tag a morning drop (5–11 AM) with ☕ Coffee." },
  { key: "lactose_gambler", emoji: "🧀", name: "Lactose Gambler", pts: 10, tier: "common", desc: "Tag a Wind Division entry with 🧀 Cheese." },
  { key: "pub_legend", emoji: "🍺", name: "After-Party Legend", pts: 10, tier: "common", desc: "Tag a submission with 🍺 Beer." },
  { key: "buffet_chaos", emoji: "🍔", name: "All-You-Can-Eat Chaos", pts: 10, tier: "common", desc: "Tag a single drop with 3 or more Fuel Sources." },
  { key: "storyteller", emoji: "📖", name: "Porcelain Poet", pts: 10, tier: "common", desc: "Write a heroic backstory caption of 60+ characters." },
  { key: "golden_generosity", emoji: "🪠", name: "Golden Benefactor", pts: 10, tier: "common", desc: "Award your daily Golden Plunger to another player." },
  { key: "judges_critic", emoji: "🧐", name: "Judge's Critic", pts: 10, tier: "common", desc: "Cast 5+ votes on other players' submissions." },
  { key: "super_voter", emoji: "🗳️", name: "People's Champion", pts: 15, tier: "common", desc: "Cast 15+ votes on other players' submissions." },
];

function renderTrophies() {
  if (!state.data) return;
  const uname = state.profile.username;
  const me = (state.data.leaderboard || []).find((u) => u.username === uname);
  const mySubs = (state.data.submissions || []).filter((s) => s.username === uname);

  const unlockedKeys = new Set((me && me.badges ? me.badges : []).map((b) => b.badge_key));
  const totalWins = mySubs.reduce((a, s) => a + (s.battle_wins || 0), 0);
  const totalLosses = mySubs.reduce((a, s) => a + (s.battle_losses || 0), 0);
  const bestElo = mySubs.reduce((m, s) => Math.max(m, s.elo_rating || 1200), 1200);
  const poopCount = mySubs.filter((s) => (s.division || "poop") === "poop").length;
  const fartCount = mySubs.filter((s) => s.division === "fart").length;
  const totalTpRolls = mySubs.reduce((a, s) => a + (s.upvotes || 0), 0);

  $("#trophyProfileCard").innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="font-size:3rem;">${state.profile.avatar}</div>
        <div>
          <h2 style="font-size:1.35rem;">${escapeHtml(uname)} ${formatAgeBracketBadge(me ? me.age_bracket : "")}</h2>
          <p class="muted">${me ? `${t("rankWord")} #${me.rank} • 🔥 ${me.streak_days} ${t("dayStreak")}` : t("firstDropPrompt")}</p>
        </div>
      </div>
      <span class="badge-pill gold">⭐ ${me ? me.total_weekly_points : 0} ${t("totalPts")}</span>
    </div>

    <div class="trophy-stats-grid">
      <div class="stat-tile"><div class="stat-val">🧻 ${totalTpRolls}</div><div class="stat-lbl">${t("statTpRolls")}</div></div>
      <div class="stat-tile"><div class="stat-val">${poopCount}</div><div class="stat-lbl">${t("statThroneDrops")}</div></div>
      <div class="stat-tile"><div class="stat-val">${fartCount}</div><div class="stat-lbl">${t("statWindDrops")}</div></div>
      <div class="stat-tile"><div class="stat-val">${me ? me.best_single_score : 0}</div><div class="stat-lbl">${t("statBestScore")}</div></div>
      <div class="stat-tile"><div class="stat-val">${totalWins}W-${totalLosses}L</div><div class="stat-lbl">${t("statArenaRecord")}</div></div>
      <div class="stat-tile"><div class="stat-val">${bestElo}</div><div class="stat-lbl">${t("statPeakElo")}</div></div>
      <div class="stat-tile"><div class="stat-val">+${me ? me.bonus_points : 0}</div><div class="stat-lbl">${t("statMedalBonus")}</div></div>
    </div>
  `;

  $("#medalsProgressBadge").textContent = `${unlockedKeys.size} / ${MEDALS_CATALOG.length} ${t("unlockedTag")}`;
  $("#medalsGrid").innerHTML = MEDALS_CATALOG.map((m) => {
    const isUnlocked = unlockedKeys.has(m.key);
    const tm = trMedal(m.key, m.name, m.desc);
    const tierLabel = t(`tier_${m.tier || "common"}`);
    return `
      <div class="medal-card ${isUnlocked ? "unlocked" : "locked"} tier-${m.tier || "common"}">
        <div class="medal-icon">${m.emoji}</div>
        <div style="flex:1;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong>${escapeHtml(tm.name)}</strong>
            <span class="tier-pill tier-${m.tier || "common"}">${tierLabel}</span>
          </div>
          <div class="muted" style="font-size:0.78rem;margin-top:2px;">${escapeHtml(tm.desc)}</div>
          <span class="medal-pts">${isUnlocked ? `✅ ${t("unlockedTag")} • +${m.pts} ${t("pts")}` : `🔒 ${t("lockedTag")} • +${m.pts} ${t("pts")}`}</span>
        </div>
      </div>
    `;
  }).join("");

  $("#myDropsCountBadge").textContent = `${mySubs.length} ${t("drops")}`;
  $("#mySubmissionsList").innerHTML = mySubs.length
    ? mySubs
        .map((s) => {
          const isFart = s.division === "fart" || s.media_type === "audio";
          const thumb = isFart
            ? `<div class="mod-thumb">💨</div>`
            : `<img class="mod-thumb" src="${s.image_path}" alt="" />`;
          return `
            <div class="mod-row">
              ${thumb}
              <div>
                <strong>${escapeHtml(trSaved(s.title))}</strong>
                <div class="muted">${isFart ? t("divFartMini") : `💩 Bristol ${s.ai_bristol_type}`} • ⭐ ${s.total_points} ${t("pts")} • ⚔️ ELO ${s.elo_rating || 1200} • ${timeAgo(s.created_at)}</div>
              </div>
              <button type="button" class="card-export-btn" data-card-id="${s.id}">${t("exportCard")}</button>
            </div>`;
        })
        .join("")
    : `<p class="muted">${t("noSubmissions")}</p>`;
}

function renderSettings() {
  const s = state.data.settings;
  $("#aiModeSelect").value = s.ai_mode;
  $("#ollamaUrlInput").value = s.ollama_url;
  $("#ollamaModelInput").value = s.ollama_model;

  const modeLabel =
    s.ai_mode === "ollama"
      ? `Ollama (${s.ollama_model})`
      : s.ai_mode === "demo"
      ? "Demo Judge"
      : `Auto (${s.ollama_model} → Demo)`;
  if ($("#activeAiBadge")) $("#activeAiBadge").textContent = `AI Mode: ${modeLabel}`;

  renderRubricEditor();
  renderAdminModList();
  if (state.adminToken) loadAdminUsers();
}

function renderVisitorStats(stats) {
  const box = $("#adminVisitorStats");
  const recentBox = $("#adminRecentVisits");
  if (!box || !recentBox) return;
  const s = stats || {
    total_visits: 0,
    unique_visitors: 0,
    today_visits: 0,
    mobile_visits: 0,
    desktop_visits: 0,
    last_visit_at: null,
    recent: [],
  };
  const tile = (label, val, accent = "#f8fafc") => `
    <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:10px;text-align:center;">
      <div style="font-size:1.35rem;font-weight:800;color:${accent};">${val}</div>
      <div class="muted" style="font-size:0.74rem;margin-top:2px;">${label}</div>
    </div>
  `;
  box.innerHTML =
    tile(t("statTotalVisits"), s.total_visits || 0, "#38bdf8") +
    tile(t("statUniqueVisitors"), s.unique_visitors || 0, "#fbbf24") +
    tile(t("statVisitsToday"), s.today_visits || 0, "#34d399") +
    tile(t("statMobilePc"), `${s.mobile_visits || 0} / ${s.desktop_visits || 0}`, "#c084fc");

  const rec = Array.isArray(s.recent) ? s.recent : [];
  recentBox.innerHTML = rec.length
    ? rec
        .slice(0, 8)
        .map(
          (v) => `
          <div class="mod-row" style="padding:7px 10px;font-size:0.78rem;">
            <div style="font-size:1.1rem;">${v.device === "Mobile" ? "📱" : "💻"}</div>
            <div>
              <strong>${v.is_new ? t("visitorNew") : t("visitorReturning")}</strong>
              <span class="muted"> • ${escapeHtml(v.device || "Web")} • ${escapeHtml((v.lang || "en").toUpperCase())}${v.ref ? ` • ${t("visitorFrom")} ${escapeHtml(v.ref)}` : ""}</span>
            </div>
            <span class="muted" style="font-size:0.72rem;white-space:nowrap;">${timeAgo(v.at)}</span>
          </div>`
        )
        .join("")
    : `<p class="muted" style="font-size:0.8rem;">${t("noVisitsYet")}</p>`;
}

async function loadAdminUsers() {
  if (!state.adminToken) return;
  const res = await fetch("/api/admin/users", {
    headers: { "X-Admin-Token": state.adminToken },
  });
  if (!res.ok) return;
  const out = await res.json();
  const users = out.users || [];
  renderVisitorStats(out.visitor_stats);
  $("#adminUsersCountBadge").textContent = `${users.length} ${t("usersWord")}`;
  $("#adminUsersList").innerHTML = users.length
    ? users
        .map(
          (u) => `
          <div class="mod-row">
            <div class="mod-thumb" style="font-size:1.5rem;">${u.avatar_emoji || "🚽"}</div>
            <div>
              <strong>${escapeHtml(u.username)} ${formatAgeBracketBadge(u.age_bracket)} ${u.age ? `<span class="muted">(${u.age})</span>` : ""}</strong>
              <div class="muted">
                ⭐ ${u.total_points} ${t("pts")} • 💩 ${u.poop_uploads} / 💨 ${u.fart_uploads} • 🧻 ${u.tp_rolls || 0} ${t("rollsWord")} • 🏅 ${u.medals_count} • 🔥 ${u.streak_days}d
              </div>
            </div>
            <button type="button" class="btn-danger" data-admin-delete-user="${u.id}">${t("removeUserBtn")}</button>
          </div>`
        )
        .join("")
    : `<p class="muted">${t("noSubmissions")}</p>`;
}

function renderAdminModList() {
  const subs = [...((state.data && state.data.submissions) || [])].sort(
    (a, b) => (b.report_count || 0) - (a.report_count || 0)
  );
  const reportedCount = subs.filter((s) => (s.report_count || 0) > 0).length;
  $("#modCountBadge").textContent = reportedCount
    ? `${subs.length} ${t("entriesWord")} • 🚩 ${reportedCount} ${t("reportedWord")}`
    : `${subs.length} ${t("entriesWord")}`;
  $("#adminModList").innerHTML = subs.length
    ? subs
        .map((s) => {
          const isFart = s.division === "fart" || s.media_type === "audio";
          const thumb = isFart
            ? `<div class="mod-thumb">💨</div>`
            : `<img class="mod-thumb" src="${s.image_path}" alt="" />`;
          const repBadge =
            (s.report_count || 0) > 0
              ? `<span class="badge-pill" style="color:#fca5a5;border-color:#ef4444;background:rgba(239,68,68,0.2);padding:2px 7px;font-size:0.7rem;margin-left:6px;">🚩 ${s.report_count} Reports</span>`
              : "";
          return `
            <div class="mod-row" style="${(s.report_count || 0) > 0 ? "border-color:#ef4444;" : ""}">
              ${thumb}
              <div>
                <strong>${escapeHtml(s.title)} ${repBadge}</strong>
                <div class="muted">${s.avatar_emoji} ${escapeHtml(s.username)} • ${isFart ? "💨 Wind" : "💩 Throne"} • ⭐ ${s.total_points} pts • ${timeAgo(s.created_at)}</div>
              </div>
              <div style="display:flex;gap:6px;">
                ${(s.report_count || 0) > 0 ? `<button type="button" class="btn-ghost" data-clear-reports="${s.id}" title="Dismiss reports">✅</button>` : ""}
                <button type="button" class="btn-danger" data-admin-delete="${s.id}">${t("deleteBtn")}</button>
              </div>
            </div>`;
        })
        .join("")
    : `<p class="muted">${t("noSubmissions")}</p>`;
}

function getActiveRubricDraft() {
  return state.rubricDivision === "fart" ? state.fartRubricDraft : state.rubricDraft;
}

function renderRubricEditor() {
  const draft = getActiveRubricDraft();
  const total = draft.reduce((acc, r) => acc + Number(r.max_points || 0), 0);
  $("#rubricTotalBadge").textContent = `Total: ${total} ${t("pts")}`;

  $("#rubricEditorList").innerHTML = draft
    .map(
      (cat, idx) => `
      <div class="rubric-row" data-idx="${idx}">
        <input type="text" class="rub-name" value="${escapeHtml(cat.name)}" placeholder="Category Name" />
        <input type="number" class="rub-max" min="1" max="100" value="${cat.max_points}" />
        <input type="text" class="rub-desc" value="${escapeHtml(cat.description)}" placeholder="Scoring criteria..." />
        <button type="button" class="btn-ghost rub-del" title="Remove">🗑</button>
      </div>
    `
    )
    .join("");
}

// Generate a tasteful, fun test illustration on canvas so users can test uploads immediately
function generateTestIllustration() {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 480, 360);

  // Porcelain bowl
  ctx.beginPath();
  ctx.ellipse(240, 180, 165, 130, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#94a3b8";
  ctx.stroke();

  // Water
  ctx.beginPath();
  ctx.ellipse(240, 185, 105, 80, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#bae6fd";
  ctx.fill();

  // Stylized cartoon swirl
  const hue = 24 + Math.floor(Math.random() * 14);
  ctx.fillStyle = `hsl(${hue}, 65%, 28%)`;
  ctx.beginPath();
  ctx.ellipse(240, 205, 58, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(240, 178, 42, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(240, 155, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Test Entry #${Math.floor(100 + Math.random() * 900)}`, 240, 336);

  setPreviewDataUrl(canvas.toDataURL("image/png"));
  showToast("Generated a test illustration ready for AI judgment!");
}

function setPreviewDataUrl(dataUrl) {
  state.uploadDataUrl = dataUrl;
  $("#photoPreview").src = dataUrl;
  $("#photoPreview").classList.remove("hidden");
  $("#dropzonePlaceholder").classList.add("hidden");
  $("#dropzone").classList.add("has-preview");
}

function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Please select an image file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    // Automatically resize & compress large phone photos (max 1080px JPEG @ 82%)
    const img = new Image();
    img.onload = () => {
      const maxDim = 1080;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const scale = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      setPreviewDataUrl(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => setPreviewDataUrl(e.target.result);
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// EVENT LISTENERS
$$(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$(".tab").forEach((b) => b.classList.remove("active"));
    $$(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(`#tab-${btn.dataset.tab}`).classList.add("active");
    if (btn.dataset.tab === "upload") {
      localStorage.setItem("tr_drop_hint_seen", "1");
      if ($("#dropHintBubble")) $("#dropHintBubble").classList.add("hidden");
    }
    if (btn.dataset.tab === "arena") loadBattleMatchup();
  });
});

if ($("#dropHintBubble")) {
  $("#dropHintBubble").addEventListener("click", () => {
    localStorage.setItem("tr_drop_hint_seen", "1");
    $("#dropHintBubble").classList.add("hidden");
    switchToTab("upload");
  });
}

$$(".chip-btn[data-sort]").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$(".chip-btn[data-sort]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.sort = btn.dataset.sort;
    renderFeed();
  });
});

$("#langSelect").addEventListener("change", (e) => {
  state.lang = e.target.value;
  localStorage.setItem("tr_lang", state.lang);
  renderAll();
});

$("#sfxToggleBtn").addEventListener("click", () => {
  if (window.RoyalExtras) {
    window.RoyalExtras.toggleSfx();
    renderProfileHeader();
  }
});

$("#blurToggleBtn").addEventListener("click", () => {
  state.safeBlur = !state.safeBlur;
  state.revealedIds.clear();
  renderAll();
});

// Submit comment on feed card
document.addEventListener("submit", async (e) => {
  const form = e.target.closest(".comment-form");
  if (!form) return;
  e.preventDefault();
  const subId = Number(form.dataset.commentSub);
  const input = form.querySelector("input");
  const text = input.value.trim();
  if (!text) return;

  const res = await fetch("/api/comment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Player-Token": state.playerToken,
    },
    body: JSON.stringify({
      submission_id: subId,
      username: state.profile.username,
      body: text,
    }),
  });
  const out = await res.json();
  if (!res.ok) {
    showToast(out.error || "Could not post comment");
    return;
  }
  state.openCommentIds.add(subId);
  input.value = "";
  await fetchState();
});

// Reveal blurred image or handle votes via delegation
document.addEventListener("click", async (e) => {
  const revealEl = e.target.closest("[data-reveal-id]");
  if (revealEl && state.safeBlur) {
    const id = Number(revealEl.dataset.revealId);
    if (state.revealedIds.has(id)) state.revealedIds.delete(id);
    else state.revealedIds.add(id);
    renderHero();
    renderFeed();
    return;
  }

  // Toggle emoji reaction
  const reactBtn = e.target.closest("[data-react-id]");
  if (reactBtn) {
    const id = Number(reactBtn.dataset.reactId);
    const emoji = reactBtn.dataset.reactEmoji;
    const res = await fetch("/api/react", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Player-Token": state.playerToken,
      },
      body: JSON.stringify({
        submission_id: id,
        username: state.profile.username,
        emoji,
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      showToast(out.error || "Could not react");
      return;
    }
    await fetchState();
    return;
  }

  // Toggle comments drawer
  const toggleCm = e.target.closest("[data-toggle-comments]");
  if (toggleCm) {
    const id = Number(toggleCm.dataset.toggleComments);
    if (state.openCommentIds.has(id)) state.openCommentIds.delete(id);
    else state.openCommentIds.add(id);
    const box = $(`#comments-box-${id}`);
    if (box) box.classList.toggle("hidden", !state.openCommentIds.has(id));
    return;
  }

  // Admin: Delete comment
  const delCm = e.target.closest("[data-del-comment]");
  if (delCm) {
    const cid = Number(delCm.dataset.delComment);
    const res = await fetch("/api/admin/delete-comment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": state.adminToken,
      },
      body: JSON.stringify({ comment_id: cid }),
    });
    if (res.ok) {
      showToast("🗑️ Comment deleted.");
      await fetchState();
    }
    return;
  }

  // User: Report fake/inappropriate entry
  const repBtn = e.target.closest("[data-report-id]");
  if (repBtn) {
    const id = Number(repBtn.dataset.reportId);
    if (!confirm("Report this entry to Admin for review?")) return;
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submission_id: id }),
    });
    if (res.ok) {
      showToast(t("reportToast"));
      await fetchState();
    }
    return;
  }

  // Admin: Dismiss reports
  const clearRepBtn = e.target.closest("[data-clear-reports]");
  if (clearRepBtn) {
    const id = Number(clearRepBtn.dataset.clearReports);
    const res = await fetch("/api/admin/clear-reports", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": state.adminToken,
      },
      body: JSON.stringify({ submission_id: id }),
    });
    if (res.ok) {
      showToast("✅ Reports dismissed.");
      await fetchState();
    }
    return;
  }

  // Admin: Delete user
  const delUserBtn = e.target.closest("[data-admin-delete-user]");
  if (delUserBtn) {
    const uid = Number(delUserBtn.dataset.adminDeleteUser);
    if (!confirm("Delete this user and all of their entries, votes, and medals?")) return;
    const res = await fetch("/api/admin/delete-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": state.adminToken,
      },
      body: JSON.stringify({ user_id: uid }),
    });
    const out = await res.json();
    if (res.ok) {
      showToast("🗑️ User removed by Admin.");
      await fetchState();
    } else {
      showToast(out.error || "Could not remove user");
    }
    return;
  }

  // Admin: Delete submission
  const delBtn = e.target.closest("[data-admin-delete]");
  if (delBtn) {
    const id = Number(delBtn.dataset.adminDelete);
    if (!confirm("Delete this entry permanently?")) return;
    const res = await fetch("/api/admin/delete-submission", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": state.adminToken,
      },
      body: JSON.stringify({ submission_id: id }),
    });
    const out = await res.json();
    if (res.ok) {
      showToast("🗑️ Entry deleted by Admin.");
      await fetchState();
    } else {
      if (res.status === 403) {
        state.adminToken = "";
        sessionStorage.removeItem("tr_admin_token");
        renderProfileHeader();
      }
      showToast(out.error || "Delete failed");
    }
    return;
  }

  // Open Royal Trading Card modal
  const cardBtn = e.target.closest("[data-card-id]");
  if (cardBtn && state.data) {
    const id = Number(cardBtn.dataset.cardId);
    const sub = (state.data.submissions || []).find((x) => x.id === id);
    if (sub && window.RoyalExtras) {
      state.activeCardSub = sub;
      $("#cardBlurCheck").checked = state.safeBlur;
      const isFart = sub.division === "fart" || sub.media_type === "audio";
      const baseRubric = isFart ? state.data.settings.fart_rubric : state.data.settings.rubric;
      const rubric = baseRubric.map((c) => ({ ...c, displayName: getCategoryLabel(c) }));
      window.RoyalExtras.renderTradingCard($("#tradingCardCanvas"), sub, rubric, $("#cardBlurCheck").checked, state.lang);
      $("#cardModal").classList.remove("hidden");
    }
    return;
  }

  // Battle Arena winner pick
  const battleWinBtn = e.target.closest("[data-battle-winner]");
  if (battleWinBtn) {
    const winnerId = Number(battleWinBtn.dataset.battleWinner);
    const loserId = Number(battleWinBtn.dataset.battleLoser);
    battleWinBtn.disabled = true;
    const res = await fetch("/api/battle/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ winner_id: winnerId, loser_id: loserId, username: state.profile.username }),
    });
    const out = await res.json();
    if (res.ok) {
      if (window.RoyalExtras) window.RoyalExtras.playFanfare(true);
      showToast(t("arenaWinnerToast").replace("{delta}", out.elo_delta).replace("{elo}", out.winner_new_elo));
      await fetchState();
      await loadBattleMatchup();
    } else {
      showToast(out.error || "Battle vote failed");
    }
    return;
  }

  const voteBtn = e.target.closest(".vote-btn");
  if (voteBtn) {
    const id = Number(voteBtn.dataset.id);
    const voteType = voteBtn.dataset.vote;
    const res = await fetch("/api/vote", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Player-Token": state.playerToken,
      },
      body: JSON.stringify({
        submission_id: id,
        username: state.profile.username,
        vote_type: voteType,
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      showToast(out.error || "Vote failed");
      return;
    }
    showToast(
      voteType === "golden_plunger"
        ? t("toastPlunger")
        : t("toastUpvoted")
    );
    if (out.new_badge) {
      const m = trMedal(out.new_badge.badge_key, out.new_badge.badge_name);
      setTimeout(
        () => showToast(`${t("badgeUnlockedToast")} ${out.new_badge.badge_emoji} ${m.name}!`),
        1400
      );
    }
    await fetchState();
  }
});

// Dropzone, file upload & clipboard paste
$("#dropzone").addEventListener("click", () => $("#photoInput").click());
$("#choosePhotoBtn").addEventListener("click", () => $("#photoInput").click());
$("#photoInput").addEventListener("change", (e) => handleFile(e.target.files[0]));

function switchToTab(tabName) {
  $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  window.scrollTo({ top: 0, behavior: "instant" });
}

// Paste with Cmd+V / Ctrl+V anywhere in the app
document.addEventListener("paste", (e) => {
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.type && item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        switchToTab("upload");
        handleFile(file);
        showToast("📋 Pasted image from clipboard!");
      }
      return;
    }
  }
});

// Explicit "Paste Image" button
$("#pastePhotoBtn").addEventListener("click", async () => {
  if (!navigator.clipboard || !navigator.clipboard.read) {
    showToast("Press ⌘V (or Ctrl+V) to paste an image from your clipboard.");
    return;
  }
  try {
    const clipboardItems = await navigator.clipboard.read();
    for (const item of clipboardItems) {
      const imgType = item.types.find((t) => t.startsWith("image/"));
      if (imgType) {
        const blob = await item.getType(imgType);
        handleFile(blob);
        showToast("📋 Pasted image from clipboard!");
        return;
      }
    }
    showToast("No image found in your clipboard. Copy a photo or screenshot first!");
  } catch (err) {
    showToast("Press ⌘V (or Ctrl+V) directly to paste your image!");
  }
});

$("#dropzone").addEventListener("dragover", (e) => {
  e.preventDefault();
  $("#dropzone").classList.add("dragover");
});
$("#dropzone").addEventListener("dragleave", () => $("#dropzone").classList.remove("dragover"));
$("#dropzone").addEventListener("drop", (e) => {
  e.preventDefault();
  $("#dropzone").classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});

// Division switchers
$$("#feedDivisionBar .div-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#feedDivisionBar .div-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.feedDivision = btn.dataset.div;
    renderHero();
    renderFeed();
  });
});

$$("#uploadDivisionBar .div-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#uploadDivisionBar .div-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.uploadDivision = btn.dataset.uploadDiv;
    $("#poopUploadBox").classList.toggle("hidden", state.uploadDivision !== "poop");
    $("#fartUploadBox").classList.toggle("hidden", state.uploadDivision !== "fart");
    if ($("#companyTimeField")) $("#companyTimeField").classList.toggle("hidden", state.uploadDivision !== "poop");
    if ($("#fartLocationField")) $("#fartLocationField").classList.toggle("hidden", state.uploadDivision !== "fart");
    const uploadH2 = $("#tab-upload .card-header h2");
    if (uploadH2) {
      uploadH2.textContent =
        state.uploadDivision === "fart" ? t("submitWindHeader") : t("submitTitleHeader");
    }
  });
});

$$("#lbDivisionBar .div-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#lbDivisionBar .div-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.lbDivision = btn.dataset.lbDiv;
    renderLeaderboard();
  });
});

$$("#lbAgeBar .div-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#lbAgeBar .div-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.lbAgeBracket = btn.dataset.ageDiv;
    renderLeaderboard();
  });
});

$$("#rubricDivisionBar .div-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#rubricDivisionBar .div-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.rubricDivision = btn.dataset.rubDiv;
    renderRubricEditor();
  });
});

// Audio helpers: Live Mic Recording + File Upload + Synthesized Test Toot
function setAudioPreview(dataUrl, recordedLive = false, durationSec = 1.5) {
  state.audioDataUrl = dataUrl;
  state.audioRecordedLive = recordedLive;
  state.audioDurationSec = durationSec;
  const player = $("#audioPreview");
  player.src = dataUrl;
  player.classList.remove("hidden");
}

function handleAudioFile(file) {
  if (!file || !file.type.startsWith("audio/")) {
    showToast("Please choose a valid audio file.");
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => setAudioPreview(e.target.result, false, 2.0);
  reader.readAsDataURL(file);
}

$("#chooseAudioBtn").addEventListener("click", () => $("#audioInput").click());
$("#audioInput").addEventListener("change", (e) => handleAudioFile(e.target.files[0]));

$("#recordBtn").addEventListener("click", async () => {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordChunks = [];
    const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
    mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      clearInterval(recordInterval);
      stream.getTracks().forEach((tr) => tr.stop());
      const elapsed = Math.max(0.5, (Date.now() - recordStartTime) / 1000);
      $("#recordBtn").classList.remove("recording");
      $("#recordBtn").textContent = t("recordStart");
      $("#recordTimer").classList.add("hidden");

      const blob = new Blob(recordChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      const reader = new FileReader();
      reader.onload = (e) => {
        setAudioPreview(e.target.result, true, elapsed);
        showToast(`🎙️ Recorded ${elapsed.toFixed(1)}s live audio! (+5 bonus)`);
      };
      reader.readAsDataURL(blob);
    };

    recordStartTime = Date.now();
    mediaRecorder.start();
    $("#recordBtn").classList.add("recording");
    $("#recordBtn").textContent = t("recordStop");
    $("#recordTimer").classList.remove("hidden");
    $("#recordTimer").textContent = "🔴 REC 00:00";
    recordInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - recordStartTime) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      $("#recordTimer").textContent = `🔴 REC ${mm}:${ss}`;
    }, 250);
  } catch (err) {
    showToast(t("toastMicDenied"));
  }
});

function generateTestTootWav() {
  const sr = 22050;
  const dur = 1.1 + Math.random() * 0.7;
  const numSamples = Math.floor(sr * dur);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  const fStart = 75 + Math.random() * 40;
  const fEnd = 42 + Math.random() * 20;
  const wobble = 14 + Math.random() * 14;
  let phase = 0;
  for (let i = 0; i < numSamples; i++) {
    const tm = i / sr;
    const p = tm / dur;
    const freq = fStart + (fEnd - fStart) * p + Math.sin(2 * Math.PI * wobble * tm) * 14;
    phase += (2 * Math.PI * freq) / sr;
    const env = Math.min(1, tm / 0.05) * Math.min(1, (dur - tm) / 0.14);
    const s = (0.55 * Math.sin(phase) + 0.28 * Math.sin(2 * phase) + 0.14 * Math.sin(3 * phase)) * env * 0.75;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.floor(s * 32767))), true);
  }

  let bin = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  setAudioPreview("data:audio/wav;base64," + btoa(bin), false, dur);
  showToast(t("toastTestToot"));
}

$("#uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const isFart = state.uploadDivision === "fart";
  if (!isFart && !state.uploadDataUrl) {
    showToast(t("toastNoPhoto"));
    return;
  }
  if (isFart && !state.audioDataUrl) {
    showToast(t("toastNoAudio"));
    return;
  }
  const btn = $("#submitBtn");
  btn.disabled = true;
  btn.textContent = t("submittingBtn");

  try {
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Player-Token": state.playerToken,
      },
      body: JSON.stringify({
        username: state.profile.username,
        avatar_emoji: state.profile.avatar,
        age: state.profile.age ? Number(state.profile.age) : null,
        division: state.uploadDivision,
        judge_persona: state.judgePersona,
        fuel_tags: Array.from(state.selectedFuel),
        fart_locations: isFart ? Array.from(state.selectedFartLocs) : [],
        title: $("#titleInput").value,
        caption: $("#captionInput").value,
        on_company_time: !isFart && $("#companyTimeInput").checked,
        image_data_url: isFart ? null : state.uploadDataUrl,
        audio_data_url: isFart ? state.audioDataUrl : null,
        recorded_live: isFart ? state.audioRecordedLive : false,
        duration_sec: isFart ? state.audioDurationSec : 0,
        lang: state.lang,
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      showToast(out.error || "Submission failed");
      return;
    }

    const sub = out.submission;
    const activeRubric = isFart ? state.data.settings.fart_rubric : state.data.settings.rubric;
    const badgesHtml = (out.new_badges || [])
      .map((b) => `<span class="bonus-chip">${b.badge_emoji} ${t("unlockedWord")} ${escapeHtml(trMedal(b.badge_key, b.badge_name).name)} (+${b.points_awarded})</span>`)
      .join("");

    $("#judgmentResult").classList.remove("hidden");
    $("#judgmentResult").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <h3>${t("verdictPrefix")} ${sub.total_points} ${t("totalPointsWord")}</h3>
        <span class="award-pill">🏅 ${escapeHtml(sub.ai_title_award)}</span>
      </div>
      <p style="margin-bottom:10px;">"${escapeHtml(sub.ai_commentary)}"</p>
      <div class="score-bars" style="margin-bottom:12px;">
        ${renderScoreBars(sub.ai_scores, activeRubric)}
      </div>
      <div style="margin-bottom:12px;">${renderDrFlushBox(sub.ai_bristol_type, `${sub.id}:${sub.title}:${sub.created_at}`, isFart, sub.ai_scores, sub.ai_total_score)}</div>
      <div style="margin-bottom:12px;">${renderCelebQuoteBox(sub, 1)}</div>
      <div style="margin-bottom:12px;">${renderThemeSongBox(sub)}</div>
      <div class="bonus-chips">
        <span class="bonus-chip">${t("engineWord")} ${escapeHtml(sub.ai_engine)}</span>
        ${isFart ? `<span class="bonus-chip">${t("windBadge")}</span>` : `<span class="bonus-chip">${t("bristolWord")} ${sub.ai_bristol_type}</span>`}
        ${sub.streak_bonus_points ? `<span class="bonus-chip">🔥 ${t("streakWord")} +${sub.streak_bonus_points}</span>` : ""}
        ${(sub.timing_bonus_labels || []).map((l) => `<span class="bonus-chip">${escapeHtml(trBonusChip(trSaved(l)))}</span>`).join("")}
        ${badgesHtml}
      </div>
    `;

    $("#titleInput").value = "";
    $("#captionInput").value = "";
    $("#companyTimeInput").checked = false;
    $$("#companyTimeToggle .yesno-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.companyVal === "no")
    );
    state.uploadDataUrl = null;
    state.audioDataUrl = null;
    state.audioRecordedLive = false;
    $("#photoPreview").classList.add("hidden");
    $("#dropzonePlaceholder").classList.remove("hidden");
    $("#dropzone").classList.remove("has-preview");
    $("#audioPreview").classList.add("hidden");
    state.selectedFuel.clear();
    $$("#fuelDropdownMenu input[type='checkbox']").forEach((cb) => (cb.checked = false));
    $("#fuelDropdownMenu").classList.add("hidden");
    updateFuelSummary();
    state.selectedFartLocs.clear();
    $$("#fartLocDropdownMenu input[type='checkbox']").forEach((cb) => (cb.checked = false));
    if ($("#fartLocDropdownMenu")) $("#fartLocDropdownMenu").classList.add("hidden");
    updateFartLocSummary();
    if (window.RoyalExtras) {
      window.RoyalExtras.playFlush();
      if (sub.total_points >= 85) {
        setTimeout(() => window.RoyalExtras.playFanfare(false), 600);
      }
    }
    showToast(`${sub.total_points} ${t("pts")}!`);
    await fetchState();
  } finally {
    btn.disabled = false;
    btn.textContent = t("submitBtn");
  }
});

// Rubric Editor interactions
$("#rubricEditorList").addEventListener("input", (e) => {
  const row = e.target.closest(".rubric-row");
  if (!row) return;
  const draft = getActiveRubricDraft();
  const idx = Number(row.dataset.idx);
  draft[idx].name = row.querySelector(".rub-name").value;
  draft[idx].max_points = Number(row.querySelector(".rub-max").value) || 1;
  draft[idx].description = row.querySelector(".rub-desc").value;
  const total = draft.reduce((acc, r) => acc + Number(r.max_points || 0), 0);
  $("#rubricTotalBadge").textContent = `Total: ${total} ${t("pts")}`;
});

$("#rubricEditorList").addEventListener("click", (e) => {
  if (!e.target.classList.contains("rub-del")) return;
  const draft = getActiveRubricDraft();
  if (draft.length <= 1) {
    showToast("Keep at least 1 rubric category.");
    return;
  }
  const idx = Number(e.target.closest(".rubric-row").dataset.idx);
  draft.splice(idx, 1);
  renderRubricEditor();
});

$("#addCategoryBtn").addEventListener("click", () => {
  const draft = getActiveRubricDraft();
  draft.push({
    key: `custom_${Date.now().toString().slice(-4)}`,
    name: "New Category",
    max_points: 10,
    description: "Describe how the AI Judge should score this category.",
  });
  renderRubricEditor();
});

$("#resetRubricBtn").addEventListener("click", async () => {
  const res = await fetch("/api/settings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({ reset_rubric: true }),
  });
  if (!res.ok) {
    showToast("Admin privileges required.");
    return;
  }
  showToast(t("toastResetRubric"));
  await fetchState();
});

$("#reevaluateAllBtn").addEventListener("click", async () => {
  const btn = $("#reevaluateAllBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Re-evaluating...";
  try {
    const res = await fetch("/api/admin/reevaluate-all", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": state.adminToken,
      },
      body: JSON.stringify({}),
    });
    const out = await res.json();
    if (res.ok) {
      showToast(`🔄 Re-evaluated ${out.updated_count} entries with the current rubric!`);
      await fetchState();
    } else {
      showToast(out.error || "Re-evaluation failed");
    }
  } finally {
    btn.disabled = false;
    btn.textContent = t("reevaluateAllBtn");
  }
});

$("#saveSettingsBtn").addEventListener("click", async () => {
  const res = await fetch("/api/settings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({
      ai_mode: $("#aiModeSelect").value,
      ollama_url: $("#ollamaUrlInput").value,
      ollama_model: $("#ollamaModelInput").value,
      rubric: state.rubricDraft,
      fart_rubric: state.fartRubricDraft,
    }),
  });
  if (res.ok) {
    showToast(t("toastSavedSettings"));
    await fetchState();
  } else {
    showToast("Admin privileges required.");
  }
});

$("#testOllamaBtn").addEventListener("click", async () => {
  const banner = $("#ollamaStatus");
  banner.classList.remove("hidden", "ok", "warn");
  banner.textContent = "Checking local Ollama server...";
  const res = await fetch("/api/ollama/test", {
    headers: { "X-Admin-Token": state.adminToken },
  });
  const out = await res.json();
  if (!res.ok) {
    banner.classList.add("warn");
    banner.textContent = out.error || "Admin privileges required.";
    return;
  }
  if (out.reachable) {
    banner.classList.add(out.configured_model_available ? "ok" : "warn");
    banner.innerHTML = out.configured_model_available
      ? `✅ Ollama is running and model <code>${escapeHtml($("#ollamaModelInput").value)}</code> is ready!`
      : `⚠️ Ollama is running (models: ${escapeHtml(out.models.join(", ") || "none")}), but <code>${escapeHtml($("#ollamaModelInput").value)}</code> isn't pulled yet. Run: <code>ollama pull ${escapeHtml($("#ollamaModelInput").value)}</code>`;
  } else {
    banner.classList.add("warn");
    banner.innerHTML = `⚠️ Ollama not detected at <code>${escapeHtml($("#ollamaUrlInput").value)}</code>. In <strong>Auto</strong> mode, the built-in Demo AI Judge will rate uploads automatically.`;
  }
});

// Profile Modal
let selectedEmoji = state.profile.avatar;
$("#profileBtn").addEventListener("click", () => {
  const savedU = localStorage.getItem("tr_username") || "";
  const hasReal = localStorage.getItem("tr_username_set") === "1" || (Boolean(savedU) && savedU !== "PlayerOne" && !/^Guest\d+$/.test(savedU));
  $("#profileUsernameInput").value = hasReal ? state.profile.username : "";
  $("#profileAgeInput").value = state.profile.age || "";
  $("#profilePinInput").value = "";
  selectedEmoji = state.profile.avatar;
  $$(".emoji-opt").forEach((b) =>
    b.classList.toggle("selected", b.dataset.emoji === selectedEmoji)
  );
  $("#profileModal").classList.remove("hidden");
});

if ($("#profileHintBubble")) {
  $("#profileHintBubble").addEventListener("click", () => $("#profileBtn").click());
}

$("#emojiPicker").addEventListener("click", (e) => {
  const btn = e.target.closest(".emoji-opt");
  if (!btn) return;
  selectedEmoji = btn.dataset.emoji;
  $$(".emoji-opt").forEach((b) => b.classList.toggle("selected", b === btn));
});

$("#closeProfileBtn").addEventListener("click", () => $("#profileModal").classList.add("hidden"));
if ($("#logoutProfileBtn")) {
  $("#logoutProfileBtn").addEventListener("click", async () => {
    localStorage.removeItem("tr_username");
    localStorage.removeItem("tr_username_set");
    localStorage.removeItem("tr_avatar");
    localStorage.removeItem("tr_age");
    localStorage.removeItem("tr_player_token");
    localStorage.removeItem("tr_guest_name");
    localStorage.removeItem("tr_drop_hint_seen");
    state.playerToken = "";
    state.profile = {
      username: getOrCreateGuestName(),
      avatar: "🚽",
      age: "",
    };
    $("#profileModal").classList.add("hidden");
    renderProfileHeader();
    showToast(t("loggedOutToast"));
    await fetchState();
  });
}
$("#saveProfileBtn").addEventListener("click", async () => {
  const uname = $("#profileUsernameInput").value.trim() || getOrCreateGuestName();
  const rawAge = $("#profileAgeInput").value.trim();
  const pin = $("#profilePinInput").value.trim();
  if (rawAge !== "" && Number(rawAge) < 18) {
    showToast(t("ageMustBe18"));
    return;
  }

  const res = await fetch("/api/profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Player-Token": state.playerToken,
    },
    body: JSON.stringify({
      username: uname,
      avatar_emoji: selectedEmoji,
      age: rawAge ? Number(rawAge) : null,
      pin: pin || null,
    }),
  });
  const out = await res.json();
  if (!res.ok) {
    showToast(out.error || "Could not sign in to profile");
    return;
  }

  state.profile.username = uname;
  state.profile.avatar = selectedEmoji;
  state.profile.age = rawAge;
  if (out.player_token) {
    state.playerToken = out.player_token;
    localStorage.setItem("tr_player_token", out.player_token);
  }
  localStorage.setItem("tr_username", uname);
  localStorage.setItem("tr_username_set", "1");
  localStorage.setItem("tr_avatar", selectedEmoji);
  localStorage.setItem("tr_age", rawAge);

  $("#profileModal").classList.add("hidden");
  if ($("#profileHintBubble")) $("#profileHintBubble").classList.add("hidden");
  showToast(`Signed in as ${selectedEmoji} ${uname}${out.user && out.user.has_pin ? " 🔐" : ""}`);
  fetchState();
});

// Funny random title & backstory generator (division- & language-aware, zero repeats until exhausted!)
const FUNNY_IDEAS = {
  es: {
    poop: {
      titles: [
        "El Día Después de los Tacos",
        "La Obra Maestra del Café Doble",
        "Operación Porcelana",
        "El Monolito de Fibra",
        "Misión Imposible: Baño de Oficina",
        "La Venganza del Picante",
        "Escultura Renacentista #2",
        "El Milagro de las 7 AM",
        "Terremoto en el Trono",
        "La Espiral de Fibonacci",
        "Expedición sin Wi-Fi",
        "El Jefe Paga Esta Pausa",
        "Crónica de un Kebab Anunciado",
        "El Titanic de Cerámica",
        "Gloria Matutina en 4K",
        "La Torre Inclinada de Pisa",
        "Desembarco en Normandía",
        "El Regreso del Rey",
        "Misión Secreta en el Baño 2",
        "Obra Sin Salpicaduras",
        "El Legado del Espresso",
        "Aventura Post-Buffet Libre",
        "El Último Samurái del Trono",
        "Arquitectura Moderna Pura",
        "Campeón de Peso Pesado",
        "El Misterio de las 3 AM",
      ],
      captions: [
        "Dos cafés, un croissant y pura fuerza de voluntad.",
        "Me perdí una reunión de Zoom por crear esta obra de arte.",
        "Ayer cené tacos extra picantes y hoy pago las consecuencias con honor.",
        "Nivel de fibra: profesional olímpico. Sin salpicaduras.",
        "Entré con el móvil al 5% de batería y salí siendo leyenda.",
        "El departamento de fontanería ya está en alerta amarilla.",
        "Inspirado por la gravedad, patrocinado por el espresso de la mañana.",
        "Un momento de paz espiritual lejos del mundo.",
        "El kebab de las 2 AM acaba de presentar su renuncia oficial.",
        "Llevaba tres horas aguantando en el tráfico. Victoria total.",
        "Ni una gota fuera de sitio. Precisión suiza certificada.",
        "Mi abuela estaría orgullosa de esta regularidad.",
        "Entré como ciudadano normal, salí como candidato al trono.",
        "Diez minutos leyendo etiquetas de champú valieron la pena.",
        "Patrocinado por la ensalada que comí para compensar la pizza.",
        "Si esto no gana la Elección del Día, pido recuento de votos.",
        "El jefe cree que estoy preparando un informe importantísimo.",
        "Se escuchó el aplauso silencioso de los dioses de la porcelana.",
      ],
    },
    fart: {
      titles: [
        "Solo de Trombón en el Pasillo",
        "El Subwoofer Humano",
        "Sinfonía en Do Menor",
        "Trueno Silencioso (Casi)",
        "La Alarma de los Vecinos",
        "Concierto de Metales 4K",
        "El Eco del Baño de Azulejos",
        "Motor Diésel Arrancando",
        "El Llamado de las Alubias",
        "Batería de Cohetes Acústicos",
        "Réquiem de la Fabada",
        "El Rugido del Dragón",
        "Solo de Jazz Improvisado",
        "Terremoto Escala 4.5",
        "Sirena de Barco en el Salón",
        "El Último Suspiro del Queso",
        "Concierto Privado Sin Entrada",
        "Viento Huracanado Categoría 5",
      ],
      captions: [
        "Grabado en acústica de baño para máximo reverb de concierto.",
        "Temblaron hasta las patas de la silla.",
        "El queso de anoche reclamando su derecho a expresarse.",
        "Control de respiración digno de la Filarmónica de Viena.",
        "Mi perro me miró con decepción absoluta tras este solo.",
        "Potencia de graves certificada para despertar al vecindario.",
        "Las alubias hicieron horas extra hoy.",
        "Sin autotune, 100% acústico y en una sola toma.",
        "Se activó la alarma de un coche en la calle.",
        "El silencio incómodo después de esto duró 45 segundos.",
        "Puro arte sonoro con final sorpresa.",
        "Apto solo para auriculares con buenos graves.",
        "Ni Beethoven compuso un crescendo así.",
        "Dedicado con cariño a todos los presentes en la sala.",
      ],
    },
  },
  en: {
    poop: {
      titles: [
        "The Morning After Taco Night",
        "Double Espresso Masterpiece",
        "Operation Porcelain",
        "The High-Fiber Monolith",
        "Boss Makes a Dollar, I Make Art",
        "Revenge of the Extra Spicy",
        "Renaissance Swirl #2",
        "The 7 AM Rocket Launch",
        "Throne Room Earthquake",
        "No Wi-Fi Survival Story",
        "The Leaning Tower of Ceramic",
        "Return of the King",
        "Buffet Reckoning",
        "The Splashless Miracle",
        "Midnight Kebab Aftermath",
        "Olympic Gold Regularity",
        "Project Flush Protocol",
        "The Espresso Express",
        "Architect of the Bowl",
        "Heavyweight Title Defense",
        "Zen Garden Edition",
        "The 3 AM Mystery",
        "Mission Impossible: Stall 2",
        "Pure Structural Glory",
        "The Grand Finale",
      ],
      captions: [
        "Two espressos, a bagel, and pure championship focus.",
        "Skipped a boring Zoom meeting to sculpt this legend.",
        "Last night's spicy tacos have entered the chat.",
        "Olympic-level fiber intake. Zero splash, maximum poise.",
        "Walked in at 4% battery, walked out a Hall of Famer.",
        "Plumbing department is officially on high alert.",
        "Held it through 45 minutes of rush-hour traffic. Worth it.",
        "Swiss-watch precision. Not a single ripple out of place.",
        "The boss thinks I'm reviewing Q4 spreadsheets right now.",
        "Ten minutes reading shampoo bottles paid off big time.",
        "Sponsored by yesterday's questionable late-night kebab.",
        "If this doesn't win Pick of the Day, I demand a recount.",
        "Walked in a mortal, walked out a porcelain sovereign.",
        "Powered by cold brew and sheer determination.",
        "A peaceful five-minute vacation from adult responsibilities.",
        "My personal best of the entire fiscal quarter.",
      ],
    },
    fart: {
      titles: [
        "Hallway Trombone Solo",
        "The Human Subwoofer",
        "Symphony in C-Minor",
        "Acoustic Thunderclap",
        "Diesel Engine Cold Start",
        "Tiled Bathroom Reverb Special",
        "Revenge of the Beans",
        "Carnegie Hall Brass Section",
        "Category 5 Gust",
        "The Foghorn Chronicles",
        "Midnight Cheese Concerto",
        "Richter Scale 4.2",
        "Improvised Jazz Riff",
        "The Chair-Shaker",
        "One-Take Wonder",
        "Sub-Bass Earthquake",
        "The Neighbour Wake-Up Call",
        "Velvet Trumpet Encore",
      ],
      captions: [
        "Recorded with natural bathroom reverb for Carnegie Hall acoustics.",
        "Rattled the chair legs and startled the neighbor's cat.",
        "Yesterday's cheese platter demanded a live concert.",
        "Breath control worthy of a professional brass section.",
        "No autotune, 100% raw acoustic power in a single take.",
        "Beans put in serious overtime for this performance.",
        "My dog left the room in sheer disbelief.",
        "Pretty sure a car alarm went off outside after this one.",
        "Headphones strongly recommended for maximum bass depth.",
        "Beethoven himself couldn't write a crescendo like that.",
        "Short, punchy, and guaranteed to ruin a quiet elevator.",
        "The dramatic pause at the end really sealed the deal.",
      ],
    },
  },
};

if (window.ROYAL_COMEDY && window.ROYAL_COMEDY.registerBanks) {
  window.ROYAL_COMEDY.registerBanks({ FUNNY_IDEAS });
}

const _deckCache = {};
function pickNoRepeat(deckKey, arr) {
  if (!_deckCache[deckKey] || _deckCache[deckKey].length === 0) {
    _deckCache[deckKey] = [...arr].sort(() => Math.random() - 0.5);
  }
  return _deckCache[deckKey].pop();
}

function getFunnyPool() {
  const langKey = state.lang === "es" ? "es" : "en";
  const divKey = state.uploadDivision === "fart" ? "fart" : "poop";
  return { pool: FUNNY_IDEAS[langKey][divKey], key: `${langKey}_${divKey}` };
}

function getNextFunnyTitle() {
  const { pool, key } = getFunnyPool();
  // Mix 50% hand-crafted classics (no-repeat deck) + 50% infinite combinatorial comedy generator!
  if (window.ROYAL_COMEDY && Math.random() < 0.55) {
    return window.ROYAL_COMEDY.makeRandomTitle(state.lang, state.uploadDivision);
  }
  return pickNoRepeat(`${key}_t`, pool.titles);
}

function getNextFunnyCaption() {
  const { pool, key } = getFunnyPool();
  if (window.ROYAL_COMEDY && Math.random() < 0.55) {
    return window.ROYAL_COMEDY.makeRandomCaption(state.lang, state.uploadDivision);
  }
  return pickNoRepeat(`${key}_c`, pool.captions);
}

$("#randomTitleBtn").addEventListener("click", () => {
  $("#titleInput").value = getNextFunnyTitle();
});

$("#randomCaptionBtn").addEventListener("click", () => {
  $("#captionInput").value = getNextFunnyCaption();
});

$("#randomBothBtn").addEventListener("click", () => {
  $("#titleInput").value = getNextFunnyTitle();
  $("#captionInput").value = getNextFunnyCaption();
});

// Persona dropdown, Multi-select Fuel dropdown & Company Time Yes/No toggle
function updateFuelSummary() {
  const el = $("#fuelSummaryText");
  if (!el) return;
  if (state.selectedFuel.size === 0) {
    el.textContent = t("selectFuelPlaceholder");
  } else {
    el.textContent = Array.from(state.selectedFuel)
      .map((f) => getFuelLabel(f))
      .join(", ");
  }
}

$("#personaSelect").addEventListener("change", (e) => {
  state.judgePersona = e.target.value;
});

$("#fuelDropdownBtn").addEventListener("click", () => {
  $("#fuelDropdownMenu").classList.toggle("hidden");
});

$$("#fuelDropdownMenu input[type='checkbox']").forEach((cb) => {
  cb.addEventListener("change", () => {
    if (cb.checked) state.selectedFuel.add(cb.value);
    else state.selectedFuel.delete(cb.value);
    updateFuelSummary();
  });
});

$$("#companyTimeToggle .yesno-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#companyTimeToggle .yesno-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    $("#companyTimeInput").checked = btn.dataset.companyVal === "yes";
  });
});

function updateFartLocSummary() {
  const el = $("#fartLocSummaryText");
  if (!el) return;
  if (state.selectedFartLocs.size === 0) {
    el.textContent = t("fartLocSelectPlaceholder");
  } else {
    el.textContent = Array.from(state.selectedFartLocs)
      .map((loc) => t(`floc_${loc}`))
      .join(", ");
  }
}

if ($("#fartLocDropdownBtn")) {
  $("#fartLocDropdownBtn").addEventListener("click", () => {
    $("#fartLocDropdownMenu").classList.toggle("hidden");
  });
}

$$("#fartLocDropdownMenu input[type='checkbox']").forEach((cb) => {
  cb.addEventListener("change", () => {
    if (cb.checked) state.selectedFartLocs.add(cb.value);
    else state.selectedFartLocs.delete(cb.value);
    updateFartLocSummary();
  });
});

// Battle Arena
$$("#arenaDivisionBar .div-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#arenaDivisionBar .div-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.arenaDivision = btn.dataset.arenaDiv;
    loadBattleMatchup();
  });
});

$("#nextBattleBtn").addEventListener("click", () => loadBattleMatchup());

async function loadBattleMatchup() {
  const res = await fetch(`/api/battle?division=${encodeURIComponent(state.arenaDivision)}`);
  const out = await res.json();
  const pair = out.pair || [];
  state.currentBattlePair = pair;
  if (pair.length < 2) {
    $("#battleStage").innerHTML = `<p class="muted">${escapeHtml(out.error || "Need at least 2 submissions to battle!")}</p>`;
    return;
  }

  const renderContender = (sub, opponent) => {
    const isFart = sub.division === "fart" || sub.media_type === "audio";
    const blur = !isFart && shouldBlur(sub);
    const media = isFart
      ? `<div class="audio-card-stage">
           <span class="division-badge">${t("windBadge")}</span>
           <div class="wave-visual">${[16,34,42,24,38,28,36,20,30].map((h) => `<span style="height:${h}px"></span>`).join("")}</div>
           <audio controls src="${sub.image_path}"></audio>
         </div>`
      : `<div class="sub-img-wrap ${blur ? "blurred" : ""}" data-reveal-id="${sub.id}">
           <img src="${sub.image_path}" alt="${escapeHtml(sub.title)}" />
           ${blur ? `<div class="blur-overlay">${t("clickToReveal")}</div>` : ""}
         </div>`;

    return `
      <div class="battle-card">
        ${media}
        <div class="battle-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${sub.avatar_emoji} ${escapeHtml(sub.username)}</strong>
            <span class="badge-pill">⚔️ ELO ${sub.elo_rating || 1200}</span>
          </div>
          <h3>${escapeHtml(trSaved(sub.title))}</h3>
          <p class="muted">"${escapeHtml(trSaved(sub.ai_commentary))}"</p>
          <div class="bonus-chips">
            <span class="bonus-chip">⭐ ${sub.total_points} ${t("pts")}</span>
            <span class="bonus-chip">🏆 ${sub.battle_wins || 0}W - ${sub.battle_losses || 0}L</span>
          </div>
          <button type="button" class="btn-primary" style="margin-top:8px;" data-battle-winner="${sub.id}" data-battle-loser="${opponent.id}">
            ${t("crownWinner")}
          </button>
        </div>
      </div>
    `;
  };

  $("#battleStage").innerHTML = `
    ${renderContender(pair[0], pair[1])}
    <div class="battle-vs">VS</div>
    ${renderContender(pair[1], pair[0])}
  `;
}

// Trading Card Modal controls
$("#cardBlurCheck").addEventListener("change", () => {
  if (state.activeCardSub && window.RoyalExtras) {
    const isFart = state.activeCardSub.division === "fart" || state.activeCardSub.media_type === "audio";
    const baseRubric = isFart ? state.data.settings.fart_rubric : state.data.settings.rubric;
    const rubric = baseRubric.map((c) => ({ ...c, displayName: getCategoryLabel(c) }));
    window.RoyalExtras.renderTradingCard($("#tradingCardCanvas"), state.activeCardSub, rubric, $("#cardBlurCheck").checked, state.lang);
  }
});

$("#closeCardBtn").addEventListener("click", () => $("#cardModal").classList.add("hidden"));
$("#cardModalBackdrop").addEventListener("click", () => $("#cardModal").classList.add("hidden"));
$("#copyCardBtn").addEventListener("click", () => {
  const canvas = $("#tradingCardCanvas");
  if (!navigator.clipboard || !window.ClipboardItem) {
    showToast("Clipboard image copy isn't supported in this browser—use Download PNG!");
    return;
  }
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      if (window.RoyalExtras) window.RoyalExtras.playFanfare(true);
      showToast(t("copiedCardToast"));
    } catch (err) {
      showToast("Couldn't copy to clipboard—try Download PNG instead!");
    }
  }, "image/png");
});
$("#downloadCardBtn").addEventListener("click", () => {
  const canvas = $("#tradingCardCanvas");
  const a = document.createElement("a");
  const slug = (state.activeCardSub?.title || "royal-card").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  a.download = `the-royal-flush-${slug}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
  showToast("💾 Royal Trading Card downloaded!");
});

function shareCardViaWhatsApp(withChallenge) {
  const canvas = $("#tradingCardCanvas");
  const sub = state.activeCardSub;
  const slug = (sub?.title || "royal-card").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const challengeText =
    withChallenge && window.RoyalExtras && window.RoyalExtras.getChallengeText
      ? window.RoyalExtras.getChallengeText(sub, state.lang)
      : "";

  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], `the-royal-flush-${slug}.png`, { type: "image/png" });

    // Mobile iOS / Android native share sheet (sends actual PNG card into WhatsApp!)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        const shareData = withChallenge
          ? { files: [file], text: challengeText, title: "The Royal Flush Challenge" }
          : { files: [file] };
        await navigator.share(shareData);
        if (window.RoyalExtras) window.RoyalExtras.playFanfare(true);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    // Desktop / fallback: copy or download the PNG card + open WhatsApp directly
    let copied = false;
    if (navigator.clipboard && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        copied = true;
      } catch (e) {}
    }
    if (!copied) {
      const a = document.createElement("a");
      a.download = `the-royal-flush-${slug}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    }
    if (withChallenge) {
      window.open(`https://wa.me/?text=${encodeURIComponent(challengeText)}`, "_blank", "noopener");
      showToast(t("waChallengeFallbackToast"));
    } else {
      window.open("https://wa.me/", "_blank", "noopener");
      showToast(t("waShareFallbackToast"));
    }
  }, "image/png");
}

if ($("#waShareCardBtn")) {
  $("#waShareCardBtn").addEventListener("click", () => shareCardViaWhatsApp(false));
}
if ($("#waChallengeCardBtn")) {
  $("#waChallengeCardBtn").addEventListener("click", () => shareCardViaWhatsApp(true));
}

// Admin Login / Logout / Password Change
$("#adminToggleBtn").addEventListener("click", () => {
  if (state.adminToken) {
    switchToTab("settings");
  } else {
    $("#adminPasswordInput").value = "";
    $("#adminModal").classList.remove("hidden");
    setTimeout(() => $("#adminPasswordInput").focus(), 50);
  }
});

$("#closeAdminModalBtn").addEventListener("click", () => $("#adminModal").classList.add("hidden"));
$("#adminModalBackdrop").addEventListener("click", () => $("#adminModal").classList.add("hidden"));

async function submitAdminLogin() {
  const pw = $("#adminPasswordInput").value;
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: pw }),
  });
  const out = await res.json();
  if (!res.ok) {
    showToast(out.error || "Incorrect admin password");
    return;
  }
  state.adminToken = out.token;
  sessionStorage.setItem("tr_admin_token", out.token);
  $("#adminModal").classList.add("hidden");
  renderAll();
  switchToTab("settings");
  showToast("🛡️ Admin Control Panel unlocked!");
}

$("#adminLoginBtn").addEventListener("click", submitAdminLogin);
$("#adminPasswordInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitAdminLogin();
});

$("#adminLogoutBtn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({}),
  });
  state.adminToken = "";
  sessionStorage.removeItem("tr_admin_token");
  renderAll();
  switchToTab("feed");
  showToast("🔒 Admin Panel locked.");
});

$("#changeAdminPwBtn").addEventListener("click", async () => {
  const newPw = $("#newAdminPwInput").value.trim();
  const res = await fetch("/api/admin/change-password", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({ new_password: newPw }),
  });
  const out = await res.json();
  if (res.ok) {
    $("#newAdminPwInput").value = "";
    showToast("🔑 Admin password updated!");
  } else {
    showToast(out.error || "Could not update password");
  }
});

$("#crownWeeklyBtn").addEventListener("click", async () => {
  if (!confirm("👑 Crown the current #1 Weekly Leader and archive them into the Hall of Fame (+100 pts)?")) {
    return;
  }
  const res = await fetch("/api/admin/crown-weekly", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({}),
  });
  const out = await res.json();
  if (res.ok) {
    if (window.RoyalExtras) window.RoyalExtras.playFanfare(false);
    showToast(`👑 ${out.champion} crowned Champion for ${out.week_label}!`);
    await fetchState();
  } else {
    showToast(out.error || "Could not crown weekly champion");
  }
});

// League Mode (Farts Only vs Farts & Poops)
function applyLeagueMode(mode, notify = false) {
  const m = mode === "fart" ? "fart" : "both";
  state.leagueMode = m;
  localStorage.setItem("tr_league_mode", m);
  const fartsOnly = m === "fart";

  if (fartsOnly) {
    state.feedDivision = "fart";
    state.uploadDivision = "fart";
    state.arenaDivision = "fart";
    state.lbDivision = "fart";
  } else {
    state.feedDivision = "all";
    state.arenaDivision = "all";
    state.lbDivision = "all";
  }

  // Toggle division filter pills across Feed, Upload, Arena, Leaderboard
  $$("#feedDivisionBar .div-pill").forEach((b) => {
    const d = b.dataset.feedDiv;
    b.classList.toggle("hidden", fartsOnly && d !== "fart");
    b.classList.toggle("active", d === state.feedDivision);
  });
  $$("#uploadDivisionBar .div-pill").forEach((b) => {
    const d = b.dataset.uploadDiv;
    b.classList.toggle("hidden", fartsOnly && d !== "fart");
    b.classList.toggle("active", d === state.uploadDivision);
  });
  $$("#arenaDivisionBar .div-pill").forEach((b) => {
    const d = b.dataset.arenaDiv;
    b.classList.toggle("hidden", fartsOnly && d !== "fart");
    b.classList.toggle("active", d === state.arenaDivision);
  });
  $$("#lbDivisionBar .div-pill").forEach((b) => {
    const d = b.dataset.lbDiv;
    b.classList.toggle("hidden", fartsOnly && d !== "fart");
    b.classList.toggle("active", d === state.lbDivision);
  });

  if ($("#poopUploadBox")) $("#poopUploadBox").classList.toggle("hidden", state.uploadDivision !== "poop");
  if ($("#fartUploadBox")) $("#fartUploadBox").classList.toggle("hidden", state.uploadDivision !== "fart");
  if ($("#companyTimeField")) $("#companyTimeField").classList.toggle("hidden", state.uploadDivision !== "poop");
  if ($("#fartLocationField")) $("#fartLocationField").classList.toggle("hidden", state.uploadDivision !== "fart");
  if ($("#uploadDivisionBar")) {
    $("#uploadDivisionBar").style.gridTemplateColumns = fartsOnly ? "1fr" : "";
  }

  if (notify) {
    showToast(fartsOnly ? t("leagueSwitchedFarts") : t("leagueSwitchedBoth"));
  }
  renderAll();
  if (state.data && typeof loadNextBattle === "function") loadNextBattle();
}

// 18+ Welcome Gate -> League Mode Picker on first visit
if (localStorage.getItem("tr_age_ok") !== "1") {
  $("#ageGateModal").classList.remove("hidden");
} else if (!state.leagueMode) {
  $("#leagueModeModal").classList.remove("hidden");
} else {
  applyLeagueMode(state.leagueMode, false);
}

$("#acceptAgeGateBtn").addEventListener("click", () => {
  localStorage.setItem("tr_age_ok", "1");
  $("#ageGateModal").classList.add("hidden");
  if (!state.leagueMode) {
    $("#leagueModeModal").classList.remove("hidden");
  }
  renderProfileHeader();
});

async function saveLeagueQuickProfile() {
  const nick = ($("#leagueNickInput")?.value || "").trim().slice(0, 24);
  const rawAge = ($("#leagueAgeInput")?.value || "").trim();
  if (rawAge !== "" && Number(rawAge) < 18) {
    showToast(t("ageMustBe18"));
    return false;
  }
  if (!nick && !rawAge) return true;
  const finalNick = nick || state.profile.username;
  if (nick) {
    state.profile.username = nick;
    localStorage.setItem("tr_username", nick);
    localStorage.setItem("tr_username_set", "1");
  }
  if (rawAge !== "") {
    state.profile.age = rawAge;
    localStorage.setItem("tr_age", rawAge);
  }
  try {
    await fetch("/api/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Player-Token": state.playerToken,
      },
      body: JSON.stringify({
        username: finalNick,
        avatar_emoji: state.profile.avatar || "🚽",
        age: rawAge === "" ? null : Number(rawAge),
      }),
    });
  } catch (e) {}
  return true;
}

if ($("#chooseFartsOnlyBtn")) {
  $("#chooseFartsOnlyBtn").addEventListener("click", async () => {
    if (!(await saveLeagueQuickProfile())) return;
    $("#leagueModeModal").classList.add("hidden");
    applyLeagueMode("fart", true);
    renderProfileHeader();
    fetchState();
  });
}
if ($("#chooseBothLeaguesBtn")) {
  $("#chooseBothLeaguesBtn").addEventListener("click", async () => {
    if (!(await saveLeagueQuickProfile())) return;
    $("#leagueModeModal").classList.add("hidden");
    applyLeagueMode("both", true);
    renderProfileHeader();
    fetchState();
  });
}
if ($("#openLeagueSwitchBtn")) {
  $("#openLeagueSwitchBtn").addEventListener("click", () => {
    $("#profileModal").classList.add("hidden");
    const savedU = localStorage.getItem("tr_username") || "";
    const hasReal = localStorage.getItem("tr_username_set") === "1" || (Boolean(savedU) && savedU !== "PlayerOne" && !/^Guest\d+$/.test(savedU));
    if ($("#leagueNickInput")) $("#leagueNickInput").value = hasReal ? state.profile.username : "";
    if ($("#leagueAgeInput")) $("#leagueAgeInput").value = state.profile.age || "";
    $("#leagueModeModal").classList.remove("hidden");
  });
}
$$(".league-lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const newLang = btn.dataset.setLang;
    state.lang = newLang;
    localStorage.setItem("tr_lang", newLang);
    if ($("#langSelect")) $("#langSelect").value = newLang;
    renderAll();
  });
});

$("#resetCompetitionBtn").addEventListener("click", async () => {
  if (!confirm("⚠️ Wipe ALL entries, votes, users, and medals to start a brand-new competition? (Your AI settings, rubrics, and admin password will be kept.)")) {
    return;
  }
  const res = await fetch("/api/admin/reset-competition", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({}),
  });
  const out = await res.json();
  if (res.ok) {
    showToast("🧹 Competition wiped clean! Ready for a fresh launch.");
    await fetchState();
  } else {
    showToast(out.error || "Reset failed");
  }
});

$("#restoreDemoBtn").addEventListener("click", async () => {
  const res = await fetch("/api/admin/restore-demo", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": state.adminToken,
    },
    body: JSON.stringify({}),
  });
  if (res.ok) {
    showToast("🌱 Demo data restored!");
    await fetchState();
  } else {
    showToast("Admin privileges required.");
  }
});

// Startup Splash Animation + Royal Jingle (once per session; skipped in ?quick=fart mode)
(function initStartupSplash() {
  const isQuickFart = new URLSearchParams(window.location.search).get("quick") === "fart";
  const overlay = $("#splashOverlay");
  if (isQuickFart || !overlay || sessionStorage.getItem("tr_splash_seen") === "1") return;

  const isEs = state.lang === "es";
  const isRu = state.lang === "ru";
  const taglines = isEs
    ? ["Que Gane la Mejor Descarga 👑", "La Liga de Porcelana Más Seria del Mundo", "Preparando el Trono..."]
    : isRu
    ? ["Пусть Победит Лучший Смыв 👑", "Самая Серьёзная Фарфоровая Лига Мира", "Готовим Трон..."]
    : ["May the Best Drop Win 👑", "The World's Most Serious Porcelain League", "Warming Up the Throne..."];
  $("#splashTagline").textContent = taglines[Math.floor(Math.random() * taglines.length)];
  $("#splashEnterBtn").textContent = isEs ? "🔊 Tocar para Entrar" : isRu ? "🔊 Нажми, чтобы Войти" : "🔊 Tap to Flush In";
  overlay.classList.remove("hidden");

  const dismissSplash = () => {
    if (overlay.classList.contains("flushing-out")) return;
    sessionStorage.setItem("tr_splash_seen", "1");
    if (window.RoyalExtras) window.RoyalExtras.playStartupJingle();
    overlay.classList.add("flushing-out");
    setTimeout(() => overlay.classList.add("hidden"), 520);
  };

  $("#splashEnterBtn").addEventListener("click", dismissSplash);
  overlay.addEventListener("click", dismissSplash);
})();

// Record anonymous visit once per browser session
(function recordAppVisit() {
  if (sessionStorage.getItem("tr_visit_logged") === "1") return;
  sessionStorage.setItem("tr_visit_logged", "1");
  const isNewUnique = !localStorage.getItem("tr_visitor_id");
  if (isNewUnique) {
    localStorage.setItem("tr_visitor_id", "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36));
  }
  let ref = "";
  try {
    if (document.referrer) ref = new URL(document.referrer).hostname.replace(/^www\./, "");
  } catch (e) {}
  fetch("/api/visit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      is_new_unique: isNewUnique,
      device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
      lang: state.lang,
      ref,
    }),
  }).catch(() => {});
})();

if ($("#resetVisitorsBtn")) {
  $("#resetVisitorsBtn").addEventListener("click", async () => {
    if (!confirm("Reset the visitor counter back to 0?")) return;
    const res = await fetch("/api/admin/reset-visitors", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": state.adminToken,
      },
      body: JSON.stringify({}),
    });
      if (res.ok) {
        const out = await res.json();
        renderVisitorStats(out.visitor_stats);
        showToast("🧹 Visitor counter reset to 0!");
      }
    });
  }

fetchState();

// Instant Quick-Fart Recorder mode (?quick=fart from Home Screen icon or Drop button)
(function initQuickFartMode() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("quick") !== "fart") return;

  localStorage.setItem("tr_age_ok", "1");
  localStorage.setItem("tr_drop_hint_seen", "1");
  if (!state.leagueMode) {
    state.leagueMode = "both";
    localStorage.setItem("tr_league_mode", "both");
  }
  if ($("#ageGateModal")) $("#ageGateModal").classList.add("hidden");
  if ($("#leagueModeModal")) $("#leagueModeModal").classList.add("hidden");
  if ($("#splashOverlay")) $("#splashOverlay").classList.add("hidden");
  if ($("#dropHintBubble")) $("#dropHintBubble").classList.add("hidden");

  switchToTab("upload");
  state.uploadDivision = "fart";
  applyStaticTranslations();
  $$("#uploadDivisionBar .div-pill").forEach((b) =>
    b.classList.toggle("active", b.dataset.uploadDiv === "fart")
  );
  if ($("#poopUploadBox")) $("#poopUploadBox").classList.add("hidden");
  if ($("#fartUploadBox")) $("#fartUploadBox").classList.remove("hidden");
  if ($("#companyTimeField")) $("#companyTimeField").classList.add("hidden");
  if ($("#fartLocationField")) $("#fartLocationField").classList.remove("hidden");

  const overlay = $("#quickFartOverlay");
  const bigBtn = $("#qfBigRecordBtn");
  const statusEl = $("#qfStatus");
  const timerEl = $("#qfTimer");
  const cancelBtn = $("#qfCancelBtn");
  if (!overlay || !bigBtn) return;

  let qfRecorder = null;
  let qfChunks = [];
  let qfInterval = null;
  let qfStart = 0;
  let qfCancelled = false;

  function clearQuickParam() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("quick");
      window.history.replaceState({}, "", u.toString());
    } catch (e) {}
  }

  function setIdleUi() {
    bigBtn.classList.remove("recording");
    bigBtn.textContent = t("qfTapStart");
    statusEl.textContent = t("qfReady");
    timerEl.textContent = "00:00";
  }

  async function startQf(isAutoAttempt) {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("getUserMedia unavailable");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      qfChunks = [];
      qfCancelled = false;
      const mimeType =
        window.MediaRecorder && MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : window.MediaRecorder && MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      qfRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      qfRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) qfChunks.push(e.data);
      };
      qfRecorder.onstop = () => {
        clearInterval(qfInterval);
        stream.getTracks().forEach((tr) => tr.stop());
        if (qfCancelled) return;
        const elapsed = Math.max(0.5, (Date.now() - qfStart) / 1000);
        const blob = new Blob(qfChunks, { type: qfRecorder.mimeType || "audio/webm" });
        if (!qfChunks.length || blob.size === 0) {
          setIdleUi();
          showToast(t("qfMicBlocked"));
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          setAudioPreview(ev.target.result, true, elapsed);
          if ($("#titleInput") && !$("#titleInput").value.trim() && $("#randomBothBtn")) {
            $("#randomBothBtn").click();
          }
          overlay.classList.add("hidden");
          clearQuickParam();
          showToast(t("qfReadyToast").replace("{sec}", elapsed.toFixed(1)));
          if ($("#submitBtn")) {
            setTimeout(() => $("#submitBtn").scrollIntoView({ behavior: "smooth", block: "center" }), 200);
          }
        };
        reader.readAsDataURL(blob);
      };

      qfStart = Date.now();
      qfRecorder.start();
      bigBtn.classList.add("recording");
      bigBtn.textContent = t("qfTapStop");
      statusEl.textContent = t("qfRecording");
      timerEl.textContent = "00:00";
      qfInterval = setInterval(() => {
        const sec = Math.floor((Date.now() - qfStart) / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, "0");
        const ss = String(sec % 60).padStart(2, "0");
        timerEl.textContent = `${mm}:${ss}`;
      }, 200);
    } catch (err) {
      setIdleUi();
      if (!isAutoAttempt) {
        statusEl.textContent = t("qfMicBlocked");
        showToast(t("toastMicDenied"));
      }
    }
  }

  overlay.classList.remove("hidden");
  setIdleUi();
  startQf(true);

  bigBtn.addEventListener("click", () => {
    if (qfRecorder && qfRecorder.state === "recording") {
      qfRecorder.stop();
    } else {
      startQf(false);
    }
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      if (qfRecorder && qfRecorder.state === "recording") {
        qfCancelled = true;
        qfRecorder.stop();
      }
      overlay.classList.add("hidden");
      clearQuickParam();
    });
  }
})();
