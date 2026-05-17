import {
	App,
	Modal,
	Plugin,
	TFile,
	normalizePath,
} from "obsidian";
import {
	DEFAULT_SETTINGS,
	FloatingScreenPreviewSettingTab,
	parseFrontmatterKeyList,
	type FloatingScreenPreviewSettings,
} from "./settings";

const IMAGE_EXTENSIONS = new Set([
	"png",
	"jpg",
	"jpeg",
	"gif",
	"webp",
	"svg",
	"bmp",
]);

function isImageFile(file: TFile): boolean {
	const ext = file.extension?.toLowerCase() ?? "";
	return IMAGE_EXTENSIONS.has(ext);
}

/** Первая непустая строка внутри блока — путь или ссылка. */
function extractFromFencedBlock(
	content: string,
	language: string,
): string | null {
	const esc = language.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const re = new RegExp(
		"```" + esc + "\\s*\\r?\\n([\\s\\S]*?)\\r?\\n```",
		"i",
	);
	const m = content.match(re);
	if (!m) return null;
	const firstLine = m[1]
		.trim()
		.split(/\r?\n/)
		.find((line) => line.trim().length > 0);
	return firstLine?.trim() ?? null;
}

function stripQuotes(s: string): string {
	const t = s.trim();
	if (
		(t.startsWith('"') && t.endsWith('"')) ||
		(t.startsWith("'") && t.endsWith("'"))
	) {
		return t.slice(1, -1).trim();
	}
	return t;
}

/**
 * Разрешает строку из frontmatter или блока в файл изображения в хранилище.
 */
function resolvePreviewImageFile(
	app: App,
	sourceFile: TFile,
	rawInput: string,
): TFile | null {
	const raw = stripQuotes(rawInput);
	if (!raw) return null;

	const wikiMatch = raw.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
	if (wikiMatch) {
		const link = wikiMatch[1].trim();
		const dest = app.metadataCache.getFirstLinkpathDest(link, sourceFile.path);
		return dest instanceof TFile && isImageFile(dest) ? dest : null;
	}

	if (raw.startsWith("http://") || raw.startsWith("https://")) {
		return null;
	}

	/* Путь от корня хранилища */
	if (raw.startsWith("/")) {
		const path = normalizePath(raw.replace(/^\/+/, ""));
		const f = app.vault.getAbstractFileByPath(path);
		return f instanceof TFile && isImageFile(f) ? f : null;
	}

	const baseDir = sourceFile.parent?.path ?? "";
	const joined = normalizePath(`${baseDir}/${raw}`);
	let f = app.vault.getAbstractFileByPath(joined);
	if (f instanceof TFile && isImageFile(f)) return f;

	/* Как имя вики-файла без скобок */
	const asWiki = app.metadataCache.getFirstLinkpathDest(raw, sourceFile.path);
	return asWiki instanceof TFile && isImageFile(asWiki) ? asWiki : null;
}

function frontmatterImageRef(
	frontmatter: Record<string, unknown> | undefined,
	keys: string[],
): string | null {
	if (!frontmatter) return null;
	for (const key of keys) {
		const v = frontmatter[key];
		if (v === undefined || v === null) continue;
		if (typeof v === "string" && v.trim()) return v;
		if (typeof v === "number") return String(v);
	}
	return null;
}

/** Заголовок из YAML `title:` для подписи к превью в explorer. */
function frontmatterDisplayTitle(
	frontmatter: Record<string, unknown> | undefined,
): string | null {
	if (!frontmatter) return null;
	const v = frontmatter.title;
	if (v === undefined || v === null) return null;
	if (typeof v === "string") {
		const t = stripQuotes(v.trim());
		return t.length > 0 ? t : null;
	}
	if (typeof v === "number" || typeof v === "boolean") return String(v);
	return null;
}

class ImagePreviewModal extends Modal {
	constructor(
		app: App,
		private readonly src: string,
		private readonly alt: string,
	) {
		super(app);
	}

