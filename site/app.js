const state = {
  catalog: null,
  themes: [],
  activeId: null,
  activeTag: "全部",
  protocol: "https",
  viewMode: "home",
  strongContrast: false,
  toastTimer: null,
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function resolvePluginPath(entry, relPath) {
  if (!relPath) return "";
  const cleanRel = relPath.replace(/^\.?\//, "");
  if (entry.pluginDir) {
    const cleanDir = entry.pluginDir.replace(/^\.?\//, "").replace(/\/$/, "");
    return `./${cleanDir}/${cleanRel}`;
  }
  return `./${cleanRel}`;
}

function relativeLuminance(hex) {
  const clean = (hex || "#000000").replace("#", "").slice(0, 6);
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0");
  const channels = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 1900);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label || "已复制到剪贴板");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(label || "已复制到剪贴板");
  }
}

function buildInstallCommand() {
  const site = state.catalog?.site || {};
  const url = state.protocol === "ssh" ? site.sshClone : site.httpsClone;
  const repoDir = site.repoDirName || "my-antigravity-themes";
  return `git clone ${url} ~/workspace/${repoDir} && ~/workspace/${repoDir}/scripts/install.sh`;
}

function buildSingleInstallCommand(entry) {
  const target = entry?.pluginName || entry?.id || "";
  return `./scripts/install.sh ${target}`;
}

function updateInstallCommands() {
  const heroCmd = document.getElementById("hero-install-cmd");
  if (heroCmd) heroCmd.textContent = buildInstallCommand();
  const guideCmd = document.getElementById("guide-clone-code");
  if (guideCmd) {
    const site = state.catalog?.site || {};
    const url = state.protocol === "ssh" ? site.sshClone : site.httpsClone;
    const repoDir = site.repoDirName || "my-antigravity-themes";
    guideCmd.textContent = `git clone ${url} ~/workspace/${repoDir}\n~/workspace/${repoDir}/scripts/install.sh`;
  }
}

function setCssVar(name, value) {
  if (value !== undefined && value !== null) {
    document.documentElement.style.setProperty(name, String(value));
  }
}

function renderCodeSnippet(entry) {
  const codeEl = document.getElementById("mock-code-content");
  if (!codeEl) return;
  codeEl.textContent = "";

  const displayPath = entry.pluginDir
    ? `${entry.pluginDir}/${entry.themeFile}`
    : entry.themeFile;

  const tokens = [
    ["tok-comment", `// ${displayPath} — 独立插件实时加载\n`],
    ["tok-keyword", "export const "],
    ["tok-variable", "theme"],
    ["tok-operator", " = "],
    ["tok-punctuation", "{\n  "],
    ["tok-property", "plugin"],
    ["tok-punctuation", ": "],
    ["tok-string", `"${entry.pluginName || entry.id}"`],
    ["tok-punctuation", ",\n  "],
    ["tok-property", "mode"],
    ["tok-punctuation", ": "],
    ["tok-string", `"${entry.data.mode || "dark"}"`],
    ["tok-punctuation", ",\n  "],
    ["tok-property", "primary"],
    ["tok-punctuation", ": "],
    ["tok-string", `"${entry.data.seeds.primary}"`],
    ["tok-punctuation", ",\n  "],
    ["tok-property", "opacity"],
    ["tok-punctuation", ": "],
    ["tok-number", `${entry.data.wallpapers?.home?.opacity ?? 0.78}`],
    ["tok-punctuation", ",\n  "],
    ["tok-function", "apply"],
    ["tok-punctuation", ": () "],
    ["tok-operator", "=> "],
    ["tok-string", `"${entry.title}"`],
    ["tok-punctuation", "\n};"],
  ];

  for (const [cls, text] of tokens) {
    codeEl.appendChild(el("span", cls, text));
  }
}

