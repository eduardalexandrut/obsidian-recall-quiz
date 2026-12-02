import { App, Modal } from "obsidian";
import { Card } from "../core/card";
import { renderCard } from "./renderCard";

/** Shows one card so it can be answered. */
export class AnswerModal extends Modal {
	constructor(
		app: App,
		private card: Card
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText("Question");
		this.contentEl.addClass("rq-modal");
		renderCard(this.contentEl, this.card);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
