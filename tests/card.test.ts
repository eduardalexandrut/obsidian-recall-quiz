import { describe, expect, it } from "vitest";
import {
	CardInput,
	cardFileName,
	createCard,
	fromFrontmatter,
	parseTopics,
	toFrontmatter,
	validateCard,
} from "../src/core/card";
import { shuffled } from "../src/core/shuffle";

const input: CardInput = {
	question: "  What is the time complexity of binary search?  ",
	topics: ["complexity", "binary-search"],
	options: ["O(n)", "O(log n)", "O(n log n)"],
	correctIndex: 1,
	explanation: "Each comparison halves the range.",
	creator: "Eduard",
};

const when = new Date(2026, 11, 2); // 2 Dec 2026

describe("createCard", () => {
	it("builds a valid card with keys a, b, c", () => {
		const card = createCard(input, when, "abc123");
		expect(card.question).toBe("What is the time complexity of binary search?");
		expect(card.options.map((o) => o.key)).toEqual(["a", "b", "c"]);
		expect(card.correct).toBe("b");
		expect(card.created).toBe("2026-12-02");
		expect(validateCard(card)).toEqual([]);
	});

	it("drops blank options and keeps the right one marked correct", () => {
		const card = createCard({ ...input, options: ["O(n)", "", "O(log n)"], correctIndex: 2 }, when, "x");
		expect(card.options.map((o) => o.text)).toEqual(["O(n)", "O(log n)"]);
		expect(card.correct).toBe("b");
	});

	it("has no correct answer when the marked option was blank", () => {
		const card = createCard({ ...input, options: ["A", "", "C"], correctIndex: 1 }, when, "x");
		expect(card.correct).toBe("");
		expect(validateCard(card)).toContain("Mark exactly one option as correct.");
	});
});

describe("validateCard", () => {
	it("rejects an empty question and fewer than two options", () => {
		const card = createCard({ ...input, question: " ", options: ["only one"], correctIndex: 0 }, when, "x");
		const errors = validateCard(card);
		expect(errors).toContain("The question is empty.");
		expect(errors).toContain("Add at least 2 options.");
	});
});

describe("frontmatter round trip", () => {
	it("reads back what it wrote", () => {
		const card = createCard(input, when, "abc123");
		const result = fromFrontmatter(toFrontmatter(card));
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.card).toEqual(card);
	});

	it("writes the css class used to style the note", () => {
		expect(toFrontmatter(createCard(input, when, "x")).cssclasses).toEqual(["recall-card"]);
	});

	it("accepts a numeric id and a comma separated topics string", () => {
		const fm = { ...toFrontmatter(createCard(input, when, "x")), id: 12345, topics: "a, b" };
		const result = fromFrontmatter(fm);
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.card.id).toBe("12345");
			expect(result.card.topics).toEqual(["a", "b"]);
		}
	});

	it("returns an error instead of throwing on bad data", () => {
		expect(fromFrontmatter(undefined).ok).toBe(false);
		expect(fromFrontmatter("text").ok).toBe(false);
		expect(fromFrontmatter({ type: "other" }).ok).toBe(false);
		expect(fromFrontmatter({ type: "multiple-choice", question: "Q", id: "1", options: [] }).ok).toBe(false);
		const wrongKey = { ...toFrontmatter(createCard(input, when, "x")), correct: "z" };
		expect(fromFrontmatter(wrongKey).ok).toBe(false);
	});
});

describe("helpers", () => {
	it("makes a safe file name", () => {
		const card = createCard({ ...input, question: "What's O(n log n)?? Ünïcode!" }, when, "k3x9");
		expect(cardFileName(card)).toBe("what-s-o-n-log-n-unicode-k3x9.md");
	});

	it("falls back to 'card' when the question has no usable characters", () => {
		const card = createCard({ ...input, question: "???" }, when, "k3x9");
		expect(cardFileName(card)).toBe("card-k3x9.md");
	});

	it("parses topics", () => {
		expect(parseTopics(" a, ,b ,, c ")).toEqual(["a", "b", "c"]);
	});

	it("shuffles without losing or changing items", () => {
		const items = [1, 2, 3, 4, 5];
		const out = shuffled(items, () => 0.3);
		expect(out.slice().sort()).toEqual(items);
		expect(items).toEqual([1, 2, 3, 4, 5]);
	});
});
