import { describe, expect, it } from "vitest";
import {
	detectLanguage,
	hasLetters,
	normalizeCase,
	splitSentences,
	splitTextIntoChunks,
	tokenizeWords,
} from "./textHelpers";

describe("tokenizeWords", () => {
	it("tokenizes English and Turkish words without splitting Turkish diacritics", () => {
		const text = "İstanbul'da çağdaş ürün geliştirme, don't stop at 3.5x!";
		const tokens = tokenizeWords(text);

		expect(tokens.map((t) => t.text)).toEqual([
			"İstanbul'da",
			"çağdaş",
			"ürün",
			"geliştirme",
			"don't",
			"stop",
			"at",
			"3.5",
			"x",
		]);

		for (const token of tokens) {
			expect(text.slice(token.start, token.end)).toBe(token.text);
		}
	});

	it("returns an empty array for empty, whitespace, and punctuation-only strings", () => {
		expect(tokenizeWords("")).toEqual([]);
		expect(tokenizeWords("   \n\t  ")).toEqual([]);
		expect(tokenizeWords("... --- !!! ???")).toEqual([]);
	});

	it("handles Turkish İ/I casing via normalizeCase", () => {
		expect(normalizeCase("İSTANBUL IŞIK", "tr")).toBe("istanbul ışık");
		expect(normalizeCase("IDEA INPUT", "en")).toBe("idea input");
	});
});

describe("detectLanguage", () => {
	it("detects English copy including loanwords with occasional diacritics", () => {
		expect(
			detectLanguage(
				"We help your team ship faster and save hours every week.",
			),
		).toBe("en");
		expect(
			detectLanguage("The café façade is ready for you and your clients."),
		).toBe("en");
	});

	it("detects Turkish copy with diacritics and via stopword tie-breaker without diacritics", () => {
		expect(detectLanguage("Bu ürün ekibiniz için çok hızlı ve güvenli.")).toBe(
			"tr",
		);
		expect(detectLanguage("Bu urun ekibiniz icin cok hizli ve guvenli.")).toBe(
			"tr",
		);
		expect(detectLanguage("İstanbul'da yeni dönem başladı.")).toBe("tr");
	});

	it("defaults to en for empty, whitespace, or numeric input and detects short/diacritic-free Turkish greetings", () => {
		expect(detectLanguage("")).toBe("en");
		expect(detectLanguage("   ")).toBe("en");
		expect(detectLanguage("123 456 789")).toBe("en");
		expect(detectLanguage("Merhaba")).toBe("tr");
		expect(detectLanguage("Hemen basla, zamandan kazan.")).toBe("tr");
		expect(detectLanguage("Toplanti yarin saat 10'da.")).toBe("tr");
		expect(hasLetters("!!! 12345 🚀")).toBe(false);
		expect(hasLetters("Merhaba")).toBe(true);
	});
});

describe("splitSentences", () => {
	it("treats double newlines as paragraph sentence boundaries", () => {
		const text = "Launch faster today\n\nSave 4 hours every week. Try it now!";
		const spans = splitSentences(text);

		expect(spans.map((s) => s.text)).toEqual([
			"Launch faster today",
			"Save 4 hours every week.",
			"Try it now!",
		]);

		for (const span of spans) {
			expect(text.slice(span.start, span.end)).toBe(span.text);
		}
	});

	it("respects English and Turkish abbreviations and decimals", () => {
		const enText =
			"Dr. Smith met Mr. Jones about version 2.5 at 3.14 seconds. They launched!";
		expect(splitSentences(enText).map((s) => s.text)).toEqual([
			"Dr. Smith met Mr. Jones about version 2.5 at 3.14 seconds.",
			"They launched!",
		]);

		const trText =
			"Av. Yılmaz bkz. madde 4.2 ve vb. kuralları inceledi. Süreç tamamlandı.";
		const trSpans = splitSentences(trText);
		expect(trSpans.map((s) => s.text)).toEqual([
			"Av. Yılmaz bkz. madde 4.2 ve vb. kuralları inceledi.",
			"Süreç tamamlandı.",
		]);
		for (const span of trSpans) {
			expect(trText.slice(span.start, span.end)).toBe(span.text);
		}
	});

	it("returns an empty array for empty or whitespace-only text", () => {
		expect(splitSentences("")).toEqual([]);
		expect(splitSentences("  \n\n  ")).toEqual([]);
	});

	it("preserves Turkish ordinals and splits numbered/bulleted single-newline lists cleanly", () => {
		expect(
			splitSentences("1. madde çok önemlidir. 2. madde yarın görüşülecek.").map(
				(s) => s.text,
			),
		).toEqual(["1. madde çok önemlidir.", "2. madde yarın görüşülecek."]);

		expect(
			splitSentences("20. yüzyılda teknoloji hızla gelişti.").map(
				(s) => s.text,
			),
		).toEqual(["20. yüzyılda teknoloji hızla gelişti."]);

		expect(
			splitSentences("1. First item\n2. Second item\n3. Third item").map(
				(s) => s.text,
			),
		).toEqual(["1. First item", "2. Second item", "3. Third item"]);

		expect(
			splitSentences("- Bullet one\n- Bullet two\n- Bullet three").map(
				(s) => s.text,
			),
		).toEqual(["- Bullet one", "- Bullet two", "- Bullet three"]);

		expect(
			splitSentences("Dr. Smith met at St. Mary's Ave. today. They left.").map(
				(s) => s.text,
			),
		).toEqual(["Dr. Smith met at St. Mary's Ave. today.", "They left."]);
	});
});

