const state = {
  catalog: null,
  themes: [],
  activeId: null,
  activeTag: "全部",
  searchQuery: "",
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

function getVisibleThemes() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.themes.filter((t) => {
    const tagMatch = state.activeTag === "全部" || (t.tags || []).includes(state.activeTag);
    if (!tagMatch) return false;
    if (!q) return true;
    const haystack = [
      t.title,
      t.englishTitle,
      t.series,
      t.tagline,
      t.description,
      t.pluginName,
      t.id,
      ...(t.tags || []),
    ].filter(Boolean).join(" ").toLowerCase();
    return haystack.includes(q);
  });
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
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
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

function updatePagerLabel() {
  const label = document.getElementById("theme-index-label");
  if (!label) return;
  const list = getVisibleThemes();
  const source = list.length > 0 ? list : state.themes;
  const idx = source.findIndex((t) => t.id === state.activeId);
  if (idx >= 0) {
    label.textContent = `${idx + 1} / ${source.length}`;
  } else {
    const allIdx = state.themes.findIndex((t) => t.id === state.activeId);
    label.textContent = allIdx >= 0 ? `${allIdx + 1} / ${state.themes.length}` : `-- / --`;
  }
}

function stepTheme(delta) {
  const list = getVisibleThemes();
  const source = list.length > 0 ? list : state.themes;
  if (source.length === 0) return;
  const idx = source.findIndex((t) => t.id === state.activeId);
  const nextIdx = idx < 0
    ? 0
    : (idx + delta + source.length) % source.length;
  const target = source[nextIdx];
  applyTheme(target.id, true);
  showToast(`已切换预览：${target.title}`);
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

  const desc = document.getElementById("active-theme-desc");
  if (desc) desc.textContent = entry.description || entry.tagline || "";

  const tagsWrap = document.getElementById("active-theme-tags");
  if (tagsWrap) {
    tagsWrap.textContent = "";
    if (entry.series) tagsWrap.appendChild(el("span", "tag-chip", entry.series));
    for (const tg of entry.tags || []) {
      tagsWrap.appendChild(el("span", "tag-chip", tg));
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
  updatePagerLabel();

  for (const card of document.querySelectorAll(".theme-card")) {
    const selected = card.dataset.id === entry.id;
    card.classList.toggle("is-selected", selected);
    const badge = card.querySelector(".card-active-dot");
    if (badge) badge.hidden = !selected;
  }

  for (const chip of document.querySelectorAll(".rail-chip")) {
    const selected = chip.dataset.id === entry.id;
    chip.classList.toggle("is-selected", selected);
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
      updatePagerLabel();
    });
    filterBar.appendChild(btn);
  }
}

function renderMobileRail() {
  const rail = document.getElementById("mobile-theme-rail");
  if (!rail) return;
  rail.textContent = "";
  for (const entry of state.themes) {
    const chip = el("button", `rail-chip${entry.id === state.activeId ? " is-selected" : ""}`);
    chip.type = "button";
    chip.dataset.id = entry.id;
    const img = el("img");
    img.src = resolvePluginPath(entry, entry.logo);
    img.alt = "";
    chip.appendChild(img);
    chip.appendChild(el("span", "", entry.title));
    chip.addEventListener("click", () => {
      applyTheme(entry.id, true);
      showToast(`已切换预览：${entry.title}`);
    });
    rail.appendChild(chip);
  }
}

function renderGallery() {
  const grid = document.getElementById("gallery-grid");
  const matchCount = document.getElementById("match-count");
  if (!grid) return;
  grid.textContent = "";

  const visible = getVisibleThemes();
  if (matchCount) {
    matchCount.textContent = `${visible.length} / ${state.themes.length}`;
  }

  if (visible.length === 0) {
    const empty = el("div", "empty-state");
    empty.appendChild(el("div", "", "没有找到匹配的主题。"));
    const resetBtn = el("button", "mini-copy-btn", "重置筛选");
    resetBtn.type = "button";
    resetBtn.addEventListener("click", () => {
      state.activeTag = "全部";
      state.searchQuery = "";
      const input = document.getElementById("theme-search");
      if (input) input.value = "";
      renderFilters();
      renderGallery();
      updatePagerLabel();
    });
    empty.appendChild(resetBtn);
    grid.appendChild(empty);
    return;
  }

  for (const entry of visible) {
    const card = el("button", `theme-card${entry.id === state.activeId ? " is-selected" : ""}`);
    card.type = "button";
    card.dataset.id = entry.id;

    const media = el("div", "card-media");
    const wp = el("img", "card-wp");
    wp.src = resolvePluginPath(entry, entry.data.wallpapers?.home?.src || entry.logo);
    wp.alt = `${entry.title} 壁纸缩略图`;
    wp.loading = "lazy";
    media.appendChild(wp);

    const activeDot = el("span", "card-active-dot", "当前");
    activeDot.hidden = entry.id !== state.activeId;
    media.appendChild(activeDot);

    const body = el("div", "card-body");
    const head = el("div", "card-head");
    const logo = el("img", "card-logo");
    logo.src = resolvePluginPath(entry, entry.logo);
    logo.alt = "";
    const titleWrap = el("div", "card-title-wrap");
    titleWrap.appendChild(el("h3", "card-title", entry.title));
    if (entry.series) {
      titleWrap.appendChild(el("span", "card-series", entry.series));
    }
    head.appendChild(logo);
    head.appendChild(titleWrap);

    body.appendChild(head);
    body.appendChild(el("p", "card-tagline", entry.tagline));

    const footer = el("div", "card-footer");
    const dots = el("div", "palette-dots");
    const s = entry.data.seeds;
    for (const c of [s.sidebar, s.background, s.card, s.primary, s.link].filter(Boolean)) {
      const d = el("span");
      d.style.backgroundColor = c;
      d.title = c;
      dots.appendChild(d);
    }
    footer.appendChild(dots);
    footer.appendChild(el("span", "card-en", entry.englishTitle));
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);
    card.addEventListener("click", () => {
      applyTheme(entry.id, true);
      showToast(`已切换预览：${entry.title}`);
      if (window.innerWidth < 1060) {
        const previewEl = document.getElementById("preview");
        if (previewEl) previewEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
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

  const shareBtn = document.getElementById("share-link-btn");
  if (shareBtn) {
    shareBtn.addEventListener("click", () => copyText(window.location.href, "已复制当前主题直达链接"));
  }

  const prevBtn = document.getElementById("prev-theme-btn");
  if (prevBtn) prevBtn.addEventListener("click", () => stepTheme(-1));
  const nextBtn = document.getElementById("next-theme-btn");
  if (nextBtn) nextBtn.addEventListener("click", () => stepTheme(1));

  const searchInput = document.getElementById("theme-search");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.searchQuery = searchInput.value;
      renderGallery();
      updatePagerLabel();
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

  window.addEventListener("keydown", (ev) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      stepTheme(-1);
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      stepTheme(1);
    }
  });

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
    renderMobileRail();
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
