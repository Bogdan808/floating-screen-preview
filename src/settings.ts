import { App, Plugin, PluginSettingTab, Setting } from "obsidian";

/** Минимальный контракт плагина для вкладки настроек (без циклического импорта). */
export interface FloatingScreenPreviewPluginLike {
	settings: FloatingScreenPreviewSettings;
	saveSettings(): Promise<void>;
	refreshOverlay(): void;
	applyOverlayStyles(): void;
	applyHoverPreviewStyles(): void;
	scheduleRefresh(): void;
}

export type ClickAction = "open-pane" | "modal";

export interface FloatingScreenPreviewSettings {
	previewMaxWidthPx: number;
	previewMaxHeightPx: number;
	offsetTopPx: number;
	offsetRightPx: number;
	zIndex: number;
	borderRadiusPx: number;
	shadow: boolean;
	frontmatterKeys: string;
	enableCodeBlock: boolean;
	codeBlockLanguage: string;
	enableExplorerHoverPreview: boolean;
	clickAction: ClickAction;
	debounceMs: number;
}

export const DEFAULT_SETTINGS: FloatingScreenPreviewSettings = {
	previewMaxWidthPx: 220,
	previewMaxHeightPx: 160,
	offsetTopPx: 16,
	offsetRightPx: 16,
	zIndex: 5000,
	borderRadiusPx: 8,
	shadow: true,
	frontmatterKeys: "screen_preview, screen-preview, preview_screen, экран_превью",
	enableCodeBlock: true,
	codeBlockLanguage: "screen-preview",
	enableExplorerHoverPreview: true,
	clickAction: "modal",
	debounceMs: 120,
};

export function parseFrontmatterKeyList(raw: string): string[] {
	return raw
		.split(/[,;\n]+/)
		.map((s) => s.trim())
		.filter(Boolean);
}

export class FloatingScreenPreviewSettingTab extends PluginSettingTab {
	plugin: FloatingScreenPreviewPluginLike;

	constructor(app: App, plugin: FloatingScreenPreviewPluginLike) {
		super(app, plugin as unknown as Plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "Floating Screen Preview" });

		new Setting(containerEl)
			.setName("Maximum preview width (px)")
			.setDesc("Caps the preview width; height scales proportionally.")
			.addText((text) =>
				text
					.setPlaceholder("220")
					.setValue(String(this.plugin.settings.previewMaxWidthPx))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n) || n < 40) return;
						this.plugin.settings.previewMaxWidthPx = n;
						await this.plugin.saveSettings();
						this.plugin.refreshOverlay();
						this.plugin.applyHoverPreviewStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Maximum preview height (px)")
			.addText((text) =>
				text
					.setPlaceholder("160")
					.setValue(String(this.plugin.settings.previewMaxHeightPx))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n) || n < 40) return;
						this.plugin.settings.previewMaxHeightPx = n;
						await this.plugin.saveSettings();
						this.plugin.refreshOverlay();
						this.plugin.applyHoverPreviewStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Top offset (px)")
			.addText((text) =>
				text
					.setPlaceholder("16")
					.setValue(String(this.plugin.settings.offsetTopPx))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n) || n < 0) return;
						this.plugin.settings.offsetTopPx = n;
						await this.plugin.saveSettings();
						this.plugin.applyOverlayStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Right offset (px)")
			.addText((text) =>
				text
					.setPlaceholder("16")
					.setValue(String(this.plugin.settings.offsetRightPx))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n) || n < 0) return;
						this.plugin.settings.offsetRightPx = n;
						await this.plugin.saveSettings();
						this.plugin.applyOverlayStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Z-index")
			.setDesc("Increase this if the preview appears behind Obsidian UI.")
			.addText((text) =>
				text
					.setPlaceholder("5000")
					.setValue(String(this.plugin.settings.zIndex))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n)) return;
						this.plugin.settings.zIndex = n;
						await this.plugin.saveSettings();
						this.plugin.applyOverlayStyles();
						this.plugin.applyHoverPreviewStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Border radius (px)")
			.addText((text) =>
				text
					.setPlaceholder("8")
					.setValue(String(this.plugin.settings.borderRadiusPx))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n) || n < 0) return;
						this.plugin.settings.borderRadiusPx = n;
						await this.plugin.saveSettings();
						this.plugin.applyOverlayStyles();
						this.plugin.applyHoverPreviewStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Shadow")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.shadow).onChange(async (value) => {
					this.plugin.settings.shadow = value;
					await this.plugin.saveSettings();
					this.plugin.applyOverlayStyles();
					this.plugin.applyHoverPreviewStyles();
				}),
			);

		new Setting(containerEl)
			.setName("Explorer hover preview")
			.setDesc("Show the same preview when hovering Markdown files in the file explorer.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.enableExplorerHoverPreview)
					.onChange(async (value) => {
						this.plugin.settings.enableExplorerHoverPreview = value;
						await this.plugin.saveSettings();
						this.plugin.applyHoverPreviewStyles();
					}),
			);

		new Setting(containerEl)
			.setName("Frontmatter keys")
			.setDesc(
				"Comma-separated frontmatter field names. The first non-empty value sets the image.",
			)
			.addTextArea((text) =>
				text
					.setPlaceholder("screen_preview, preview_screen")
					.setValue(this.plugin.settings.frontmatterKeys)
					.onChange(async (value) => {
						this.plugin.settings.frontmatterKeys = value;
						await this.plugin.saveSettings();
						this.plugin.scheduleRefresh();
					}),
			);

		new Setting(containerEl)
			.setName("Read code block")
			.setDesc(
				`When a note contains a \`\`\`${this.plugin.settings.codeBlockLanguage}\` block, the first line inside it is treated as an image path or link.`,
			)
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.enableCodeBlock).onChange(async (value) => {
					this.plugin.settings.enableCodeBlock = value;
					await this.plugin.saveSettings();
					this.plugin.scheduleRefresh();
				}),
			);

		new Setting(containerEl)
			.setName("Code block language")
			.addText((text) =>
				text
					.setPlaceholder("screen-preview")
					.setValue(this.plugin.settings.codeBlockLanguage)
					.onChange(async (value) => {
						const v = value.trim() || "screen-preview";
						this.plugin.settings.codeBlockLanguage = v;
						await this.plugin.saveSettings();
						this.plugin.scheduleRefresh();
					}),
			);

		new Setting(containerEl)
			.setName("Click action")
			.setDesc("Open the image file in a pane or show a larger modal preview.")
			.addDropdown((dropdown) =>
				dropdown
					.addOption("modal", "Modal preview")
					.addOption("open-pane", "Open file in pane")
					.setValue(this.plugin.settings.clickAction)
					.onChange(async (value) => {
						this.plugin.settings.clickAction = value as ClickAction;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName("Refresh delay (ms)")
			.setDesc("Reduces flicker when switching notes quickly.")
			.addText((text) =>
				text
					.setPlaceholder("120")
					.setValue(String(this.plugin.settings.debounceMs))
					.onChange(async (v) => {
						const n = Number.parseInt(v, 10);
						if (!Number.isFinite(n) || n < 0) return;
						this.plugin.settings.debounceMs = n;
						await this.plugin.saveSettings();
					}),
			);
	}
}