describe("splitTextIntoChunks", () => {
	it("returns empty array for empty input or non-positive limits, and a single collapsed chunk for short text", () => {
		expect(splitTextIntoChunks("", 1500, 2)).toEqual([]);
		expect(splitTextIntoChunks("   \n\t ", 1500, 2)).toEqual([]);
		expect(splitTextIntoChunks("Hello world.", 0, 2)).toEqual([]);
		expect(splitTextIntoChunks("Hello world.", 1500, 0)).toEqual([]);
		expect(
			splitTextIntoChunks("Hello   world.\n\nSecond   line.", 1500, 2),
		).toEqual(["Hello world. Second line."]);
	});

	it("splits longer EN and TR copy cleanly on sentence boundaries up to maxChunks", () => {
		const enSentences = Array.from(
			{ length: 40 },
			(_, idx) =>
				`Sentence ${idx + 1} explains how automated billing saves 4.5 hours every week.`,
		).join(" ");
		const enChunks = splitTextIntoChunks(enSentences, 1500, 2);
		expect(enChunks).toHaveLength(2);
		expect(enChunks[0]?.length).toBeLessThanOrEqual(1500);
		expect(enChunks[1]?.length).toBeLessThanOrEqual(1500);
		expect(enChunks[0]?.endsWith(".")).toBe(true);
		expect(enChunks[1]?.startsWith("Sentence ")).toBe(true);

		const trSentences = Array.from(
			{ length: 35 },
			(_, idx) =>
				`İstanbul'da ${idx + 1}. ekip, örn. 1.500 TL tasarruf sağlayan süreçleri hızlandırdı.`,
		).join(" ");
		const trChunks = splitTextIntoChunks(trSentences, 1500, 2);
		expect(trChunks).toHaveLength(2);
		expect(trChunks[0]?.length).toBeLessThanOrEqual(1500);
		expect(trChunks[1]?.length).toBeLessThanOrEqual(1500);
		expect(trChunks[0]?.endsWith(".")).toBe(true);
		expect(trChunks[1]?.startsWith("İstanbul'da ")).toBe(true);
	});

	it("falls back to word boundaries for oversized single sentences and hard-slices unbroken tokens", () => {
		const longRunOn = "word ".repeat(800);
		const wordChunks = splitTextIntoChunks(longRunOn, 1500, 2);
		expect(wordChunks).toHaveLength(2);
		expect(wordChunks[0]?.length).toBeLessThanOrEqual(1500);
		expect(wordChunks[1]?.length).toBeLessThanOrEqual(1500);
		expect(wordChunks[0]?.endsWith("word")).toBe(true);
		expect(wordChunks[1]?.startsWith("word")).toBe(true);

		const unbroken = "a".repeat(3500);
		const hardChunks = splitTextIntoChunks(unbroken, 1500, 2);
		expect(hardChunks).toEqual(["a".repeat(1500), "a".repeat(1500)]);
	});
});