	onOpen(): void {
		this.setTitle(this.alt);
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("fsp-modal");
		const wrap = contentEl.createDiv({ cls: "fsp-modal__wrap" });
		const img = wrap.createEl("img", {
			attr: { src: this.src, alt: this.alt },
			cls: "fsp-modal__img",
		});
		img.setAttribute("draggable", "false");
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

interface AttributeRestore {
	el: HTMLElement;
	name: string;
	value: string;
}

export default class FloatingScreenPreviewPlugin extends Plugin {
	settings: FloatingScreenPreviewSettings = DEFAULT_SETTINGS;

	private overlayRoot: HTMLDivElement | null = null;
	private overlayImg: HTMLImageElement | null = null;
	private currentImageFile: TFile | null = null;
	private refreshTimer: number | undefined;
	private hoverPreviewRoot: HTMLDivElement | null = null;
	private hoverPreviewTitle: HTMLDivElement | null = null;
	private hoverPreviewImg: HTMLImageElement | null = null;
	private hoverSourceEl: HTMLElement | null = null;
	private hoverAttributeRestores: AttributeRestore[] = [];
	private hoverToken = 0;

	async loadSettings(): Promise<void> {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<FloatingScreenPreviewSettings>,
		);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	async onload(): Promise<void> {
		await this.loadSettings();
		this.addSettingTab(new FloatingScreenPreviewSettingTab(this.app, this));

		this.registerEvent(
			this.app.workspace.on("active-leaf-change", () => {
				this.scheduleRefresh();
			}),
		);

		this.registerEvent(
			this.app.metadataCache.on("changed", (file) => {
				const active = this.app.workspace.getActiveFile();
				if (active && file.path === active.path) {
					this.scheduleRefresh();
				}
			}),
		);

		this.registerEvent(
			this.app.workspace.on("layout-change", () => {
				if (this.isRightSidebarOpen()) {
					this.hideHoverPreview();
					this.hideOverlay();
				}
				this.scheduleRefresh();
			}),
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

	onunload(): void {
		window.clearTimeout(this.refreshTimer);
		this.refreshTimer = undefined;
		this.removeOverlay();
		this.removeHoverPreview();
	}

	scheduleRefresh(): void {
		window.clearTimeout(this.refreshTimer);
		const ms = Math.max(0, this.settings.debounceMs);
		this.refreshTimer = window.setTimeout(() => {
			void this.refreshOverlay();
		}, ms);
	}

	ensureOverlay(): void {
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

	removeOverlay(): void {
		if (this.overlayRoot?.parentNode) {
			this.overlayRoot.parentNode.removeChild(this.overlayRoot);
		}
		this.overlayRoot = null;
		this.overlayImg = null;
		this.currentImageFile = null;
	}

	applyOverlayStyles(): void {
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
		el.style.boxShadow = s.shadow
			? "0 6px 24px rgba(0,0,0,0.35)"
			: "none";
		/* Видимость: только refreshOverlay / hideOverlay */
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

	applyHoverPreviewStyles(): void {
		if (!this.hoverPreviewRoot || !this.hoverPreviewImg) return;
		const s = this.settings;
		const el = this.hoverPreviewRoot;
		el.style.position = "fixed";
		el.style.zIndex = String(Math.max(s.zIndex + 1, 100000));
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
		im.style.boxShadow = s.shadow
			? "0 6px 24px rgba(0,0,0,0.35)"
			: "none";
	}

	async refreshOverlay(): Promise<void> {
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

	private hideOverlay(): void {
		this.currentImageFile = null;
		if (this.overlayRoot) {
			this.overlayRoot.style.display = "none";
		}
		if (this.overlayImg) {
			this.overlayImg.removeAttribute("src");
			this.overlayImg.alt = "";
		}
	}

	private async handlePreviewClick(): Promise<void> {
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

	private async getPreviewImageForMarkdown(file: TFile): Promise<TFile | null> {
		if (file.extension.toLowerCase() !== "md") return null;

		const keys = parseFrontmatterKeyList(this.settings.frontmatterKeys);
		const cache = this.app.metadataCache.getFileCache(file);
		let raw: string | null = frontmatterImageRef(cache?.frontmatter, keys);

		if (!raw && this.settings.enableCodeBlock) {
			try {
				const body = await this.app.vault.read(file);
				raw = extractFromFencedBlock(
					body,
					this.settings.codeBlockLanguage.trim() || "screen-preview",
				);
			} catch {
				raw = null;
			}
		}

		return raw ? resolvePreviewImageFile(this.app, file, raw) : null;
	}

	private ensureHoverPreview(): void {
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

	private removeHoverPreview(): void {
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

	private findExplorerFileEl(target: EventTarget | null): HTMLElement | null {
		if (!(target instanceof HTMLElement)) return null;
		const explorerRoot = target.closest(
			".nav-files-container, .file-explorer-view, [data-type='file-explorer']",
		);
		if (!explorerRoot) return null;
		const fileEl = target.closest(
			".nav-file-title[data-path], .tree-item-self[data-path], [data-path]",
		) as HTMLElement | null;
		if (!fileEl?.hasClass("nav-file-title") && !fileEl?.hasClass("tree-item-self")) {
			return fileEl?.closest(".nav-file-title[data-path], .tree-item-self[data-path]") ?? fileEl;
		}
		return fileEl;
	}

	private fileFromExplorerEl(el: HTMLElement): TFile | null {
		const path = el.getAttribute("data-path");
		if (!path) return null;
		const file = this.app.vault.getAbstractFileByPath(path);
		return file instanceof TFile && file.extension.toLowerCase() === "md"
			? file
			: null;
	}

	private suppressHoverAttributes(source: HTMLElement): void {
		this.restoreHoverAttributes();
		const els: HTMLElement[] = [];
		let cursor: HTMLElement | null = source;
		while (cursor && !cursor.hasClass("nav-files-container")) {
			els.push(cursor);
			cursor = cursor.parentElement;
		}
		source.querySelectorAll<HTMLElement>("[title], [aria-label]").forEach((el) => {
			els.push(el);
		});

		const seen = new Set<HTMLElement>();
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

	private restoreHoverAttributes(): void {
		for (const { el, name, value } of this.hoverAttributeRestores) {
			el.setAttribute(name, value);
		}
		this.hoverAttributeRestores = [];
	}

	private async handleExplorerMouseOver(evt: MouseEvent): Promise<void> {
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
			{ once: true },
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

	private handleExplorerMouseOut(evt: MouseEvent): void {
		if (!this.hoverSourceEl) return;
		const related = evt.relatedTarget;
		if (
			related instanceof Node &&
			this.hoverSourceEl.contains(related)
		) {
			return;
		}
		this.hideHoverPreview();
	}

	private hideHoverPreview(): void {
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
	private applyHoverTitlePlacement(clientY: number): void {
		if (!this.hoverPreviewRoot || !this.hoverPreviewImg) return;
		const titleEl = this.hoverPreviewTitle;
		const titleVisible =
			!!titleEl &&
			titleEl.style.display !== "none" &&
			(titleEl.textContent?.length ?? 0) > 0;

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

	private positionHoverPreview(evt: MouseEvent): void {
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

	private isRightSidebarOpen(): boolean {
		const workspace = this.app.workspace as unknown as {
			rightSplit?: {
				collapsed?: boolean;
				containerEl?: HTMLElement;
			};
		};

		if (typeof workspace.rightSplit?.collapsed === "boolean") {
			return !workspace.rightSplit.collapsed;
		}

		const rightSplit =
			workspace.rightSplit?.containerEl ??
			document.querySelector<HTMLElement>(".workspace-split.mod-right-split");
		if (!rightSplit) return false;

		const classList = rightSplit.classList;
		if (
			classList.contains("is-collapsed") ||
			classList.contains("is-sidedock-collapsed") ||
			classList.contains("mod-collapsed")
		) {
			return false;
		}

		const rect = rightSplit.getBoundingClientRect();
		return rect.width > 40 && rect.height > 40;
	}
}