function renderInspector(entry) {
  const seeds = entry.data.seeds;
  const syntax = entry.data.syntax || {};
  const sidebarVal = state.strongContrast ? (seeds.sidebarStrong || seeds.sidebar) : seeds.sidebar;
  const cardVal = state.strongContrast ? (seeds.cardStrong || seeds.card) : seeds.card;

  const swatchGrid = document.getElementById("swatch-grid");
  if (swatchGrid) {
    swatchGrid.textContent = "";
    const swatches = [
      ["背景 BG", seeds.background],
      ["菜单 Sidebar", sidebarVal],
      ["卡片 Card", cardVal],
      ["主色 Primary", seeds.primary],
      ["正文 FG", seeds.foreground],
      ["代码 Code", seeds.codeForeground],
      ["链接 Link", seeds.link],
      ["注释 Comment", syntax.comment || seeds.foreground],
    ];

    for (const [name, hex] of swatches) {
      if (!hex) continue;
      const btn = el("button", "swatch-btn");
      btn.type = "button";
      const chip = el("span", "swatch-chip");
      chip.style.backgroundColor = hex;
      const meta = el("span", "swatch-meta");
      meta.appendChild(el("span", "swatch-name", name));
      meta.appendChild(el("span", "swatch-hex", hex));
      btn.appendChild(chip);
      btn.appendChild(meta);
      btn.addEventListener("click", () => copyText(hex, `已复制 ${name}: ${hex}`));
      swatchGrid.appendChild(btn);
    }
  }

  const contrastList = document.getElementById("contrast-list");
  if (contrastList) {
    contrastList.textContent = "";
    const checks = [
      ["正文 / 背景", seeds.foreground, seeds.background, 4.5],
      ["正文 / 菜单栏", seeds.foreground, sidebarVal, 4.5],
      ["正文 / 对话框", seeds.foreground, cardVal, 4.5],
      ["主按钮文字", seeds.primaryForeground, seeds.primary, 4.5],
      ["代码 / 卡片", seeds.codeForeground, cardVal, 4.5],
      ["注释 / 卡片", syntax.comment || seeds.foreground, cardVal, 3.0],
    ];

    for (const [label, fg, bg, minReq] of checks) {
      const ratio = contrastRatio(fg, bg);
      const row = el("div", "contrast-row");
      row.appendChild(el("span", "", label));
      const badge = el(
        "span",
        `contrast-ratio${ratio < minReq ? " is-warn" : ""}`,
        `${ratio.toFixed(2)}:1 ${ratio >= 7 ? "AAA" : ratio >= minReq ? "AA" : "LOW"}`
      );
      row.appendChild(badge);
      contrastList.appendChild(row);
    }
  }

  const singleCmd = document.getElementById("single-install-cmd");
  if (singleCmd) {
    singleCmd.textContent = buildSingleInstallCommand(entry);
  }
}

