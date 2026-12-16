/**
 * VS Code 热门配色方案注册表与悬浮主题切换器
 * 浅色 6 套 + 深色 6 套，分别记忆偏好并在明暗切换时自动联动。
 */

export const THEME_PREF_KEY = "evf_color_theme_v1";
export const THEME_TOKENS_CACHE_KEY = "evf_color_tokens_cache_v1";

export const LIGHT_THEMES = [
  {
    id: "github-light",
    name: "GitHub Light",
    desc: "官方清爽冷灰 · 极高辨识",
    descEn: "Crisp cool gray · high legibility",
    tokens: {
      "--bg": "#FFFFFF",
      "--panel": "#FFFFFF",
      "--panel-subtle": "#F6F8FA",
      "--bg-hover": "#EAEEF2",
      "--text": "#1F2328",
      "--muted": "#656D76",
      "--border": "#D0D7DE",
      "--border-strong": "#AFB8C1",
      "--primary": "#0969DA",
      "--primary-hover": "#0550AE",
      "--primary-text": "#FFFFFF",
      "--accent": "#0969DA",
      "--accent-dim": "#DDF4FF",
      "--accent-border": "rgba(9, 105, 218, 0.30)",
      "--active-pill": "#DDF4FF",
      "--active-pill-text": "#0969DA",
      "--active-pill-border": "rgba(9, 105, 218, 0.45)",
      "--tab-indicator": "#0969DA",
      "--success-bg": "#DAFBE1",
      "--success-text": "#1A7F37",
      "--warn-bg": "#FFF8C5",
      "--warn-text": "#9A6700",
      "--danger-bg": "#FFEBE9",
      "--danger-text": "#CF222E",
      "--purple-bg": "#FBEFFF",
      "--purple-text": "#8250DF",
      "--tag-gray-bg": "#EFF1F3",
    },
  },
  {
    id: "one-light",
    name: "One Light Pro",
    desc: "Atom 经典柔白 · 温润均衡",
    descEn: "Classic Atom soft white · balanced",
    tokens: {
      "--bg": "#FAFAFA",
      "--panel": "#FFFFFF",
      "--panel-subtle": "#F0F0F2",
      "--bg-hover": "#E5E5E8",
      "--text": "#383A42",
      "--muted": "#696C77",
      "--border": "#DBDBDF",
      "--border-strong": "#C0C0C6",
      "--primary": "#4078F2",
      "--primary-hover": "#2B62DB",
      "--primary-text": "#FFFFFF",
      "--accent": "#4078F2",
      "--accent-dim": "rgba(64, 120, 242, 0.12)",
      "--accent-border": "rgba(64, 120, 242, 0.34)",
      "--active-pill": "rgba(64, 120, 242, 0.14)",
      "--active-pill-text": "#2B62DB",
      "--active-pill-border": "rgba(64, 120, 242, 0.44)",
      "--tab-indicator": "#4078F2",
      "--success-bg": "rgba(80, 161, 79, 0.14)",
      "--success-text": "#2E7D32",
      "--warn-bg": "rgba(193, 132, 1, 0.15)",
      "--warn-text": "#946200",
      "--danger-bg": "rgba(228, 86, 73, 0.14)",
      "--danger-text": "#C62828",
      "--purple-bg": "rgba(166, 38, 164, 0.13)",
      "--purple-text": "#8E24AA",
      "--tag-gray-bg": "#E8E8EC",
    },
  },
  {
    id: "quiet-light",
    name: "Quiet Light",
    desc: "VS Code 内置 · 淡紫护眼",
    descEn: "VS Code built-in · soft lavender",
    tokens: {
      "--bg": "#F5F5F5",
      "--panel": "#FFFFFF",
      "--panel-subtle": "#EDECF2",
      "--bg-hover": "#E3E1EB",
      "--text": "#333333",
      "--muted": "#6D6A7A",
      "--border": "#DCD9E4",
      "--border-strong": "#C4BFD2",
      "--primary": "#7A3E9D",
      "--primary-hover": "#653084",
      "--primary-text": "#FFFFFF",
      "--accent": "#7A3E9D",
      "--accent-dim": "rgba(122, 62, 157, 0.12)",
      "--accent-border": "rgba(122, 62, 157, 0.34)",
      "--active-pill": "rgba(122, 62, 157, 0.14)",
      "--active-pill-text": "#653084",
      "--active-pill-border": "rgba(122, 62, 157, 0.42)",
      "--tab-indicator": "#7A3E9D",
      "--success-bg": "rgba(68, 140, 39, 0.14)",
      "--success-text": "#36731E",
      "--warn-bg": "rgba(171, 101, 38, 0.15)",
      "--warn-text": "#8F5014",
      "--danger-bg": "rgba(170, 55, 49, 0.14)",
      "--danger-text": "#A12B25",
      "--purple-bg": "rgba(122, 62, 157, 0.14)",
      "--purple-text": "#653084",
      "--tag-gray-bg": "#E6E4EE",
    },
  },
  {
    id: "catppuccin-latte",
    name: "Catppuccin Latte",
    desc: "社区高分口碑 · 柔和奶油",
    descEn: "Community favorite · warm cream",
    tokens: {
      "--bg": "#EFF1F5",
      "--panel": "#F7F8FB",
      "--panel-subtle": "#E6E9EF",
      "--bg-hover": "#DCE0E8",
      "--text": "#4C4F69",
      "--muted": "#6C6F85",
      "--border": "#CCD0DA",
      "--border-strong": "#BCC0CC",
      "--primary": "#1E66F5",
      "--primary-hover": "#1555D6",
      "--primary-text": "#FFFFFF",
      "--accent": "#1E66F5",
      "--accent-dim": "rgba(30, 102, 245, 0.12)",
      "--accent-border": "rgba(30, 102, 245, 0.34)",
      "--active-pill": "rgba(30, 102, 245, 0.14)",
      "--active-pill-text": "#1E66F5",
      "--active-pill-border": "rgba(30, 102, 245, 0.44)",
      "--tab-indicator": "#1E66F5",
      "--success-bg": "rgba(64, 160, 43, 0.15)",
      "--success-text": "#2D7A1E",
      "--warn-bg": "rgba(223, 142, 29, 0.16)",
      "--warn-text": "#9E5E00",
      "--danger-bg": "rgba(210, 15, 57, 0.13)",
      "--danger-text": "#B91C3C",
      "--purple-bg": "rgba(136, 57, 239, 0.14)",
      "--purple-text": "#7230CA",
      "--tag-gray-bg": "#DCE0E8",
    },
  },
  {
    id: "solarized-light",
    name: "Solarized Light",
    desc: "经典低蓝光 · 护眼米黄",
    descEn: "Classic low-blue · warm parchment",
    tokens: {
      "--bg": "#FDF6E3",
      "--panel": "#FFFBF0",
      "--panel-subtle": "#EEE8D5",
      "--bg-hover": "#E4DDC8",
      "--text": "#073642",
      "--muted": "#586E75",
      "--border": "#DED7C2",
      "--border-strong": "#C9C1AA",
      "--primary": "#268BD2",
      "--primary-hover": "#1E73B0",
      "--primary-text": "#FFFFFF",
      "--accent": "#268BD2",
      "--accent-dim": "rgba(38, 139, 210, 0.13)",
      "--accent-border": "rgba(38, 139, 210, 0.35)",
      "--active-pill": "rgba(38, 139, 210, 0.15)",
      "--active-pill-text": "#1668A3",
      "--active-pill-border": "rgba(38, 139, 210, 0.45)",
      "--tab-indicator": "#268BD2",
      "--success-bg": "rgba(133, 153, 0, 0.16)",
      "--success-text": "#596800",
      "--warn-bg": "rgba(181, 137, 0, 0.16)",
      "--warn-text": "#856200",
      "--danger-bg": "rgba(220, 50, 47, 0.14)",
      "--danger-text": "#B52522",
      "--purple-bg": "rgba(108, 113, 196, 0.15)",
      "--purple-text": "#5257A8",
      "--tag-gray-bg": "#E6DFCB",
    },
  },
  {
    id: "tokyo-night-light",
    name: "Tokyo Night Light",
    desc: "雾灰靛蓝 · 清透克制",
    descEn: "Misty indigo · clean & restrained",
    tokens: {
      "--bg": "#E6E7ED",
      "--panel": "#F2F3F7",
      "--panel-subtle": "#DBDDE6",
      "--bg-hover": "#CFD2DE",
      "--text": "#343B58",
      "--muted": "#5C6382",
      "--border": "#C5C8D6",
      "--border-strong": "#AEB2C4",
      "--primary": "#34548A",
      "--primary-hover": "#284370",
      "--primary-text": "#FFFFFF",
      "--accent": "#2E5088",
      "--accent-dim": "rgba(52, 84, 138, 0.13)",
      "--accent-border": "rgba(52, 84, 138, 0.34)",
      "--active-pill": "rgba(52, 84, 138, 0.15)",
      "--active-pill-text": "#284370",
      "--active-pill-border": "rgba(52, 84, 138, 0.44)",
      "--tab-indicator": "#34548A",
      "--success-bg": "rgba(72, 94, 48, 0.15)",
      "--success-text": "#3E5824",
      "--warn-bg": "rgba(143, 94, 21, 0.15)",
      "--warn-text": "#7D500E",
      "--danger-bg": "rgba(140, 67, 81, 0.15)",
      "--danger-text": "#8C3346",
      "--purple-bg": "rgba(90, 74, 120, 0.15)",
      "--purple-text": "#5A4A78",
      "--tag-gray-bg": "#D2D5E0",
    },
  },
];

