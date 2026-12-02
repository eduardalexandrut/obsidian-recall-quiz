import { Card } from "../core/card";
import { shuffled } from "../core/shuffle";

export interface RenderOptions {
	shuffle?: boolean;
	onAnswer?: (key: string, correct: boolean) => void;
}

/** Draws an answerable multiple-choice card into `parent`. Text is rendered as plain text. */
export function renderCard(parent: HTMLElement, card: Card, opts: RenderOptions = {}): void {
	const root = parent.createDiv({ cls: "rq-card", attr: { tabindex: "0" } });

	if (card.topics.length > 0) {
		const topics = root.createDiv({ cls: "rq-topics" });
		card.topics.forEach((t) => topics.createSpan({ cls: "rq-topic", text: t }));
	}

	root.createEl("h3", { cls: "rq-question", text: card.question });

	const shown = opts.shuffle ? shuffled(card.options) : card.options;
	const list = root.createEl("ul", { cls: "rq-options" });
	const buttons: { [key: string]: HTMLButtonElement } = {};
	let answered = false;

	const answer = (key: string): void => {
		if (answered) return;
		answered = true;
		list.addClass("rq-answered");

		const isCorrect = key === card.correct;
		Object.keys(buttons).forEach((k) => {
			if (k === card.correct) buttons[k].addClass("rq-correct");
			else if (k === key) buttons[k].addClass("rq-wrong");
		});

		const feedback = root.createDiv({
			cls: "rq-feedback " + (isCorrect ? "rq-feedback-correct" : "rq-feedback-wrong"),
			attr: { role: "status" },
		});
		feedback.createDiv({ cls: "rq-verdict", text: isCorrect ? "Correct" : "Not quite" });
		if (card.explanation) {
			feedback.createDiv({ cls: "rq-explanation", text: card.explanation });
		}
		opts.onAnswer?.(key, isCorrect);
	};

	shown.forEach((option, i) => {
		const li = list.createEl("li");
		const btn = li.createEl("button", { cls: "rq-option" });
		btn.createSpan({ cls: "rq-option-label", text: String.fromCharCode(65 + i) });
		btn.createSpan({ cls: "rq-option-text", text: option.text });
		btn.addEventListener("click", () => answer(option.key));
		buttons[option.key] = btn;
	});

	// Keyboard: press 1..9 to pick the option at that position (N11).
	root.addEventListener("keydown", (e: KeyboardEvent) => {
		const n = Number(e.key);
		if (n >= 1 && n <= shown.length) {
			e.preventDefault();
			answer(shown[n - 1].key);
		}
	});

	root.focus();
}