function applyTheme(id, updateHash = true) {
  const entry = state.themes.find((t) => t.id === id) || state.themes[0];
  if (!entry) return;
  state.activeId = entry.id;

  const { seeds, syntax = {}, wallpapers = {} } = entry.data;
  setCssVar("--bg", seeds.background);
  setCssVar("--sidebar", seeds.sidebar || seeds.background);
  setCssVar("--card", seeds.card || seeds.background);
  setCssVar("--sidebar-strong", seeds.sidebarStrong || seeds.sidebar || seeds.background);
  setCssVar("--card-strong", seeds.cardStrong || seeds.card || seeds.background);
  setCssVar("--fg", seeds.foreground);
  setCssVar("--fg-muted", syntax.comment || seeds.foreground);
  setCssVar("--primary", seeds.primary);
  setCssVar("--primary-fg", seeds.primaryForeground);
  setCssVar("--code-fg", seeds.codeForeground || seeds.primary);
  setCssVar("--home-glow", seeds.homeGlow || `${seeds.primary}38`);
  setCssVar("--border", seeds.border || `${seeds.foreground}24`);
  setCssVar("--card-border", seeds.cardBorder || `${seeds.primary}4d`);
  setCssVar("--border-strong", seeds.borderStrong || seeds.border || `${seeds.foreground}38`);
  setCssVar("--card-border-strong", seeds.cardBorderStrong || seeds.cardBorder || `${seeds.primary}70`);
  setCssVar("--link", seeds.link || seeds.primary);
  setCssVar("--success", seeds.success || "#80e5b8");
  setCssVar("--warning", seeds.warning || "#f8cd7e");
  setCssVar("--error", seeds.error || "#ff8299");

  setCssVar("--active-sidebar", state.strongContrast ? "var(--sidebar-strong)" : "var(--sidebar)");
  setCssVar("--active-card", state.strongContrast ? "var(--card-strong)" : "var(--card)");
  setCssVar("--active-border", state.strongContrast ? "var(--border-strong)" : "var(--border)");
  setCssVar("--active-card-border", state.strongContrast ? "var(--card-border-strong)" : "var(--card-border)");

  for (const key of ["comment", "punctuation", "property", "tag", "constant", "number", "string", "builtin", "operator", "variable", "keyword", "function", "className"]) {
    if (syntax[key]) setCssVar(`--syn-${key}`, syntax[key]);
  }

  setCssVar("--home-wp-opacity", wallpapers.home?.opacity ?? 0.78);
  setCssVar("--chat-wp-opacity", wallpapers.chat?.opacity ?? 0.22);
  setCssVar("--col-wp-opacity", wallpapers.chatColumn?.opacity ?? 0.9);

  const homeSrc = resolvePluginPath(entry, wallpapers.home?.src);
  const chatSrc = resolvePluginPath(entry, wallpapers.chat?.src) || homeSrc;
  const colSrc = resolvePluginPath(entry, wallpapers.chatColumn?.src);

  const heroImg = document.getElementById("hero-backdrop-img");
  if (heroImg && homeSrc) heroImg.src = homeSrc;

  const mockHomeImg = document.getElementById("mock-home-wp");
  if (mockHomeImg && homeSrc) mockHomeImg.src = homeSrc;
  const mockChatImg = document.getElementById("mock-chat-wp");
  if (mockChatImg && chatSrc) mockChatImg.src = chatSrc;
  const mockColImg = document.getElementById("mock-col-wp");
  if (mockColImg) {
    mockColImg.style.display = colSrc ? "block" : "none";
    if (colSrc) mockColImg.src = colSrc;
  }

  const pillText = document.getElementById("active-theme-pill-text");
  if (pillText) pillText.textContent = `当前预览：${entry.title} (${entry.englishTitle}) · ${entry.tagline}`;

  const mockLogo = document.getElementById("mock-theme-logo");
  if (mockLogo) mockLogo.src = resolvePluginPath(entry, entry.logo);
  const mockName = document.getElementById("mock-theme-name");
  if (mockName) mockName.textContent = entry.title;
  const mockModeLabel = document.getElementById("mock-mode-label");
  if (mockModeLabel) mockModeLabel.textContent = entry.pluginName || "Dark · 独立插件";
  const mockTopTitle = document.getElementById("mock-topbar-title");
  if (mockTopTitle) mockTopTitle.textContent = entry.data.label || entry.title;
  const mockBadge = document.getElementById("mock-contrast-badge");
  if (mockBadge) mockBadge.textContent = state.strongContrast ? "Strong" : "Standard";

  const mockMain = document.getElementById("mock-main");
  if (mockMain) {
    mockMain.dataset.view = state.viewMode;
    mockMain.dataset.strong = String(state.strongContrast);
  }

  document.getElementById("mock-stage-home").hidden = state.viewMode !== "home";
  document.getElementById("mock-stage-chat").hidden = state.viewMode !== "chat";

  renderCodeSnippet(entry);
  renderInspector(entry);

  for (const card of document.querySelectorAll(".theme-card")) {
    const selected = card.dataset.id === entry.id;
    card.classList.toggle("is-selected", selected);
    const badge = card.querySelector(".card-active-badge");
    if (badge) badge.hidden = !selected;
  }

  if (updateHash && window.location.hash !== `#${entry.id}`) {
    history.replaceState(null, "", `#${entry.id}`);
  }
}

function renderFilters() {
  const filterBar = document.getElementById("filter-bar");
  if (!filterBar) return;
  filterBar.textContent = "";

  const tags = ["全部"];
  for (const t of state.themes) {
    for (const tag of t.tags || []) {
      if (!tags.includes(tag)) tags.push(tag);
    }
  }

  for (const tag of tags) {
    const btn = el("button", `filter-btn${tag === state.activeTag ? " is-active" : ""}`, tag);
    btn.type = "button";
    btn.addEventListener("click", () => {
      state.activeTag = tag;
      renderFilters();
      renderGallery();
    });
    filterBar.appendChild(btn);
  }
}

function renderGallery() {
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;
  grid.textContent = "";

  const visible = state.activeTag === "全部"
    ? state.themes
    : state.themes.filter((t) => (t.tags || []).includes(state.activeTag));

  for (const entry of visible) {
    const card = el("button", `theme-card${entry.id === state.activeId ? " is-selected" : ""}`);
    card.type = "button";
    card.dataset.id = entry.id;

    const media = el("div", "card-media");
    const wp = el("img", "card-wp");
    wp.src = resolvePluginPath(entry, entry.data.wallpapers?.home?.src || entry.logo);
    wp.alt = `${entry.title} 主题壁纸预览`;
    wp.loading = "lazy";
    media.appendChild(wp);
    media.appendChild(el("div", "card-media-fade"));

    const activeBadge = el("span", "card-active-badge", "当前预览");
    activeBadge.hidden = entry.id !== state.activeId;
    media.appendChild(activeBadge);

    if (entry.series) {
      media.appendChild(el("span", "card-series-badge", entry.series));
    }

    const body = el("div", "card-body");
    const head = el("div", "card-head");
    const logo = el("img", "card-logo");
    logo.src = resolvePluginPath(entry, entry.logo);
    logo.alt = "";
    const titleWrap = el("div");
    titleWrap.appendChild(el("h3", "card-title", entry.title));
    titleWrap.appendChild(el("div", "card-en", entry.englishTitle));
    head.appendChild(logo);
    head.appendChild(titleWrap);

    body.appendChild(head);
    body.appendChild(el("p", "card-tagline", entry.tagline));
    body.appendChild(el("p", "card-desc", entry.description));

    const footer = el("div", "card-footer");
    const dots = el("div", "palette-dots");
    const s = entry.data.seeds;
    for (const c of [s.sidebar, s.background, s.card, s.primary, s.link].filter(Boolean)) {
      const d = el("span");
      d.style.backgroundColor = c;
      d.title = c;
      dots.appendChild(d);
    }
    const tagsWrap = el("div", "card-tags");
    for (const tg of (entry.tags || []).slice(0, 3)) {
      tagsWrap.appendChild(el("span", "tag-chip", tg));
    }
    footer.appendChild(dots);
    footer.appendChild(tagsWrap);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);
    card.addEventListener("click", () => {
      applyTheme(entry.id, true);
      showToast(`已切换预览：${entry.title}`);
    });
    grid.appendChild(card);
  }
}

