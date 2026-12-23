(() => {
  "use strict";

  const DATA_URL = "../../data/inventory.json";

  const SWATCHES = [
    {
      name: "Deep Vat Indigo",
      hex: "#141E30",
      note: "Multiple dips in a fermented natural indigo bath — dark enough to read as ink indoors, blue under midday sun.",
    },
    {
      name: "Unbleached Khadi",
      hex: "#F5F1EA",
      note: "Raw hand-spun cotton left free of optical brighteners, warming slowly with water and sunlight.",
    },
    {
      name: "Weathered Stone",
      hex: "#CFC6B8",
      note: "The chalky mineral tone of washed workwear and limestone courtyards after monsoon rain.",
    },
    {
      name: "Espresso Bark",
      hex: "#332620",
      note: "Dense melton wool and dark horn buttons — grounding contrast beside faded denim and ecru shirting.",
    },
  ];

  const state = {
    config: {},
    items: [],
    mood: "alabaster",
    view: "archive",
    activeSwatch: 0,
  };

  const els = {
    root: document.documentElement,
    navArchive: document.getElementById("nav-archive"),
    navNotes: document.getElementById("nav-notes"),
    viewArchive: document.getElementById("view-archive"),
    viewNotes: document.getElementById("view-notes"),
    moodButtons: Array.from(document.querySelectorAll(".mood-btn")),
    shippingNote: document.getElementById("shipping-note"),
    archiveStatus: document.getElementById("archive-status"),
    archiveList: document.getElementById("archive-list"),
    swatchGrid: document.getElementById("swatch-grid"),
    swatchDetail: document.getElementById("swatch-detail"),
    modal: document.getElementById("inspect-modal"),
    modalClose: document.getElementById("modal-close"),
    modalSku: document.getElementById("modal-sku"),
    modalMedia: document.getElementById("modal-media"),
    modalMetaTop: document.getElementById("modal-meta-top"),
    modalTitle: document.getElementById("modal-title"),
    modalNote: document.getElementById("modal-note"),
    modalP2p: document.getElementById("modal-p2p"),
    modalLength: document.getElementById("modal-length"),
    modalCondition: document.getElementById("modal-condition"),
    modalPrice: document.getElementById("modal-price"),
    modalReserve: document.getElementById("modal-reserve"),
    modalSold: document.getElementById("modal-sold"),
  };

  function sanitizePhone(raw) {
    return String(raw || "").trim().replace(/[^0-9X]/gi, "");
  }

  function formatPrice(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num)) return "";
    return num.toLocaleString("en-IN");
  }

  function buildWhatsAppUrl(item) {
    const phone = sanitizePhone(state.config.whatsapp_number);
    const message = `Hi, I would like to reserve ${item.sku} (${item.title}) - ₹${item.price_inr} (Prepaid)`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  function setMood(mood) {
    state.mood = mood;
    els.root.setAttribute("data-mood", mood);
    for (const btn of els.moodButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.mood === mood));
    }
  }

  function setView(view) {
    state.view = view;
    const isArchive = view === "archive";
    els.viewArchive.hidden = !isArchive;
    els.viewNotes.hidden = isArchive;

    if (isArchive) {
      els.navArchive.setAttribute("aria-current", "page");
      els.navNotes.removeAttribute("aria-current");
    } else {
      els.navNotes.setAttribute("aria-current", "page");
      els.navArchive.removeAttribute("aria-current");
    }
  }

  function createPlaceholder(item) {
    const plate = document.createElement("div");
    plate.className = "placeholder-plate";

    const sku = document.createElement("span");
    sku.className = "placeholder-sku";
    sku.textContent = item.sku;

    const era = document.createElement("span");
    era.className = "placeholder-era";
    era.textContent = item.era || "Edition 001";

    plate.append(sku, era);
    return plate;
  }

  function populateMedia(container, item) {
    container.replaceChildren();
    if (item.photo && String(item.photo).trim() !== "") {
      const img = document.createElement("img");
      img.src = item.photo;
      img.alt = item.title || item.sku;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        img.replaceWith(createPlaceholder(item));
      });
      container.appendChild(img);
    } else {
      container.appendChild(createPlaceholder(item));
    }
  }

  function openModal(item) {
    const isAvailable = item.status === "available";
    els.modalSku.textContent = item.sku;
    els.modalMetaTop.textContent = [item.category, item.era].filter(Boolean).join(" · ");
    els.modalTitle.textContent = item.title;
    els.modalNote.textContent = item.note || "";
    els.modalP2p.textContent = `${item.pit_to_pit_in}"`;
    els.modalLength.textContent = `${item.length_in}"`;
    els.modalCondition.textContent = item.condition;
    els.modalPrice.textContent = `₹${formatPrice(item.price_inr)}`;
    populateMedia(els.modalMedia, item);

    if (isAvailable) {
      els.modalReserve.href = buildWhatsAppUrl(item);
      els.modalReserve.hidden = false;
      els.modalSold.hidden = true;
    } else {
      els.modalReserve.removeAttribute("href");
      els.modalReserve.hidden = true;
      els.modalSold.hidden = false;
    }

    if (typeof els.modal.showModal === "function") {
      els.modal.showModal();
    } else {
      els.modal.setAttribute("open", "");
    }
  }

  function closeModal() {
    if (typeof els.modal.close === "function") {
      els.modal.close();
    } else {
      els.modal.removeAttribute("open");
    }
  }

  function renderArchive() {
    if (state.items.length === 0) {
      els.archiveList.replaceChildren();
      els.archiveStatus.textContent = "Edition 001 is currently resting.";
      els.archiveStatus.hidden = false;
      return;
    }

    els.archiveStatus.hidden = true;
    const fragment = document.createDocumentFragment();

    for (const item of state.items) {
      const isAvailable = item.status === "available";
      const article = document.createElement("article");
      article.className = isAvailable ? "piece" : "piece is-archived";

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "piece-trigger";
      trigger.addEventListener("click", () => openModal(item));

      const media = document.createElement("div");
      media.className = "piece-media";
      populateMedia(media, item);

      const meta = document.createElement("div");
      meta.className = "piece-meta";

      const skuSpan = document.createElement("span");
      skuSpan.textContent = item.sku;

      const eraSpan = document.createElement("span");
      eraSpan.textContent = item.era || item.category || "";
      meta.append(skuSpan, eraSpan);

      const title = document.createElement("h2");
      title.className = "piece-title";
      title.textContent = item.title;

      const sub = document.createElement("p");
      sub.className = "piece-sub";
      sub.textContent = `${item.pit_to_pit_in}" × ${item.length_in}" · ${item.condition}`;

      const price = document.createElement("p");
      price.className = "piece-price";
      price.textContent = isAvailable ? `₹${formatPrice(item.price_inr)}` : "Archived";

      trigger.append(media, meta, title, sub, price);
      article.appendChild(trigger);
      fragment.appendChild(article);
    }

    els.archiveList.replaceChildren(fragment);
  }

  function renderSwatches() {
    const fragment = document.createDocumentFragment();

    SWATCHES.forEach((swatch, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn";
      btn.setAttribute("aria-pressed", String(index === state.activeSwatch));

      const block = document.createElement("span");
      block.className = "swatch-block";
      block.style.backgroundColor = swatch.hex;

      const name = document.createElement("span");
      name.className = "swatch-name";
      name.textContent = swatch.name;

      const hex = document.createElement("span");
      hex.className = "swatch-hex";
      hex.textContent = swatch.hex;

      btn.append(block, name, hex);
      btn.addEventListener("click", () => {
        state.activeSwatch = index;
        renderSwatches();
      });

      fragment.appendChild(btn);
    });

    els.swatchGrid.replaceChildren(fragment);
    const active = SWATCHES[state.activeSwatch];
    els.swatchDetail.textContent = `${active.name} (${active.hex}) — ${active.note}`;
  }

  async function init() {
    els.navArchive.addEventListener("click", () => setView("archive"));
    els.navNotes.addEventListener("click", () => setView("notes"));

    for (const btn of els.moodButtons) {
      btn.addEventListener("click", () => setMood(btn.dataset.mood));
    }

    els.modalClose.addEventListener("click", closeModal);
    els.modal.addEventListener("click", (event) => {
      if (event.target === els.modal) closeModal();
    });

    renderSwatches();
    setView("archive");

    try {
      const res = await fetch(DATA_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      state.config = data.config || {};
      const allItems = Array.isArray(data.items) ? data.items : [];
      state.items = allItems.filter(
        (item) => item.track === "flagship" || item.track === "both"
      );

      if (state.config.shipping_note) {
        els.shippingNote.textContent = state.config.shipping_note;
      }

      renderArchive();
    } catch (err) {
      els.archiveStatus.textContent = "Unable to load Edition 001 right now.";
      els.archiveStatus.hidden = false;
      console.error("Failed to load inventory.json:", err);
    }
  }

  init();
})();
