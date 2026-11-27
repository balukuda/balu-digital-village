/**
 * GramSetu Smart Village - Standalone Client Interactions
 * Handles navigation, font sizing, search, category filters, bookmarks,
 * speech synthesis, and lightweight action dialogs.
 */
document.addEventListener("DOMContentLoaded", () => {
  const appShell = document.querySelector("#root > div");
  const header = document.querySelector("header");
  const nav = header?.querySelector("nav");
  const navButtons = Array.from(nav?.querySelectorAll("button") || []);
  const searchInput = header?.querySelector('input[type="text"]');

  const SECTION_MAP = {
    "Home": "home",
    "Govt Schemes": "schemes",
    "Digital Services": "services",
    "Education & Skills": "education",
    "Jobs & SHG Haat": "employment",
    "Village Board": "notices",
  };

  const ACTIVE_NAV_CLASSES = ["text-emerald-700", "bg-emerald-50", "border", "border-emerald-200/60", "shadow-xs"];
  const INACTIVE_NAV_CLASSES = ["text-slate-600", "hover:text-emerald-600", "hover:bg-slate-50"];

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
    modalBackdrop.querySelector("#gsModalBody").innerHTML = htmlContent;
    modalBackdrop.classList.remove("hidden");
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // --- Navigation & Smooth Scroll ---
  function setActiveNav(targetId) {
    navButtons.forEach((btn) => {
      const btnSection = SECTION_MAP[btn.textContent.trim()];
      const isActive = btnSection === targetId;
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

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = SECTION_MAP[btn.textContent.trim()];
      if (targetId) scrollToSection(targetId);
    });
  });

  // Mobile menu drawer cloned from desktop nav
  const mobileMenuBtn = header?.querySelector("button svg.lucide-menu")?.closest("button");
  if (mobileMenuBtn && nav) {
    const mobileNav = document.createElement("div");
    mobileNav.className = "gs-mobile-nav hidden md:hidden";
    navButtons.forEach((desktopBtn) => {
      const clone = document.createElement("button");
      clone.type = "button";
      clone.className = "text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition";
      clone.textContent = desktopBtn.textContent.trim();
      clone.addEventListener("click", () => {
        const targetId = SECTION_MAP[clone.textContent.trim()];
        if (targetId) scrollToSection(targetId);
        mobileNav.classList.add("hidden");
      });
      mobileNav.appendChild(clone);
    });
    nav.parentElement.appendChild(mobileNav);
    mobileMenuBtn.addEventListener("click", () => mobileNav.classList.toggle("hidden"));
  }

  // Brand logo scrolls home
  const brandLink = header?.querySelector(".cursor-pointer.group");
  brandLink?.addEventListener("click", () => scrollToSection("home"));

  // Hero quick-access cards & primary CTA buttons
  const heroSection = document.getElementById("home");
  heroSection?.querySelectorAll("button, .cursor-pointer.group").forEach((el) => {
    if (el.getAttribute("title") === "Listen") return;
    const text = el.textContent;
    if (text.includes("Check Scheme Eligibility") || text.includes("Govt Schemes")) {
      el.addEventListener("click", () => scrollToSection("schemes"));
    } else if (text.includes("Access CSC Services") || text.includes("Digital Services")) {
      el.addEventListener("click", () => scrollToSection("services"));
    } else if (text.includes("Education & Skills")) {
      el.addEventListener("click", () => scrollToSection("education"));
    } else if (text.includes("Explore Local Jobs") || text.includes("Jobs & SHG Haat")) {
      el.addEventListener("click", () => scrollToSection("employment"));
    }
  });

  // Back to Top button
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
      if (appShell && FONT_SIZES[label]) {
        appShell.style.fontSize = FONT_SIZES[label];
      }
      fontButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("bg-white", active);
        b.classList.toggle("text-emerald-900", active);
        b.classList.toggle("text-emerald-100", !active);
      });
      showToast(`Font size set to ${label}`);
    });
  });

  // --- Language Selector Notification ---
  const langSelect = header?.querySelector("select");
  langSelect?.addEventListener("change", () => {
    const selectedLabel = langSelect.options[langSelect.selectedIndex]?.text || langSelect.value;
    showToast(`Language selected: ${selectedLabel}`);
  });

  // --- Generic Tab Filter Helper ---
  function setupCategoryFilter({ sectionId, activeClasses, inactiveClasses, matchFn, countLabelSelector }) {
    const section = document.getElementById(sectionId);
    if (!section) return;
    const grid = section.querySelector(".grid");
    if (!grid) return;

    const cards = Array.from(grid.children);
    const tabBar = section.querySelector(".overflow-x-auto");
    const tabs = Array.from(tabBar?.querySelectorAll("button") || []);
    const countLabel = countLabelSelector ? section.querySelector(countLabelSelector) : null;

    function updateTabStyles(activeBtn) {
      tabs.forEach((tab) => {
        const isActive = tab === activeBtn;
        activeClasses.forEach((c) => tab.classList.toggle(c, isActive));
        inactiveClasses.forEach((c) => tab.classList.toggle(c, !isActive));
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const filterText = tab.textContent.trim();
        updateTabStyles(tab);
        let visibleCount = 0;
        cards.forEach((card) => {
          const matches = matchFn(card, filterText);
          card.classList.toggle("hidden", !matches);
          if (matches) visibleCount += 1;
        });
        if (countLabel) {
          countLabel.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "item" : "schemes"}`;
        }
      });
    });

    return cards;
  }

  const schemeCards = setupCategoryFilter({
    sectionId: "schemes",
    activeClasses: ["bg-emerald-700", "text-white", "shadow-sm"],
    inactiveClasses: ["bg-white", "text-slate-700", "hover:bg-slate-100", "border", "border-slate-200"],
    countLabelSelector: "span",
    matchFn: (card, filter) => {
      if (filter === "All Schemes") return true;
      const text = card.textContent.toLowerCase();
      const map = {
        "Agriculture": ["agriculture", "farmer", "kisan", "kusum"],
        "Healthcare": ["health", "ayushman", "hospital"],
        "Housing": ["housing", "awas", "jal jeevan", "water"],
        "Women & Child": ["women", "did", "sukanya", "ujjwala", "girl"],
        "Artisans (Vishwakarma)": ["artisan", "vishwakarma", "mudra"],
        "Solar & Electricity": ["solar", "surya", "electricity", "kusum"],
      };
      const keywords = map[filter] || [filter.toLowerCase()];
      return keywords.some((kw) => text.includes(kw));
    },
  }) || [];

  const eduCards = setupCategoryFilter({
    sectionId: "education",
    activeClasses: ["bg-purple-700", "text-white", "shadow-sm"],
    inactiveClasses: ["bg-white", "text-slate-700", "hover:bg-slate-100", "border", "border-slate-200"],
    matchFn: (card, filter) => {
      if (filter === "All") return true;
      const badge = card.querySelector(".top-3.left-3 span")?.textContent.trim() || "";
      return badge.toLowerCase() === filter.toLowerCase();
    },
  }) || [];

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
  }) || [];

  const serviceCards = Array.from(document.querySelectorAll("#services .grid > div"));
  const allSearchableCards = [...schemeCards, ...serviceCards, ...eduCards, ...jobCards];

  // --- Top Search Filter ---
  searchInput?.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    let matches = 0;
    allSearchableCards.forEach((card) => {
      const visible = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle("hidden", !visible);
      if (visible) matches += 1;
    });
    const schemeLabel = document.querySelector("#schemes .space-y-4 .justify-between span");
    if (schemeLabel && query) {
      const visibleSchemes = schemeCards.filter((c) => !c.classList.contains("hidden")).length;
      schemeLabel.textContent = `Showing ${visibleSchemes} matching schemes`;
    } else if (schemeLabel) {
      schemeLabel.textContent = `Showing ${schemeCards.length} schemes`;
    }
    if (query && matches === 0) {
      showToast(`No results found for "${searchInput.value.trim()}"`);
    }
  });

  // --- Bookmark Toggle on Scheme Cards ---
  document.querySelectorAll('button[title="Save scheme"]').forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const saved = btn.classList.toggle("bg-amber-50");
      btn.classList.toggle("text-amber-500", saved);
      btn.classList.toggle("text-slate-400", !saved);
      const title = btn.closest(".group")?.querySelector("h3")?.textContent.trim() || "Scheme";
      showToast(saved ? `Saved: ${title}` : `Removed bookmark: ${title}`);
    });
  });

  // --- Listen (Speech Synthesis) Buttons ---
  document.querySelectorAll('button[title="Listen"], button[title="Listen Advisory"]').forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const container = btn.closest(".group, .rounded-3xl, .inline-flex");
      const spokenText = container?.querySelector("h3, p, span")?.textContent.trim() || "GramSetu Smart Village portal.";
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

  // --- Interactive Action Dialogs ---
  const EMERGENCY_HTML = `
    <p class="mb-3">Immediate toll-free rural helplines available 24/7:</p>
    <ul class="space-y-2 text-sm font-semibold">
      <li>Ambulance Medical Emergency: <a href="tel:108" class="text-emerald-700 underline">108</a></li>
      <li>Police &amp; Women Safety SOS: <a href="tel:112" class="text-emerald-700 underline">112</a></li>
      <li>Kisan Call Center (Agri Advice): <a href="tel:1551" class="text-emerald-700 underline">1551</a></li>
      <li>Cyber &amp; UPI Fraud Helpline: <a href="tel:1930" class="text-emerald-700 underline">1930</a></li>
    </ul>
  `;

  document.querySelectorAll("button").forEach((btn) => {
    const label = btn.textContent.trim();
    const titleAttr = btn.getAttribute("title") || "";

    if (label.includes("Emergency SOS") || label.includes("SOS Helplines") || (label === "View All" && btn.closest(".bg-gradient-to-br"))) {
      btn.addEventListener("click", () => openModal("24/7 Rural Emergency Helplines", EMERGENCY_HTML));
    } else if (label.includes("Gramin Sahayak AI") || titleAttr.includes("voice") || titleAttr.includes("Voice")) {
      btn.addEventListener("click", () => {
        openModal(
          "Gramin Sahayak AI",
          `<p class="mb-2">Ask about PM-Kisan, Ayushman Bharat, CSC certificates, Mandi rates, or local jobs.</p>
           <p class="text-xs text-slate-500">Tip: Use the search bar at the top to filter schemes, services, courses, and jobs instantly.</p>`
        );
      });
    } else if (label === "Track Status") {
      btn.addEventListener("click", () => {
        openModal(
          "Track CSC Application Status",
          `<p class="mb-2">Enter your Gram Suvidha Kendra reference number at your nearest Panchayat CSC kiosk or check SMS updates registered with your Aadhaar-linked mobile number.</p>`
        );
      });
    } else if (label.includes("File Citizen Grievance")) {
      btn.addEventListener("click", () => {
        openModal(
          "Gram Jansunwai Grievance Desk",
          `<p>Report handpump repairs, power outages, sanitation, or PDS ration issues directly to the Gram Panchayat Secretary. Resolution SLA: <strong>7 working days</strong>.</p>`
        );
      });
    } else if (label.includes("Book Free Doctor Call")) {
      btn.addEventListener("click", () => {
        openModal(
          "e-Sanjeevani Telemedicine Clinic",
          `<p>Free video consultation with MBBS &amp; specialist doctors is available daily from <strong>9:00 AM to 4:00 PM</strong> at the Village Health &amp; Wellness Kendra.</p>`
        );
      });
    } else if (label.includes("Check My Eligibility")) {
      btn.addEventListener("click", () => {
        openModal(
          "Scheme Eligibility Quick Check",
          `<p>Most flagship schemes require an active <strong>Aadhaar Card</strong>, <strong>Jan Dhan / Bank Account (DBT enabled)</strong>, and <strong>Ration / Family ID</strong>. Click any scheme card to review details.</p>`
        );
      });
    } else if (label.includes("Take Quiz & Get Certificate")) {
      btn.addEventListener("click", () => {
        openModal(
          "Gramin Kaushal Assessment",
          `<p>Complete any free course below (UPI Safety, Drip Irrigation, Solar Technician, or Tailoring) to unlock your digital skill certificate.</p>`
        );
      });
    } else if (label === "MGNREGA Tracker" || label === "SHG Artisan Haat") {
      btn.addEventListener("click", () => {
        openModal(label, `<p>Connect with Chandpur Gram Panchayat Rozgar Sahayak or visit the Women SHG Haat stall at Panchayat Bhawan every Tuesday &amp; Friday.</p>`);
      });
    }
  });

  // Card click detail preview
  allSearchableCards.forEach((card) => {
    card.addEventListener("click", () => {
      const title = card.querySelector("h3")?.textContent.trim() || "Details";
      const desc = card.querySelector("p")?.textContent.trim() || card.textContent.trim().slice(0, 220);
      openModal(title, `<p>${escapeHtml(desc)}</p>`);
    });
  });
});
