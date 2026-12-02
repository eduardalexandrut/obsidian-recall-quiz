// Pure card logic. No imports from "obsidian" so it can be unit tested alone (N14).

export type CardType = "multiple-choice";

/** Keys a..h. Capped at 8 so a key can never be read as a YAML boolean (y, n, on, off). */
export const MAX_OPTIONS = 8;
export const MIN_OPTIONS = 2;
export const CARD_CSS_CLASS = "recall-card";

export interface CardOption {
	key: string; // "a", "b", ...
	text: string;
}

export interface Card {
	id: string;
	type: CardType;
	question: string;
	topics: string[];
	options: CardOption[];
	correct: string; // key of the one correct option
	explanation: string;
	created: string; // YYYY-MM-DD
	creator: string;
}

/** What the create form collects. */
export interface CardInput {
	question: string;
	topics: string[];
	options: string[]; // option texts, in order; blank ones are dropped
	correctIndex: number; // index into `options` as entered
	explanation: string;
	creator: string;
}

export type ParseResult = { ok: true; card: Card } | { ok: false; error: string };

export function optionKey(index: number): string {
	return String.fromCharCode(97 + index);
}

function pad(n: number): string {
	return n < 10 ? "0" + n : String(n);
}

export function formatDate(d: Date): string {
	return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

export function newId(now: number = Date.now(), rand: () => number = Math.random): string {
	const suffix = ("0000" + Math.floor(rand() * Math.pow(36, 4)).toString(36)).slice(-4);
	return now.toString(36) + suffix;
}

export function parseTopics(raw: string): string[] {
	return raw
		.split(",")
		.map((t) => t.trim())
		.filter((t) => t !== "");
}

export function createCard(input: CardInput, now: Date = new Date(), id: string = newId()): Card {
	const kept = input.options
		.map((text, index) => ({ text: text.trim(), index }))
		.filter((o) => o.text !== "");
	const options = kept.map((o, n) => ({ key: optionKey(n), text: o.text }));
	const correctPos = kept.findIndex((o) => o.index === input.correctIndex);

	return {
		id,
		type: "multiple-choice",
		question: input.question.trim(),
		topics: input.topics,
		options,
		correct: correctPos >= 0 ? optionKey(correctPos) : "",
		explanation: input.explanation.trim(),
		created: formatDate(now),
		creator: input.creator,
	};
}

/** Returns a list of problems; empty means the card is valid. */
export function validateCard(card: Card): string[] {
	const errors: string[] = [];
	if (card.question.trim() === "") errors.push("The question is empty.");
	if (card.options.length < MIN_OPTIONS) errors.push("Add at least " + MIN_OPTIONS + " options.");
	if (card.options.length > MAX_OPTIONS) errors.push("Use at most " + MAX_OPTIONS + " options.");
	if (!card.options.some((o) => o.key === card.correct)) {
		errors.push("Mark exactly one option as correct.");
	}
	return errors;
}

/** Plain object that gets written as the note's frontmatter. */
export function toFrontmatter(card: Card): Record<string, unknown> {
	const options: Record<string, string> = {};
	card.options.forEach((o) => {
		options[o.key] = o.text;
	});
	return {
		id: card.id,
		type: card.type,
		created: card.created,
		creator: card.creator,
		topics: card.topics,
		question: card.question,
		options,
		correct: card.correct,
		explanation: card.explanation,
		cssclasses: [CARD_CSS_CLASS],
	};
}

function isRecord(v: unknown): v is Record<string, unknown> {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function fail(error: string): ParseResult {
	return { ok: false, error };
}

/** Reads untrusted frontmatter. Never throws: bad or hand-edited cards return an error (N13). */
export function fromFrontmatter(fm: unknown): ParseResult {
	if (!isRecord(fm)) return fail("No frontmatter found.");
	if (fm.type !== "multiple-choice") return fail("Unsupported card type: " + String(fm.type) + ".");
	if (typeof fm.question !== "string") return fail("Missing question.");
	if (fm.id === undefined || fm.id === null || String(fm.id) === "") return fail("Missing id.");

	const rawOptions = fm.options;
	if (!isRecord(rawOptions)) return fail("Missing options.");
	const options = Object.keys(rawOptions).map((key) => ({ key, text: String(rawOptions[key]) }));

	let topics: string[] = [];
	if (Array.isArray(fm.topics)) topics = fm.topics.map((t) => String(t));
	else if (typeof fm.topics === "string") topics = parseTopics(fm.topics);

	const card: Card = {
		id: String(fm.id),
		type: "multiple-choice",
		question: fm.question,
		topics,
		options,
		correct: typeof fm.correct === "string" ? fm.correct : "",
		explanation: typeof fm.explanation === "string" ? fm.explanation : "",
		created: fm.created === undefined || fm.created === null ? "" : String(fm.created),
		creator: typeof fm.creator === "string" ? fm.creator : "",
	};

	const errors = validateCard(card);
	return errors.length > 0 ? fail(errors.join(" ")) : { ok: true, card };
}

/** File name like "time-complexity-of-binary-search-k3x9.md". */
export function cardFileName(card: Card): string {
	const slug = card.question
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[̀-ͯ]/g, "") // drop accents: "é" -> "e"
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 50)
		.replace(/-+$/, "");
	return (slug || "card") + "-" + card.id.slice(-4) + ".md";
}
