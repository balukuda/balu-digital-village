/**
 * Village Friend Smart Village - Full-Stack Client Interactions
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

  const closeModal = () => modalBackdrop.classList.add("hidden");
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
        if (card.querySelector("[data-official-link]")) return;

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
        link.textContent = "Official ↗";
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

  function syncVillageBoardFromBackend() {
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
          <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-xs">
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
          </div>`
        )
        .join("");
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
          <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">${escapeHtml(p.badge)}</span>
                <span class="text-[11px] text-slate-500">Stock: <strong data-inline-stock="${escapeHtml(p.id)}">${p.stock}</strong></span>
              </div>
              <h3 class="font-bold text-slate-900 text-base">${escapeHtml(p.name)}</h3>
              <div class="text-xs text-slate-500">${escapeHtml(p.shgGroup)} • ${escapeHtml(p.unit)}</div>
            </div>
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span class="text-lg font-black text-emerald-800">₹${p.price}</span>
              <button type="button" class="gs-btn-primary" data-inline-order="${escapeHtml(p.id)}">Buy Direct</button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;

    container.querySelectorAll("[data-inline-order]").forEach((btn) => {
      btn.addEventListener("click", () => openShgOrderModal(btn.dataset.inlineOrder, container));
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

  function startVoiceSearch() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      openAssistantModal();
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = state.currentLang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    showToast("Listening... Speak a scheme, service, or job name");
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (searchInput) {
        searchInput.value = transcript;
        runSearchFilter(transcript);
      }
      showToast(`Searched: "${transcript}"`);
    };
    recognition.onerror = () => openAssistantModal();
    recognition.start();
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
      const spokenText = container?.querySelector("h3, p, span")?.textContent.trim() || "Village Friend Smart Village portal.";
      if (!("speechSynthesis" in window)) {
        showToast("Speech playback is not supported in this browser.");
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = "en-IN";
      window.speechSynthesis.speak(utterance);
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

  function openAssistantModal() {
    const body = openModal(
      "Gramin Sahayak AI",
      `
        <p class="text-xs text-slate-600 mb-3">Ask about any scheme, CSC certificate, Mandi rate, job opening, or village notice.</p>
        <form id="gsAiForm" class="gs-form">
          <div class="flex gap-2">
            <input name="question" type="text" class="gs-input" required placeholder="e.g., wheat mandi rate, PM Kisan, solar job...">
            <button type="submit" class="gs-btn-primary shrink-0">Ask</button>
          </div>
        </form>
        <div id="gsAiResult" class="mt-3"></div>
      `
    );

    body.querySelector("#gsAiForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const question = new FormData(e.target).get("question");
      const box = body.querySelector("#gsAiResult");
      try {
        const data = await apiRequest("/api/assistant", {
          method: "POST",
          body: JSON.stringify({ question }),
        });
        const extra = (data.matches || [])
          .slice(1)
          .map((m) => `<li class="text-xs mt-1"><strong>[${escapeHtml(m.type)}] ${escapeHtml(m.title)}:</strong> ${escapeHtml(m.detail)}</li>`)
          .join("");
        box.innerHTML = `
          <div class="gs-result-box">
            <div class="font-bold text-slate-900">${escapeHtml(data.reply)}</div>
            ${extra ? `<ul class="mt-2 pt-2 border-t border-emerald-200">${extra}</ul>` : ""}
          </div>
        `;
      } catch (err) {
        box.innerHTML = `<div class="gs-result-box">Start <code>node server.js</code> for live Gramin Sahayak AI answers. (${escapeHtml(err.message)})</div>`;
      }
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
    } else if (titleAttr.includes("voice") || titleAttr.includes("Voice")) {
      btn.addEventListener("click", startVoiceSearch);
    } else if (label.includes("Gramin Sahayak AI")) {
      btn.addEventListener("click", openAssistantModal);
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

  loadBackendData();
});
