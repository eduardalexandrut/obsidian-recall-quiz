import { App, Notice, Plugin, PluginSettingTab, Setting } from "obsidian";
import { createCard, validateCard } from "./core/card";
import { CardRepository } from "./vault/cardRepository";
import { AnswerModal } from "./ui/answerModal";
import { CardModal } from "./ui/cardModal";

interface RecallQuizSettings {
	folder: string;
	creator: string;
}

const DEFAULT_SETTINGS: RecallQuizSettings = {
	folder: "questions",
	creator: "",
};

export default class RecallQuizPlugin extends Plugin {
	settings: RecallQuizSettings = { ...DEFAULT_SETTINGS };
	repo!: CardRepository;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.repo = new CardRepository(this.app, () => this.settings.folder);

		this.addRibbonIcon("file-plus", "Create card", () => this.openCreateModal());

		this.addCommand({
			id: "create-card",
			name: "Create card",
			callback: () => this.openCreateModal(),
		});

		this.addCommand({
			id: "answer-current-card",
			name: "Answer the card in the current note",
			checkCallback: (checking: boolean) => {
				const file = this.app.workspace.getActiveFile();
				if (!file || file.extension !== "md") return false;
				if (!checking) {
					const result = this.repo.read(file);
					if (result.ok) new AnswerModal(this.app, result.card).open();
					else new Notice("This note is not a valid card: " + result.error);
				}
				return true;
			},
		});

		this.addCommand({
			id: "answer-random-card",
			name: "Answer a random card",
			callback: () => {
				const entries = this.repo.list();
				const valid = entries.flatMap((e) => (e.result.ok ? [e.result.card] : []));
				const invalid = entries.length - valid.length;
				if (invalid > 0) new Notice(invalid + " note(s) in the cards folder are not valid cards.");
				if (valid.length === 0) {
					new Notice("No cards found in \"" + this.settings.folder + "\".");
					return;
				}
				const card = valid[Math.floor(Math.random() * valid.length)];
				new AnswerModal(this.app, card).open();
			},
		});

		this.addSettingTab(new RecallQuizSettingTab(this.app, this));
	}

	private openCreateModal(): void {
		new CardModal(this.app, async (values) => {
			const card = createCard({ ...values, creator: this.settings.creator });
			const errors = validateCard(card);
			if (errors.length > 0) {
				new Notice(errors.join("\n"));
				return false;
			}
			try {
				const file = await this.repo.create(card);
				new Notice("Card saved: " + file.path);
				return true;
			} catch (e) {
				new Notice("Could not save the card: " + (e instanceof Error ? e.message : String(e)));
				return false;
			}
		}).open();
	}

	async loadSettings(): Promise<void> {
		this.settings = { ...DEFAULT_SETTINGS, ...(await this.loadData()) };
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}

class RecallQuizSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: RecallQuizPlugin
	) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Cards folder")
			.setDesc("New cards are saved here.")
			.addText((t) =>
				t
					.setPlaceholder(DEFAULT_SETTINGS.folder)
					.setValue(this.plugin.settings.folder)
					.onChange(async (v) => {
						this.plugin.settings.folder = v.trim() || DEFAULT_SETTINGS.folder;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Creator name")
			.setDesc("Stored on each card you create.")
			.addText((t) =>
				t.setValue(this.plugin.settings.creator).onChange(async (v) => {
					this.plugin.settings.creator = v.trim();
					await this.plugin.saveSettings();
				})
			);
	}
}
