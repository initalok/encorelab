(() => {
  "use strict";

  const DATA_URL = "../../data/inventory.json";

  const state = {
    config: {},
    items: [],
    category: "All",
    availableOnly: false,
  };

  const els = {
    title: document.getElementById("store-title"),
    shippingNote: document.getElementById("shipping-note"),
    availableToggle: document.getElementById("available-only"),
    filters: document.getElementById("category-filters"),
    grid: document.getElementById("product-grid"),
    status: document.getElementById("status-message"),
    adminBar: document.getElementById("admin-bar"),
    copyBtn: document.getElementById("copy-drop-btn"),
    copyStatus: document.getElementById("copy-status"),
    dropPreview: document.getElementById("drop-preview"),
  };

  function isAdminMode() {
    const params = new URLSearchParams(window.location.search);
    return params.get("admin") === "1";
  }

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
    const message = `Hi, I want ${item.sku} (${item.title}) - ₹${item.price_inr}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  function buildPublicLink() {
    const url = new URL(window.location.href);
    url.searchParams.delete("admin");
    return url.toString();
  }

  function formatDropText() {
    const available = state.items.filter((item) => item.status === "available");
    const link = buildPublicLink();
    const lines = available.map(
      (item) =>
        `${item.sku} | ${item.title} | ${item.pit_to_pit_in}"×${item.length_in}" | ₹${formatPrice(item.price_inr)} | ${link}#${encodeURIComponent(item.sku)}`
    );
    return lines.join("\n");
  }

  function getFilteredItems() {
    return state.items.filter((item) => {
      if (state.availableOnly && item.status !== "available") return false;
      if (state.category !== "All" && item.category !== state.category) return false;
      return true;
    });
  }

  function createPlaceholder(sku) {
    const div = document.createElement("div");
    div.className = "placeholder";
    div.textContent = `${sku} · Photo Pending`;
    return div;
  }

  function renderCard(item) {
    const isAvailable = item.status === "available";
    const article = document.createElement("article");
    article.className = isAvailable ? "card" : "card is-sold";
    article.id = String(item.sku || "");

    const media = document.createElement("div");
    media.className = "media";

    if (item.photo && String(item.photo).trim() !== "") {
      const img = document.createElement("img");
      img.src = item.photo;
      img.alt = item.title || item.sku;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        img.replaceWith(createPlaceholder(item.sku));
      });
      media.appendChild(img);
    } else {
      media.appendChild(createPlaceholder(item.sku));
    }

    if (!isAvailable) {
      const badge = document.createElement("span");
      badge.className = "sold-badge";
      badge.textContent = "Sold";
      media.appendChild(badge);
    }

    const body = document.createElement("div");
    body.className = "body";

    const sku = document.createElement("p");
    sku.className = "sku";
    sku.textContent = item.sku;

    const title = document.createElement("h2");
    title.className = "item-title";
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${item.pit_to_pit_in}" × ${item.length_in}" · ${item.condition}`;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = `₹${formatPrice(item.price_inr)}`;

    const btn = isAvailable ? document.createElement("a") : document.createElement("span");
    btn.className = isAvailable ? "buy-btn" : "buy-btn is-disabled";
    if (isAvailable) {
      btn.href = buildWhatsAppUrl(item);
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
      btn.textContent = "Buy via WhatsApp (Prepaid)";
    } else {
      btn.setAttribute("aria-disabled", "true");
      btn.textContent = "Sold";
    }

    body.append(sku, title, meta, price, btn);
    article.append(media, body);
    return article;
  }

  function renderFilters() {
    const categories = ["All", ...new Set(state.items.map((item) => item.category).filter(Boolean)).values()];
    const fragment = document.createDocumentFragment();

    for (const cat of categories) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill";
      btn.textContent = cat;
      btn.setAttribute("aria-pressed", String(state.category === cat));
      btn.addEventListener("click", () => {
        state.category = cat;
        renderFilters();
        renderGrid();
      });
      fragment.appendChild(btn);
    }

    els.filters.replaceChildren(fragment);
  }

  function renderGrid() {
    const visible = getFilteredItems();
    if (visible.length === 0) {
      els.grid.replaceChildren();
      els.status.textContent = "No items match this filter.";
      els.status.hidden = false;
      return;
    }

    els.status.hidden = true;
    const fragment = document.createDocumentFragment();
    for (const item of visible) {
      fragment.appendChild(renderCard(item));
    }
    els.grid.replaceChildren(fragment);
  }

  async function copyDropText() {
    const text = formatDropText();
    els.dropPreview.value = text;
    els.dropPreview.hidden = false;

    try {
      await navigator.clipboard.writeText(text);
      els.copyStatus.textContent = "Copied!";
    } catch {
      els.dropPreview.select();
      const ok = document.execCommand && document.execCommand("copy");
      els.copyStatus.textContent = ok ? "Copied!" : "Ready to copy below";
    }
  }

  async function init() {
    if (isAdminMode()) {
      els.adminBar.hidden = false;
      els.copyBtn.addEventListener("click", copyDropText);
    }

    els.availableToggle.addEventListener("change", (event) => {
      state.availableOnly = Boolean(event.target.checked);
      renderGrid();
    });

    try {
      const res = await fetch(DATA_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      state.config = data.config || {};
      const allItems = Array.isArray(data.items) ? data.items : [];
      state.items = allItems.filter((item) => item.track === "minmax" || item.track === "both");

      if (state.config.store_name) {
        els.title.textContent = state.config.store_name;
      }
      if (state.config.shipping_note) {
        els.shippingNote.textContent = state.config.shipping_note;
      }

      renderFilters();
      renderGrid();
    } catch (err) {
      els.status.textContent = "Unable to load inventory right now.";
      els.status.hidden = false;
      console.error("Failed to load inventory.json:", err);
    }
  }

  init();
})();
