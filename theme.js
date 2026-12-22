// Personnalisation de l'interface (thèmes ChocoScan : Classique / Cyberpunk / Frutiger Aero,
// couleur d'accent RGB 0-255, police, taille du texte, arrondis).
// Chargé de façon synchrone dans <head> pour appliquer les préférences sauvegardées
// avant le premier rendu (anti-flash).
(function () {
  "use strict";

  const STORAGE_KEY = "chocoscan_portfolio_prefs";
  const LEGACY_KEYS = ["theme"];

  const STYLES = Object.freeze([
    Object.freeze({
      id: "classique",
      label: "Classique",
      labelEn: "Classic",
      desc: "Bleu nuit ChocoScan d'origine",
      descEn: "Original ChocoScan midnight blue",
      preset: Object.freeze({ r: 91, g: 139, b: 214, font: "dm-sans", radius: 12 }),
    }),
    Object.freeze({
      id: "cyberpunk",
      label: "Cyberpunk",
      labelEn: "Cyberpunk",
      desc: "Néon noir, grille cyber et contrastes électriques",
      descEn: "Neon black, cyber grid & electric contrast",
      preset: Object.freeze({ r: 255, g: 42, b: 133, font: "jetbrains-mono", radius: 3 }),
    }),
    Object.freeze({
      id: "frutiger-aero",
      label: "Frutiger Aero",
      labelEn: "Frutiger Aero",
      desc: "Bulles irisées, verre Aero, ciel azur et reflets aqua",
      descEn: "Iridescent bubbles, Aero glass, azure sky & aqua sheen",
      preset: Object.freeze({ r: 0, g: 168, b: 232, font: "inter", radius: 16 }),
    }),
  ]);

  const STYLE_MAP = Object.fromEntries(STYLES.map((s) => [s.id, s]));

  const DEFAULTS = Object.freeze({
    style: "classique",
    r: 91,
    g: 139,
    b: 214,
    font: "dm-sans",
    fontSize: 16,
    radius: 12,
  });

  const LIMITS = Object.freeze({
    rgb: [0, 255],
    fontSize: [13, 20],
    radius: [0, 20],
  });

  const FONTS = Object.freeze([
    Object.freeze({
      id: "dm-sans",
      label: "DM Sans + Syne (Portfolio)",
      labelEn: "DM Sans + Syne (Portfolio)",
      help: "Typographie d'origine du portfolio, moderne et expressive",
      helpEn: "Original portfolio typography, modern and expressive",
      family: '"DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
      headingFamily: '"Syne", "DM Sans", system-ui, sans-serif',
      gfont: null,
    }),
    Object.freeze({
      id: "system",
      label: "Système",
      labelEn: "System",
      help: "Police native de l'OS, rapide et sans chargement réseau",
      helpEn: "Native OS font, fast with zero network load",
      family: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, sans-serif',
      headingFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, sans-serif',
      gfont: null,
    }),
    Object.freeze({
      id: "inter",
      label: "Inter (Sans-serif moderne)",
      labelEn: "Inter (Modern sans-serif)",
      help: "Sans-serif lisible et équilibrée pour les interfaces techniques",
      helpEn: "Clean, balanced sans-serif for technical interfaces",
      family: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
      headingFamily: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
      gfont: "Inter:wght@400;500;600;700;800",
    }),
    Object.freeze({
      id: "space-grotesk",
      label: "Space Grotesk (Géométrique)",
      labelEn: "Space Grotesk (Geometric)",
      help: "Typographie géométrique moderne et structurée",
      helpEn: "Modern structured geometric typography",
      family: '"Space Grotesk", "Inter", system-ui, sans-serif',
      headingFamily: '"Space Grotesk", "Inter", system-ui, sans-serif',
      gfont: "Space+Grotesk:wght@400;500;600;700",
    }),
    Object.freeze({
      id: "jetbrains-mono",
      label: "JetBrains Mono (Terminal)",
      labelEn: "JetBrains Mono (Terminal)",
      help: "Monospace conçue pour le code, les logs et le pentest",
      helpEn: "Monospace built for code, logs, and pentesting",
      family: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      headingFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      gfont: "JetBrains+Mono:wght@400;500;600;700",
    }),
    Object.freeze({
      id: "fira-code",
      label: "Fira Code (Monospace)",
      labelEn: "Fira Code (Monospace)",
      help: "Monospace technique à chasse fixe",
      helpEn: "Technical fixed-width monospace",
      family: '"Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      headingFamily: '"Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      gfont: "Fira+Code:wght@400;500;600;700",
    }),
  ]);

  const FONT_MAP = Object.fromEntries(FONTS.map((f) => [f.id, f]));
  const HEX3_RE = /^#([0-9a-f]{3})$/i;
  const HEX6_RE = /^#?([0-9a-f]{6})$/i;
  const RGB_FN_RE = /^rgb\(\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*\)$/i;
  const TRIPLET_RE = /^(-?\d+(?:\.\d+)?)(?:\s*,\s*|\s+)(-?\d+(?:\.\d+)?)(?:\s*,\s*|\s+)(-?\d+(?:\.\d+)?)$/;

  function clamp(val, min, max, fallback) {
    const n = typeof val === "number" ? val : Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function rgbToHex(r, g, b) {
    const hex = (n) => clamp(n, 0, 255, 0).toString(16).padStart(2, "0");
    return `#${hex(r)}${hex(g)}${hex(b)}`;
  }

  function parseColor(raw) {
    if (typeof raw !== "string") return null;
    const s = raw.trim();
    if (!s) return null;

    let m = s.match(HEX3_RE);
    if (m) {
      const h = m[1];
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
      };
    }

    m = s.match(HEX6_RE);
    if (m) {
      const h = m[1];
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
      };
    }

    m = s.match(RGB_FN_RE) || s.match(TRIPLET_RE);
    if (m) {
      return {
        r: clamp(m[1], 0, 255, 0),
        g: clamp(m[2], 0, 255, 0),
        b: clamp(m[3], 0, 255, 0),
      };
    }

    return null;
  }

  function relativeLuminance(r, g, b) {
    const lin = [r, g, b].map((v) => {
      const s = clamp(v, 0, 255, 0) / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  function contrastInfo(r, g, b) {
    const lum = relativeLuminance(r, g, b);
    const darkLum = relativeLuminance(11, 14, 20);
    const ratioDark = (lum + 0.05) / (darkLum + 0.05);
    const ratioLight = (1.0 + 0.05) / (lum + 0.05);
    return ratioDark >= ratioLight
      ? { color: "#0b0e14", ratio: ratioDark }
      : { color: "#ffffff", ratio: ratioLight };
  }

  function sanitize(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      style: Object.prototype.hasOwnProperty.call(STYLE_MAP, src.style) ? src.style : DEFAULTS.style,
      r: clamp(src.r, LIMITS.rgb[0], LIMITS.rgb[1], DEFAULTS.r),
      g: clamp(src.g, LIMITS.rgb[0], LIMITS.rgb[1], DEFAULTS.g),
      b: clamp(src.b, LIMITS.rgb[0], LIMITS.rgb[1], DEFAULTS.b),
      font: Object.prototype.hasOwnProperty.call(FONT_MAP, src.font) ? src.font : DEFAULTS.font,
      fontSize: clamp(src.fontSize, LIMITS.fontSize[0], LIMITS.fontSize[1], DEFAULTS.fontSize),
      radius: clamp(src.radius, LIMITS.radius[0], LIMITS.radius[1], DEFAULTS.radius),
    };
  }

  function presetFor(styleId, currentFontSize) {
    const st = STYLE_MAP[styleId] || STYLE_MAP[DEFAULTS.style];
    return sanitize({
      style: st.id,
      ...st.preset,
      fontSize: currentFontSize != null ? currentFontSize : DEFAULTS.fontSize,
    });
  }

  function ensureFont(fontObj) {
    if (!fontObj || !fontObj.gfont || typeof document === "undefined" || !document.head) return;
    if (document.head.querySelector(`link[data-choco-font="${fontObj.id}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${fontObj.gfont}&display=swap`;
    link.dataset.chocoFont = fontObj.id;
    document.head.appendChild(link);
  }

  function apply(prefs) {
    const p = sanitize(prefs);
    const fontObj = FONT_MAP[p.font] || FONT_MAP[DEFAULTS.font];
    const contrast = contrastInfo(p.r, p.g, p.b);

    if (typeof document !== "undefined" && document.documentElement) {
      const root = document.documentElement;
      if (root.dataset) {
        root.dataset.style = p.style;
        root.dataset.theme = p.style === "frutiger-aero" ? "light" : "dark";
      }
      root.style.setProperty("--accent-r", String(p.r));
      root.style.setProperty("--accent-g", String(p.g));
      root.style.setProperty("--accent-b", String(p.b));
      root.style.setProperty("--accent-contrast", contrast.color);
      root.style.setProperty("--font-family", fontObj.family);
      root.style.setProperty("--heading-font", fontObj.headingFamily || fontObj.family);
      root.style.setProperty("--font-size", `${p.fontSize}px`);
      root.style.setProperty("--radius", `${p.radius}px`);
    }
    ensureFont(fontObj);
    return p;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return sanitize(DEFAULTS);
      return sanitize(JSON.parse(raw));
    } catch (e) {
      return sanitize(DEFAULTS);
    }
  }

  function save(prefs) {
    const p = apply(prefs);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch (e) {
      /* stockage indisponible */
    }
    return p;
  }

  function reset() {
    return save(DEFAULTS);
  }

  const api = {
    STORAGE_KEY,
    STYLES,
    DEFAULTS,
    LIMITS,
    FONTS,
    clamp,
    rgbToHex,
    parseColor,
    relativeLuminance,
    contrastInfo,
    sanitize,
    presetFor,
    apply,
    load,
    save,
    reset,
  };

  if (typeof window !== "undefined") {
    window.ChocoUI = api;
    apply(load());
  }
})();