export const DARK_THEMES = [
  {
    id: "github-dimmed",
    name: "GitHub Dark Dimmed",
    desc: "低对比柔暗灰蓝 · 久看不累",
    descEn: "Soft slate dark · easy on the eyes",
    tokens: {
      "--bg": "#22272E",
      "--panel": "#2D333B",
      "--panel-subtle": "#1C2128",
      "--bg-hover": "#373E47",
      "--text": "#CDD9E5",
      "--muted": "#8B949E",
      "--border": "rgba(205, 217, 229, 0.12)",
      "--border-strong": "rgba(205, 217, 229, 0.22)",
      "--primary": "#316DCA",
      "--primary-hover": "#4184E4",
      "--primary-text": "#FFFFFF",
      "--accent": "#539BF5",
      "--accent-dim": "rgba(83, 155, 245, 0.15)",
      "--accent-border": "rgba(83, 155, 245, 0.38)",
      "--active-pill": "rgba(83, 155, 245, 0.17)",
      "--active-pill-text": "#6CB6FF",
      "--active-pill-border": "rgba(83, 155, 245, 0.46)",
      "--tab-indicator": "#539BF5",
      "--success-bg": "rgba(87, 171, 90, 0.18)",
      "--success-text": "#6BC46D",
      "--warn-bg": "rgba(198, 144, 38, 0.20)",
      "--warn-text": "#E0B450",
      "--danger-bg": "rgba(229, 83, 75, 0.18)",
      "--danger-text": "#F47067",
      "--purple-bg": "rgba(152, 110, 226, 0.20)",
      "--purple-text": "#B083F0",
      "--tag-gray-bg": "rgba(205, 217, 229, 0.09)",
    },
  },
  {
    id: "one-dark-pro",
    name: "One Dark Pro",
    desc: "VS Code 下载第一 · 炭蓝经典",
    descEn: "#1 VS Code theme · charcoal blue",
    tokens: {
      "--bg": "#282C34",
      "--panel": "#313640",
      "--panel-subtle": "#21252B",
      "--bg-hover": "#3B404D",
      "--text": "#ABB2BF",
      "--muted": "#7F848E",
      "--border": "rgba(171, 178, 191, 0.12)",
      "--border-strong": "rgba(171, 178, 191, 0.22)",
      "--primary": "#4D8CE6",
      "--primary-hover": "#61AFEF",
      "--primary-text": "#FFFFFF",
      "--accent": "#61AFEF",
      "--accent-dim": "rgba(97, 175, 239, 0.15)",
      "--accent-border": "rgba(97, 175, 239, 0.38)",
      "--active-pill": "rgba(97, 175, 239, 0.17)",
      "--active-pill-text": "#79C0FF",
      "--active-pill-border": "rgba(97, 175, 239, 0.46)",
      "--tab-indicator": "#61AFEF",
      "--success-bg": "rgba(152, 195, 121, 0.16)",
      "--success-text": "#98C379",
      "--warn-bg": "rgba(229, 192, 123, 0.17)",
      "--warn-text": "#E5C07B",
      "--danger-bg": "rgba(224, 108, 117, 0.18)",
      "--danger-text": "#E06C75",
      "--purple-bg": "rgba(198, 120, 221, 0.18)",
      "--purple-text": "#C678DD",
      "--tag-gray-bg": "rgba(171, 178, 191, 0.09)",
    },
  },
  {
    id: "dracula",
    name: "Dracula Official",
    desc: "全球传奇暗色 · 暮紫高对比",
    descEn: "Iconic dark · crisp twilight purple",
    tokens: {
      "--bg": "#282A36",
      "--panel": "#323546",
      "--panel-subtle": "#21222C",
      "--bg-hover": "#3D4054",
      "--text": "#F8F8F2",
      "--muted": "#9AA2C8",
      "--border": "rgba(248, 248, 242, 0.11)",
      "--border-strong": "rgba(248, 248, 242, 0.21)",
      "--primary": "#8B63E6",
      "--primary-hover": "#9E7AF0",
      "--primary-text": "#FFFFFF",
      "--accent": "#BD93F9",
      "--accent-dim": "rgba(189, 147, 249, 0.16)",
      "--accent-border": "rgba(189, 147, 249, 0.38)",
      "--active-pill": "rgba(189, 147, 249, 0.19)",
      "--active-pill-text": "#CAA9FA",
      "--active-pill-border": "rgba(189, 147, 249, 0.48)",
      "--tab-indicator": "#BD93F9",
      "--success-bg": "rgba(80, 250, 123, 0.14)",
      "--success-text": "#50FA7B",
      "--warn-bg": "rgba(255, 184, 108, 0.17)",
      "--warn-text": "#FFB86C",
      "--danger-bg": "rgba(255, 85, 85, 0.18)",
      "--danger-text": "#FF6E6E",
      "--purple-bg": "rgba(255, 121, 198, 0.16)",
      "--purple-text": "#FF79C6",
      "--tag-gray-bg": "rgba(248, 248, 242, 0.08)",
    },
  },
  {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    desc: "社区口碑榜首 · 温和莫兰迪",
    descEn: "Top community pick · gentle pastels",
    tokens: {
      "--bg": "#1E1E2E",
      "--panel": "#2A2B3D",
      "--panel-subtle": "#181825",
      "--bg-hover": "#313244",
      "--text": "#CDD6F4",
      "--muted": "#9399B2",
      "--border": "rgba(205, 214, 244, 0.10)",
      "--border-strong": "rgba(205, 214, 244, 0.19)",
      "--primary": "#4C7CF3",
      "--primary-hover": "#628FF7",
      "--primary-text": "#FFFFFF",
      "--accent": "#89B4FA",
      "--accent-dim": "rgba(137, 180, 250, 0.15)",
      "--accent-border": "rgba(137, 180, 250, 0.36)",
      "--active-pill": "rgba(137, 180, 250, 0.17)",
      "--active-pill-text": "#89B4FA",
      "--active-pill-border": "rgba(137, 180, 250, 0.44)",
      "--tab-indicator": "#89B4FA",
      "--success-bg": "rgba(166, 227, 161, 0.15)",
      "--success-text": "#A6E3A1",
      "--warn-bg": "rgba(249, 226, 175, 0.15)",
      "--warn-text": "#F9E2AF",
      "--danger-bg": "rgba(243, 139, 168, 0.16)",
      "--danger-text": "#F38BA8",
      "--purple-bg": "rgba(203, 166, 247, 0.16)",
      "--purple-text": "#CBA6F7",
      "--tag-gray-bg": "rgba(205, 214, 244, 0.08)",
    },
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    desc: "深靛夜色 · 清澈电蓝",
    descEn: "Deep indigo night · electric blue",
    tokens: {
      "--bg": "#1A1B26",
      "--panel": "#24283B",
      "--panel-subtle": "#16161E",
      "--bg-hover": "#2F3549",
      "--text": "#C0CAF5",
      "--muted": "#7A84A8",
      "--border": "rgba(192, 202, 245, 0.10)",
      "--border-strong": "rgba(192, 202, 245, 0.20)",
      "--primary": "#3D59A1",
      "--primary-hover": "#4D6EC2",
      "--primary-text": "#FFFFFF",
      "--accent": "#7AA2F7",
      "--accent-dim": "rgba(122, 162, 247, 0.16)",
      "--accent-border": "rgba(122, 162, 247, 0.38)",
      "--active-pill": "rgba(122, 162, 247, 0.18)",
      "--active-pill-text": "#7AA2F7",
      "--active-pill-border": "rgba(122, 162, 247, 0.46)",
      "--tab-indicator": "#7AA2F7",
      "--success-bg": "rgba(158, 206, 106, 0.16)",
      "--success-text": "#9ECE6A",
      "--warn-bg": "rgba(224, 175, 104, 0.17)",
      "--warn-text": "#E0AF68",
      "--danger-bg": "rgba(247, 118, 142, 0.17)",
      "--danger-text": "#F7768E",
      "--purple-bg": "rgba(187, 154, 247, 0.18)",
      "--purple-text": "#BB9AF7",
      "--tag-gray-bg": "rgba(192, 202, 245, 0.08)",
    },
  },
  {
    id: "nord",
    name: "Nord 北欧冰蓝",
    nameEn: "Nord",
    desc: "极地冷灰蓝 · 冷静专注",
    descEn: "Arctic frost blue · calm focus",
    tokens: {
      "--bg": "#2E3440",
      "--panel": "#3B4252",
      "--panel-subtle": "#272C36",
      "--bg-hover": "#434C5E",
      "--text": "#ECEFF4",
      "--muted": "#9AA5B8",
      "--border": "rgba(236, 239, 244, 0.10)",
      "--border-strong": "rgba(236, 239, 244, 0.20)",
      "--primary": "#5E81AC",
      "--primary-hover": "#7094BE",
      "--primary-text": "#FFFFFF",
      "--accent": "#88C0D0",
      "--accent-dim": "rgba(136, 192, 208, 0.16)",
      "--accent-border": "rgba(136, 192, 208, 0.38)",
      "--active-pill": "rgba(136, 192, 208, 0.18)",
      "--active-pill-text": "#88C0D0",
      "--active-pill-border": "rgba(136, 192, 208, 0.48)",
      "--tab-indicator": "#88C0D0",
      "--success-bg": "rgba(163, 190, 140, 0.18)",
      "--success-text": "#A3BE8C",
      "--warn-bg": "rgba(235, 203, 139, 0.18)",
      "--warn-text": "#EBCB8B",
      "--danger-bg": "rgba(191, 97, 106, 0.22)",
      "--danger-text": "#E07A84",
      "--purple-bg": "rgba(180, 142, 173, 0.20)",
      "--purple-text": "#D0A6C8",
      "--tag-gray-bg": "rgba(236, 239, 244, 0.08)",
    },
  },
];