function bindControls() {
  document.querySelectorAll(".proto-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.protocol = btn.dataset.proto;
      document.querySelectorAll(".proto-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      updateInstallCommands();
    });
  });

  const heroCopyBtn = document.getElementById("hero-copy-btn");
  if (heroCopyBtn) {
    heroCopyBtn.addEventListener("click", () => copyText(buildInstallCommand(), "已复制全量安装命令"));
  }

  const singleCopyBtn = document.getElementById("single-copy-btn");
  if (singleCopyBtn) {
    singleCopyBtn.addEventListener("click", () => {
      const entry = state.themes.find((t) => t.id === state.activeId);
      if (entry) copyText(buildSingleInstallCommand(entry), `已复制单装命令：${entry.pluginName || entry.id}`);
    });
  }

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.viewMode = btn.dataset.view;
      document.querySelectorAll(".seg-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      applyTheme(state.activeId, false);
    });
  });

  const strongToggle = document.getElementById("strong-contrast-toggle");
  if (strongToggle) {
    strongToggle.addEventListener("change", () => {
      state.strongContrast = strongToggle.checked;
      applyTheme(state.activeId, false);
    });
  }

  window.addEventListener("hashchange", () => {
    const hashId = window.location.hash.replace(/^#/, "");
    if (hashId && state.themes.some((t) => t.id === hashId)) {
      applyTheme(hashId, false);
    }
  });
}

async function init() {
  bindControls();
  try {
    const catalogRes = await fetch("./catalog.json", { cache: "no-store" });
    if (!catalogRes.ok) throw new Error(`HTTP ${catalogRes.status}`);
    const catalog = await catalogRes.json();
    state.catalog = catalog;

    const site = catalog.site || {};
    if (site.title) {
      document.getElementById("brand-title").textContent = site.title;
      document.getElementById("footer-brand").textContent = site.title;
      document.title = `${site.title} · ${site.subtitle || ""}`;
    }
    if (site.subtitle) document.getElementById("site-subtitle").textContent = site.subtitle;
    if (site.description) document.getElementById("site-description").textContent = site.description;
    if (site.repo) {
      document.getElementById("nav-repo-link").href = site.repo;
      const footerLink = document.getElementById("footer-repo-link");
      footerLink.href = site.repo;
      footerLink.textContent = site.repo.replace(/^https?:\/\/github\.com\//, "");
    }

    const loaded = await Promise.all(
      (catalog.themes || []).map(async (meta) => {
        const themeUrl = resolvePluginPath(meta, meta.themeFile);
        const res = await fetch(themeUrl, { cache: "no-store" });
        if (!res.ok) throw new Error(`加载 ${themeUrl} 失败 (HTTP ${res.status})`);
        const data = await res.json();
        return { ...meta, data };
      })
    );
    state.themes = loaded;
    document.getElementById("theme-count").textContent = `${loaded.length} 套主题`;
    updateInstallCommands();
    renderFilters();
    renderGallery();

    const hashId = window.location.hash.replace(/^#/, "");
    const initialId = loaded.some((t) => t.id === hashId)
      ? hashId
      : (site.defaultThemeId || loaded[0]?.id);
    if (initialId) applyTheme(initialId, false);
  } catch (err) {
    const banner = document.getElementById("error-banner");
    if (banner) {
      banner.hidden = false;
      banner.textContent = `无法加载主题配置：${err.message}。若在本地查看，请通过 HTTP 服务器访问（例如 python3 -m http.server）而非直接双击打开 file://。`;
    }
  }
}

init();
