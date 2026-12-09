(function () {
  const I18N = window.TUR_ARZON_I18N;
  const DESTINATIONS = window.TUR_ARZON_DESTINATIONS;

  const HERO_SLIDE_IDS = ["switzerland", "dubai", "italy", "maldives", "japan"];
  const TRENDING_IDS = ["dubai", "umrah", "switzerland", "japan", "italy", "maldives"];
  const FOOTER_POPULAR_IDS = ["dubai", "umrah", "usa", "switzerland", "japan", "italy", "france", "turkey"];

  const TIER_MULTIPLIERS = {
    standard: 1.0,
    comfort: 1.3,
    vip: 1.75
  };

  const SEARCH_ALIASES = {
    dubai: "dubai dubay baa oae uae дубай оаэ burj",
    umrah: "umra umrah makka madina хадж умра мекка медина saudi",
    usa: "usa aqsh amerika new york ssha сша америка нью йорк",
    russia: "rossiya rassiya moskva peterburg россия москва питер russia",
    switzerland: "shveytsariya shvetsariya alps zurich швейцария альпы цюрих switzerland",
    china: "xitoy china pekin shanghai китай пекин шанхай",
    japan: "yaponiya japan tokio kyoto fuji япония токио киото фудзи",
    portugal: "portugaliya partugaliya portugal lisbon porto португалия лиссабон порту",
    poland: "polsha poland krakow warsaw польша краков варшава",
    germany: "germaniya germany munich berlin германия мюнхен берлин",
    italy: "italiya italy rome venice florence италия рим венеция",
    france: "fransiya france paris eiffel франция париж эйфель",
    spain: "ispaniya spain barcelona madrid seville испания барселона мадрид",
    brazil: "braziliya brazilya brazil rio iguazu бразилия рио",
    belgium: "belgiya belgium brussels bruges бельгия брюссель брюгге",
    mexico: "meksika mexica mexico cancun chichen мексика канкун",
    "saudi-arabia": "saudiya arabiston saudi arabia riyadh alula саудовская аравия эр рияд",
    qatar: "qatar doha katar катар доха",
    egypt: "misr misir egypt cairo sharm giza египет каир шарм пирамиды",
    vietnam: "vyetnam vetnam vietnam halong danang phu quoc вьетнам халонг",
    turkey: "turkiya turkey istanbul cappadocia antalya турция стамбул каппадокия",
    maldives: "maldiv maldives orollar мальдивы",
    thailand: "tailand thailand phuket bangkok таиланд пхукет бангкок",
    "south-korea": "koreya korea seoul busan корея сеул пусан"
  };

  function getSavedIds() {
    try {
      const raw = localStorage.getItem("turarzon_saved");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function getInitialLang() {
    try {
      const saved = localStorage.getItem("turarzon_lang");
      if (saved && I18N[saved]) return saved;
    } catch (e) {}
    return "uz";
  }

  function getInitialTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  const state = {
    lang: getInitialLang(),
    theme: getInitialTheme(),
    category: "all",
    search: "",
    sort: "featured",
    savedOnly: false,
    savedIds: getSavedIds(),
    guests: 2,
    activeTourId: null,
    activeTier: "standard",
    appliedPromoCode: "",
    promoDiscountPercent: 0,
    heroSlideIndex: 0,
    openFaqIndex: 0
  };

  // DOM refs
  const els = {
    header: document.getElementById("siteHeader"),
    langBtns: document.querySelectorAll(".lang-btn"),
    themeToggle: document.getElementById("themeToggle"),
    themeLabel: document.getElementById("themeLabel"),
    openSavedBtn: document.getElementById("openSavedBtn"),
    savedCountBadge: document.getElementById("savedCountBadge"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    mobileNavOverlay: document.getElementById("mobileNavOverlay"),
    closeMobileNavBtn: document.getElementById("closeMobileNavBtn"),
    mobileNavLinks: document.getElementById("mobileNavLinks"),
    heroBackdrop: document.getElementById("heroBackdrop"),
    heroSearchForm: document.getElementById("heroSearchForm"),
    heroSearchInput: document.getElementById("heroSearchInput"),
    heroRegionSelect: document.getElementById("heroRegionSelect"),
    heroGuestsMinus: document.getElementById("heroGuestsMinus"),
    heroGuestsPlus: document.getElementById("heroGuestsPlus"),
    heroGuestsCount: document.getElementById("heroGuestsCount"),
    trendingChips: document.getElementById("trendingChips"),
    spotlightTitle: document.getElementById("spotlightTitle"),
    spotlightCities: document.getElementById("spotlightCities"),
    spotlightOldPrice: document.getElementById("spotlightOldPrice"),
    spotlightDiscountBadge: document.getElementById("spotlightDiscountBadge"),
    spotlightPrice: document.getElementById("spotlightPrice"),
    spotlightExploreBtn: document.getElementById("spotlightExploreBtn"),
    spotlightDots: document.getElementById("spotlightDots"),
    statsGrid: document.getElementById("statsGrid"),
    categoryTabs: document.getElementById("categoryTabs"),
    catalogSearchInput: document.getElementById("catalogSearchInput"),
    savedFilterBtn: document.getElementById("savedFilterBtn"),
    sortSelect: document.getElementById("sortSelect"),
    resultsCountLabel: document.getElementById("resultsCountLabel"),
    destinationsGrid: document.getElementById("destinationsGrid"),
    emptyState: document.getElementById("emptyState"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    collectionsGrid: document.getElementById("collectionsGrid"),
    advantagesGrid: document.getElementById("advantagesGrid"),
    stepsGrid: document.getElementById("stepsGrid"),
    reviewsGrid: document.getElementById("reviewsGrid"),
    faqList: document.getElementById("faqList"),
    contactForm: document.getElementById("contactForm"),
    contactDestination: document.getElementById("contactDestination"),
    contactFeedback: document.getElementById("contactFeedback"),
    footerCountryLinks: document.getElementById("footerCountryLinks"),
    tourModal: document.getElementById("tourModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    modalTourImg: document.getElementById("modalTourImg"),
    modalTourBadge: document.getElementById("modalTourBadge"),
    modalTourTitle: document.getElementById("modalTourTitle"),
    modalTourCities: document.getElementById("modalTourCities"),
    modalDuration: document.getElementById("modalDuration"),
    modalSeason: document.getElementById("modalSeason"),
    modalVisa: document.getElementById("modalVisa"),
    modalTourDesc: document.getElementById("modalTourDesc"),
    modalHighlights: document.getElementById("modalHighlights"),
    modalPerks: document.getElementById("modalPerks"),
    tierSelector: document.getElementById("tierSelector"),
    modalGuestsMinus: document.getElementById("modalGuestsMinus"),
    modalGuestsPlus: document.getElementById("modalGuestsPlus"),
    modalGuestsCount: document.getElementById("modalGuestsCount"),
    promoCodeInput: document.getElementById("promoCodeInput"),
    promoApplyBtn: document.getElementById("promoApplyBtn"),
    promoStatus: document.getElementById("promoStatus"),
    modalOldTotalPrice: document.getElementById("modalOldTotalPrice"),
    modalSaveBadge: document.getElementById("modalSaveBadge"),
    modalTotalPrice: document.getElementById("modalTotalPrice"),
    modalBookingForm: document.getElementById("modalBookingForm"),
    bookingDate: document.getElementById("bookingDate"),
    bookingErrorBox: document.getElementById("bookingErrorBox"),
    bookingSubmitBtn: document.getElementById("bookingSubmitBtn"),
    bookingSuccessBox: document.getElementById("bookingSuccessBox"),
    bookingRefCode: document.getElementById("bookingRefCode"),
    savedDrawer: document.getElementById("savedDrawer"),
    closeDrawerBtn: document.getElementById("closeDrawerBtn"),
    savedDrawerBody: document.getElementById("savedDrawerBody"),
    scrollTopBtn: document.getElementById("scrollTopBtn")
  };

  function t(path) {
    const dict = I18N[state.lang] || I18N.uz;
    return path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : null), dict);
  }

  function formatPrice(amount) {
    return "$" + Number(amount).toLocaleString("en-US");
  }

  function getDiscountPercent(tour) {
    if (typeof tour.weeklyDiscount === "number") return tour.weeklyDiscount;
    if (!tour.oldPrice || tour.oldPrice <= tour.price) return 0;
    return Math.round(((tour.oldPrice - tour.price) / tour.oldPrice) * 100);
  }

  // Weighted weekly discounts: 10%-24% common, 25%-32% progressively rarer, max 32%
  const WEEKLY_DISCOUNT_WEIGHTS = [
    [10, 65], [11, 70], [12, 75], [13, 80], [14, 85],
    [15, 85], [16, 75], [17, 65], [18, 55], [19, 55],
    [20, 50], [21, 45], [22, 42], [23, 36], [24, 32],
    [25, 25], [26, 19], [27, 14], [28, 10],
    [29, 7],  [30, 5],  [31, 3],  [32, 2]
  ];

  function getTashkentWeekKey(now = new Date()) {
    const tashkentMs = now.getTime() + 5 * 60 * 60 * 1000;
    const local = new Date(tashkentMs);
    const temp = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
    const dayNum = temp.getUTCDay() || 7;
    temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((temp - yearStart) / 86400000 + 1) / 7);
    return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }

  function hashString32(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  }

  function getWeeklyDiscountForTour(tourId, weekKey) {
    const roll = hashString32(`${weekKey}:${tourId}`) % 1000;
    let cumulative = 0;
    for (let i = 0; i < WEEKLY_DISCOUNT_WEIGHTS.length; i++) {
      cumulative += WEEKLY_DISCOUNT_WEIGHTS[i][1];
      if (roll < cumulative) {
        return WEEKLY_DISCOUNT_WEIGHTS[i][0];
      }
    }
    return 15;
  }

  let activeDiscountWeekKey = "";

  function applyWeeklyDiscounts() {
    const weekKey = getTashkentWeekKey();
    if (weekKey === activeDiscountWeekKey) return false;
    activeDiscountWeekKey = weekKey;

    DESTINATIONS.forEach((tour) => {
      const baseOld = tour.oldPrice || tour.price;
      tour.oldPrice = baseOld;
      const pct = getWeeklyDiscountForTour(tour.id, weekKey);
      tour.weeklyDiscount = pct;
      tour.price = Math.round((baseOld * (100 - pct)) / 100);
    });
    return true;
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("turarzon_theme", theme);
    } catch (e) {}
    updateThemeLabel();
  }

  function updateThemeLabel() {
    const labelKey = state.theme === "dark" ? "controls.themeDark" : "controls.themeLight";
    els.themeLabel.textContent = t(labelKey) || "";
    els.themeToggle.setAttribute("title", t("controls.themeTitle") || "");
  }

  function applyLanguage(lang) {
    if (!I18N[lang]) return;
    state.lang = lang;
    document.documentElement.setAttribute("lang", lang);
    try {
      localStorage.setItem("turarzon_lang", lang);
    } catch (e) {}

    document.title = t("metaTitle") || "TurArzon";

    els.langBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = t(el.dataset.i18n);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const val = t(el.dataset.i18nPlaceholder);
      if (typeof val === "string") {
        el.setAttribute("placeholder", val);
      }
    });

    updateThemeLabel();
    renderAll();
  }

  function saveFavorites() {
    try {
      localStorage.setItem("turarzon_saved", JSON.stringify(state.savedIds));
    } catch (e) {}
    els.savedCountBadge.textContent = String(state.savedIds.length);
  }

  function toggleSaved(id) {
    const idx = state.savedIds.indexOf(id);
    if (idx === -1) {
      state.savedIds.push(id);
    } else {
      state.savedIds.splice(idx, 1);
    }
    saveFavorites();
    renderDestinations();
    renderSavedDrawer();
  }

  function setupHeroSlides() {
    els.heroBackdrop.innerHTML = HERO_SLIDE_IDS.map((id, index) => {
      const tour = DESTINATIONS.find((d) => d.id === id);
      if (!tour) return "";
      return `<img src="${tour.image}" alt="${tour.name.en}" class="hero-slide-img ${index === 0 ? "active" : ""}" data-slide-index="${index}" />`;
    }).join("");

    els.spotlightDots.innerHTML = HERO_SLIDE_IDS.map((_, index) => {
      return `<button type="button" class="spotlight-dot ${index === 0 ? "active" : ""}" data-dot-index="${index}" aria-label="Slide ${index + 1}"></button>`;
    }).join("");

    els.spotlightDots.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-dot-index]");
      if (!dot) return;
      setHeroSlide(Number(dot.dataset.dotIndex));
    });

    setInterval(() => {
      setHeroSlide((state.heroSlideIndex + 1) % HERO_SLIDE_IDS.length);
    }, 5500);
  }

  function setHeroSlide(index) {
    state.heroSlideIndex = index;
    const imgs = els.heroBackdrop.querySelectorAll(".hero-slide-img");
    const dots = els.spotlightDots.querySelectorAll(".spotlight-dot");
    imgs.forEach((img, i) => img.classList.toggle("active", i === index));
    dots.forEach((dot, i) => dot.classList.toggle("active", i === index));
    renderHeroSpotlight();
  }

  function renderHeroSpotlight() {
    const slideId = HERO_SLIDE_IDS[state.heroSlideIndex];
    const tour = DESTINATIONS.find((d) => d.id === slideId);
    if (!tour) return;
    const discount = getDiscountPercent(tour);
    els.spotlightTitle.textContent = tour.name[state.lang];
    els.spotlightCities.textContent = tour.cities[state.lang];
    els.spotlightOldPrice.textContent = tour.oldPrice ? formatPrice(tour.oldPrice) : "";
    els.spotlightOldPrice.hidden = !tour.oldPrice;
    els.spotlightDiscountBadge.textContent = `-${discount}%`;
    els.spotlightDiscountBadge.hidden = discount <= 0;
    els.spotlightPrice.textContent = formatPrice(tour.price);
    els.spotlightExploreBtn.onclick = () => openTourModal(tour.id);
  }

  function renderTrendingChips() {
    els.trendingChips.innerHTML = TRENDING_IDS.map((id) => {
      const tour = DESTINATIONS.find((d) => d.id === id);
      if (!tour) return "";
      return `<button type="button" class="trending-chip" data-tour-id="${tour.id}">${tour.name[state.lang]}</button>`;
    }).join("");
  }

  function renderStats() {
    const stats = t("stats") || [];
    els.statsGrid.innerHTML = stats
      .map(
        (item) => `
      <div class="stat-item">
        <strong>${item.value}</strong>
        <span>${item.label}</span>
      </div>`
      )
      .join("");
  }

  function renderCategoryTabs() {
    const categories = t("destinations.categories") || {};
    const keys = ["all", "middle-east", "europe", "asia", "americas"];
    els.categoryTabs.innerHTML = keys
      .map((key) => {
        const count =
          key === "all"
            ? DESTINATIONS.length
            : DESTINATIONS.filter((d) => d.region === key).length;
        const active = state.category === key ? "active" : "";
        return `
        <button type="button" class="category-tab ${active}" data-category="${key}" role="tab" aria-selected="${state.category === key}">
          <span>${categories[key] || key}</span>
          <span class="tab-count">${count}</span>
        </button>`;
      })
      .join("");
  }

  function getFilteredDestinations() {
    const query = state.search.trim().toLowerCase();

    let list = DESTINATIONS.filter((tour) => {
      if (state.category !== "all" && tour.region !== state.category) {
        return false;
      }
      if (state.savedOnly && !state.savedIds.includes(tour.id)) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        tour.id,
        SEARCH_ALIASES[tour.id] || "",
        tour.name.uz,
        tour.name.ru,
        tour.name.en,
        tour.country.uz,
        tour.country.ru,
        tour.country.en,
        tour.cities.uz,
        tour.cities.ru,
        tour.cities.en,
        tour.shortDesc[state.lang]
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    list = [...list];
    switch (state.sort) {
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "discount":
        list.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a) || a.price - b.price);
        break;
      case "duration":
        list.sort((a, b) => b.days - a.days);
        break;
      case "rating":
        list.sort((a, b) => b.rating - a.rating || a.price - b.price);
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return list;
  }

  function renderDestinations() {
    const filtered = getFilteredDestinations();
    const dText = t("destinations");

    els.resultsCountLabel.textContent = `${filtered.length} ${dText.resultsCount}`;
    els.savedFilterBtn.setAttribute("aria-pressed", String(state.savedOnly));

    if (filtered.length === 0) {
      els.destinationsGrid.innerHTML = "";
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    els.destinationsGrid.innerHTML = filtered
      .map((tour) => {
        const isSaved = state.savedIds.includes(tour.id);
        const badgeLabel = dText.badges[tour.badge] || tour.badge;
        const discount = getDiscountPercent(tour);
        const perksHtml = tour.perks
          .slice(0, 3)
          .map((p) => `<span class="perk-pill">${dText.perks[p] || p}</span>`)
          .join("");

        return `
        <article class="tour-card" data-tour-id="${tour.id}">
          <div class="tour-media" data-open-tour="${tour.id}">
            <img src="${tour.image}" alt="${tour.name[state.lang]}" loading="lazy" />
            <div class="tour-media-scrim"></div>
            <div class="tour-top-bar">
              <div class="tour-badge-group">
                <span class="tour-badge badge-${tour.badge}">${badgeLabel}</span>
                ${discount > 0 ? `<span class="tour-badge badge-discount">-${discount}%</span>` : ""}
              </div>
              <div class="tour-top-right">
                <span class="tour-rating">★ ${tour.rating.toFixed(1)}</span>
                <button
                  type="button"
                  class="card-heart-btn ${isSaved ? "saved" : ""}"
                  data-toggle-save="${tour.id}"
                  aria-label="${isSaved ? dText.saveRemove : dText.saveAdd}"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
                  </svg>
                </button>
              </div>
            </div>
            <div class="tour-bottom-overlay">
              <span>${tour.nights} ${dText.nightsLabel} / ${tour.days} ${dText.daysLabel}</span>
              <span>${tour.visa[state.lang]}</span>
            </div>
          </div>

          <div class="tour-body">
            <div class="tour-heading" data-open-tour="${tour.id}">
              <span class="tour-country-label">${tour.country[state.lang]}</span>
              <h3 class="tour-title">${tour.name[state.lang]}</h3>
              <p class="tour-cities">${tour.cities[state.lang]}</p>
            </div>
            <p class="tour-desc">${tour.shortDesc[state.lang]}</p>
            <div class="tour-perks">${perksHtml}</div>
            <div class="tour-footer">
              <div class="tour-price-box">
                ${discount > 0 ? `<div class="price-old-row"><s class="price-old">${formatPrice(tour.oldPrice)}</s><span class="discount-tag">-${discount}%</span></div>` : ""}
                <strong>${formatPrice(tour.price)}</strong>
                <small>${dText.fromLabel} • ${dText.perPerson}</small>
              </div>
              <div class="tour-actions">
                <button type="button" class="btn-secondary" data-open-tour="${tour.id}">
                  ${dText.detailsBtn}
                </button>
                <button type="button" class="btn-primary" data-book-tour="${tour.id}">
                  ${dText.bookBtn}
                </button>
              </div>
            </div>
          </div>
        </article>`;
      })
      .join("");
  }

  function renderCollections() {
    const cards = t("collections.cards") || [];
    const imageMap = {
      umrah: "./assets/images/umrah.jpg",
      europe: "./assets/images/italy.jpg",
      beach: "./assets/images/maldives.jpg"
    };

    els.collectionsGrid.innerHTML = cards
      .map(
        (card) => `
      <div class="collection-card">
        <img src="${imageMap[card.id]}" alt="${card.title}" loading="lazy" />
        <div class="collection-content">
          <span class="collection-tag">${card.tag}</span>
          <h3>${card.title}</h3>
          <p>${card.desc}</p>
          <button type="button" class="btn-ghost-light" data-collection="${card.id}">
            ${card.cta} →
          </button>
        </div>
      </div>`
      )
      .join("");
  }

  function renderAdvantages() {
    const items = t("advantages.items") || [];
    const icons = [
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h6M7 16h4"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/></svg>`,
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`
    ];

    els.advantagesGrid.innerHTML = items
      .map(
        (item, idx) => `
      <div class="advantage-card">
        <div class="advantage-icon" aria-hidden="true">${icons[idx] || icons[0]}</div>
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
      </div>`
      )
      .join("");
  }

  function renderSteps() {
    const steps = t("howItWorks.steps") || [];
    els.stepsGrid.innerHTML = steps
      .map(
        (step) => `
      <div class="step-card">
        <div class="step-num">${step.num}</div>
        <h3>${step.title}</h3>
        <p>${step.desc}</p>
      </div>`
      )
      .join("");
  }

  function renderReviews() {
    const items = t("reviews.items") || [];
    els.reviewsGrid.innerHTML = items
      .map(
        (rev) => `
      <article class="review-card">
        <div>
          <div class="review-stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p class="review-text">“${rev.text}”</p>
        </div>
        <div class="review-author">
          <strong>${rev.name}</strong>
          <span>${rev.route}</span>
        </div>
      </article>`
      )
      .join("");
  }

  function renderFaq() {
    const items = t("faq.items") || [];
    els.faqList.innerHTML = items
      .map((item, idx) => {
        const isOpen = state.openFaqIndex === idx;
        return `
        <div class="faq-item ${isOpen ? "open" : ""}">
          <button type="button" class="faq-trigger" data-faq-index="${idx}" aria-expanded="${isOpen}">
            <span>${item.q}</span>
            <span class="faq-chevron" aria-hidden="true">+</span>
          </button>
          <div class="faq-answer" ${isOpen ? "" : "hidden"}>${item.a}</div>
        </div>`;
      })
      .join("");
  }

  function renderContactDestinations() {
    const anyLabel = t("contact.formDestinationAny");
    const options = DESTINATIONS.map((d) => {
      const pct = getDiscountPercent(d);
      const discText = pct > 0 ? ` • -${pct}%` : "";
      return `<option value="${d.id}">${d.name[state.lang]} (${formatPrice(d.price)}${discText})</option>`;
    }).join("");
    els.contactDestination.innerHTML = `<option value="">${anyLabel}</option>${options}`;
  }

  function renderFooterCountries() {
    els.footerCountryLinks.innerHTML = FOOTER_POPULAR_IDS.map((id) => {
      const tour = DESTINATIONS.find((d) => d.id === id);
      if (!tour) return "";
      return `<li><button type="button" class="footer-country-btn" data-open-tour="${tour.id}">${tour.name[state.lang]}</button></li>`;
    }).join("");
  }

  function renderSavedDrawer() {
    const dText = t("drawer");
    if (state.savedIds.length === 0) {
      els.savedDrawerBody.innerHTML = `<p style="color: var(--text-muted); font-size: 0.92rem;">${dText.empty}</p>`;
      return;
    }

    els.savedDrawerBody.innerHTML = state.savedIds
      .map((id) => {
        const tour = DESTINATIONS.find((d) => d.id === id);
        if (!tour) return "";
        return `
        <div class="saved-item">
          <img src="${tour.image}" alt="${tour.name[state.lang]}" />
          <div class="saved-item-info">
            <strong>${tour.name[state.lang]}</strong>
            <span>${tour.oldPrice ? `<s class="price-old" style="margin-right:6px;">${formatPrice(tour.oldPrice)}</s>` : ""}${formatPrice(tour.price)}</span>
          </div>
          <div class="saved-item-actions">
            <button type="button" data-open-tour="${tour.id}">${dText.openTour}</button>
            <button type="button" data-remove-saved="${tour.id}">${dText.remove}</button>
          </div>
        </div>`;
      })
      .join("");
  }

  function openTourModal(tourId, focusBooking = false) {
    const tour = DESTINATIONS.find((d) => d.id === tourId);
    if (!tour) return;

    state.activeTourId = tourId;
    state.activeTier = "standard";
    state.appliedPromoCode = "";
    state.promoDiscountPercent = 0;

    els.promoCodeInput.value = "";
    els.promoStatus.hidden = true;
    els.promoStatus.className = "promo-status";
    els.modalBookingForm.hidden = false;
    els.bookingErrorBox.hidden = true;
    els.bookingSuccessBox.hidden = true;
    els.modalBookingForm.reset();

    // Default date 14 days from today
    const future = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    els.bookingDate.value = future.toISOString().split("T")[0];

    updateModalContent();
    els.tourModal.hidden = false;
    document.body.style.overflow = "hidden";

    if (focusBooking) {
      setTimeout(() => {
        const input = document.getElementById("bookingName");
        if (input) input.focus();
      }, 80);
    }
  }

  function updateModalContent() {
    if (!state.activeTourId) return;
    const tour = DESTINATIONS.find((d) => d.id === state.activeTourId);
    if (!tour) return;

    const dText = t("destinations");
    const mText = t("modal");

    els.modalTourImg.src = tour.image;
    els.modalTourImg.alt = tour.name[state.lang];
    els.modalTourBadge.textContent = dText.badges[tour.badge] || tour.badge;
    els.modalTourTitle.textContent = `${tour.name[state.lang]} — ${tour.country[state.lang]}`;
    els.modalTourCities.textContent = tour.cities[state.lang];
    els.modalDuration.textContent = `${tour.nights} ${dText.nightsLabel} / ${tour.days} ${dText.daysLabel}`;
    els.modalSeason.textContent = tour.bestSeason[state.lang];
    els.modalVisa.textContent = tour.visa[state.lang];
    els.modalTourDesc.textContent = tour.shortDesc[state.lang];

    els.modalHighlights.innerHTML = tour.highlights[state.lang]
      .map((item) => `<li>${item}</li>`)
      .join("");

    els.modalPerks.innerHTML = tour.perks
      .map((p) => `<span class="perk-pill">✓ ${dText.perks[p] || p}</span>`)
      .join("");

    els.tierSelector.innerHTML = ["standard", "comfort", "vip"]
      .map((tierKey) => {
        const tierInfo = mText.tiers[tierKey];
        const unitPrice = Math.round(tour.price * TIER_MULTIPLIERS[tierKey]);
        const unitOldPrice = tour.oldPrice ? Math.round(tour.oldPrice * TIER_MULTIPLIERS[tierKey]) : 0;
        return `
        <button type="button" class="tier-option ${state.activeTier === tierKey ? "active" : ""}" data-tier="${tierKey}">
          <div>
            <strong>${tierInfo.name}</strong>
            <small>${tierInfo.note}</small>
          </div>
          <div class="tier-price-wrap">
            ${unitOldPrice > unitPrice ? `<s>${formatPrice(unitOldPrice)}</s>` : ""}
            <span class="tier-price">${formatPrice(unitPrice)}</span>
          </div>
        </button>`;
      })
      .join("");

    els.modalGuestsCount.textContent = String(state.guests);
    const baseTotal = Math.round(tour.price * TIER_MULTIPLIERS[state.activeTier]) * state.guests;
    const finalTotal = state.promoDiscountPercent > 0
      ? Math.round(baseTotal * (1 - state.promoDiscountPercent / 100))
      : baseTotal;
    const oldTotal = tour.oldPrice
      ? Math.round(tour.oldPrice * TIER_MULTIPLIERS[state.activeTier]) * state.guests
      : baseTotal;
    const savedAmount = Math.max(0, oldTotal - finalTotal);
    els.modalOldTotalPrice.textContent = formatPrice(oldTotal);
    els.modalOldTotalPrice.hidden = savedAmount <= 0;
    els.modalSaveBadge.textContent = savedAmount > 0 ? `${mText.youSave} ${formatPrice(savedAmount)}` : "";
    els.modalSaveBadge.hidden = savedAmount <= 0;
    els.modalTotalPrice.textContent = formatPrice(finalTotal);
  }

  function closeTourModal() {
    els.tourModal.hidden = true;
    state.activeTourId = null;
    document.body.style.overflow = "";
  }

  function renderAll() {
    els.heroGuestsCount.textContent = String(state.guests);
    els.savedCountBadge.textContent = String(state.savedIds.length);
    renderHeroSpotlight();
    renderTrendingChips();
    renderStats();
    renderCategoryTabs();
    renderDestinations();
    renderCollections();
    renderAdvantages();
    renderSteps();
    renderReviews();
    renderFaq();
    renderContactDestinations();
    renderFooterCountries();
    renderSavedDrawer();
    if (state.activeTourId) {
      updateModalContent();
    }
  }

  // Event Listeners
  function bindEvents() {
    els.langBtns.forEach((btn) => {
      btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
    });

    els.themeToggle.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    // Mobile Menu
    els.mobileMenuBtn.addEventListener("click", () => {
      els.mobileNavOverlay.hidden = false;
      els.mobileMenuBtn.setAttribute("aria-expanded", "true");
    });
    els.closeMobileNavBtn.addEventListener("click", () => {
      els.mobileNavOverlay.hidden = true;
      els.mobileMenuBtn.setAttribute("aria-expanded", "false");
    });
    els.mobileNavOverlay.addEventListener("click", (e) => {
      if (e.target === els.mobileNavOverlay || e.target.tagName === "A") {
        els.mobileNavOverlay.hidden = true;
        els.mobileMenuBtn.setAttribute("aria-expanded", "false");
      }
    });

    // Hero Search & Stepper
    els.heroGuestsMinus.addEventListener("click", () => {
      if (state.guests > 1) {
        state.guests -= 1;
        els.heroGuestsCount.textContent = String(state.guests);
        if (state.activeTourId) updateModalContent();
      }
    });
    els.heroGuestsPlus.addEventListener("click", () => {
      if (state.guests < 12) {
        state.guests += 1;
        els.heroGuestsCount.textContent = String(state.guests);
        if (state.activeTourId) updateModalContent();
      }
    });

    els.heroSearchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      state.search = els.heroSearchInput.value;
      state.category = els.heroRegionSelect.value;
      state.savedOnly = false;
      els.catalogSearchInput.value = state.search;
      renderCategoryTabs();
      renderDestinations();
      document.getElementById("destinations").scrollIntoView({ behavior: "smooth" });
    });

    els.trendingChips.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-tour-id]");
      if (chip) openTourModal(chip.dataset.tourId);
    });

    // Catalog Controls
    els.categoryTabs.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-category]");
      if (!tab) return;
      state.category = tab.dataset.category;
      els.heroRegionSelect.value = state.category;
      renderCategoryTabs();
      renderDestinations();
    });

    els.catalogSearchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderDestinations();
    });

    els.savedFilterBtn.addEventListener("click", () => {
      state.savedOnly = !state.savedOnly;
      renderDestinations();
    });

    els.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderDestinations();
    });

    els.resetFiltersBtn.addEventListener("click", () => {
      state.category = "all";
      state.search = "";
      state.sort = "featured";
      state.savedOnly = false;
      els.catalogSearchInput.value = "";
      els.heroSearchInput.value = "";
      els.heroRegionSelect.value = "all";
      els.sortSelect.value = "featured";
      renderCategoryTabs();
      renderDestinations();
    });

    // Destinations Card Delegation
    els.destinationsGrid.addEventListener("click", (e) => {
      const saveBtn = e.target.closest("[data-toggle-save]");
      if (saveBtn) {
        e.stopPropagation();
        toggleSaved(saveBtn.dataset.toggleSave);
        return;
      }
      const bookBtn = e.target.closest("[data-book-tour]");
      if (bookBtn) {
        openTourModal(bookBtn.dataset.bookTour, true);
        return;
      }
      const openBtn = e.target.closest("[data-open-tour]");
      if (openBtn) {
        openTourModal(openBtn.dataset.openTour, false);
      }
    });

    // Collections CTA
    els.collectionsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-collection]");
      if (!btn) return;
      const col = btn.dataset.collection;
      if (col === "umrah") {
        openTourModal("umrah", false);
      } else if (col === "europe") {
        state.category = "europe";
        state.search = "";
        state.savedOnly = false;
        els.catalogSearchInput.value = "";
        renderCategoryTabs();
        renderDestinations();
        document.getElementById("destinations").scrollIntoView({ behavior: "smooth" });
      } else if (col === "beach") {
        state.category = "asia";
        state.search = "";
        state.savedOnly = false;
        els.catalogSearchInput.value = "";
        renderCategoryTabs();
        renderDestinations();
        document.getElementById("destinations").scrollIntoView({ behavior: "smooth" });
      }
    });

    // FAQ Accordion
    els.faqList.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-faq-index]");
      if (!trigger) return;
      const idx = Number(trigger.dataset.faqIndex);
      state.openFaqIndex = state.openFaqIndex === idx ? -1 : idx;
      renderFaq();
    });

    // Footer Country Links
    els.footerCountryLinks.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-open-tour]");
      if (btn) openTourModal(btn.dataset.openTour);
    });

    // Modal Controls
    els.closeModalBtn.addEventListener("click", closeTourModal);
    els.tourModal.addEventListener("click", (e) => {
      if (e.target === els.tourModal) closeTourModal();
    });

    els.tierSelector.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tier]");
      if (!btn) return;
      state.activeTier = btn.dataset.tier;
      updateModalContent();
    });

    els.modalGuestsMinus.addEventListener("click", () => {
      if (state.guests > 1) {
        state.guests -= 1;
        els.heroGuestsCount.textContent = String(state.guests);
        updateModalContent();
      }
    });
    els.modalGuestsPlus.addEventListener("click", () => {
      if (state.guests < 12) {
        state.guests += 1;
        els.heroGuestsCount.textContent = String(state.guests);
        updateModalContent();
      }
    });

    els.promoCodeInput.addEventListener("input", () => {
      if (state.appliedPromoCode && els.promoCodeInput.value.trim().toUpperCase() !== state.appliedPromoCode) {
        state.appliedPromoCode = "";
        state.promoDiscountPercent = 0;
        els.promoStatus.hidden = true;
        updateModalContent();
      }
    });

    els.promoApplyBtn.addEventListener("click", async () => {
      const mText = t("modal");
      const rawCode = els.promoCodeInput.value.trim();
      if (!rawCode) {
        state.appliedPromoCode = "";
        state.promoDiscountPercent = 0;
        els.promoStatus.hidden = true;
        updateModalContent();
        return;
      }

      els.promoApplyBtn.disabled = true;
      try {
        const res = await fetch("/api/promo/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: rawCode })
        });
        const data = await res.json();
        if (res.ok && data.valid) {
          state.appliedPromoCode = rawCode.toUpperCase();
          state.promoDiscountPercent = Number(data.discountPercent) || 0;
          els.promoStatus.textContent = `✓ ${mText.promoApplied} -${state.promoDiscountPercent}%`;
          els.promoStatus.className = "promo-status is-valid";
          els.promoStatus.hidden = false;
        } else {
          state.appliedPromoCode = "";
          state.promoDiscountPercent = 0;
          els.promoStatus.textContent = mText.promoInvalid;
          els.promoStatus.className = "promo-status is-invalid";
          els.promoStatus.hidden = false;
        }
        updateModalContent();
      } catch {
        state.appliedPromoCode = "";
        state.promoDiscountPercent = 0;
        els.promoStatus.textContent = mText.promoInvalid;
        els.promoStatus.className = "promo-status is-invalid";
        els.promoStatus.hidden = false;
      } finally {
        els.promoApplyBtn.disabled = false;
      }
    });

    els.modalBookingForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const tour = DESTINATIONS.find((d) => d.id === state.activeTourId);
      if (!tour) return;

      const mText = t("modal");
      const tierInfo = mText.tiers[state.activeTier];
      const unitPrice = Math.round(tour.price * TIER_MULTIPLIERS[state.activeTier]);
      const unitOldPrice = tour.oldPrice ? Math.round(tour.oldPrice * TIER_MULTIPLIERS[state.activeTier]) : 0;
      const baseTotal = unitPrice * state.guests;
      const finalTotal = state.promoDiscountPercent > 0
        ? Math.round(baseTotal * (1 - state.promoDiscountPercent / 100))
        : baseTotal;
      const oldTotal = unitOldPrice * state.guests;
      const savedAmount = Math.max(0, oldTotal - finalTotal);

      els.bookingErrorBox.hidden = true;
      els.bookingSubmitBtn.disabled = true;
      els.bookingSubmitBtn.textContent = mText.sendingBooking;

      try {
        const res = await fetch("/api/booking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "tour",
            lang: state.lang,
            tourId: tour.id,
            tourName: `${tour.name.uz} (${tour.name.en})`,
            tierName: tierInfo.name,
            guests: state.guests,
            date: els.bookingDate.value,
            baseTotalUsd: baseTotal,
            promoCode: state.appliedPromoCode,
            totalPrice: formatPrice(finalTotal),
            savedAmount: savedAmount > 0 ? formatPrice(savedAmount) : "",
            name: document.getElementById("bookingName").value.trim(),
            phone: document.getElementById("bookingPhone").value.trim(),
            notes: document.getElementById("bookingNotes").value.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || mText.bookingError);
        }
        els.bookingRefCode.textContent = data.refCode;
        els.modalBookingForm.hidden = true;
        els.bookingSuccessBox.hidden = false;
      } catch (err) {
        els.bookingErrorBox.textContent = mText.bookingError;
        els.bookingErrorBox.hidden = false;
      } finally {
        els.bookingSubmitBtn.disabled = false;
        els.bookingSubmitBtn.textContent = mText.confirmBooking;
      }
    });

    // Saved Drawer
    els.openSavedBtn.addEventListener("click", () => {
      renderSavedDrawer();
      els.savedDrawer.hidden = false;
    });
    els.closeDrawerBtn.addEventListener("click", () => {
      els.savedDrawer.hidden = true;
    });
    els.savedDrawer.addEventListener("click", (e) => {
      if (e.target === els.savedDrawer) {
        els.savedDrawer.hidden = true;
        return;
      }
      const removeBtn = e.target.closest("[data-remove-saved]");
      if (removeBtn) {
        toggleSaved(removeBtn.dataset.removeSaved);
        return;
      }
      const openBtn = e.target.closest("[data-open-tour]");
      if (openBtn) {
        els.savedDrawer.hidden = true;
        openTourModal(openBtn.dataset.openTour);
      }
    });

    // Contact Form
    els.contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = els.contactForm.querySelector('button[type="submit"]');
      const destSelect = els.contactDestination;
      const destText = destSelect.selectedIndex > 0 ? destSelect.options[destSelect.selectedIndex].text : "";

      els.contactFeedback.hidden = true;
      els.contactFeedback.classList.remove("is-error");
      submitBtn.disabled = true;
      submitBtn.textContent = t("modal.sendingBooking");

      try {
        const res = await fetch("/api/booking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "contact",
            lang: state.lang,
            name: document.getElementById("contactName").value.trim(),
            phone: document.getElementById("contactPhone").value.trim(),
            destination: destText,
            message: document.getElementById("contactMessage").value.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || t("contact.formError"));
        }
        els.contactFeedback.textContent = `${t("contact.formSuccess")} (${data.refCode})`;
        els.contactFeedback.hidden = false;
        els.contactForm.reset();
        setTimeout(() => {
          els.contactFeedback.hidden = true;
        }, 7000);
      } catch {
        els.contactFeedback.textContent = t("contact.formError");
        els.contactFeedback.classList.add("is-error");
        els.contactFeedback.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = t("contact.formSubmit");
      }
    });

    // Scroll Behavior & Escape
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      els.header.classList.toggle("scrolled", y > 20);
      els.scrollTopBtn.hidden = y < 480;
    });
    els.scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!els.tourModal.hidden) closeTourModal();
        if (!els.savedDrawer.hidden) els.savedDrawer.hidden = true;
        if (!els.mobileNavOverlay.hidden) els.mobileNavOverlay.hidden = true;
      }
    });
  }

  // Initialize
  applyWeeklyDiscounts();
  setupHeroSlides();
  bindEvents();
  applyTheme(state.theme);
  applyLanguage(state.lang);

  setInterval(() => {
    if (applyWeeklyDiscounts()) {
      renderAll();
    }
  }, 15 * 60 * 1000);
})();
