import { App, Modal, Setting } from "obsidian";
import { CardInput, MAX_OPTIONS, MIN_OPTIONS, optionKey, parseTopics } from "../core/card";

export type CardFormValues = Omit<CardInput, "creator">;

/**
 * Form for creating a multiple-choice card.
 * `onSubmit` returns true when the card was saved and the modal can close.
 */
export class CardModal extends Modal {
	private question = "";
	private topics = "";
	private options = ["", ""];
	private correctIndex = 0;
	private explanation = "";

	constructor(
		app: App,
		private onSubmit: (values: CardFormValues) => Promise<boolean>
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText("New card");
		this.render();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("rq-modal");

		new Setting(contentEl).setName("Question").addTextArea((t) => {
			t.setValue(this.question).onChange((v) => (this.question = v));
			t.inputEl.rows = 3;
			t.inputEl.addClass("rq-wide");
		});

		new Setting(contentEl)
			.setName("Topics")
			.setDesc("Separate with commas.")
			.addText((t) => t.setValue(this.topics).onChange((v) => (this.topics = v)));

		new Setting(contentEl).setName("Options").setDesc("Select the radio button next to the correct answer.").setHeading();

		this.options.forEach((text, i) => {
			const row = contentEl.createDiv({ cls: "rq-option-row" });

			const radio = row.createEl("input", { type: "radio", attr: { name: "rq-correct", "aria-label": "Correct answer" } });
			radio.checked = i === this.correctIndex;
			radio.addEventListener("change", () => (this.correctIndex = i));

			row.createSpan({ cls: "rq-option-label", text: optionKey(i).toUpperCase() });

			const input = row.createEl("input", { type: "text", cls: "rq-option-input", value: text, placeholder: "Option text" });
			input.addEventListener("input", () => (this.options[i] = input.value));

			const remove = row.createEl("button", { cls: "clickable-icon", text: "✕", attr: { "aria-label": "Remove option" } });
			remove.disabled = this.options.length <= MIN_OPTIONS;
			remove.addEventListener("click", () => {
				this.options.splice(i, 1);
				if (this.correctIndex === i) this.correctIndex = 0;
				else if (this.correctIndex > i) this.correctIndex--;
				this.render();
			});
		});

		new Setting(contentEl).addButton((b) =>
			b
				.setButtonText("Add option")
				.setDisabled(this.options.length >= MAX_OPTIONS)
				.onClick(() => {
					this.options.push("");
					this.render();
				})
		);

		new Setting(contentEl)
			.setName("Explanation")
			.setDesc("Shown after answering.")
			.addTextArea((t) => {
				t.setValue(this.explanation).onChange((v) => (this.explanation = v));
				t.inputEl.rows = 3;
				t.inputEl.addClass("rq-wide");
			});

		new Setting(contentEl).addButton((b) =>
			b
				.setButtonText("Save card")
				.setCta()
				.onClick(async () => {
					const saved = await this.onSubmit({
						question: this.question,
						topics: parseTopics(this.topics),
						options: this.options,
						correctIndex: this.correctIndex,
						explanation: this.explanation,
					});
					if (saved) this.close();
				})
		);
	}
}
