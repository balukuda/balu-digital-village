/**
 * Digital Village Smart Village - Full-Stack Client Interactions
 * Connects all portal workflows to the Node.js REST API (/api/*)
 * with graceful fallback when opened statically.
 */
document.addEventListener("DOMContentLoaded", () => {
  const appShell = document.querySelector("#root > div");
  const header = document.querySelector("header");
  const nav = header?.querySelector("nav");
  const navButtons = Array.from(nav?.querySelectorAll("button") || []);
  const searchInput = header?.querySelector('input[type="text"]');

  const SECTION_IDS = ["home", "schemes", "services", "education", "employment", "notices"];
  const ACTIVE_NAV_CLASSES = ["text-emerald-700", "bg-emerald-50", "border", "border-emerald-200/60", "shadow-xs"];
  const INACTIVE_NAV_CLASSES = ["text-slate-600", "hover:text-emerald-600", "hover:bg-slate-50"];

  const state = {
    backendOnline: false,
    apiBase: null, // "" = same origin, "http://localhost:3000" = local Node server, "local" = browser localStorage
    schemes: [],
    servicesData: { services: [], kiosks: [], bhulekhRecords: [] },
    courses: [],
    employment: { jobs: [], mgnregaRecords: [], shgProducts: [] },
    villageBoard: { mandiRates: [], notices: [], helplines: [], weather: {} },
    translations: {},
    bills: [],
    currentLang: "en",
    chatHistory: [],
  };

  async function tryFetchJson(url, options) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    const text = await res.text();
    const contentType = res.headers.get("content-type") || "";
    if (!text || !contentType.includes("application/json")) {
      throw new Error("Non-JSON response from server");
    }
    const data = JSON.parse(text);
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function resolveApiBase() {
    if (state.apiBase !== null) return state.apiBase;

    if (window.location.protocol !== "file:") {
      try {
        await tryFetchJson("/api/health", { method: "GET" });
        state.apiBase = "";
        return state.apiBase;
      } catch {
        // Current host is a static server (e.g. Live Server); probe localhost:3000 next
      }
    }

    if (window.location.origin !== "http://localhost:3000") {
      try {
        await tryFetchJson("http://localhost:3000/api/health", { method: "GET" });
        state.apiBase = "http://localhost:3000";
        return state.apiBase;
      } catch {
        // Node server is not running; fall back to localStorage backend
      }
    }

    state.apiBase = "local";
    return state.apiBase;
  }

  async function apiRequest(path, options = {}) {
    const base = await resolveApiBase();
    if (base === "local") {
      if (!window.VillageFriendLocalApi) {
        throw new Error("Local backend unavailable");
      }
      return window.VillageFriendLocalApi.handle(path, options);
    }

    try {
      return await tryFetchJson(base + path, options);
    } catch (err) {
      // Only fall back on transport/non-JSON errors; rethrow real API validation errors
      if (err.message === "Non-JSON response from server" || err.name === "TypeError") {
        state.apiBase = "local";
        if (window.VillageFriendLocalApi) {
          return window.VillageFriendLocalApi.handle(path, options);
        }
      }
      throw err;
    }
  }

  // --- Shared Toast & Modal Helpers ---
  const toast = document.createElement("div");
  toast.className = "gs-toast hidden";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);

  let toastTimer = null;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
  }

  const modalBackdrop = document.createElement("div");
  modalBackdrop.className = "gs-modal-backdrop hidden";
  modalBackdrop.innerHTML = `
    <div class="gs-modal-card" role="dialog" aria-modal="true" aria-labelledby="gsModalTitle">
      <div class="gs-modal-header">
        <h3 id="gsModalTitle" class="gs-modal-title"></h3>
        <button type="button" class="gs-modal-close" aria-label="Close dialog">&times;</button>
      </div>
      <div id="gsModalBody" class="gs-modal-body"></div>
      <div class="gs-modal-actions">
        <button type="button" id="gsModalOk" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modalBackdrop);

  let onModalClose = null;
  const closeModal = () => {
    modalBackdrop.classList.add("hidden");
    if (typeof onModalClose === "function") {
      const fn = onModalClose;
      onModalClose = null;
      fn();
    }
  };
  modalBackdrop.querySelector(".gs-modal-close").addEventListener("click", closeModal);
  modalBackdrop.querySelector("#gsModalOk").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalBackdrop.classList.contains("hidden")) closeModal();
  });

  function openModal(title, htmlContent) {
    modalBackdrop.querySelector("#gsModalTitle").textContent = title;
    const bodyEl = modalBackdrop.querySelector("#gsModalBody");
    bodyEl.innerHTML = htmlContent;
    modalBackdrop.classList.remove("hidden");
    return bodyEl;
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = String(text ?? "");
    return div.innerHTML;
  }

  // --- High-Clarity Speech Synthesis Engine ---
  const speechState = {
    utterance: null,
    speakTimer: null,
    keepAliveTimer: null,
    sessionId: 0,
  };

  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // ignore
    }
  }

  function detectSpeechLang(text, preferredLang) {
    const s = String(text || "");
    const devanagariCount = (s.match(/[\u0900-\u097F]/g) || []).length;
    const teluguCount = (s.match(/[\u0C00-\u0C7F]/g) || []).length;
    const tamilCount = (s.match(/[\u0B80-\u0BFF]/g) || []).length;
    const bengaliCount = (s.match(/[\u0980-\u09FF]/g) || []).length;
    const latinCount = (s.match(/[A-Za-z]/g) || []).length;
    if (devanagariCount > latinCount && devanagariCount >= 3) return "hi-IN";
    if (teluguCount > latinCount && teluguCount >= 3) return "te-IN";
    if (tamilCount > latinCount && tamilCount >= 3) return "ta-IN";
    if (bengaliCount > latinCount && bengaliCount >= 3) return "bn-IN";
    return preferredLang || "en-IN";
  }

  function cleanSpeechText(rawText) {
    return String(rawText || "")
      .replace(/\[([^\]]+)\]\s*/g, "$1: ")
      .replace(/₹\s?([\d,]+)/g, "$1 rupees")
      .replace(/\/Qtl\b/gi, " per quintal")
      .replace(/\bQtl\b/gi, "quintal")
      .replace(/[•|↗🌾🔊—]/g, ", ")
      .replace(/\s*\/\s*/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitSpeechChunks(text, maxLen = 170) {
    const cleaned = cleanSpeechText(text);
    if (!cleaned) return [];
    const sentences = cleaned.split(/(?<=[.!?।;])\s+/).filter(Boolean);
    const chunks = [];
    for (const sentence of sentences) {
      if (sentence.length <= maxLen) {
        chunks.push(sentence);
      } else {
        const parts = sentence.split(/,\s+/).filter(Boolean);
        let buf = "";
        for (const part of parts) {
          if (buf && buf.length + part.length + 2 > maxLen) {
            chunks.push(buf);
            buf = part;
          } else {
            buf = buf ? `${buf}, ${part}` : part;
          }
        }
        if (buf) chunks.push(buf);
      }
    }
    return chunks.length ? chunks : [cleaned];
  }

  function pickClearVoice(targetLang) {
    if (!("speechSynthesis" in window) || !window.speechSynthesis.getVoices) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const targetLower = String(targetLang || "en-IN").toLowerCase();
    const langPrefix = targetLower.split("-")[0];

    const scoreVoice = (v) => {
      const name = String(v.name || "").toLowerCase();
      const vLang = String(v.lang || "").toLowerCase();
      let score = 0;

      if (vLang === targetLower) score += 100;
      else if (vLang.startsWith(langPrefix)) score += 60;
      else return -1;

      if (name.includes("natural") || name.includes("neural")) score += 80;
      if (name.includes("online")) score += 45;
      if (name.includes("google")) score += 40;
      if (name.includes("neerja") || name.includes("prabhat") || name.includes("aria") || name.includes("jenny")) score += 25;
      if (name.includes("espeak")) score -= 60;
      if (v.default) score += 5;
      return score;
    };

    let best = null;
    let bestScore = -1;
    for (const v of voices) {
      const s = scoreVoice(v);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }
    return best || voices.find((v) => v.lang.toLowerCase().startsWith("en")) || voices[0];
  }

  function stopClearSpeech() {
    speechState.sessionId += 1;
    clearTimeout(speechState.speakTimer);
    clearInterval(speechState.keepAliveTimer);
    speechState.speakTimer = null;
    speechState.keepAliveTimer = null;
    speechState.utterance = null;
    if ("speechSynthesis" in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    }
  }

  function speakClearText(rawText, options = {}) {
    if (!("speechSynthesis" in window)) return false;
    const chunks = splitSpeechChunks(rawText);
    if (!chunks.length) return false;

    const wasBusy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
    stopClearSpeech();
    const mySession = speechState.sessionId;
    const lang = detectSpeechLang(chunks.join(" "), options.lang || "en-IN");
    const rate = options.rate ?? 0.94;
    const pitch = options.pitch ?? 1.0;

    let idx = 0;
    let startedAny = false;

    const speakNext = () => {
      if (mySession !== speechState.sessionId) return;
      if (idx >= chunks.length) {
        clearInterval(speechState.keepAliveTimer);
        speechState.keepAliveTimer = null;
        speechState.utterance = null;
        options.onEnd?.();
        return;
      }

      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.lang = lang;
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1.0;
      const voice = pickClearVoice(lang);
      if (voice) utter.voice = voice;

      speechState.utterance = utter;
      let chunkDone = false;

      utter.onstart = () => {
        if (mySession !== speechState.sessionId) return;
        if (!startedAny) {
          startedAny = true;
          options.onStart?.();
        }
      };

      utter.onend = () => {
        if (chunkDone || mySession !== speechState.sessionId) return;
        chunkDone = true;
        idx += 1;
        speakNext();
      };

      utter.onerror = (evt) => {
        if (chunkDone || mySession !== speechState.sessionId) return;
        chunkDone = true;
        speechState.utterance = null;
        options.onError?.(evt);
      };

      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        window.speechSynthesis.speak(utter);
      } catch (err) {
        options.onError?.(err);
      }
    };

    const startPlayback = () => {
      if (mySession !== speechState.sessionId) return;
      speakNext();
    };

    if (wasBusy) {
      speechState.speakTimer = setTimeout(startPlayback, 75);
    } else {
      startPlayback();
    }

    return true;
  }

  function officialLinkBanner(url, portalName) {
    if (!url) return "";
    return `
      <div class="mb-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
        <div class="text-xs text-emerald-900">
          <span class="font-bold block">${escapeHtml(portalName || "Official Government Portal")}</span>
          <span class="text-[11px] text-emerald-700">${escapeHtml(url)}</span>
        </div>
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="gs-btn-primary shrink-0">Open Official Link &#8599;</a>
      </div>
    `;
  }

  function openDirectPortal(url, label) {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`Opening official link: ${label || url}`);
  }

  function openLocalToolForCard(kind, card) {
    const title = card.querySelector("h3")?.textContent.trim() || "Service";
    if (kind === "scheme") {
      const match = state.schemes.find((s) => s.title === title);
      return openApplicationModal({
        type: "scheme",
        itemId: match?.id || title.toLowerCase().replace(/\s+/g, "-"),
        title,
        summary: match?.description || card.querySelector("p")?.textContent.trim() || "",
        documents: match?.documentsRequired || ["Aadhaar Card", "Bank Passbook", "Ration Card"],
        officialPortal: match?.officialPortal,
        portalName: `${title} Official Portal`,
      });
    }
    if (kind === "service") {
      if (title.includes("Bhulekh")) return openBhulekhModal();
      if (title.includes("CSC Kiosk")) return openKiosksModal();
      if (title.includes("e-Sanjeevani")) return openDoctorModal();
      if (title.includes("Jansunwai")) return openGrievanceModal();
      if (title.includes("Electricity Bill")) return openBillPayModal();
      const match = (state.servicesData.services || []).find((s) => s.title === title);
      return openApplicationModal({
        type: "service",
        itemId: match?.id || title.toLowerCase().replace(/\s+/g, "-"),
        title,
        summary: match?.description || card.querySelector("p")?.textContent.trim() || "",
        documents: match?.documents || ["Aadhaar Card"],
        officialPortal: match?.officialPortal,
        portalName: match?.portalName,
      });
    }
    if (kind === "course") {
      const match = state.courses.find((c) => c.title === title);
      const lessonsHtml = (match?.lessons || [])
        .map((l) => `<li class="text-xs py-1 border-b border-slate-100 flex justify-between"><span>${escapeHtml(l.title)}</span><span class="text-slate-400">${escapeHtml(l.duration)}</span></li>`)
        .join("");
      const body = openModal(
        title,
        `
          ${officialLinkBanner(match?.officialPortal, match?.portalName)}
          <p class="text-xs text-slate-600 mb-3">${escapeHtml(match?.description || card.querySelector("p")?.textContent.trim() || "")}</p>
          ${lessonsHtml ? `<div class="mb-3"><div class="text-xs font-bold text-slate-900 mb-1">Course Modules</div><ul>${lessonsHtml}</ul></div>` : ""}
          <button type="button" id="gsStartCourseQuiz" class="gs-btn-primary">Take Course Quiz &amp; Get Certificate</button>
        `
      );
      body.querySelector("#gsStartCourseQuiz")?.addEventListener("click", () => openQuizModal(match?.id));
      return;
    }
    if (kind === "job") {
      const match = (state.employment.jobs || []).find((j) => j.title === title);
      return openApplicationModal({
        type: "job",
        itemId: match?.id || title.toLowerCase().replace(/\s+/g, "-"),
        title,
        summary: match ? `${match.employer} • ${match.compensation} (${match.location})` : card.querySelector("p")?.textContent.trim() || "",
        documents: ["Aadhaar Card", "Mobile Number", "Relevant Skill / License Proof"],
        officialPortal: match?.officialPortal,
        portalName: match?.portalName,
      });
    }
  }

  function attachCardPortalLinks() {
    const attach = (cards, items, kind, labelColorClass) => {
      cards.forEach((card) => {
        const title = card.querySelector("h3")?.textContent.trim();
        const match = items.find((item) => item.title === title);
        if (!match?.officialPortal) return;

        card.dataset.officialUrl = match.officialPortal;
        card.dataset.portalName = match.portalName || title;
        const existingLink = card.querySelector("[data-official-link]");
        if (existingLink) {
          existingLink.href = match.officialPortal;
          existingLink.addEventListener("click", (e) => e.stopPropagation());
          return;
        }

        const footer = card.querySelector(".border-t");
        if (!footer) return;

        const toolsWrap = document.createElement("div");
        toolsWrap.className = "flex items-center gap-2";

        const localBtn = document.createElement("button");
        localBtn.type = "button";
        localBtn.className = "px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition";
        localBtn.textContent = "Local Tool";
        localBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openLocalToolForCard(kind, card);
        });

        const link = document.createElement("a");
        link.href = match.officialPortal;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.dataset.officialLink = "true";
        link.className = `text-[11px] font-bold underline ${labelColorClass} hover:opacity-80`;
        link.textContent = kind === "scheme" ? "Apply Now" : "Official ↗";
        link.addEventListener("click", (e) => e.stopPropagation());

        toolsWrap.appendChild(localBtn);
        toolsWrap.appendChild(link);
        footer.insertBefore(toolsWrap, footer.children[1] || null);
      });
    };

    attach(serviceCards, state.servicesData.services || [], "service", "text-blue-700");
    attach(schemeCards, state.schemes || [], "scheme", "text-emerald-700");
    attach(eduCards, state.courses || [], "course", "text-purple-700");
    attach(jobCards, state.employment.jobs || [], "job", "text-amber-700");
  }

  // --- Bootstrap Backend Data & Hydrate DOM ---
  async function loadBackendData() {
    try {
      const data = await apiRequest("/api/bootstrap");
      state.backendOnline = true;
      state.schemes = data.schemes || [];
      state.servicesData = data.servicesData || state.servicesData;
      state.courses = data.courses || [];
      state.employment = data.employment || state.employment;
      state.villageBoard = data.villageBoard || state.villageBoard;
      state.translations = data.translations || {};
      state.bills = data.bills || [];
      syncBookmarksFromBackend();
      syncCourseCountsFromBackend();
      syncVillageBoardFromBackend();
      attachCardPortalLinks();
    } catch {
      state.backendOnline = false;
    }
  }

  function syncBookmarksFromBackend() {
    const cards = Array.from(document.querySelectorAll("#schemes .grid > div"));
    cards.forEach((card) => {
      const title = card.querySelector("h3")?.textContent.trim();
      const matched = state.schemes.find((s) => s.title === title);
      const btn = card.querySelector('button[title="Save scheme"]');
      if (matched && btn) {
        btn.dataset.schemeId = matched.id;
        btn.classList.toggle("bg-amber-50", matched.bookmarked);
        btn.classList.toggle("text-amber-500", matched.bookmarked);
        btn.classList.toggle("text-slate-400", !matched.bookmarked);
      }
    });
  }

  function syncCourseCountsFromBackend() {
    const cards = Array.from(document.querySelectorAll("#education .grid > div"));
    cards.forEach((card) => {
      const title = card.querySelector("h3")?.textContent.trim();
      const matched = state.courses.find((c) => c.title === title);
      const labelSpan = card.querySelector(".pt-4 .flex.items-center.gap-1 span:last-child");
      if (matched && labelSpan) {
        labelSpan.textContent = `${matched.enrolledCount.toLocaleString("en-IN")}+ Enrolled`;
      }
    });
  }

    renderFarmerFoodPrices();
    function renderFarmerFoodPrices() {
      const grid = document.getElementById("gsFoodPricesGrid");
      if (!grid) return;
      const items = state.villageBoard.farmerFoodPrices || [];
      const activeBtn = document.querySelector("#gsFoodFilterBar button.bg-emerald-700");
      const activeCat = activeBtn?.dataset.foodCat || "All";
      const q = (document.getElementById("gsFoodSearch")?.value || "").trim().toLowerCase();

      const filtered = items.filter((f) => {
        const catOk = activeCat === "All" || f.category === activeCat;
        const textOk = !q || `${f.item} ${f.category} ${f.mandi} ${f.note}`.toLowerCase().includes(q);
        return catOk && textOk;
      });

      if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full gs-card-item text-center text-xs text-slate-600">No matching farmer food items found.</div>`;
        return;
      }

      grid.innerHTML = filtered
        .map(
          (f) => `
          <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:shadow-lg hover:border-emerald-400 transition-all flex flex-col justify-between space-y-3 cursor-pointer" data-food-url="${escapeHtml(f.officialPortal || "https://agmarknet.gov.in/")}" data-food-name="${escapeHtml(f.item)}">
            <div class="space-y-1.5">
              ${f.image ? `<div class="relative h-28 w-full overflow-hidden rounded-xl bg-slate-100 mb-2"><img src="${escapeHtml(f.image)}" alt="${escapeHtml(f.item)}" class="w-full h-full object-cover"></div>` : ""}
              <div class="flex items-center justify-between gap-1">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 truncate">${escapeHtml(f.category)}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${f.positive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"} shrink-0">${f.positive ? "▲" : "▼"} ${escapeHtml(f.change)}</span>
              </div>
              <h3 class="font-bold text-slate-900 text-sm leading-snug">${escapeHtml(f.item)}</h3>
              <div class="text-[11px] text-slate-500">${escapeHtml(f.mandi)}</div>
            </div>
            <div>
              <div class="flex items-baseline gap-1">
                <span class="text-xl font-black text-emerald-800">₹${Number(f.livePrice).toLocaleString("en-IN")}</span>
                <span class="text-[11px] font-semibold text-slate-500">${escapeHtml(f.unit)}</span>
              </div>
              <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(f.note)}</div>
              <div class="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
                <span class="text-[10px] font-semibold text-emerald-700">Live Rate</span>
                <a href="${escapeHtml(f.officialPortal || "https://agmarknet.gov.in/")}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold underline text-emerald-700 hover:opacity-80" onclick="event.stopPropagation()">Live Portal ↗</a>
              </div>
            </div>
          </div>`
        )
        .join("");

      grid.querySelectorAll("[data-food-url]").forEach((card) => {
        card.addEventListener("click", () => openDirectPortal(card.dataset.foodUrl, card.dataset.foodName));
      });
    }

    const foodFilterBar = document.getElementById("gsFoodFilterBar");
    foodFilterBar?.querySelectorAll("button[data-food-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        foodFilterBar.querySelectorAll("button[data-food-cat]").forEach((b) => {
          b.className = "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-white text-slate-700 border border-slate-200 hover:bg-slate-50";
        });
        btn.className = "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-emerald-700 text-white shadow-xs";
        renderFarmerFoodPrices();
      });
    });
    document.getElementById("gsFoodSearch")?.addEventListener("input", renderFarmerFoodPrices);
    document.getElementById("gsRefreshFoodBtn")?.addEventListener("click", () => {
      const items = state.villageBoard.farmerFoodPrices || [];
      items.forEach((f) => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2 to +2
        if (delta !== 0) {
          f.livePrice = Math.max(10, Number(f.livePrice) + delta);
          f.positive = delta > 0;
          f.change = `${delta > 0 ? "+" : "-"}₹${Math.abs(delta)}/${f.unit.replace("per ", "")}`;
        }
      });
      const ts = document.getElementById("gsFoodUpdatedAt");
      if (ts) ts.textContent = `Live • Updated ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
      renderFarmerFoodPrices();
      showToast("Farmer food live prices refreshed!");
    });

    function syncVillageBoardFromBackend() {
    renderFarmerFoodPrices();
    const mandiBody = document.querySelector("#notices table tbody");
    const rates = state.villageBoard.mandiRates || [];
    if (mandiBody && rates.length) {
      mandiBody.innerHTML = rates
        .map(
          (m) => `
          <tr class="hover:bg-slate-50/80 transition">
            <td class="py-3 px-3"><div class="font-bold text-slate-900">${escapeHtml(m.crop)}</div><div class="text-[10px] text-slate-400">${escapeHtml(m.variety)}</div></td>
            <td class="py-3 px-3 text-slate-600 font-medium">${escapeHtml(m.mandi)}</td>
            <td class="py-3 px-3 font-black text-slate-900 text-sm">₹${m.rate.toLocaleString("en-IN")}</td>
            <td class="py-3 px-3"><span class="inline-flex items-center gap-0.5 font-bold text-xs ${m.positive ? "text-emerald-600" : "text-rose-600"}">${escapeHtml(m.change)}</span></td>
            <td class="py-3 px-3 font-semibold text-emerald-800">${escapeHtml(m.msp)}</td>
          </tr>`
        )
        .join("");
    }
  }

  // --- Multilingual UI Translation ---
  function applyLanguage(langCode) {
    const t = state.translations[langCode];
    if (!t) return;
    state.currentLang = langCode;

    const taglineEl = header?.querySelector("p.text-emerald-700");
    if (taglineEl && t.tagline) taglineEl.textContent = t.tagline;

    navButtons.forEach((btn, idx) => {
      if (t.nav?.[idx]) btn.textContent = t.nav[idx];
    });
    document.querySelectorAll(".gs-mobile-nav button").forEach((btn, idx) => {
      if (t.nav?.[idx]) btn.textContent = t.nav[idx];
    });

    const hero = document.getElementById("home");
    const heroH1 = hero?.querySelector("h1");
    const heroP = hero?.querySelector("p.text-base");
    if (heroH1 && t.heroTitle) heroH1.textContent = t.heroTitle;
    if (heroP && t.heroSubtitle) heroP.textContent = t.heroSubtitle;

    const heroCtas = Array.from(hero?.querySelectorAll(".pt-2 button span") || []);
    if (heroCtas[0] && t.ctaSchemes) heroCtas[0].textContent = t.ctaSchemes;
    if (heroCtas[1] && t.ctaServices) heroCtas[1].textContent = t.ctaServices;
    if (heroCtas[2] && t.ctaJobs) heroCtas[2].textContent = t.ctaJobs;

    const sectionTitleMap = {
      schemes: t.secSchemes,
      services: t.secServices,
      education: t.secEducation,
      employment: t.secEmployment,
      notices: t.secNotices,
    };
    Object.entries(sectionTitleMap).forEach(([id, text]) => {
      const h2 = document.querySelector(`#${id} h2`);
      if (h2 && text) h2.textContent = text;
    });
  }

  // --- Navigation & Smooth Scroll ---
  function setActiveNav(targetId) {
    navButtons.forEach((btn, idx) => {
      const isActive = SECTION_IDS[idx] === targetId;
      ACTIVE_NAV_CLASSES.forEach((cls) => btn.classList.toggle(cls, isActive));
      INACTIVE_NAV_CLASSES.forEach((cls) => btn.classList.toggle(cls, !isActive));
    });
  }

  function scrollToSection(sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveNav(sectionId);
  }

  navButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      const targetId = SECTION_IDS[idx];
      if (targetId) scrollToSection(targetId);
    });
  });

  // Mobile menu drawer
  const mobileMenuBtn = header?.querySelector("button svg.lucide-menu")?.closest("button");
  if (mobileMenuBtn && nav) {
    const mobileNav = document.createElement("div");
    mobileNav.className = "gs-mobile-nav hidden md:hidden";
    navButtons.forEach((desktopBtn, idx) => {
      const clone = document.createElement("button");
      clone.type = "button";
      clone.className = "text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition";
      clone.textContent = desktopBtn.textContent.trim();
      clone.addEventListener("click", () => {
        const targetId = SECTION_IDS[idx];
        if (targetId) scrollToSection(targetId);
        mobileNav.classList.add("hidden");
      });
      mobileNav.appendChild(clone);
    });
    nav.parentElement.appendChild(mobileNav);
    mobileMenuBtn.addEventListener("click", () => mobileNav.classList.toggle("hidden"));
  }

  header?.querySelector(".cursor-pointer.group")?.addEventListener("click", () => scrollToSection("home"));

  const heroSection = document.getElementById("home");
  heroSection?.querySelectorAll("button, .cursor-pointer.group").forEach((el) => {
    if (el.getAttribute("title") === "Listen") return;
    const text = el.textContent;
    if (text.includes("Check Scheme Eligibility")) {
      el.addEventListener("click", openEligibilityChecker);
    } else if (text.includes("Govt Schemes")) {
      el.addEventListener("click", () => scrollToSection("schemes"));
    } else if (text.includes("Access CSC Services") || text.includes("Digital Services")) {
      el.addEventListener("click", () => scrollToSection("services"));
    } else if (text.includes("Education & Skills")) {
      el.addEventListener("click", () => scrollToSection("education"));
    } else if (text.includes("Explore Local Jobs") || text.includes("Jobs & SHG Haat")) {
      el.addEventListener("click", () => scrollToSection("employment"));
    }
  });

  document.querySelector('button[title="Back to Top"]')?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setActiveNav("home");
  });

  // --- Font Size Controls (A-, A, A+) ---
  const fontButtons = Array.from(header?.querySelectorAll('button[title$="font"], button[title*="reading"]') || []);
  const FONT_SIZES = { "A-": "13px", "A": "15px", "A+": "18px" };
  fontButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const label = btn.textContent.trim();
      if (appShell && FONT_SIZES[label]) appShell.style.fontSize = FONT_SIZES[label];
      fontButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("bg-white", active);
        b.classList.toggle("text-emerald-900", active);
        b.classList.toggle("text-emerald-100", !active);
      });
      showToast(`Font size set to ${label}`);
    });
  });

  header?.querySelector("select")?.addEventListener("change", (e) => {
    const sel = e.target;
    const selectedLabel = sel.options[sel.selectedIndex]?.text || sel.value;
    applyLanguage(sel.value);
    showToast(`Language: ${selectedLabel}`);
  });

  // --- Generic Tab Filter Helper ---
  function setupCategoryFilter({ sectionId, activeClasses, inactiveClasses, matchFn, countLabelSelector }) {
    const section = document.getElementById(sectionId);
    if (!section) return [];
    const grid = section.querySelector(".grid");
    if (!grid) return [];

    const cards = Array.from(grid.children);
    const tabBar = section.querySelector(".overflow-x-auto");
    const tabs = Array.from(tabBar?.querySelectorAll("button") || []);
    const countLabel = countLabelSelector ? section.querySelector(countLabelSelector) : null;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const filterText = tab.textContent.trim();
        tabs.forEach((t) => {
          const isActive = t === tab;
          activeClasses.forEach((c) => t.classList.toggle(c, isActive));
          inactiveClasses.forEach((c) => t.classList.toggle(c, !isActive));
        });
        let visibleCount = 0;
        cards.forEach((card) => {
          const matches = matchFn(card, filterText);
          card.classList.toggle("hidden", !matches);
          if (matches) visibleCount += 1;
        });
        if (countLabel) {
          countLabel.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "scheme" : "schemes"}`;
        }
      });
    });

    return cards;
  }

  const schemeCards = setupCategoryFilter({
    sectionId: "schemes",
    activeClasses: ["bg-emerald-700", "text-white", "shadow-sm"],
    inactiveClasses: ["bg-white", "text-slate-700", "hover:bg-slate-100", "border", "border-slate-200"],
    countLabelSelector: ".space-y-4 .justify-between span",
    matchFn: (card, filter) => {
      if (filter === "All Schemes") return true;
      const text = card.textContent.toLowerCase();
      const map = {
        "Agriculture": ["agriculture", "farmer", "kisan", "kusum"],
        "Healthcare": ["health", "ayushman", "hospital", "pension"],
        "Housing": ["housing", "awas", "jal jeevan", "water"],
        "Women & Child": ["women", "didi", "sukanya", "ujjwala", "girl"],
        "Artisans (Vishwakarma)": ["artisan", "vishwakarma", "mudra"],
        "Solar & Electricity": ["solar", "surya", "electricity", "kusum"],
      };
      const keywords = map[filter] || [filter.toLowerCase()];
      return keywords.some((kw) => text.includes(kw));
    },
  });

  const eduCards = setupCategoryFilter({
    sectionId: "education",
    activeClasses: ["bg-purple-700", "text-white", "shadow-sm"],
    inactiveClasses: ["bg-white", "text-slate-700", "hover:bg-slate-100", "border", "border-slate-200"],
    matchFn: (card, filter) => {
      if (filter === "All") return true;
      const badge = card.querySelector(".top-3.left-3 span")?.textContent.trim() || "";
      return badge.toLowerCase() === filter.toLowerCase();
    },
  });

  const jobCards = setupCategoryFilter({
    sectionId: "employment",
    activeClasses: ["bg-amber-600", "text-white", "shadow-xs"],
    inactiveClasses: ["bg-slate-50", "text-slate-700", "hover:bg-slate-100", "border", "border-slate-200"],
    matchFn: (card, filter) => {
      if (filter === "All Rural Jobs") return true;
      const text = card.textContent.toLowerCase();
      if (filter.includes("Daily Wage")) return text.includes("/ day");
      if (filter.includes("Monthly Salaried")) return text.includes("/ month");
      if (filter.includes("Women Priority")) return text.includes("women");
      return true;
    },
  });

  const serviceCards = Array.from(document.querySelectorAll("#services .grid > div"));

  // --- Inline #employment View Switcher (Rural Jobs | MGNREGA Tracker | SHG Artisan Haat) ---
  const empSection = document.getElementById("employment");
  const empModeBar = empSection?.querySelector(".bg-slate-100.rounded-2xl");
  const empModeBtns = Array.from(empModeBar?.querySelectorAll("button") || []);
  const empJobsContainer = empSection?.querySelector(".space-y-6");
  let empDynamicPanel = null;

  if (empSection && empJobsContainer && empModeBtns.length === 3) {
    empDynamicPanel = document.createElement("div");
    empDynamicPanel.className = "hidden space-y-6";
    empJobsContainer.parentElement.appendChild(empDynamicPanel);

    const setEmpModeTab = (activeBtn) => {
      empModeBtns.forEach((b) => {
        const active = b === activeBtn;
        b.classList.toggle("bg-white", active);
        b.classList.toggle("text-slate-900", active);
        b.classList.toggle("shadow-xs", active);
        b.classList.toggle("text-slate-600", !active);
      });
    };

    empModeBtns[0].addEventListener("click", () => {
      setEmpModeTab(empModeBtns[0]);
      empJobsContainer.classList.remove("hidden");
      empDynamicPanel.classList.add("hidden");
    });

    empModeBtns[1].addEventListener("click", () => {
      setEmpModeTab(empModeBtns[1]);
      empJobsContainer.classList.add("hidden");
      empDynamicPanel.classList.remove("hidden");
      renderInlineMgnrega(empDynamicPanel);
    });

    empModeBtns[2].addEventListener("click", () => {
      setEmpModeTab(empModeBtns[2]);
      empJobsContainer.classList.add("hidden");
      empDynamicPanel.classList.remove("hidden");
      renderInlineShgHaat(empDynamicPanel);
    });
  }

  function renderInlineMgnrega(container) {
    const records = state.employment.mgnregaRecords || [];
    container.innerHTML = `
      <div class="bg-slate-50 rounded-3xl border border-slate-200 p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-slate-900 text-lg">MGNREGA 100-Day Job Card &amp; Muster Roll Tracker</h3>
            <p class="text-xs text-slate-600">Search by Job Card ID (e.g., UP-04-112-001) or worker name.</p>
          </div>
          <form id="gsInlineMgnregaForm" class="flex gap-2">
            <input name="q" type="text" class="gs-input" placeholder="Job Card ID or Name" value="">
            <button type="submit" class="gs-btn-primary shrink-0">Search</button>
          </form>
        </div>
        <div id="gsInlineMgnregaGrid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
      </div>
    `;

    const draw = (items) => {
      const grid = container.querySelector("#gsInlineMgnregaGrid");
      if (!items.length) {
        grid.innerHTML = `<div class="gs-card-item">No matching MGNREGA job card found. Try <code>UP-04-112-001</code>, <code>UP-04-112-002</code>, or <code>UP-04-112-003</code>.</div>`;
        return;
      }
      grid.innerHTML = items
        .map(
          (r) => `
          <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-xs hover:shadow-md hover:border-amber-400 transition cursor-pointer" data-direct-url="${escapeHtml(r.officialPortal || "https://nrega.nic.in/")}" data-direct-label="${escapeHtml(r.workerName)}">
            ${r.image ? `<div class="relative h-32 w-full overflow-hidden rounded-xl bg-slate-100 mb-2"><img src="${escapeHtml(r.image)}" alt="${escapeHtml(r.currentWorkSite)}" class="w-full h-full object-cover"></div>` : ""}
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">${escapeHtml(r.jobCardId)}</span>
              <span class="text-[11px] text-slate-500">${escapeHtml(r.financialYear)}</span>
            </div>
            <h4 class="font-bold text-slate-900">${escapeHtml(r.workerName)}</h4>
            <div class="text-xs text-slate-600">${escapeHtml(r.ward)}</div>
            <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-xs">
              <strong>${r.daysWorked} / ${r.guaranteedDays} Days</strong> • Earned: <strong>₹${r.totalEarned.toLocaleString("en-IN")}</strong>
            </div>
            <div class="text-xs text-slate-600"><strong>Site:</strong> ${escapeHtml(r.currentWorkSite)}</div>
            <div class="text-[11px] font-semibold ${r.pendingWages > 0 ? "text-amber-700" : "text-emerald-700"}">
              ${r.pendingWages > 0 ? `Pending DBT: ₹${r.pendingWages}` : "All wages settled via DBT"}
            </div>
            <div class="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span class="text-[11px] text-slate-500">₹${r.dailyWage}/day</span>
              <a href="${escapeHtml(r.officialPortal || "https://nrega.nic.in/")}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold underline text-amber-700 hover:opacity-80" onclick="event.stopPropagation()">Official NREGA ↗</a>
            </div>
          </div>`
        )
        .join("");

      grid.querySelectorAll("[data-direct-url]").forEach((card) => {
        card.addEventListener("click", () => openDirectPortal(card.dataset.directUrl, card.dataset.directLabel));
      });
    };

    draw(records);
    container.querySelector("#gsInlineMgnregaForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = (new FormData(e.target).get("q") || "").trim();
      if (!state.backendOnline) {
        draw(records.filter((r) => !val || `${r.jobCardId} ${r.workerName}`.toLowerCase().includes(val.toLowerCase())));
        return;
      }
      const param = val.toUpperCase().startsWith("UP-") ? `jobCard=${encodeURIComponent(val)}` : `workerName=${encodeURIComponent(val)}`;
      const res = await apiRequest(`/api/employment?${param}`);
      draw(res.mgnregaRecords || []);
    });
  }

  function renderInlineShgHaat(container) {
    const products = state.employment.shgProducts || [];
    if (!products.length) {
      container.innerHTML = `<div class="gs-result-box">Start <code>node server.js</code> to load Women SHG Artisan Haat products.</div>`;
      return;
    }
    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${products
          .map(
            (p) => `
          <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-xl hover:border-amber-400 transition-all duration-300 flex flex-col justify-between space-y-4 cursor-pointer" data-direct-url="${escapeHtml(p.officialPortal || "https://www.esaras.in/")}" data-direct-label="${escapeHtml(p.name)}">
            <div class="space-y-2">
              ${p.image ? `<div class="relative h-36 w-full overflow-hidden rounded-2xl bg-slate-100 mb-2"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover"></div>` : ""}
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">${escapeHtml(p.badge)}</span>
                <span class="text-[11px] text-slate-500">Stock: <strong data-inline-stock="${escapeHtml(p.id)}">${p.stock}</strong></span>
              </div>
              <h3 class="font-bold text-slate-900 text-base">${escapeHtml(p.name)}</h3>
              <div class="text-xs text-slate-500">${escapeHtml(p.shgGroup)} • ${escapeHtml(p.unit)}</div>
            </div>
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span class="text-lg font-black text-emerald-800">₹${p.price}</span>
              <div class="flex items-center gap-2.5">
                <a href="${escapeHtml(p.officialPortal || "https://www.esaras.in/")}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold underline text-amber-700 hover:opacity-80" onclick="event.stopPropagation()">Official ↗</a>
                <button type="button" class="gs-btn-primary" data-inline-order="${escapeHtml(p.id)}">Buy Direct</button>
              </div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;

    container.querySelectorAll("[data-direct-url]").forEach((card) => {
      card.addEventListener("click", () => openDirectPortal(card.dataset.directUrl, card.dataset.directLabel));
    });

    container.querySelectorAll("[data-inline-order]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openShgOrderModal(btn.dataset.inlineOrder, container);
      });
    });
  }

  // --- Search Filter + Voice Search ---
  function runSearchFilter(rawQuery) {
    const query = rawQuery.trim().toLowerCase();
    const allCards = [...schemeCards, ...serviceCards, ...eduCards, ...jobCards];
    let matches = 0;
    allCards.forEach((card) => {
      const visible = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle("hidden", !visible);
      if (visible) matches += 1;
    });
    const schemeLabel = document.querySelector("#schemes .space-y-4 .justify-between span");
    if (schemeLabel) {
      const visibleSchemes = schemeCards.filter((c) => !c.classList.contains("hidden")).length;
      schemeLabel.textContent = query ? `Showing ${visibleSchemes} matching schemes` : `Showing ${schemeCards.length} schemes`;
    }
    if (query && matches === 0) {
      showToast(`No results found for "${rawQuery.trim()}"`);
    }
  }

  searchInput?.addEventListener("input", () => runSearchFilter(searchInput.value));

  const VOICE_LANG_MAP = {
    en: "en-IN",
    hi: "hi-IN",
    te: "te-IN",
    ta: "ta-IN",
    mr: "mr-IN",
    bn: "bn-IN",
  };
  let activeVoiceSearchRec = null;

  function startVoiceSearch() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      openAssistantModal({ initialNotice: "Voice mic is supported in Chrome / Edge. Type your question or tap a quick topic below." });
      return;
    }
    if (!window.isSecureContext) {
      openAssistantModal({ initialNotice: "Microphone access requires http://localhost:3000 or HTTPS. Type your question below." });
      return;
    }
    stopClearSpeech();
    if (activeVoiceSearchRec) {
      try {
        activeVoiceSearchRec.abort();
      } catch {
        // ignore
      }
      activeVoiceSearchRec = null;
    }
    const recognition = new SpeechRec();
    activeVoiceSearchRec = recognition;
    recognition.lang = VOICE_LANG_MAP[state.currentLang] || "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    showToast("Listening... Speak a scheme, service, or job name");
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
      activeVoiceSearchRec = null;
      if (!transcript) return;
      if (searchInput) {
        searchInput.value = transcript;
        runSearchFilter(transcript);
      }
      showToast(`Searched: "${transcript}"`);
    };
    recognition.onerror = (event) => {
      activeVoiceSearchRec = null;
      if (event.error === "no-speech") {
        showToast("Didn't hear anything. Please speak clearly and try again.");
      } else if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        openAssistantModal({ initialNotice: "Microphone permission was blocked. Allow mic access in browser settings or type below." });
      } else if (event.error === "network") {
        openAssistantModal({ initialNotice: "Browser voice recognition needs internet/Chrome speech service. Type your question below." });
      } else {
        openAssistantModal({ initialNotice: "Voice search could not hear clearly. Tap Mic below or type your question." });
      }
    };
    recognition.onend = () => {
      if (activeVoiceSearchRec === recognition) activeVoiceSearchRec = null;
    };
    try {
      recognition.start();
    } catch {
      activeVoiceSearchRec = null;
      openAssistantModal({ initialNotice: "Could not start microphone. Tap Mic below or type your question." });
    }
  }

  // --- Bookmark Toggle (Persisted to Backend) ---
  document.querySelectorAll('button[title="Save scheme"]').forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const card = btn.closest(".group");
      const title = card?.querySelector("h3")?.textContent.trim() || "Scheme";
      const schemeId = btn.dataset.schemeId || state.schemes.find((s) => s.title === title)?.id;
      let saved = !btn.classList.contains("bg-amber-50");

      if (state.backendOnline && schemeId) {
        try {
          const result = await apiRequest(`/api/schemes/${encodeURIComponent(schemeId)}/bookmark`, { method: "POST" });
          saved = result.bookmarked;
        } catch {
          // Local fallback
        }
      }

      btn.classList.toggle("bg-amber-50", saved);
      btn.classList.toggle("text-amber-500", saved);
      btn.classList.toggle("text-slate-400", !saved);
      showToast(saved ? `Saved: ${title}` : `Removed bookmark: ${title}`);
    });
  });

  // --- Listen (Speech Synthesis) Buttons ---
  document.querySelectorAll('button[title="Listen"], button[title="Listen Advisory"]').forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const container = btn.closest(".group, .rounded-3xl, .inline-flex");
      let spokenText = "";
      if (btn.title === "Listen Advisory") {
        const advTitle = document.getElementById("gsAdvisoryTitle")?.textContent.trim();
        const advText = document.getElementById("gsAdvisoryText")?.textContent.trim();
        spokenText = [advTitle, advText].filter(Boolean).join(". ");
      } else if (container) {
        const heading = container.querySelector("h3")?.textContent.trim();
        const desc = container.querySelector("p")?.textContent.trim();
        const spanText = container.querySelector("span")?.textContent.trim();
        spokenText = [heading, desc].filter(Boolean).join(". ") || spanText || "";
      }
      if (!spokenText) spokenText = "Digital Village Smart Village portal.";

      if (!("speechSynthesis" in window)) {
        showToast("Speech playback is not supported in this browser.");
        return;
      }
      speakClearText(spokenText);
      showToast("Reading aloud...");
    });
  });

  // --- Interactive Backend Modals ---
  function openEligibilityChecker() {
    const body = openModal(
      "Check My Scheme Eligibility",
      `
        <form id="gsEligibilityForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Primary Occupation / Category</label>
            <select name="occupation" class="gs-input">
              <option value="farmer">Farmer / Kisan</option>
              <option value="artisan">Artisan / Craftsman (Vishwakarma)</option>
              <option value="woman">Rural Woman / SHG Member</option>
              <option value="laborer">Daily Wage / MGNREGA Worker</option>
              <option value="senior">Senior Citizen (60+)</option>
              <option value="business">Small Village Business / Dairy</option>
              <option value="youth">Student / Rural Youth</option>
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-label">Annual Family Income (₹)</label>
            <input name="annualIncome" type="number" class="gs-input" value="120000" min="0" step="10000">
          </div>
          <div class="gs-field">
            <label class="gs-label">Age</label>
            <input name="age" type="number" class="gs-input" value="35" min="1" max="110">
          </div>
          <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="hasLand" checked> Own agricultural land</label>
          <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="bplCard"> BPL / Antyodaya Ration Card holder</label>
          <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="hasGirlChild"> Have daughter under 10 years</label>
          <button type="submit" class="gs-btn-primary">Find Eligible Schemes</button>
        </form>
        <div id="gsEligibilityResults"></div>
      `
    );

    body.querySelector("#gsEligibilityForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        occupation: fd.get("occupation"),
        annualIncome: Number(fd.get("annualIncome")),
        age: Number(fd.get("age")),
        hasLand: fd.has("hasLand"),
        bplCard: fd.has("bplCard"),
        hasGirlChild: fd.has("hasGirlChild"),
      };
      const resultsBox = body.querySelector("#gsEligibilityResults");
      try {
        const data = await apiRequest("/api/eligibility", { method: "POST", body: JSON.stringify(payload) });
        if (!data.schemes.length) {
          resultsBox.innerHTML = `<div class="gs-result-box">No exact scheme match found. Try adjusting income or category.</div>`;
          return;
        }
        resultsBox.innerHTML = `
          <div class="gs-result-box">
            <strong>${data.count} Eligible Schemes Found:</strong>
            <div class="mt-2 space-y-2">
              ${data.schemes
                .map(
                  (s) => `
                  <div class="gs-card-item">
                    <div class="font-bold text-slate-900">${escapeHtml(s.title)}</div>
                    <div class="text-xs text-emerald-800 font-semibold">${escapeHtml(s.financialBenefit)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(s.matchReasons.join(" • "))}</div>
                  </div>`
                )
                .join("")}
            </div>
          </div>
        `;
      } catch (err) {
        resultsBox.innerHTML = `<div class="gs-result-box">Start the backend server (<code>node server.js</code>) for live matching. (${escapeHtml(err.message)})</div>`;
      }
    });
  }

  function openTrackStatusModal() {
    const body = openModal(
      "Track Status & Village Submissions",
      `
        <form id="gsTrackForm" class="gs-form">
          <div class="flex gap-2">
            <input name="query" type="text" class="gs-input" placeholder="Ref ID or 10-digit Phone (leave empty to show all)">
            <button type="submit" class="gs-btn-primary shrink-0">Search</button>
          </div>
        </form>
        <div id="gsTrackResults" class="mt-3"></div>
      `
    );

    const runLookup = async (query) => {
      const box = body.querySelector("#gsTrackResults");
      const trimmed = query.trim().toLowerCase();
      try {
        const sub = await apiRequest("/api/submissions");
        const allItems = [
          ...(sub.applications || []).map((a) => ({ refId: a.refId, title: a.itemTitle, who: a.applicantName, phone: a.phone, status: a.status, detail: a.remarks, kind: a.type.toUpperCase() })),
          ...(sub.grievances || []).map((g) => ({ refId: g.refId, title: g.category, who: g.citizenName, phone: g.phone, status: g.status, detail: g.description, kind: "GRIEVANCE" })),
          ...(sub.appointments || []).map((p) => ({ refId: p.refId, title: `Doctor: ${p.specialty}`, who: p.patientName, phone: p.phone, status: `${p.status} (${p.preferredSlot})`, detail: p.symptoms, kind: "TELEMEDICINE" })),
          ...(sub.shgOrders || []).map((o) => ({ refId: o.refId, title: `${o.productName} x${o.quantity}`, who: o.buyerName, phone: o.phone, status: `${o.status} (₹${o.totalAmount})`, detail: o.shgGroup, kind: "SHG ORDER" })),
          ...(sub.certificates || []).map((c) => ({ refId: c.certId, title: c.courseTitle, who: c.learnerName, phone: "", status: `Issued (Score: ${c.score})`, detail: "Skill Certificate", kind: "CERTIFICATE" })),
        ];

        const filtered = trimmed
          ? allItems.filter((item) => item.refId.toLowerCase().includes(trimmed) || item.phone.includes(trimmed) || item.who.toLowerCase().includes(trimmed))
          : allItems;

        if (!filtered.length) {
          box.innerHTML = `<div class="gs-result-box">No record found for <strong>${escapeHtml(query)}</strong>. Try <code>GS-2026-1001</code> or clear search to view all.</div>`;
          return;
        }

        box.innerHTML = filtered
          .map(
            (item) => `
            <div class="gs-card-item">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-slate-900 text-xs">${escapeHtml(item.refId)} — ${escapeHtml(item.title)}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">${escapeHtml(item.kind)}</span>
              </div>
              <div class="text-xs mt-1"><strong>Name:</strong> ${escapeHtml(item.who)} • <strong>Status:</strong> ${escapeHtml(item.status)}</div>
              ${item.detail ? `<div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(item.detail)}</div>` : ""}
            </div>`
          )
          .join("");
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Start <code>node server.js</code> to load live submissions. (${escapeHtml(err.message)})</div>`;
      }
    };

    body.querySelector("#gsTrackForm").addEventListener("submit", (e) => {
      e.preventDefault();
      runLookup(new FormData(e.target).get("query") || "");
    });
    runLookup("");
  }

  function openBillPayModal() {
    const svc = (state.servicesData.services || []).find((s) => s.id === "utility-bill-payment");
    const body = openModal(
      "Rural Utility & Electricity Bill Payment",
      `
        ${officialLinkBanner(svc?.officialPortal || "https://www.uppcl.org/", svc?.portalName || "UPPCL / Bharat Connect Official")}
        <div class="flex flex-wrap gap-1.5 mb-2 text-[11px]">
          <span class="text-slate-500 font-semibold">Sample Meters:</span>
          <button type="button" class="gs-btn-secondary" data-sample-bill="UPCL-101">UPCL-101</button>
          <button type="button" class="gs-btn-secondary" data-sample-bill="UPCL-102">UPCL-102</button>
          <button type="button" class="gs-btn-secondary" data-sample-bill="UPCL-103">UPCL-103</button>
        </div>
        <form id="gsBillLookupForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Consumer / Meter Number</label>
            <div class="flex gap-2">
              <input name="consumerNo" type="text" class="gs-input" value="UPCL-101" placeholder="Try UPCL-101, UPCL-102, UPCL-103">
              <button type="submit" class="gs-btn-primary shrink-0">Fetch Bill</button>
            </div>
          </div>
        </form>
        <div id="gsBillDetails" class="mt-3"></div>
      `
    );

    const fetchBill = async (consumerNo) => {
      const box = body.querySelector("#gsBillDetails");
      try {
        const data = await apiRequest(`/api/bills?consumerNo=${encodeURIComponent(consumerNo.trim())}`);
        if (!data.bills.length) {
          box.innerHTML = `<div class="gs-result-box">No bill found. Try <code>UPCL-101</code>, <code>UPCL-102</code>, or <code>UPCL-103</code>.</div>`;
          return;
        }
        const b = data.bills[0];
        const rebate = Math.round(b.amountDue * 0.01);
        box.innerHTML = `
          <div class="gs-card-item">
            <div class="font-bold text-slate-900">${escapeHtml(b.consumerNo)} — ${escapeHtml(b.holderName)}</div>
            <div class="text-xs text-slate-600 mt-1">${escapeHtml(b.billType)} • ${escapeHtml(b.billingMonth)} (${b.units} units)</div>
            <div class="text-sm font-black text-emerald-800 mt-1">Amount Due: ₹${b.amountDue} ${b.status === "Unpaid" ? `(1% Prompt Rebate: -₹${rebate})` : ""}</div>
            <div class="text-xs mt-1">Status: <strong>${escapeHtml(b.status)}</strong> ${b.receiptId ? `(${escapeHtml(b.receiptId)})` : ""}</div>
            ${
              b.status === "Unpaid"
                ? `<div class="mt-3 flex gap-2">
                    <select id="gsBillMode" class="gs-input"><option>UPI (BHIM / PhonePe / GPay)</option><option>RuPay Debit Card</option><option>Cash at CSC</option></select>
                    <button type="button" id="gsPayNowBtn" class="gs-btn-primary shrink-0">Pay ₹${b.amountDue - rebate}</button>
                  </div>`
                : ""
            }
          </div>
        `;
        box.querySelector("#gsPayNowBtn")?.addEventListener("click", async () => {
          const paymentMode = box.querySelector("#gsBillMode")?.value || "UPI";
          const paid = await apiRequest("/api/bill-pay", {
            method: "POST",
            body: JSON.stringify({ consumerNo: b.consumerNo, paymentMode }),
          });
          box.innerHTML = `<div class="gs-result-box"><strong>Payment Successful!</strong><br>Receipt: <strong>${escapeHtml(paid.receiptId)}</strong><br>Paid: ₹${paid.paidAmount} (Rebate saved: ₹${paid.rebate})</div>`;
          showToast(`Bill paid: ${paid.receiptId}`);
        });
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Start <code>node server.js</code> to fetch and pay bills. (${escapeHtml(err.message)})</div>`;
      }
    };

    body.querySelectorAll("[data-sample-bill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = body.querySelector('input[name="consumerNo"]');
        input.value = btn.dataset.sampleBill;
        fetchBill(btn.dataset.sampleBill);
      });
    });

    body.querySelector("#gsBillLookupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      fetchBill(new FormData(e.target).get("consumerNo") || "");
    });
    fetchBill("UPCL-101");
  }

  function openApplicationModal({ type, itemId, title, summary, documents, officialPortal, portalName }) {
    const docsHtml = documents?.length
      ? `<div class="text-xs text-slate-600 mb-3"><strong>Required Documents:</strong> ${documents.map(escapeHtml).join(", ")}</div>`
      : "";
    const body = openModal(
      `Apply: ${title}`,
      `
        ${officialLinkBanner(officialPortal, portalName)}
        <p class="text-xs text-slate-600 mb-2">${escapeHtml(summary)}</p>
        ${docsHtml}
        <form id="gsApplyForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Full Name (as per Aadhaar)</label>
            <input name="applicantName" type="text" class="gs-input" required placeholder="e.g., Ramesh Kumar">
          </div>
          <div class="gs-field">
            <label class="gs-label">Mobile Number (10 digits)</label>
            <input name="phone" type="tel" class="gs-input" required pattern="[0-9]{10}" placeholder="9876543210">
          </div>
          <div class="gs-field">
            <label class="gs-label">Village / Ward</label>
            <input name="village" type="text" class="gs-input" value="Chandpur Gram Panchayat">
          </div>
          <div class="gs-field">
            <label class="gs-label">Additional Details (Optional)</label>
            <textarea name="notes" rows="2" class="gs-input" placeholder="Any reference details..."></textarea>
          </div>
          <button type="submit" class="gs-btn-primary">Submit Application</button>
        </form>
        <div id="gsApplyResult"></div>
      `
    );

    body.querySelector("#gsApplyForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const resultBox = body.querySelector("#gsApplyResult");
      try {
        const data = await apiRequest("/api/applications", {
          method: "POST",
          body: JSON.stringify({
            type,
            itemId,
            itemTitle: title,
            applicantName: fd.get("applicantName"),
            phone: fd.get("phone"),
            village: fd.get("village"),
            notes: fd.get("notes"),
          }),
        });
        resultBox.innerHTML = `
          <div class="gs-result-box">
            <strong>Application Submitted!</strong><br>
            Reference ID: <strong>${escapeHtml(data.application.refId)}</strong><br>
            Status: ${escapeHtml(data.application.status)}
          </div>
        `;
        showToast(`Application saved: ${data.application.refId}`);
      } catch (err) {
        resultBox.innerHTML = `<div class="gs-result-box">Could not submit (${escapeHtml(err.message)}). Ensure <code>node server.js</code> is running.</div>`;
      }
    });
  }

  function openGrievanceModal() {
    const svc = (state.servicesData.services || []).find((s) => s.id === "gram-jansunwai");
    const body = openModal(
      "Gram Jansunwai (Citizen Grievance Desk)",
      `
        ${officialLinkBanner(svc?.officialPortal || "https://pgportal.gov.in/", svc?.portalName || "CPGRAMS / Jansunwai Portal")}
        <form id="gsGrievanceForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Citizen Name</label>
            <input name="citizenName" type="text" class="gs-input" required placeholder="Your full name">
          </div>
          <div class="gs-field">
            <label class="gs-label">Mobile Number</label>
            <input name="phone" type="tel" class="gs-input" required pattern="[0-9]{10}" placeholder="10-digit mobile">
          </div>
          <div class="gs-field">
            <label class="gs-label">Ward / Location</label>
            <input name="ward" type="text" class="gs-input" value="Ward 1, Chandpur">
          </div>
          <div class="gs-field">
            <label class="gs-label">Complaint Category</label>
            <select name="category" class="gs-input">
              <option>Broken Handpump / Water Supply</option>
              <option>Power Outage / Transformer</option>
              <option>Drainage &amp; Village Sanitation</option>
              <option>PDS Ration Distribution Issue</option>
              <option>Road / Street Light Repair</option>
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-label">Issue Description</label>
            <textarea name="description" rows="3" class="gs-input" required placeholder="Describe the problem and exact landmark..."></textarea>
          </div>
          <button type="submit" class="gs-btn-primary">Register Grievance</button>
        </form>
        <div id="gsGrievanceResult"></div>
      `
    );

    body.querySelector("#gsGrievanceForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const box = body.querySelector("#gsGrievanceResult");
      try {
        const data = await apiRequest("/api/grievances", {
          method: "POST",
          body: JSON.stringify(Object.fromEntries(fd.entries())),
        });
        box.innerHTML = `<div class="gs-result-box"><strong>Grievance Registered!</strong><br>Tracking ID: <strong>${escapeHtml(data.grievance.refId)}</strong><br>SLA: ${escapeHtml(data.grievance.sla)}</div>`;
        showToast(`Grievance ID: ${data.grievance.refId}`);
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Error: ${escapeHtml(err.message)}</div>`;
      }
    });
  }

  function openDoctorModal() {
    const svc = (state.servicesData.services || []).find((s) => s.id === "esanjeevani-clinic");
    const doctors = state.servicesData.doctors || [];
    const doctorsHtml = doctors.length
      ? `<div class="mb-3"><div class="text-xs font-bold text-slate-900 mb-1">On-Duty Government Doctors Today</div>${doctors
          .map((d) => `<div class="text-[11px] text-slate-600">• <strong>${escapeHtml(d.name)}</strong> — ${escapeHtml(d.specialty)} (${escapeHtml(d.schedule)})</div>`)
          .join("")}</div>`
      : "";
    const body = openModal(
      "e-Sanjeevani Telemedicine Booking",
      `
        ${officialLinkBanner(svc?.officialPortal || "https://esanjeevani.mohfw.gov.in/", svc?.portalName || "e-Sanjeevani National Telemedicine")}
        ${doctorsHtml}
        <form id="gsDoctorForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Patient Name</label>
            <input name="patientName" type="text" class="gs-input" required placeholder="Patient full name">
          </div>
          <div class="gs-field">
            <label class="gs-label">Age</label>
            <input name="age" type="number" class="gs-input" min="1" max="115" value="40">
          </div>
          <div class="gs-field">
            <label class="gs-label">Mobile Number</label>
            <input name="phone" type="tel" class="gs-input" required pattern="[0-9]{10}" placeholder="10-digit mobile">
          </div>
          <div class="gs-field">
            <label class="gs-label">Specialty</label>
            <select name="specialty" class="gs-input">
              <option>General Physician (MBBS)</option>
              <option>Maternal &amp; Child Care</option>
              <option>Skin &amp; Rural Dermatology</option>
              <option>Diabetes &amp; Blood Pressure</option>
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-label">Preferred Time Slot</label>
            <select name="preferredSlot" class="gs-input">
              <option>09:30 AM - 10:30 AM</option>
              <option>11:00 AM - 12:00 PM</option>
              <option>02:00 PM - 03:00 PM</option>
              <option>03:00 PM - 04:00 PM</option>
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-label">Symptoms</label>
            <textarea name="symptoms" rows="2" class="gs-input" placeholder="Fever, cough, BP check..."></textarea>
          </div>
          <button type="submit" class="gs-btn-primary">Confirm Free Doctor Call</button>
        </form>
        <div id="gsDoctorResult"></div>
      `
    );

    body.querySelector("#gsDoctorForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const box = body.querySelector("#gsDoctorResult");
      try {
        const data = await apiRequest("/api/appointments", {
          method: "POST",
          body: JSON.stringify(Object.fromEntries(fd.entries())),
        });
        box.innerHTML = `<div class="gs-result-box"><strong>Appointment Confirmed!</strong><br>Ref: <strong>${escapeHtml(data.appointment.refId)}</strong><br>Slot: ${escapeHtml(data.appointment.preferredSlot)} (${escapeHtml(data.appointment.specialty)})</div>`;
        showToast(`Doctor call booked: ${data.appointment.refId}`);
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Error: ${escapeHtml(err.message)}</div>`;
      }
    });
  }

  function openBhulekhModal() {
    const svc = (state.servicesData.services || []).find((s) => s.id === "bhulekh-records");
    const body = openModal(
      "Digital Land Records (Bhulekh / Khasra-Khatauni)",
      `
        ${officialLinkBanner(svc?.officialPortal || "https://upbhulekh.gov.in/", svc?.portalName || "Bhulekh Official Land Portal")}
        <div class="flex flex-wrap gap-1.5 mb-2 text-[11px]">
          <span class="text-slate-500 font-semibold">Sample Khasra:</span>
          <button type="button" class="gs-btn-secondary" data-sample-khasra="248/2">248/2</button>
          <button type="button" class="gs-btn-secondary" data-sample-khasra="315/1">315/1</button>
          <button type="button" class="gs-btn-secondary" data-sample-khasra="112">112</button>
          <button type="button" class="gs-btn-secondary" data-sample-khasra="409/3">409/3</button>
        </div>
        <form id="gsBhulekhForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Search by Khasra / Khata Number or Farmer Name</label>
            <input name="khasra" type="text" class="gs-input" placeholder="Try 248/2, 315/1, 112, 409/3" value="248/2">
          </div>
          <button type="submit" class="gs-btn-primary">Fetch Land Record</button>
        </form>
        <div id="gsBhulekhResults"></div>
      `
    );

    const searchLand = async (term) => {
      const box = body.querySelector("#gsBhulekhResults");
      try {
        const q = /^\d/.test(term.trim()) ? `khasra=${encodeURIComponent(term.trim())}` : `owner=${encodeURIComponent(term.trim())}`;
        const data = await apiRequest(`/api/services?${q}`);
        if (!data.bhulekhRecords.length) {
          box.innerHTML = `<div class="gs-result-box">No Bhulekh record found. Sample Khasra numbers: <code>248/2</code>, <code>315/1</code>, <code>112</code>, <code>409/3</code>.</div>`;
          return;
        }
        box.innerHTML = data.bhulekhRecords
          .map(
            (r) => `
            <div class="gs-result-box">
              <div class="font-bold text-slate-900">Khata ${escapeHtml(r.khataNo)} | Khasra ${escapeHtml(r.khasraNo)} (${escapeHtml(r.village)})</div>
              <div class="text-xs mt-1"><strong>Owner:</strong> ${escapeHtml(r.ownerName)}</div>
              <div class="text-xs"><strong>Area:</strong> ${escapeHtml(r.areaHectares)} Hectares • ${escapeHtml(r.landType)}</div>
              <div class="text-xs"><strong>Current Crop:</strong> ${escapeHtml(r.cropSeason)}</div>
              <div class="text-xs"><strong>Status:</strong> ${escapeHtml(r.encumbrance)}</div>
            </div>`
          )
          .join("");
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Backend offline (${escapeHtml(err.message)}).</div>`;
      }
    };

    body.querySelectorAll("[data-sample-khasra]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = body.querySelector('input[name="khasra"]');
        input.value = btn.dataset.sampleKhasra;
        searchLand(btn.dataset.sampleKhasra);
      });
    });

    body.querySelector("#gsBhulekhForm").addEventListener("submit", (e) => {
      e.preventDefault();
      searchLand(new FormData(e.target).get("khasra") || "");
    });
    searchLand("248/2");
  }

  function openKiosksModal() {
    const svc = (state.servicesData.services || []).find((s) => s.id === "csc-kiosk-finder");
    const kiosks = state.servicesData.kiosks || [];
    const listHtml = kiosks.length
      ? kiosks
          .map(
            (k) => `
          <div class="gs-card-item">
            <div class="font-bold text-slate-900">${escapeHtml(k.name)} <span class="text-xs text-emerald-700">(${escapeHtml(k.distance)})</span></div>
            <div class="text-xs text-slate-600 mt-0.5">VLE: <strong>${escapeHtml(k.vle)}</strong> • ${escapeHtml(k.timings)}</div>
            <div class="text-xs text-slate-600">${escapeHtml(k.address)}</div>
            <div class="text-xs text-slate-500 mt-1">Services: ${escapeHtml((k.services || []).join(", "))}</div>
            <div class="text-xs font-semibold text-emerald-800 mt-1">Phone: ${escapeHtml(k.phone)}</div>
          </div>`
          )
          .join("")
      : `<p>Loading CSC Kiosk directory...</p>`;
    openModal(
      "Nearest Village CSC Kiosks",
      `${officialLinkBanner(svc?.officialPortal || "https://csc.gov.in/", svc?.portalName || "CSC e-Governance Official Portal")}${listHtml}`
    );
  }

  function openShgOrderModal(productId, inlineContainer) {
    const products = state.employment.shgProducts || [];
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const body = openModal(
      `Order from ${product.shgGroup}`,
      `
        <div class="gs-card-item">
          <div class="font-bold text-slate-900">${escapeHtml(product.name)}</div>
          <div class="text-xs text-emerald-800 font-bold">₹${product.price} per ${escapeHtml(product.unit)} • Available: ${product.stock}</div>
        </div>
        <form id="gsShgOrderForm" class="gs-form">
          <div class="gs-field"><label class="gs-label">Buyer Name</label><input name="buyerName" type="text" class="gs-input" required placeholder="Your Name"></div>
          <div class="gs-field"><label class="gs-label">Mobile Number</label><input name="phone" type="tel" class="gs-input" required pattern="[0-9]{10}" placeholder="10-digit Mobile"></div>
          <div class="gs-field"><label class="gs-label">Quantity</label><input name="quantity" type="number" class="gs-input" min="1" max="${product.stock}" value="1"></div>
          <button type="submit" class="gs-btn-primary">Confirm SHG Order</button>
        </form>
        <div id="gsShgOrderResult"></div>
      `
    );

    body.querySelector("#gsShgOrderForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const box = body.querySelector("#gsShgOrderResult");
      try {
        const data = await apiRequest("/api/shg-orders", {
          method: "POST",
          body: JSON.stringify({
            productId: product.id,
            buyerName: fd.get("buyerName"),
            phone: fd.get("phone"),
            quantity: Number(fd.get("quantity")),
          }),
        });
        product.stock = data.remainingStock;
        const inlineStock = inlineContainer?.querySelector(`[data-inline-stock="${product.id}"]`);
        if (inlineStock) inlineStock.textContent = String(data.remainingStock);
        box.innerHTML = `<div class="gs-result-box"><strong>Order Confirmed!</strong> Ref: <strong>${escapeHtml(data.order.refId)}</strong> • Total: ₹${data.order.totalAmount}</div>`;
        showToast(`SHG order placed: ${data.order.refId}`);
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Order error: ${escapeHtml(err.message)}</div>`;
      }
    });
  }

  function openQuizModal(preferredCourseId) {
    const courses = state.courses || [];
    if (!courses.length) {
      openModal("Gramin Kaushal Quiz & Certificate", `<p>Start <code>node server.js</code> to take interactive quizzes and generate digital certificates.</p>`);
      return;
    }

    const activeCourse = courses.find((c) => c.id === preferredCourseId) || courses[0];
    const body = openModal(
      "Gramin Kaushal Quiz & Digital Certificate",
      `
        <form id="gsQuizForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Select Course</label>
            <select name="courseId" id="gsQuizCourseSelect" class="gs-input">
              ${courses.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === activeCourse.id ? "selected" : ""}>${escapeHtml(c.title)}</option>`).join("")}
            </select>
          </div>
          <div class="gs-field">
            <label class="gs-label">Learner Full Name (for Certificate)</label>
            <input name="learnerName" type="text" class="gs-input" required placeholder="e.g., Anjali Sharma">
          </div>
          <div id="gsQuizQuestions" class="space-y-3"></div>
          <button type="submit" class="gs-btn-primary">Submit Quiz &amp; Generate Certificate</button>
        </form>
        <div id="gsQuizResult"></div>
      `
    );

    const renderQuestions = (course) => {
      const qBox = body.querySelector("#gsQuizQuestions");
      qBox.innerHTML = (course.quiz || [])
        .map(
          (item, idx) => `
          <div class="gs-card-item">
            <div class="font-bold text-xs text-slate-900 mb-2">Q${idx + 1}. ${escapeHtml(item.q)}</div>
            ${item.options
              .map(
                (opt, optIdx) => `
                <label class="flex items-center gap-2 text-xs text-slate-700 py-0.5 cursor-pointer">
                  <input type="radio" name="q_${idx}" value="${optIdx}" ${optIdx === 0 ? "checked" : ""}>
                  <span>${escapeHtml(opt)}</span>
                </label>`
              )
              .join("")}
          </div>`
        )
        .join("");
    };

    renderQuestions(activeCourse);
    body.querySelector("#gsQuizCourseSelect").addEventListener("change", (e) => {
      const chosen = courses.find((c) => c.id === e.target.value);
      if (chosen) renderQuestions(chosen);
    });

    body.querySelector("#gsQuizForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const courseId = fd.get("courseId");
      const chosen = courses.find((c) => c.id === courseId);
      const answers = (chosen?.quiz || []).map((_, idx) => Number(fd.get(`q_${idx}`)));
      const box = body.querySelector("#gsQuizResult");
      try {
        const res = await apiRequest("/api/quiz/submit", {
          method: "POST",
          body: JSON.stringify({ courseId, learnerName: fd.get("learnerName"), answers }),
        });
        if (res.passed && res.certificate) {
          box.innerHTML = `
            <div class="gs-result-box">
              <strong>Congratulations! Score: ${res.correct}/${res.total}</strong><br>
              Certificate ID: <strong>${escapeHtml(res.certificate.certId)}</strong><br>
              Issued to: ${escapeHtml(res.certificate.learnerName)} for <em>${escapeHtml(res.certificate.courseTitle)}</em>
            </div>
          `;
          showToast(`Certificate issued: ${res.certificate.certId}`);
        } else {
          box.innerHTML = `<div class="gs-result-box">Score: ${res.correct}/${res.total}. Review the lesson outcomes and try again for 100% to unlock your certificate!</div>`;
        }
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Error: ${escapeHtml(err.message)}</div>`;
      }
    });
  }

  function openAssistantModal(options = {}) {
    const { autoListen = false, initialNotice = "" } = options;
    const defaultVoiceLang = VOICE_LANG_MAP[state.currentLang] || "en-IN";
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!state.chatHistory.length) {
      state.chatHistory.push({
        role: "bot",
        text: "Namaste! I am Village Friend AI, your Live Voice & Chat Assistant. Ask me about schemes, CSC services, Mandi rates, MGNREGA, or village jobs — by typing or tapping the Mic.",
        matches: [],
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }

    const body = openModal(
      "Village Friend AI — Live Voice & Chat Assistant",
      `
        <div class="gs-chat-toolbar">
          <div class="flex items-center gap-2 flex-wrap">
            <select id="gsVoiceLang" class="text-xs font-bold px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700" title="Voice Language">
              <option value="en-IN" ${defaultVoiceLang === "en-IN" ? "selected" : ""}>English (India)</option>
              <option value="hi-IN" ${defaultVoiceLang === "hi-IN" ? "selected" : ""}>हिन्दी (Hindi)</option>
              <option value="te-IN" ${defaultVoiceLang === "te-IN" ? "selected" : ""}>తెలుగు (Telugu)</option>
              <option value="ta-IN" ${defaultVoiceLang === "ta-IN" ? "selected" : ""}>தமிழ் (Tamil)</option>
              <option value="mr-IN" ${defaultVoiceLang === "mr-IN" ? "selected" : ""}>मराठी (Marathi)</option>
              <option value="bn-IN" ${defaultVoiceLang === "bn-IN" ? "selected" : ""}>বাংলা (Bengali)</option>
            </select>
            <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input id="gsAutoSpeak" type="checkbox" checked class="accent-rose-700">
              <span>Auto-Speak</span>
            </label>
            <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer" title="Automatically listen again after reply is spoken">
              <input id="gsLiveCallMode" type="checkbox" class="accent-rose-700">
              <span>Live Voice Loop</span>
            </label>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" id="gsStopSpeakBtn" class="gs-btn-secondary text-[11px] px-2.5 py-1 hidden">Stop Audio</button>
            <button type="button" id="gsClearChatBtn" class="gs-btn-secondary text-[11px] px-2.5 py-1">Clear</button>
          </div>
        </div>
        <div id="gsVoiceStatus" class="text-[11px] font-semibold text-slate-500 mb-2 min-h-[16px]"></div>
        <div id="gsChatThread" class="gs-chat-thread"></div>
        <div class="gs-chat-chips">
          <button type="button" class="gs-chat-chip" data-prompt="PM-Kisan details">PM-Kisan</button>
          <button type="button" class="gs-chat-chip" data-prompt="Wheat mandi rate">Wheat Mandi Rate</button>
          <button type="button" class="gs-chat-chip" data-prompt="Income Certificate">Income Certificate</button>
          <button type="button" class="gs-chat-chip" data-prompt="Solar jobs">Solar Jobs</button>
          <button type="button" class="gs-chat-chip" data-prompt="MGNREGA wage">MGNREGA</button>
        </div>
        <form id="gsAiForm" class="mt-3 flex items-center gap-2">
          <button type="button" id="gsChatMicBtn" class="gs-mic-btn" title="Start / Stop Live Voice Input" aria-label="Voice input">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" x2="12" y1="19" y2="22"></line></svg>
          </button>
          <input id="gsChatInput" name="question" type="text" class="gs-input flex-1" required placeholder="Type or tap Mic to speak...">
          <button type="submit" class="gs-btn-primary shrink-0">Send</button>
        </form>
      `
    );

    const threadEl = body.querySelector("#gsChatThread");
    const statusEl = body.querySelector("#gsVoiceStatus");
    const formEl = body.querySelector("#gsAiForm");
    const inputEl = body.querySelector("#gsChatInput");
    const micBtn = body.querySelector("#gsChatMicBtn");
    const langSelect = body.querySelector("#gsVoiceLang");
    const autoSpeakEl = body.querySelector("#gsAutoSpeak");
    const liveLoopEl = body.querySelector("#gsLiveCallMode");
    const stopSpeakBtn = body.querySelector("#gsStopSpeakBtn");
    const clearBtn = body.querySelector("#gsClearChatBtn");

    let activeRecognition = null;
    let isListening = false;
    let manualStop = false;
    let speakSafetyTimer = null;
    let liveLoopTimer = null;
    let lastSentKey = "";
    let lastSentAt = 0;

    const stopSpeaking = () => {
      clearTimeout(speakSafetyTimer);
      clearTimeout(liveLoopTimer);
      speakSafetyTimer = null;
      liveLoopTimer = null;
      stopClearSpeech();
      stopSpeakBtn.classList.add("hidden");
    };

    const speakText = (text) => {
      if (!("speechSynthesis" in window) || !text) return;
      clearTimeout(speakSafetyTimer);
      clearTimeout(liveLoopTimer);
      speakSafetyTimer = null;
      liveLoopTimer = null;
      const targetLang = langSelect.value || "en-IN";

      const finishSpeak = () => {
        clearTimeout(speakSafetyTimer);
        speakSafetyTimer = null;
        stopSpeakBtn.classList.add("hidden");
        if (statusEl.textContent === "Speaking reply...") {
          statusEl.textContent = "";
        }
      };

      const started = speakClearText(text, {
        lang: targetLang,
        onStart: () => {
          stopSpeakBtn.classList.remove("hidden");
          statusEl.textContent = "Speaking reply...";
        },
        onEnd: () => {
          finishSpeak();
          if (liveLoopEl.checked && !modalBackdrop.classList.contains("hidden")) {
            liveLoopTimer = setTimeout(() => {
              if (liveLoopEl.checked && !modalBackdrop.classList.contains("hidden") && !isListening) {
                startListening();
              }
            }, 450);
          }
        },
        onError: () => {
          finishSpeak();
        },
      });

      if (started) {
        speakSafetyTimer = setTimeout(finishSpeak, Math.min(35000, Math.max(6000, text.length * 130)));
      }
    };

    const renderThread = () => {
      threadEl.innerHTML = state.chatHistory
        .map((msg, idx) => {
          if (msg.role === "user") {
            return `
              <div class="gs-chat-msg gs-chat-user">
                <div>${escapeHtml(msg.text)}</div>
                <div class="text-[10px] opacity-75 mt-1 text-right">${escapeHtml(msg.time || "")}</div>
              </div>
            `;
          }
          const primaryLink = msg.matches?.[0]?.officialPortal;
          const extraHtml = (msg.matches || [])
            .slice(1)
            .map((m) => `<li class="text-[11px] mt-1 text-slate-600"><strong>[${escapeHtml(m.type)}] ${escapeHtml(m.title)}:</strong> ${escapeHtml(m.detail)}</li>`)
            .join("");
          return `
            <div class="gs-chat-msg gs-chat-bot">
              <div class="font-semibold text-slate-900">${escapeHtml(msg.text)}</div>
              ${extraHtml ? `<ul class="mt-2 pt-1.5 border-t border-slate-100">${extraHtml}</ul>` : ""}
              <div class="flex items-center justify-between gap-2 mt-1.5 flex-wrap">
                <span class="text-[10px] text-slate-400">${escapeHtml(msg.time || "")}</span>
                <div class="flex items-center gap-2.5">
                  ${primaryLink ? `<a href="${escapeHtml(primaryLink)}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold text-emerald-700 hover:underline">Open Portal ↗</a>` : ""}
                  <button type="button" class="text-[11px] font-bold text-rose-700 hover:underline" data-speak-idx="${idx}">Speak</button>
                </div>
              </div>
            </div>
          `;
        })
        .join("");

      threadEl.querySelectorAll("[data-speak-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.chatHistory[Number(btn.dataset.speakIdx)];
          if (item) speakText(item.text);
        });
      });

      threadEl.scrollTop = threadEl.scrollHeight;
    };

    const sendQuestion = async (rawQuestion, fromVoice = false) => {
      const question = String(rawQuestion || "").trim();
      if (!question) return;
      const now = Date.now();
      const dedupKey = question.toLowerCase();
      if (dedupKey === lastSentKey && now - lastSentAt < 1500) return;
      lastSentKey = dedupKey;
      lastSentAt = now;
      const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      state.chatHistory.push({ role: "user", text: question, time: timeNow });
      renderThread();
      inputEl.value = "";
      statusEl.textContent = "Thinking...";

      try {
        const lowerQ = question.toLowerCase();
        if (
          state.locationInfo &&
          (lowerQ.includes("weather") || lowerQ.includes("mausam") || lowerQ.includes("temperature") || lowerQ.includes("rain") || lowerQ.includes("forecast"))
        ) {
          const loc = state.locationInfo;
          const place = [loc.locality, loc.district || loc.state].filter(Boolean).join(", ") || "Your Location";
          const tempText = loc.tempC !== undefined ? `${Math.round(loc.tempC)}°C` : "28°C";
          const condText = loc.condition || "Clear Sky";
          const replyText = `Weather (${place}): ${tempText}, ${condText}. ${loc.advisory || ""}`.trim();
          state.chatHistory.push({
            role: "bot",
            text: replyText,
            matches: [],
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          });
          renderThread();
          statusEl.textContent = "";
          if (autoSpeakEl.checked || fromVoice) speakText(replyText);
          return;
        }

        const data = await apiRequest("/api/assistant", {
          method: "POST",
          body: JSON.stringify({ question }),
        });
        const replyText = data.reply || "Here is what I found on the Digital Village portal.";
        state.chatHistory.push({
          role: "bot",
          text: replyText,
          matches: data.matches || [],
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        });
        renderThread();
        statusEl.textContent = "";
        if (autoSpeakEl.checked || fromVoice) {
          speakText(replyText);
        }
      } catch (err) {
        const errMsg = `Could not fetch live answer (${err.message}).`;
        state.chatHistory.push({
          role: "bot",
          text: errMsg,
          matches: [],
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        });
        renderThread();
        statusEl.textContent = "";
      }
    };

    const stopListening = (userRequested = false) => {
      manualStop = userRequested;
      if (activeRecognition) {
        try {
          activeRecognition.stop();
        } catch {
          // ignore already stopped
        }
        activeRecognition = null;
      }
      isListening = false;
      micBtn.classList.remove("listening");
    };

    const startListening = () => {
      if (!SpeechRec) {
        statusEl.textContent = "Voice mic requires Chrome or Edge browser. Type your question or tap a topic above.";
        showToast("Voice mic requires Chrome or Edge browser.");
        return;
      }
      if (!window.isSecureContext) {
        statusEl.textContent = "Microphone requires http://localhost:3000 or HTTPS (blocked on file://). Type your question below.";
        showToast("Open via http://localhost:3000 for microphone access.");
        return;
      }
      if (isListening) {
        stopListening(true);
        statusEl.textContent = "";
        return;
      }
      if (activeVoiceSearchRec) {
        try {
          activeVoiceSearchRec.abort();
        } catch {
          // ignore
        }
        activeVoiceSearchRec = null;
      }
      stopSpeaking();
      manualStop = false;
      const rec = new SpeechRec();
      activeRecognition = rec;
      rec.lang = langSelect.value || "en-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let gotFinalResult = false;
      let latestTranscript = "";

      rec.onstart = () => {
        isListening = true;
        micBtn.classList.add("listening");
        statusEl.textContent = "Listening... Speak your question clearly";
      };

      rec.onresult = (event) => {
        if (gotFinalResult) return;
        let transcript = "";
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i]?.[0]?.transcript || "";
          if (piece) transcript = transcript ? `${transcript} ${piece}` : piece;
          if (event.results[i].isFinal) isFinal = true;
        }
        latestTranscript = transcript.replace(/\s+/g, " ").trim();
        inputEl.value = latestTranscript;
        if (isFinal && latestTranscript) {
          gotFinalResult = true;
          stopListening(true);
          sendQuestion(latestTranscript, true);
        }
      };

      rec.onerror = (event) => {
        stopListening(true);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          statusEl.textContent = "Microphone blocked. Allow mic permission in browser settings (or run on http://localhost:3000).";
        } else if (event.error === "audio-capture") {
          statusEl.textContent = "No microphone detected. Check your mic or type your question below.";
        } else if (event.error === "no-speech") {
          statusEl.textContent = "Didn't hear speech. Tap the Mic button and speak closer.";
        } else if (event.error === "network") {
          statusEl.textContent = "Voice recognition requires internet/Chrome speech service. You can still type below.";
        } else if (event.error === "aborted") {
          statusEl.textContent = "";
        } else {
          statusEl.textContent = "Could not hear clearly. Tap Mic to try again or type below.";
        }
      };

      rec.onend = () => {
        if (activeRecognition === rec) activeRecognition = null;
        isListening = false;
        micBtn.classList.remove("listening");
        if (!gotFinalResult && !manualStop && latestTranscript) {
          gotFinalResult = true;
          sendQuestion(latestTranscript, true);
          return;
        }
        if (statusEl.textContent.startsWith("Listening")) {
          statusEl.textContent = "";
        }
      };

      try {
        rec.start();
      } catch {
        stopListening(true);
        statusEl.textContent = "Could not start microphone. Try again or type your question below.";
      }
    };

    onModalClose = () => {
      stopListening(true);
      stopSpeaking();
    };

    renderThread();

    if (initialNotice) {
      statusEl.textContent = initialNotice;
    } else if (autoListen) {
      startListening();
    }

    micBtn.addEventListener("click", startListening);
    stopSpeakBtn.addEventListener("click", () => {
      liveLoopEl.checked = false;
      stopSpeaking();
      statusEl.textContent = "";
    });

    clearBtn.addEventListener("click", () => {
      stopSpeaking();
      state.chatHistory = [{
        role: "bot",
        text: "Chat cleared. Ask me anything about schemes, CSC services, Mandi rates, or jobs!",
        matches: [],
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }];
      renderThread();
    });

    body.querySelectorAll("[data-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => sendQuestion(chip.dataset.prompt, false));
    });

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      sendQuestion(inputEl.value, false);
    });
  }

  // --- Wire Header, Section & Emergency Buttons ---
  const EMERGENCY_HTML = `
    <p class="mb-3">Immediate toll-free rural helplines available 24/7:</p>
    <ul class="space-y-2 text-sm font-semibold">
      <li>Ambulance Medical Emergency: <a href="tel:108" class="text-emerald-700 underline">108</a></li>
      <li>Police &amp; Women Safety SOS: <a href="tel:112" class="text-emerald-700 underline">112</a></li>
      <li>Kisan Call Center (Agri Advice): <a href="tel:1551" class="text-emerald-700 underline">1551</a></li>
      <li>Cyber &amp; UPI Fraud Helpline: <a href="tel:1930" class="text-emerald-700 underline">1930</a></li>
      <li>Women Helpline: <a href="tel:1091" class="text-emerald-700 underline">1091</a></li>
      <li>Fire Brigade: <a href="tel:101" class="text-emerald-700 underline">101</a></li>
      <li>Child Helpline: <a href="tel:1098" class="text-emerald-700 underline">1098</a></li>
      <li>Electricity Fault: <a href="tel:1912" class="text-emerald-700 underline">1912</a></li>
    </ul>
  `;

  document.querySelectorAll("button").forEach((btn) => {
    const label = btn.textContent.trim();
    const titleAttr = btn.getAttribute("title") || "";

    if (label.includes("Emergency SOS") || label.includes("SOS Helplines") || (label === "View All" && btn.closest(".bg-gradient-to-br"))) {
      btn.addEventListener("click", () => openModal("24/7 Rural Emergency Helplines", EMERGENCY_HTML));
    } else if (titleAttr === "Voice Assistant") {
      btn.addEventListener("click", () => openAssistantModal({ autoListen: true }));
    } else if (titleAttr.includes("voice") || titleAttr.includes("Voice")) {
      btn.addEventListener("click", startVoiceSearch);
    } else if (label.includes("Village Friend AI")) {
      const isFloatingMic = Boolean(btn.closest('aside[aria-label="Quick Actions"]'));
      btn.addEventListener("click", () => openAssistantModal({ autoListen: isFloatingMic }));
    } else if (label === "Track Status") {
      btn.addEventListener("click", openTrackStatusModal);
    } else if (label.includes("File Citizen Grievance")) {
      btn.addEventListener("click", openGrievanceModal);
    } else if (label.includes("Book Free Doctor Call")) {
      btn.addEventListener("click", openDoctorModal);
    } else if (label.includes("Check My Eligibility")) {
      btn.addEventListener("click", openEligibilityChecker);
    } else if (label.includes("Take Quiz & Get Certificate")) {
      btn.addEventListener("click", () => openQuizModal());
    }
  });

  // --- Wire Card Clicks to Directly Open Official Service/Scheme/Course/Job Links ---
  schemeCards.forEach((card) => {
    card.addEventListener("click", () => {
      const title = card.querySelector("h3")?.textContent.trim() || "Scheme";
      const match = state.schemes.find((s) => s.title === title);
      const url = card.dataset.officialUrl || match?.officialPortal;
      if (url) return openDirectPortal(url, title);
      openLocalToolForCard("scheme", card);
    });
  });

  serviceCards.forEach((card) => {
    card.addEventListener("click", () => {
      const title = card.querySelector("h3")?.textContent.trim() || "Service";
      const match = (state.servicesData.services || []).find((s) => s.title === title);
      const url = card.dataset.officialUrl || match?.officialPortal;
      if (url) return openDirectPortal(url, match?.portalName || title);
      openLocalToolForCard("service", card);
    });
  });

  eduCards.forEach((card) => {
    card.addEventListener("click", () => {
      const title = card.querySelector("h3")?.textContent.trim() || "Course";
      const match = state.courses.find((c) => c.title === title);
      const url = card.dataset.officialUrl || match?.officialPortal;
      if (state.backendOnline && match) {
        apiRequest(`/api/courses/${encodeURIComponent(match.id)}/enroll`, { method: "POST" })
          .then((updated) => {
            match.enrolledCount = updated.course.enrolledCount;
            syncCourseCountsFromBackend();
          })
          .catch(() => {});
      }
      if (url) return openDirectPortal(url, match?.portalName || title);
      openLocalToolForCard("course", card);
    });
  });

  jobCards.forEach((card) => {
    card.addEventListener("click", () => {
      const title = card.querySelector("h3")?.textContent.trim() || "Rural Job";
      const match = (state.employment.jobs || []).find((j) => j.title === title);
      const url = card.dataset.officialUrl || match?.officialPortal;
      if (url) return openDirectPortal(url, match?.portalName || title);
      openLocalToolForCard("job", card);
    });
  });

  // --- Wire Footer Links to Specific Schemes, Services, Courses, Jobs & Trackers ---
  const FOOTER_LINK_MAP = {
    "PM-Kisan Samman Nidhi": () => schemeCards[0]?.click(),
    "Ayushman Bharat PM-JAY": () => schemeCards[1]?.click(),
    "PMAY Gramin Housing": () => schemeCards[2]?.click(),
    "PM Vishwakarma Scheme": () => schemeCards[3]?.click(),
    "PM Surya Ghar Solar": () => schemeCards[4]?.click(),
    "Sukanya Samriddhi": () => schemeCards[6]?.click(),
    "Income Certificate": () => serviceCards[0]?.click(),
    "Caste Certificate": () => serviceCards[1]?.click(),
    "Bhulekh Land Records": () => serviceCards[3]?.click(),
    "e-Sanjeevani Doctor Call": () => serviceCards[4]?.click(),
    "Rural Electricity Bills": () => serviceCards[5]?.click(),
    "Gram Jansunwai Grievances": () => serviceCards[7]?.click(),
    "Safe UPI Payments Course": () => eduCards[0]?.click(),
    "Drip Irrigation Techniques": () => eduCards[1]?.click(),
    "Solar Panel Technician": () => eduCards[2]?.click(),
    "Rural Tractor & Farm Jobs": () => jobCards[0]?.click(),
    "MGNREGA 100-Day Tracker": () => { scrollToSection("employment"); empModeBtns[1]?.click(); },
    "Women SHG Artisan Haat": () => { scrollToSection("employment"); empModeBtns[2]?.click(); },
  };

  document.querySelectorAll("footer ul a").forEach((anchor) => {
    const label = anchor.textContent.trim();
    const key = Object.keys(FOOTER_LINK_MAP).find((k) => label.includes(k));
    if (key) {
      anchor.addEventListener("click", (e) => {
        e.preventDefault();
        FOOTER_LINK_MAP[key]();
      });
    }
  });

  // Pre-seed immediately from offline-backend.js so card links & modals work at 0ms
  if (window.VillageFriendLocalApi) {
    try {
      const seedData = window.VillageFriendLocalApi.handle("/api/bootstrap", { method: "GET" });
      state.schemes = seedData.schemes || [];
      state.servicesData = seedData.servicesData || state.servicesData;
      state.courses = seedData.courses || [];
      state.employment = seedData.employment || state.employment;
      state.villageBoard = seedData.villageBoard || state.villageBoard;
      state.translations = seedData.translations || {};
      state.bills = seedData.bills || [];
      attachCardPortalLinks();
    } catch {
      // Ignore pre-seed errors
    }
  }

  // --- Live Current Location & Weather Details ---
  const LOCATION_STORAGE_KEY = "village_friend_location_v1";
  const WMO_LABELS = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    80: "Rain Showers",
    95: "Thunderstorm",
  };

  function renderLocationAndWeather(loc) {
    state.locationInfo = loc;
    const labelEl = document.getElementById("gsLocationLabel");
    const weatherEl = document.getElementById("gsWeatherSummary");
    const advTitleEl = document.getElementById("gsAdvisoryTitle");
    const advSourceEl = document.getElementById("gsAdvisorySource");
    const advTextEl = document.getElementById("gsAdvisoryText");
    const forecastGrid = document.getElementById("gsForecastGrid");

    const shortPlace = [loc.locality, loc.district || loc.city, loc.state].filter(Boolean).slice(0, 2).join(", ") || "Your Location";
    if (labelEl) labelEl.textContent = shortPlace;
    if (weatherEl) {
      const tempText = loc.tempC !== undefined ? `${Math.round(loc.tempC)}°C` : "28°C";
      const condText = loc.condition || "Clear Sky";
      const extra = loc.humidity !== undefined ? ` • ${loc.humidity}% RH` : "";
      weatherEl.textContent = `: ${tempText}, ${condText}${extra}`;
    }

    if (advTitleEl) advTitleEl.textContent = `Weather & Crop Advisory (${shortPlace})`;
    if (advSourceEl) {
      const coords = loc.lat && loc.lon ? `Lat ${Number(loc.lat).toFixed(3)}, Lon ${Number(loc.lon).toFixed(3)}` : "Local Weather";
      advSourceEl.textContent = `${loc.source || "Open-Meteo Live"} • ${coords}`;
    }
    if (advTextEl && loc.advisory) advTextEl.textContent = loc.advisory;

    if (forecastGrid && Array.isArray(loc.forecast) && loc.forecast.length) {
      forecastGrid.innerHTML = loc.forecast
        .map(
          (f) => `
          <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span class="text-xs font-bold text-slate-700 block">${escapeHtml(f.day)}</span>
            <span class="text-xs font-black text-slate-900 block my-1">${escapeHtml(f.temp)}</span>
            <span class="text-[10px] text-slate-500 block truncate">${escapeHtml(f.condition)}</span>
          </div>`
        )
        .join("");
    }
  }

  async function fetchWeatherForCoords(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Weather fetch failed");
    const data = await res.json();
    const cur = data.current || {};
    const daily = data.daily || {};
    const code = Number(cur.weather_code ?? 0);
    const condition = WMO_LABELS[code] || "Partly Cloudy";
    const isRainy = code >= 51;
    const advisory = isRainy
      ? `Rain/drizzle expected (${condition}). Pause pesticide spraying and ensure proper field drainage.`
      : `Good field conditions (${condition}, Wind ${Math.round(cur.wind_speed_10m || 8)} km/h, Humidity ${cur.relative_humidity_2m ?? 55}%). Ideal for irrigation, sowing, or crop care.`;

    const forecast = (daily.time || []).slice(0, 4).map((iso, idx) => {
      const d = new Date(iso);
      const dayLabel = idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "long" });
      const maxT = Math.round(daily.temperature_2m_max?.[idx] ?? 28);
      const minT = Math.round(daily.temperature_2m_min?.[idx] ?? 18);
      const fCode = Number(daily.weather_code?.[idx] ?? 0);
      return { day: dayLabel, temp: `${maxT}°C / ${minT}°C`, condition: WMO_LABELS[fCode] || "Clear" };
    });

    return {
      tempC: cur.temperature_2m,
      humidity: cur.relative_humidity_2m,
      windKmh: cur.wind_speed_10m,
      condition,
      advisory,
      forecast,
    };
  }

  async function reverseGeocodeCoords(lat, lon) {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Geocode failed");
    const g = await res.json();
    return {
      locality: g.locality || g.city || "",
      district: g.city || g.localityInfo?.administrative?.[2]?.name || "",
      state: g.principalSubdivision || "",
      country: g.countryName || "India",
      postcode: g.postcode || "",
    };
  }

  function persistLocalLocation(loc) {
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
    } catch {
      // Ignore storage error
    }
  }

  async function savePermanentLocation(loc, syncServer = true) {
    const pinned = {
      ...loc,
      isPermanent: true,
      pinnedAt: loc.pinnedAt || new Date().toISOString(),
    };
    persistLocalLocation(pinned);
    renderLocationAndWeather(pinned);
    if (syncServer) {
      apiRequest("/api/location", {
        method: "POST",
        body: JSON.stringify(pinned),
      }).catch(() => {
        // Offline or static mode; localStorage still keeps permanent location
      });
    }
    return pinned;
  }

  async function refreshWeatherForSavedLocation(loc) {
    if (!loc || !Number.isFinite(Number(loc.lat)) || !Number.isFinite(Number(loc.lon))) return loc;
    try {
      const weather = await fetchWeatherForCoords(Number(loc.lat), Number(loc.lon));
      const refreshed = { ...loc, ...weather };
      persistLocalLocation(refreshed);
      renderLocationAndWeather(refreshed);
      return refreshed;
    } catch {
      return loc;
    }
  }

  async function updateLocationFromCoords(lat, lon, sourceLabel = "GPS + Open-Meteo", persistPermanent = true) {
    const [geo, weather] = await Promise.all([
      reverseGeocodeCoords(lat, lon).catch(() => ({ locality: "Current Location", state: "", country: "India" })),
      fetchWeatherForCoords(lat, lon).catch(() => ({ tempC: 28, condition: "Clear Sky" })),
    ]);
    const loc = { lat, lon, source: sourceLabel, updatedAt: new Date().toISOString(), ...geo, ...weather };
    if (persistPermanent) {
      return savePermanentLocation(loc, true);
    }
    persistLocalLocation(loc);
    renderLocationAndWeather(loc);
    return loc;
  }

  async function detectCurrentLocation(showFeedback = false, persistPermanent = true) {
    if (showFeedback) showToast("Detecting your current location...");
    if ("geolocation" in navigator) {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 7000, maximumAge: 300000 });
        });
        const loc = await updateLocationFromCoords(pos.coords.latitude, pos.coords.longitude, "Live GPS + Open-Meteo", persistPermanent);
        if (showFeedback) showToast(`Permanent location set: ${loc.locality || loc.district || "Detected"}`);
        return loc;
      } catch {
        // Fall through to IP geolocation
      }
    }

    try {
      const ipRes = await fetch("https://get.geojs.io/v1/ip/geo.json");
      if (ipRes.ok) {
        const ip = await ipRes.json();
        if (ip.latitude && ip.longitude) {
          const weather = await fetchWeatherForCoords(ip.latitude, ip.longitude).catch(() => ({ tempC: 28, condition: "Clear Sky" }));
          const loc = {
            lat: Number(ip.latitude),
            lon: Number(ip.longitude),
            locality: ip.city || "",
            district: ip.region || "",
            state: ip.region || "",
            country: ip.country || "India",
            source: "Network IP + Open-Meteo",
            updatedAt: new Date().toISOString(),
            ...weather,
          };
          if (persistPermanent) {
            const saved = await savePermanentLocation(loc, true);
            if (showFeedback) showToast(`Permanent location set: ${saved.locality || saved.state}`);
            return saved;
          }
          persistLocalLocation(loc);
          renderLocationAndWeather(loc);
          if (showFeedback) showToast(`Location detected: ${loc.locality || loc.state}`);
          return loc;
        }
      }
    } catch {
      // Fall back to saved or default
    }
    if (showFeedback) showToast("Could not auto-detect GPS; you can set your location manually.");
    return null;
  }

  function openLocationDetailsModal() {
    const loc = state.locationInfo || {};
    const isPinned = Boolean(loc.isPermanent);
    const body = openModal(
      "My Current Location & Weather Details",
      `
        <div class="gs-card-item space-y-1 text-xs">
          <div class="flex items-center justify-between gap-2 pb-1 mb-1 border-b border-slate-200">
            <span class="font-bold text-slate-900">Saved Status</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isPinned ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : "bg-amber-100 text-amber-800 border border-amber-200"}">${isPinned ? "Permanent Default (Locked)" : "Temporary"}</span>
          </div>
          <div><strong>Place / Village / City:</strong> ${escapeHtml(loc.locality || "Not detected yet")}</div>
          <div><strong>District / Region:</strong> ${escapeHtml(loc.district || "-")}</div>
          <div><strong>State / Country:</strong> ${escapeHtml([loc.state, loc.country].filter(Boolean).join(", ") || "-")}</div>
          ${loc.postcode ? `<div><strong>PIN Code:</strong> ${escapeHtml(loc.postcode)}</div>` : ""}
          ${loc.lat && loc.lon ? `<div><strong>GPS Coordinates:</strong> ${Number(loc.lat).toFixed(4)}, ${Number(loc.lon).toFixed(4)}</div>` : ""}
          <div><strong>Current Weather:</strong> ${loc.tempC !== undefined ? `${Math.round(loc.tempC)}°C, ${escapeHtml(loc.condition || "")}` : "-"} ${loc.humidity !== undefined ? `(Humidity: ${loc.humidity}%, Wind: ${Math.round(loc.windKmh || 0)} km/h)` : ""}</div>
          <div><strong>Source:</strong> ${escapeHtml(loc.source || "Default")}</div>
        </div>
        <div class="flex flex-wrap gap-2 mb-3">
          <button type="button" id="gsRefreshGpsBtn" class="gs-btn-primary">Detect &amp; Lock Current GPS</button>
          ${(loc.locality || loc.state) ? `<button type="button" id="gsPinLocationBtn" class="gs-btn-secondary">${isPinned ? "Re-Save Permanent Default" : "Set Current Location Permanent"}</button>` : ""}
          ${isPinned ? `<button type="button" id="gsClearPermanentBtn" class="gs-btn-secondary">Reset Lock</button>` : ""}
        </div>
        <form id="gsManualLocationForm" class="gs-form">
          <div class="gs-field">
            <label class="gs-label">Or Enter Your Village / Town &amp; District</label>
            <input name="locality" type="text" class="gs-input" required value="${escapeHtml(loc.locality || "")}" placeholder="e.g., Kakinada / Rampur">
          </div>
          <div class="gs-field">
            <label class="gs-label">State</label>
            <input name="state" type="text" class="gs-input" value="${escapeHtml(loc.state || "")}" placeholder="e.g., Andhra Pradesh">
          </div>
          <div class="gs-field">
            <label class="gs-label">PIN Code (Optional)</label>
            <input name="postcode" type="text" class="gs-input" value="${escapeHtml(loc.postcode || "")}" placeholder="e.g., 533001">
          </div>
          <button type="submit" class="gs-btn-secondary">Save Custom Location Permanently</button>
        </form>
      `
    );

    body.querySelector("#gsRefreshGpsBtn").addEventListener("click", async () => {
      const updated = await detectCurrentLocation(true, true);
      if (updated) openLocationDetailsModal();
    });

    body.querySelector("#gsPinLocationBtn")?.addEventListener("click", async () => {
      const saved = await savePermanentLocation(loc, true);
      showToast(`Set permanent location: ${saved.locality || saved.state || "Saved"}`);
      openLocationDetailsModal();
    });

    body.querySelector("#gsClearPermanentBtn")?.addEventListener("click", async () => {
      try {
        localStorage.removeItem(LOCATION_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
      state.locationInfo = null;
      apiRequest("/api/location", {
        method: "POST",
        body: JSON.stringify({ clear: true }),
      }).catch(() => {});
      const fresh = await detectCurrentLocation(true, true);
      if (fresh) openLocationDetailsModal();
    });

    body.querySelector("#gsManualLocationForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const updated = {
        ...loc,
        locality: String(fd.get("locality") || "").trim(),
        district: "",
        state: String(fd.get("state") || "").trim(),
        postcode: String(fd.get("postcode") || "").trim(),
        source: "Permanent Custom Location",
      };
      await savePermanentLocation(updated, true);
      showToast(`Saved permanent location: ${updated.locality}`);
      closeModal();
    });
  }

  document.getElementById("gsLocationBadge")?.addEventListener("click", openLocationDetailsModal);
  document.getElementById("gsDetectLocationBtn")?.addEventListener("click", () => detectCurrentLocation(true, true));

  async function initLocation() {
    let savedLoc = null;
    try {
      const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
      if (raw) savedLoc = JSON.parse(raw);
    } catch {
      savedLoc = null;
    }

    if (savedLoc && (savedLoc.isPermanent || savedLoc.source === "Custom User Location")) {
      const pinned = savedLoc.isPermanent ? savedLoc : { ...savedLoc, isPermanent: true };
      if (!savedLoc.isPermanent) persistLocalLocation(pinned);
      renderLocationAndWeather(pinned);
      await loadBackendData();
      if (!state.villageBoard?.defaultLocation) {
        apiRequest("/api/location", {
          method: "POST",
          body: JSON.stringify(pinned),
        }).catch(() => {});
      }
      refreshWeatherForSavedLocation(pinned);
      return;
    }

    if (savedLoc) {
      renderLocationAndWeather(savedLoc);
    }

    await loadBackendData();

    const serverDefault = state.villageBoard?.defaultLocation;
    if (serverDefault && (serverDefault.locality || serverDefault.state)) {
      const pinned = { ...serverDefault, isPermanent: true };
      persistLocalLocation(pinned);
      renderLocationAndWeather(pinned);
      refreshWeatherForSavedLocation(pinned);
      return;
    }

    if (savedLoc && (savedLoc.locality || savedLoc.state)) {
      const pinned = await savePermanentLocation(savedLoc, true);
      refreshWeatherForSavedLocation(pinned);
      return;
    }

    await detectCurrentLocation(false, true);
  }

  initLocation();
});