const DEFAULT_PREFS = { light: "github-light", dark: "github-dimmed" };
const ALL_TOKEN_KEYS = Object.keys(LIGHT_THEMES[0].tokens);

export function loadThemePrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(THEME_PREF_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        light: LIGHT_THEMES.some((t) => t.id === raw.light) ? raw.light : DEFAULT_PREFS.light,
        dark: DARK_THEMES.some((t) => t.id === raw.dark) ? raw.dark : DEFAULT_PREFS.dark,
      };
    }
  } catch {}
  return { ...DEFAULT_PREFS };
}

export function applyColorPaletteForMode(mode, prefs) {
  const activePrefs = prefs || loadThemePrefs();
  const isDark = mode === "dark";
  const list = isDark ? DARK_THEMES : LIGHT_THEMES;
  const targetId = isDark ? activePrefs.dark : activePrefs.light;
  const scheme = list.find((t) => t.id === targetId) || list[0];

  const isDefault = targetId === (isDark ? DEFAULT_PREFS.dark : DEFAULT_PREFS.light);
  if (isDefault) {
    ALL_TOKEN_KEYS.forEach((k) => document.documentElement.style.removeProperty(k));
    try { localStorage.removeItem(THEME_TOKENS_CACHE_KEY); } catch {}
  } else {
    Object.entries(scheme.tokens).forEach(([k, v]) => {
      document.documentElement.style.setProperty(k, v);
    });
    try {
      localStorage.setItem(THEME_TOKENS_CACHE_KEY, JSON.stringify({ mode: isDark ? "dark" : "light", tokens: scheme.tokens }));
    } catch {}
  }
  return scheme;
}

