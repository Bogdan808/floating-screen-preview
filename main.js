/*
THIS IS A GENERATED FILE
*/

var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => FloatingScreenPreviewPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian2 = require("obsidian");

// src/settings.ts
var import_obsidian = require("obsidian");
var DEFAULT_SETTINGS = {
  previewMaxWidthPx: 220,
  previewMaxHeightPx: 160,
  offsetTopPx: 16,
  offsetRightPx: 16,
  zIndex: 5e3,
  borderRadiusPx: 8,
  shadow: true,
  frontmatterKeys: "screen_preview, screen-preview, preview_screen, \u044D\u043A\u0440\u0430\u043D_\u043F\u0440\u0435\u0432\u044C\u044E",
  enableCodeBlock: true,
  codeBlockLanguage: "screen-preview",
  enableExplorerHoverPreview: true,
  clickAction: "modal",
  debounceMs: 120
};
function parseFrontmatterKeyList(raw) {
  return raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
}
var FloatingScreenPreviewSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Floating Screen Preview" });
    new import_obsidian.Setting(containerEl).setName("Maximum preview width (px)").setDesc("Caps the preview width; height scales proportionally.").addText(
      (text) => text.setPlaceholder("220").setValue(String(this.plugin.settings.previewMaxWidthPx)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n) || n < 40) return;
        this.plugin.settings.previewMaxWidthPx = n;
        await this.plugin.saveSettings();
        this.plugin.refreshOverlay();
        this.plugin.applyHoverPreviewStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Maximum preview height (px)").addText(
      (text) => text.setPlaceholder("160").setValue(String(this.plugin.settings.previewMaxHeightPx)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n) || n < 40) return;
        this.plugin.settings.previewMaxHeightPx = n;
        await this.plugin.saveSettings();
        this.plugin.refreshOverlay();
        this.plugin.applyHoverPreviewStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Top offset (px)").addText(
      (text) => text.setPlaceholder("16").setValue(String(this.plugin.settings.offsetTopPx)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n) || n < 0) return;
        this.plugin.settings.offsetTopPx = n;
        await this.plugin.saveSettings();
        this.plugin.applyOverlayStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Right offset (px)").addText(
      (text) => text.setPlaceholder("16").setValue(String(this.plugin.settings.offsetRightPx)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n) || n < 0) return;
        this.plugin.settings.offsetRightPx = n;
        await this.plugin.saveSettings();
        this.plugin.applyOverlayStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Z-index").setDesc("Increase this if the preview appears behind Obsidian UI.").addText(
      (text) => text.setPlaceholder("5000").setValue(String(this.plugin.settings.zIndex)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n)) return;
        this.plugin.settings.zIndex = n;
        await this.plugin.saveSettings();
        this.plugin.applyOverlayStyles();
        this.plugin.applyHoverPreviewStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Border radius (px)").addText(
      (text) => text.setPlaceholder("8").setValue(String(this.plugin.settings.borderRadiusPx)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n) || n < 0) return;
        this.plugin.settings.borderRadiusPx = n;
        await this.plugin.saveSettings();
        this.plugin.applyOverlayStyles();
        this.plugin.applyHoverPreviewStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Shadow").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.shadow).onChange(async (value) => {
        this.plugin.settings.shadow = value;
        await this.plugin.saveSettings();
        this.plugin.applyOverlayStyles();
        this.plugin.applyHoverPreviewStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Explorer hover preview").setDesc("Show the same preview when hovering Markdown files in the file explorer.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.enableExplorerHoverPreview).onChange(async (value) => {
        this.plugin.settings.enableExplorerHoverPreview = value;
        await this.plugin.saveSettings();
        this.plugin.applyHoverPreviewStyles();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Frontmatter keys").setDesc(
      "Comma-separated frontmatter field names. The first non-empty value sets the image."
    ).addTextArea(
      (text) => text.setPlaceholder("screen_preview, preview_screen").setValue(this.plugin.settings.frontmatterKeys).onChange(async (value) => {
        this.plugin.settings.frontmatterKeys = value;
        await this.plugin.saveSettings();
        this.plugin.scheduleRefresh();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Read code block").setDesc(
      `When a note contains a \`\`\`${this.plugin.settings.codeBlockLanguage}\` block, the first line inside it is treated as an image path or link.`
    ).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.enableCodeBlock).onChange(async (value) => {
        this.plugin.settings.enableCodeBlock = value;
        await this.plugin.saveSettings();
        this.plugin.scheduleRefresh();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Code block language").addText(
      (text) => text.setPlaceholder("screen-preview").setValue(this.plugin.settings.codeBlockLanguage).onChange(async (value) => {
        const v = value.trim() || "screen-preview";
        this.plugin.settings.codeBlockLanguage = v;
        await this.plugin.saveSettings();
        this.plugin.scheduleRefresh();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Click action").setDesc("Open the image file in a pane or show a larger modal preview.").addDropdown(
      (dropdown) => dropdown.addOption("modal", "Modal preview").addOption("open-pane", "Open file in pane").setValue(this.plugin.settings.clickAction).onChange(async (value) => {
        this.plugin.settings.clickAction = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Refresh delay (ms)").setDesc("Reduces flicker when switching notes quickly.").addText(
      (text) => text.setPlaceholder("120").setValue(String(this.plugin.settings.debounceMs)).onChange(async (v) => {
        const n = Number.parseInt(v, 10);
        if (!Number.isFinite(n) || n < 0) return;
        this.plugin.settings.debounceMs = n;
        await this.plugin.saveSettings();
      })
    );
  }
};

// src/main.ts
var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "svg",
  "bmp"
]);
function isImageFile(file) {
  const ext = file.extension?.toLowerCase() ?? "";
  return IMAGE_EXTENSIONS.has(ext);
}
function extractFromFencedBlock(content, language) {
  const esc = language.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    "```" + esc + "\\s*\\r?\\n([\\s\\S]*?)\\r?\\n```",
    "i"
  );
  const m = content.match(re);
  if (!m) return null;
  const firstLine = m[1].trim().split(/\r?\n/).find((line) => line.trim().length > 0);
  return firstLine?.trim() ?? null;
}
function stripQuotes(s) {
  const t = s.trim();
  if (t.startsWith('"') && t.endsWith('"') || t.startsWith("'") && t.endsWith("'")) {
    return t.slice(1, -1).trim();
  }
  return t;
}
function resolvePreviewImageFile(app, sourceFile, rawInput) {
  const raw = stripQuotes(rawInput);
  if (!raw) return null;
  const wikiMatch = raw.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
  if (wikiMatch) {
    const link = wikiMatch[1].trim();
    const dest = app.metadataCache.getFirstLinkpathDest(link, sourceFile.path);
    return dest instanceof import_obsidian2.TFile && isImageFile(dest) ? dest : null;
  }
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return null;
  }
  if (raw.startsWith("/")) {
    const path = (0, import_obsidian2.normalizePath)(raw.replace(/^\/+/, ""));
    const f2 = app.vault.getAbstractFileByPath(path);
    return f2 instanceof import_obsidian2.TFile && isImageFile(f2) ? f2 : null;
  }
  const baseDir = sourceFile.parent?.path ?? "";
  const joined = (0, import_obsidian2.normalizePath)(`${baseDir}/${raw}`);
  let f = app.vault.getAbstractFileByPath(joined);
  if (f instanceof import_obsidian2.TFile && isImageFile(f)) return f;
  const asWiki = app.metadataCache.getFirstLinkpathDest(raw, sourceFile.path);
  return asWiki instanceof import_obsidian2.TFile && isImageFile(asWiki) ? asWiki : null;
}
function frontmatterImageRef(frontmatter, keys) {
  if (!frontmatter) return null;
  for (const key of keys) {
    const v = frontmatter[key];
    if (v === void 0 || v === null) continue;
    if (typeof v === "string" && v.trim()) return v;
    if (typeof v === "number") return String(v);
  }
  return null;
}
function frontmatterDisplayTitle(frontmatter) {
  if (!frontmatter) return null;
  const v = frontmatter.title;
  if (v === void 0 || v === null) return null;
  if (typeof v === "string") {
    const t = stripQuotes(v.trim());
    return t.length > 0 ? t : null;
  }
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return null;
}
var ImagePreviewModal = class extends import_obsidian2.Modal {
  constructor(app, src, alt) {
    super(app);
    this.src = src;
    this.alt = alt;
  }
  onOpen() {
    this.setTitle(this.alt);
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("fsp-modal");
    const wrap = contentEl.createDiv({ cls: "fsp-modal__wrap" });
    const img = wrap.createEl("img", {
      attr: { src: this.src, alt: this.alt },
      cls: "fsp-modal__img"
    });
    img.setAttribute("draggable", "false");
  }
  onClose() {
    this.contentEl.empty();
  }
};
var FloatingScreenPreviewPlugin = class extends import_obsidian2.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    this.overlayRoot = null;
    this.overlayImg = null;
    this.currentImageFile = null;
    this.hoverPreviewRoot = null;
    this.hoverPreviewTitle = null;
    this.hoverPreviewImg = null;
    this.hoverSourceEl = null;
    this.hoverAttributeRestores = [];
    this.hoverToken = 0;
  }
  async loadSettings() {
    this.settings = Object.assign(
      {},
      DEFAULT_SETTINGS,
      await this.loadData()
    );
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new FloatingScreenPreviewSettingTab(this.app, this));
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.scheduleRefresh();
      })
    );
    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        const active = this.app.workspace.getActiveFile();
        if (active && file.path === active.path) {
          this.scheduleRefresh();
        }
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        if (this.isRightSidebarOpen()) {
          this.hideHoverPreview();
          this.hideOverlay();
        }
        this.scheduleRefresh();
      })
    );
    this.registerDomEvent(document, "mouseover", (evt) => {
      void this.handleExplorerMouseOver(evt);
    });
    this.registerDomEvent(document, "mousemove", (evt) => {
      this.positionHoverPreview(evt);
    });
    this.registerDomEvent(document, "mouseout", (evt) => {
      this.handleExplorerMouseOut(evt);
    });
    this.ensureOverlay();
    this.ensureHoverPreview();
    this.scheduleRefresh();
  }
  onunload() {
    window.clearTimeout(this.refreshTimer);
    this.refreshTimer = void 0;
    this.removeOverlay();
    this.removeHoverPreview();
  }
  scheduleRefresh() {
    window.clearTimeout(this.refreshTimer);
    const ms = Math.max(0, this.settings.debounceMs);
    this.refreshTimer = window.setTimeout(() => {
      void this.refreshOverlay();
    }, ms);
  }
  ensureOverlay() {
    if (this.overlayRoot) return;
    const root = document.createElement("div");
    root.id = "floating-screen-preview-root";
    root.setAttribute("aria-hidden", "true");
    root.className = "fsp-overlay";
    const img = document.createElement("img");
    img.className = "fsp-overlay__img";
    img.alt = "";
    img.decoding = "async";
    root.appendChild(img);
    document.body.appendChild(root);
    root.style.display = "none";
    this.overlayRoot = root;
    this.overlayImg = img;
    this.registerDomEvent(root, "click", (evt) => {
      evt.preventDefault();
      if (!this.currentImageFile) return;
      void this.handlePreviewClick();
    });
    this.applyOverlayStyles();
  }
  removeOverlay() {
    if (this.overlayRoot?.parentNode) {
      this.overlayRoot.parentNode.removeChild(this.overlayRoot);
    }
    this.overlayRoot = null;
    this.overlayImg = null;
    this.currentImageFile = null;
  }
  applyOverlayStyles() {
    if (!this.overlayRoot || !this.overlayImg) return;
    const s = this.settings;
    const el = this.overlayRoot;
    el.style.position = "fixed";
    el.style.top = `${s.offsetTopPx}px`;
    el.style.right = `${s.offsetRightPx}px`;
    el.style.left = "auto";
    el.style.bottom = "auto";
    el.style.zIndex = String(s.zIndex);
    el.style.maxWidth = `${s.previewMaxWidthPx}px`;
    el.style.maxHeight = `${s.previewMaxHeightPx}px`;
    el.style.borderRadius = `${s.borderRadiusPx}px`;
    el.style.overflow = "hidden";
    el.style.cursor = this.currentImageFile ? "pointer" : "default";
    el.style.boxShadow = s.shadow ? "0 6px 24px rgba(0,0,0,0.35)" : "none";
    el.style.lineHeight = "0";
    const im = this.overlayImg;
    im.style.width = "100%";
    im.style.height = "auto";
    im.style.maxWidth = `${s.previewMaxWidthPx}px`;
    im.style.maxHeight = `${s.previewMaxHeightPx}px`;
    im.style.objectFit = "contain";
    im.style.display = "block";
    im.style.border = "none";
    im.style.pointerEvents = "auto";
  }
  applyHoverPreviewStyles() {
    if (!this.hoverPreviewRoot || !this.hoverPreviewImg) return;
    const s = this.settings;
    const el = this.hoverPreviewRoot;
    el.style.position = "fixed";
    el.style.zIndex = String(Math.max(s.zIndex + 1, 1e5));
    el.style.maxWidth = `${s.previewMaxWidthPx}px`;
    el.style.flexDirection = "column";
    el.style.alignItems = "center";
    el.style.gap = "8px";
    el.style.background = "transparent";
    el.style.border = "none";
    el.style.borderRadius = "0";
    el.style.overflow = "visible";
    el.style.pointerEvents = "none";
    el.style.boxShadow = "none";
    const im = this.hoverPreviewImg;
    im.style.width = "auto";
    im.style.alignSelf = "center";
    im.style.height = "auto";
    im.style.maxWidth = `${s.previewMaxWidthPx}px`;
    im.style.maxHeight = `${s.previewMaxHeightPx}px`;
    im.style.objectFit = "contain";
    im.style.display = "block";
    im.style.border = "none";
    im.style.borderRadius = `${s.borderRadiusPx}px`;
    im.style.boxShadow = s.shadow ? "0 6px 24px rgba(0,0,0,0.35)" : "none";
  }
  async refreshOverlay() {
    this.ensureOverlay();
    if (this.isRightSidebarOpen()) {
      this.hideOverlay();
      return;
    }
    const file = this.app.workspace.getActiveFile();
    if (!file || file.extension.toLowerCase() !== "md") {
      this.hideOverlay();
      return;
    }
    const imageFile = await this.getPreviewImageForMarkdown(file);
    if (!imageFile || !this.overlayRoot || !this.overlayImg) {
      this.hideOverlay();
      return;
    }
    this.currentImageFile = imageFile;
    const path = this.app.vault.getResourcePath(imageFile);
    if (this.overlayImg.getAttribute("src") !== path) {
      this.overlayImg.src = path;
    }
    this.overlayImg.alt = imageFile.basename;
    this.overlayImg.title = imageFile.basename;
    this.overlayRoot.style.display = "block";
    this.applyOverlayStyles();
  }
  hideOverlay() {
    this.currentImageFile = null;
    if (this.overlayRoot) {
      this.overlayRoot.style.display = "none";
    }
    if (this.overlayImg) {
      this.overlayImg.removeAttribute("src");
      this.overlayImg.alt = "";
    }
  }
  async handlePreviewClick() {
    const img = this.currentImageFile;
    if (!img) return;
    const path = this.app.vault.getResourcePath(img);
    if (this.settings.clickAction === "open-pane") {
      const leaf = this.app.workspace.getLeaf(true);
      await leaf.openFile(img);
      return;
    }
    new ImagePreviewModal(this.app, path, img.basename).open();
  }
  async getPreviewImageForMarkdown(file) {
    if (file.extension.toLowerCase() !== "md") return null;
    const keys = parseFrontmatterKeyList(this.settings.frontmatterKeys);
    const cache = this.app.metadataCache.getFileCache(file);
    let raw = frontmatterImageRef(cache?.frontmatter, keys);
    if (!raw && this.settings.enableCodeBlock) {
      try {
        const body = await this.app.vault.read(file);
        raw = extractFromFencedBlock(
          body,
          this.settings.codeBlockLanguage.trim() || "screen-preview"
        );
      } catch {
        raw = null;
      }
    }
    return raw ? resolvePreviewImageFile(this.app, file, raw) : null;
  }
  ensureHoverPreview() {
    if (this.hoverPreviewRoot) return;
    const root = document.createElement("div");
    root.id = "floating-screen-preview-hover";
    root.className = "fsp-hover-preview";
    root.setAttribute("aria-hidden", "true");
    const title = document.createElement("div");
    title.className = "fsp-hover-preview__title";
    title.style.display = "none";
    const img = document.createElement("img");
    img.className = "fsp-hover-preview__img";
    img.alt = "";
    img.decoding = "async";
    root.appendChild(title);
    root.appendChild(img);
    document.body.appendChild(root);
    root.style.display = "none";
    this.hoverPreviewRoot = root;
    this.hoverPreviewTitle = title;
    this.hoverPreviewImg = img;
    this.applyHoverPreviewStyles();
  }
  removeHoverPreview() {
    this.restoreHoverAttributes();
    document.body.removeClass("fsp-hide-native-tooltip");
    if (this.hoverPreviewRoot?.parentNode) {
      this.hoverPreviewRoot.parentNode.removeChild(this.hoverPreviewRoot);
    }
    this.hoverPreviewRoot = null;
    this.hoverPreviewTitle = null;
    this.hoverPreviewImg = null;
    this.hoverSourceEl = null;
  }
  findExplorerFileEl(target) {
    if (!(target instanceof HTMLElement)) return null;
    const explorerRoot = target.closest(
      ".nav-files-container, .file-explorer-view, [data-type='file-explorer']"
    );
    if (!explorerRoot) return null;
    const fileEl = target.closest(
      ".nav-file-title[data-path], .tree-item-self[data-path], [data-path]"
    );
    if (!fileEl?.hasClass("nav-file-title") && !fileEl?.hasClass("tree-item-self")) {
      return fileEl?.closest(".nav-file-title[data-path], .tree-item-self[data-path]") ?? fileEl;
    }
    return fileEl;
  }
  fileFromExplorerEl(el) {
    const path = el.getAttribute("data-path");
    if (!path) return null;
    const file = this.app.vault.getAbstractFileByPath(path);
    return file instanceof import_obsidian2.TFile && file.extension.toLowerCase() === "md" ? file : null;
  }
  suppressHoverAttributes(source) {
    this.restoreHoverAttributes();
    const els = [];
    let cursor = source;
    while (cursor && !cursor.hasClass("nav-files-container")) {
      els.push(cursor);
      cursor = cursor.parentElement;
    }
    source.querySelectorAll("[title], [aria-label]").forEach((el) => {
      els.push(el);
    });
    const seen = /* @__PURE__ */ new Set();
    for (const el of els) {
      if (seen.has(el)) continue;
      seen.add(el);
      for (const name of ["title", "aria-label"]) {
        const value = el.getAttribute(name);
        if (!value) continue;
        this.hoverAttributeRestores.push({ el, name, value });
        el.removeAttribute(name);
      }
    }
  }
  restoreHoverAttributes() {
    for (const { el, name, value } of this.hoverAttributeRestores) {
      el.setAttribute(name, value);
    }
    this.hoverAttributeRestores = [];
  }
  async handleExplorerMouseOver(evt) {
    if (!this.settings.enableExplorerHoverPreview) return;
    if (this.isRightSidebarOpen()) {
      this.hideHoverPreview();
      return;
    }
    const source = this.findExplorerFileEl(evt.target);
    if (!source || source === this.hoverSourceEl) return;
    if (source.closest(".mod-right-split")) {
      this.hideHoverPreview();
      return;
    }
    this.hoverSourceEl = source;
    this.suppressHoverAttributes(source);
    const file = this.fileFromExplorerEl(source);
    if (!file) {
      this.hideHoverPreview();
      return;
    }
    const token = ++this.hoverToken;
    const imageFile = await this.getPreviewImageForMarkdown(file);
    if (token !== this.hoverToken || source !== this.hoverSourceEl) return;
    if (!imageFile || !this.hoverPreviewRoot || !this.hoverPreviewImg) {
      this.hideHoverPreview();
      return;
    }
    document.body.addClass("fsp-hide-native-tooltip");
    const src = this.app.vault.getResourcePath(imageFile);
    this.hoverPreviewImg.src = src;
    this.hoverPreviewImg.alt = imageFile.basename;
    this.hoverPreviewImg.addEventListener(
      "load",
      () => {
        if (token !== this.hoverToken || source !== this.hoverSourceEl) return;
        this.positionHoverPreview(evt);
      },
      { once: true }
    );
    const cache = this.app.metadataCache.getFileCache(file);
    const displayTitle = frontmatterDisplayTitle(cache?.frontmatter);
    if (this.hoverPreviewTitle) {
      if (displayTitle) {
        this.hoverPreviewTitle.textContent = displayTitle;
        this.hoverPreviewTitle.style.display = "block";
      } else {
        this.hoverPreviewTitle.textContent = "";
        this.hoverPreviewTitle.style.display = "none";
      }
    }
    this.hoverPreviewRoot.style.display = "flex";
    this.positionHoverPreview(evt);
  }
  handleExplorerMouseOut(evt) {
    if (!this.hoverSourceEl) return;
    const related = evt.relatedTarget;
    if (related instanceof Node && this.hoverSourceEl.contains(related)) {
      return;
    }
    this.hideHoverPreview();
  }
  hideHoverPreview() {
    this.hoverToken++;
    this.restoreHoverAttributes();
    document.body.removeClass("fsp-hide-native-tooltip");
    this.hoverSourceEl = null;
    if (this.hoverPreviewRoot) {
      this.hoverPreviewRoot.style.display = "none";
    }
    if (this.hoverPreviewImg) {
      this.hoverPreviewImg.removeAttribute("src");
      this.hoverPreviewImg.alt = "";
      this.hoverPreviewImg.style.order = "";
    }
    if (this.hoverPreviewTitle) {
      this.hoverPreviewTitle.textContent = "";
      this.hoverPreviewTitle.style.display = "none";
      this.hoverPreviewTitle.style.order = "";
    }
  }
  /**
   * Заголовок сверху от скрина, если превью в основном ниже курсора; снизу — если
   * превью сдвинули вверх (не помещается по вертикали), чтобы подпись оставалась ближе к строке файла.
   */
  applyHoverTitlePlacement(clientY) {
    if (!this.hoverPreviewRoot || !this.hoverPreviewImg) return;
    const titleEl = this.hoverPreviewTitle;
    const titleVisible = !!titleEl && titleEl.style.display !== "none" && (titleEl.textContent?.length ?? 0) > 0;
    if (!titleVisible || !titleEl) {
      this.hoverPreviewImg.style.order = "";
      return;
    }
    const rect = this.hoverPreviewRoot.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const titleBelow = midY < clientY;
    if (titleBelow) {
      titleEl.style.order = "2";
      this.hoverPreviewImg.style.order = "1";
    } else {
      titleEl.style.order = "1";
      this.hoverPreviewImg.style.order = "2";
    }
  }
  positionHoverPreview(evt) {
    if (!this.hoverPreviewRoot || this.hoverPreviewRoot.style.display === "none") {
      return;
    }
    const pad = 14;
    const root = this.hoverPreviewRoot;
    root.style.left = `${evt.clientX + pad}px`;
    root.style.top = `${evt.clientY + pad}px`;
    const rect = root.getBoundingClientRect();
    let left = evt.clientX + pad;
    let top = evt.clientY + pad;
    if (left + rect.width + pad > window.innerWidth) {
      left = evt.clientX - rect.width - pad;
    }
    if (top + rect.height + pad > window.innerHeight) {
      top = evt.clientY - rect.height - pad;
    }
    left = Math.max(pad, left);
    top = Math.max(pad, top);
    if (left + rect.width + pad > window.innerWidth) {
      left = Math.max(pad, window.innerWidth - rect.width - pad);
    }
    if (top + rect.height + pad > window.innerHeight) {
      top = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    root.style.left = `${left}px`;
    root.style.top = `${top}px`;
    this.applyHoverTitlePlacement(evt.clientY);
  }
  isRightSidebarOpen() {
    const workspace = this.app.workspace;
    if (typeof workspace.rightSplit?.collapsed === "boolean") {
      return !workspace.rightSplit.collapsed;
    }
    const rightSplit = workspace.rightSplit?.containerEl ?? document.querySelector(".workspace-split.mod-right-split");
    if (!rightSplit) return false;
    const classList = rightSplit.classList;
    if (classList.contains("is-collapsed") || classList.contains("is-sidedock-collapsed") || classList.contains("mod-collapsed")) {
      return false;
    }
    const rect = rightSplit.getBoundingClientRect();
    return rect.width > 40 && rect.height > 40;
  }
};
