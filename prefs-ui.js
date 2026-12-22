// Panneau de personnalisation ChocoScan (Classique, Cyberpunk, Frutiger Aero,
// couleur d'accent RGB 0-255, police, taille du texte, arrondis) pour le portfolio.
(function () {
  "use strict";

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
      else if (k === "class") node.className = v;
      else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c != null) node.append(c instanceof Node ? c : String(c));
    }
    return node;
  }

  function isEn() {
    return (localStorage.getItem("lang") || "fr") === "en";
  }

  function showToast(msg) {
    let t = document.getElementById("choco-toast");
    if (!t) {
      t = el("div", { id: "choco-toast", role: "status", "aria-live": "polite" });
      document.body.append(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function openPrefsDialog() {
    if (!window.ChocoUI) return;
    const dlg = document.getElementById("dlg-prefs");
    const body = document.getElementById("prefs-body");
    const titleEl = document.getElementById("prefs-title");
    const closeBtn = document.getElementById("prefs-close");
    if (!dlg || !body) return;

    const en = isEn();
    if (titleEl) titleEl.textContent = en ? "🎨 Appearance" : "🎨 Apparence";
    if (closeBtn) closeBtn.textContent = en ? "Close" : "Fermer";

    let state = ChocoUI.load();
    const [minSize, maxSize] = ChocoUI.LIMITS.fontSize;
    const [minRad, maxRad] = ChocoUI.LIMITS.radius;

    const codes = el("span", { class: "prefs-codes" });
    const contrastEl = el("span", { class: "prefs-contrast" });
    const swatch = el("div", { class: "prefs-swatch", "aria-hidden": "true" }, "Aa");

    const picker = el("input", {
      type: "color",
      id: "pref-color-picker",
      class: "prefs-picker",
      title: en ? "Accent color picker" : "Pipette couleur d'accent",
      "aria-label": en ? "Accent color picker" : "Pipette couleur d'accent",
    });
    const colorText = el("input", {
      type: "text",
      id: "pref-color-text",
      autocomplete: "off",
      spellcheck: "false",
      placeholder: "255 255 0 · 255, 255, 0 · rgb(255, 255, 0) · #ffff00",
      "aria-label": en ? "Accent color free input (RGB or hex)" : "Couleur d'accent en saisie libre (RGB ou hexadécimal)",
    });

    const channels = {};
    const chDefs = en
      ? [["r", "R", "Red"], ["g", "G", "Green"], ["b", "B", "Blue"]]
      : [["r", "R", "Rouge"], ["g", "G", "Vert"], ["b", "B", "Bleu"]];

    const fontSelect = el("select", { id: "pref-font", "aria-label": en ? "Font family" : "Police d'écriture" },
      ChocoUI.FONTS.map((f) => el("option", { value: f.id }, en ? f.labelEn : f.label)));
    const fontHelp = el("span", { class: "prefs-muted" });

    const sizeVal = el("span", { class: "prefs-val" });
    const sizeRange = el("input", {
      type: "range",
      id: "pref-font-size",
      min: String(minSize),
      max: String(maxSize),
      step: "1",
      "aria-label": en ? "Text size" : "Taille du texte",
    });

    const radiusVal = el("span", { class: "prefs-val" });
    const radiusRange = el("input", {
      type: "range",
      id: "pref-radius",
      min: String(minRad),
      max: String(maxRad),
      step: "1",
      "aria-label": en ? "Border radius" : "Arrondi des bordures",
    });

    const styleCards = ChocoUI.STYLES.map((st) => {
      const p = st.preset;
      const ci = ChocoUI.contrastInfo(p.r, p.g, p.b);
      const check = el("span", { class: "style-check", hidden: true }, "✓");
      const label = en ? st.labelEn : st.label;
      const desc = en ? st.descEn : st.desc;
      const btn = el("button", {
        type: "button",
        class: "style-card",
        "data-style": st.id,
        "data-style-pick": st.id,
        title: desc,
        onclick: () => {
          state = ChocoUI.presetFor(st.id, state.fontSize);
          commit("style");
        },
      },
        el("div", { class: "style-dots", "aria-hidden": "true" },
          el("span", { class: "style-dot style-dot-accent" }),
          el("span", { class: "style-dot style-dot-ok" }),
          el("span", { class: "style-dot style-dot-warn" }),
          el("span", { class: "style-dot style-dot-run" })),
        el("div", { class: "style-card-box" },
          el("strong", {}, label),
          el("span", {}, desc)),
        el("div", { class: "style-card-bar", "aria-hidden": "true" },
          el("span", { class: "style-card-btn" }, en ? "Explore" : "Explorer"),
          el("code", { class: "style-card-term" }, "ChocoScan")),
        check);
      btn.style.setProperty("--accent-r", String(p.r));
      btn.style.setProperty("--accent-g", String(p.g));
      btn.style.setProperty("--accent-b", String(p.b));
      btn.style.setProperty("--accent-contrast", ci.color);
      btn.style.setProperty("--radius", `${p.radius}px`);
      return { id: st.id, btn, check };
    });

    function sync(source) {
      const hex = ChocoUI.rgbToHex(state.r, state.g, state.b);
      const ci = ChocoUI.contrastInfo(state.r, state.g, state.b);
      for (const sc of styleCards) {
        const on = sc.id === state.style;
        sc.btn.classList.toggle("active", on);
        sc.check.hidden = !on;
      }
      codes.textContent = `rgb(${state.r}, ${state.g}, ${state.b}) · ${hex}`;
      contrastEl.textContent = (en ? "Auto contrast: " : "Contraste auto : ") + `${ci.color} (${ci.ratio.toFixed(1)}:1)`;
      if (source !== "picker") picker.value = hex;
      if (source !== "text") colorText.value = `${state.r} ${state.g} ${state.b}`;
      for (const [key] of chDefs) {
        if (source !== `range-${key}`) channels[key].range.value = String(state[key]);
        if (source !== `num-${key}`) channels[key].num.value = String(state[key]);
      }
      fontSelect.value = state.font;
      const fObj = ChocoUI.FONTS.find((f) => f.id === state.font);
      fontHelp.textContent = fObj ? (en ? fObj.helpEn : fObj.help) : "";
      sizeRange.value = String(state.fontSize);
      sizeVal.textContent = `${state.fontSize}px`;
      radiusRange.value = String(state.radius);
      radiusVal.textContent = `${state.radius}px`;
    }

    function commit(source) {
      state = ChocoUI.save(state);
      sync(source);
    }

    const onPicker = () => {
      const parsed = ChocoUI.parseColor(picker.value);
      if (!parsed) return;
      state = { ...state, ...parsed };
      commit("picker");
    };
    picker.addEventListener("input", onPicker);
    picker.addEventListener("change", onPicker);

    colorText.addEventListener("input", () => {
      const raw = colorText.value.trim();
      if (!raw) return;
      const parsed = ChocoUI.parseColor(raw);
      if (parsed) {
        state = { ...state, ...parsed };
        commit("text");
      }
    });
    const normalizeText = () => {
      const parsed = ChocoUI.parseColor(colorText.value);
      if (parsed) {
        state = { ...state, ...parsed };
        commit("normalize");
      } else {
        sync("normalize");
      }
    };
    colorText.addEventListener("blur", normalizeText);
    colorText.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); normalizeText(); }
    });

    const chRows = chDefs.map(([key, short, label]) => {
      const range = el("input", {
        type: "range",
        id: `pref-${key}-range`,
        min: "0",
        max: "255",
        step: "1",
        "aria-label": `${label} (slider)`,
      });
      const num = el("input", {
        type: "number",
        id: `pref-${key}-num`,
        min: "0",
        max: "255",
        step: "1",
        inputmode: "numeric",
        "aria-label": `${label} (0-255)`,
      });
      range.addEventListener("input", () => {
        state = { ...state, [key]: ChocoUI.clamp(range.value, 0, 255, state[key]) };
        commit(`range-${key}`);
      });
      num.addEventListener("input", () => {
        if (num.value.trim() === "") return;
        state = { ...state, [key]: ChocoUI.clamp(num.value, 0, 255, state[key]) };
        commit(`num-${key}`);
      });
      const normalizeNum = () => {
        if (num.value.trim() !== "") {
          state = { ...state, [key]: ChocoUI.clamp(num.value, 0, 255, state[key]) };
          commit("normalize");
        } else {
          num.value = String(state[key]);
        }
      };
      num.addEventListener("blur", normalizeNum);
      num.addEventListener("change", normalizeNum);
      channels[key] = { range, num };
      return el("div", { class: `prefs-ch prefs-ch-${key}` },
        el("span", { class: "prefs-ch-lbl", title: label }, short),
        range,
        num);
    });

    fontSelect.addEventListener("change", () => {
      state = { ...state, font: fontSelect.value };
      commit("font");
    });
    sizeRange.addEventListener("input", () => {
      state = { ...state, fontSize: ChocoUI.clamp(sizeRange.value, minSize, maxSize, state.fontSize) };
      commit("fontSize");
    });
    radiusRange.addEventListener("input", () => {
      state = { ...state, radius: ChocoUI.clamp(radiusRange.value, minRad, maxRad, state.radius) };
      commit("radius");
    });

    const resetBtn = el("button", {
      type: "button",
      id: "pref-reset",
      class: "prefs-btn-ghost",
      onclick: () => {
        state = ChocoUI.reset();
        sync("reset");
        showToast(en ? "Appearance reset to ChocoScan Classic" : "Apparence réinitialisée (ChocoScan Classique)");
      },
    }, en ? "Reset" : "Réinitialiser");

    body.replaceChildren(
      el("div", { class: "prefs-wrap" },
        el("div", { class: "prefs-sec" },
          el("div", { class: "prefs-sec-head" },
            el("h4", {}, en ? "ChocoScan Theme" : "Thème ChocoScan"),
            el("span", { class: "prefs-muted" }, en ? "Visual atmosphere (freely customizable below)" : "Ambiance visuelle (personnalisable librement ci-dessous)")),
          el("div", { class: "style-grid" }, styleCards.map((sc) => sc.btn))),

        el("div", { class: "prefs-preview" },
          el("div", { class: "prefs-swatch-wrap" },
            swatch,
            el("div", { class: "prefs-meta" }, codes, contrastEl)),
          el("div", { class: "prefs-demo", "aria-hidden": "true" },
            el("span", { class: "prefs-demo-btn" }, en ? "Contact" : "Contacter"),
            el("span", { class: "prefs-demo-chip" }, en ? "Active" : "Actif"),
            el("span", { class: "prefs-demo-link" }, en ? "Link" : "Lien"),
            el("span", { class: "prefs-demo-bar" }, el("span")))),

        el("div", { class: "prefs-sec" },
          el("div", { class: "prefs-sec-head" },
            el("h4", {}, en ? "Accent color (RGB 0–255)" : "Couleur d'accent (RGB 0–255)"),
            el("span", { class: "prefs-muted" }, en ? "Buttons, focus, links, badges & highlights" : "Boutons, focus, liens, badges et surlignages")),
          el("div", { class: "prefs-color-top" },
            picker,
            el("div", { class: "prefs-text-wrap" },
              colorText,
              el("span", { class: "prefs-muted" }, en
                ? "Accepted formats: 255 255 0 · 255, 255, 0 · rgb(255, 255, 0) · #ffff00 · #ff0"
                : "Formats acceptés : 255 255 0 · 255, 255, 0 · rgb(255, 255, 0) · #ffff00 · #ff0"))),
          el("div", { class: "prefs-channels" }, chRows)),

        el("div", { class: "prefs-sec" },
          el("div", { class: "prefs-sec-head" },
            el("h4", {}, en ? "Typography & geometry" : "Typographie et interface")),
          el("div", { class: "prefs-grid" },
            el("div", { class: "prefs-field" },
              el("div", { class: "prefs-field-head" }, el("span", {}, en ? "Font family" : "Police d'écriture")),
              fontSelect,
              fontHelp),
            el("div", { class: "prefs-field" },
              el("div", { class: "prefs-field-head" }, el("span", {}, en ? "Text size" : "Taille du texte"), sizeVal),
              sizeRange,
              el("div", { class: "prefs-scale" }, el("span", {}, `${minSize}px`), el("span", {}, `${maxSize}px`))),
            el("div", { class: "prefs-field" },
              el("div", { class: "prefs-field-head" }, el("span", {}, en ? "Border radius" : "Arrondi des bordures"), radiusVal),
              radiusRange,
              el("div", { class: "prefs-scale" }, el("span", {}, `${minRad}px`), el("span", {}, `${maxRad}px`))))),

        el("div", { class: "prefs-foot" },
          el("span", { class: "prefs-muted" }, en
            ? "Automatically saved in your browser."
            : "Sauvegardé automatiquement dans ce navigateur."),
          resetBtn)));

    sync("init");
    if (!dlg.open) dlg.showModal();
  }

  function syncNavLabel() {
    const lbl = document.getElementById("prefs-nav-label");
    if (lbl) lbl.textContent = isEn() ? "Appearance" : "Apparence";
  }

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("prefsBtn");
    if (btn) btn.addEventListener("click", openPrefsDialog);
    const dlg = document.getElementById("dlg-prefs");
    const closeBtn = document.getElementById("prefs-close");
    if (closeBtn && dlg) closeBtn.addEventListener("click", () => dlg.close());
    if (dlg) {
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) dlg.close();
      });
    }
    const langBtn = document.getElementById("langToggle");
    if (langBtn) langBtn.addEventListener("click", () => setTimeout(syncNavLabel, 0));
    syncNavLabel();
  });
})();