export function initThemeSwitcher({ onSelectMode }) {
  const triggerBtns = [
    document.getElementById("paletteOpenBtn"),
    document.getElementById("mobilePaletteBtn"),
  ].filter(Boolean);
  const panel = document.getElementById("themePalettePanel");
  if (!panel) return { syncMode() {} };

  let prefs = loadThemePrefs();
  let currentTab = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";

  const headEl = panel.querySelector(".tp-head");
  const minBtn = panel.querySelector("#tpMinBtn");
  const closeBtn = panel.querySelector("#tpCloseBtn");
  const listEl = panel.querySelector("#tpList");
  const tabBtns = panel.querySelectorAll(".tp-tab");
  const resetBtn = panel.querySelector("#tpResetBtn");

  function savePrefs() {
    try { localStorage.setItem(THEME_PREF_KEY, JSON.stringify(prefs)); } catch {}
  }

  function renderList() {
    tabBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.tpTab === currentTab));
    const list = currentTab === "dark" ? DARK_THEMES : LIGHT_THEMES;
    listEl.innerHTML = "";
    const isEnLang = document.documentElement.lang === "en";
    list.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tp-item" + (prefs[currentTab] === s.id ? " is-selected" : "");
      const displayName = isEnLang ? (s.nameEn || s.name) : s.name;
      const displayDesc = isEnLang ? (s.descEn || s.desc) : s.desc;
      btn.innerHTML = `
        <div class="tp-item-meta">
          <div class="tp-item-name">${displayName}</div>
          <div class="tp-item-desc">${displayDesc}</div>
        </div>
        <span class="tp-dots" aria-hidden="true">
          <span class="tp-dot" style="background:${s.tokens["--bg"]}"></span>
          <span class="tp-dot" style="background:${s.tokens["--panel-subtle"]}"></span>
          <span class="tp-dot" style="background:${s.tokens["--text"]}"></span>
          <span class="tp-dot" style="background:${s.tokens["--primary"]}"></span>
        </span>
      `;
      btn.onclick = () => {
        prefs[currentTab] = s.id;
        savePrefs();
        if (onSelectMode) onSelectMode(currentTab);
        applyColorPaletteForMode(currentTab, prefs);
        renderList();
      };
      listEl.appendChild(btn);
    });
  }

  function openPanel() {
    currentTab = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    panel.hidden = false;
    panel.classList.remove("is-minimized");
    if (minBtn) {
      minBtn.textContent = "−";
      minBtn.title = "最小化";
    }
    renderList();
  }

  function closePanel() {
    panel.hidden = true;
  }

  triggerBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (panel.hidden) openPanel();
      else closePanel();
    });
  });

  if (closeBtn) closeBtn.onclick = closePanel;
  if (minBtn) {
    minBtn.onclick = () => {
      const isMin = panel.classList.toggle("is-minimized");
      minBtn.textContent = isMin ? "+" : "−";
      minBtn.title = isMin ? "展开面板" : "最小化";
    };
  }

  tabBtns.forEach((b) => {
    b.onclick = () => {
      currentTab = b.dataset.tpTab;
      if (onSelectMode) onSelectMode(currentTab);
      applyColorPaletteForMode(currentTab, prefs);
      renderList();
    };
  });

  if (resetBtn) {
    resetBtn.onclick = () => {
      prefs = { ...DEFAULT_PREFS };
      savePrefs();
      applyColorPaletteForMode(currentTab, prefs);
      renderList();
    };
  }

  // Draggable header (clamped inside viewport)
  let dragging = false;
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;

  headEl.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    dragging = true;
    const rect = panel.getBoundingClientRect();
    origLeft = rect.left;
    origTop = rect.top;
    startX = e.clientX;
    startY = e.clientY;
    panel.style.left = `${origLeft}px`;
    panel.style.top = `${origTop}px`;
    panel.style.right = "auto";
    headEl.setPointerCapture(e.pointerId);
  });

  headEl.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const maxLeft = Math.max(8, window.innerWidth - panel.offsetWidth - 8);
    const maxTop = Math.max(8, window.innerHeight - panel.offsetHeight - 8);
    panel.style.left = `${Math.max(8, Math.min(maxLeft, origLeft + (e.clientX - startX)))}px`;
    panel.style.top = `${Math.max(8, Math.min(maxTop, origTop + (e.clientY - startY)))}px`;
  });

  const endDrag = () => { dragging = false; };
  headEl.addEventListener("pointerup", endDrag);
  headEl.addEventListener("pointercancel", endDrag);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) closePanel();
  });

  // Apply saved palette immediately on init
  applyColorPaletteForMode(currentTab, prefs);
  renderList();

  return {
    syncMode(mode) {
      currentTab = mode === "dark" ? "dark" : "light";
      applyColorPaletteForMode(currentTab, prefs);
      if (!panel.hidden) renderList();
    },
    refresh() {
      renderList();
    },
  };
}
