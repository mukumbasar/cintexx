import { describe, expect, it } from "vitest";
import {
	analyzeReadability,
	READABILITY_METRIC_ID,
	READABILITY_THRESHOLDS,
} from "./readability";

describe("analyzeReadability", () => {
	it("handles empty, whitespace, and punctuation-only inputs safely without NaN", () => {
		for (const input of ["", "   \n\n\t ", "... --- !!!"]) {
			const result = analyzeReadability(input);
			expect(result.verdict).toBe("Easy");
			expect(result.wordCount).toBe(0);
			expect(result.sentenceCount).toBe(0);
			expect(result.averageWordsPerSentence).toBe(0);
			expect(result.roundedAverageWords).toBe(0);
			expect(result.longSentenceCount).toBe(0);
			expect(result.statDisplay).toBe("Avg 0 words · 0 long sentences");
			expect(result.matches).toEqual([]);
		}
	});

	it("classifies English Easy, Moderate, and Dense drafts and returns exact long-sentence character offsets", () => {
		const easyText =
			"Ship updates every week. Keep your release notes short. Readers scan quickly. Clear copy converts better.";
		const easy = analyzeReadability(easyText, "en");
		expect(easy.language).toBe("en");
		expect(easy.verdict).toBe("Easy");
		expect(easy.sentenceCount).toBe(4);
		expect(easy.longSentenceCount).toBe(0);
		expect(easy.statDisplay).toBe("Avg 4 words · 0 long sentences");
		expect(easy.matches).toEqual([]);

		const moderateWithOneLong =
			"Keep your opening crisp. Cut fluff quickly. Focus on one clear outcome. When enterprise teams wait until the final quarter to consolidate fragmented reporting workflows across regional subsidiaries, every manual handoff introduces avoidable approval delays and missed targets.";
		const moderate = analyzeReadability(moderateWithOneLong, "en");
		expect(moderate.verdict).toBe("Easy");
		expect(moderate.sentenceCount).toBe(4);
		expect(moderate.longSentenceCount).toBe(1);
		expect(moderate.statDisplay).toBe("Avg 10 words · 1 long sentence");
		expect(moderate.matches).toHaveLength(1);
		const longMatch = moderate.matches[0];
		expect(longMatch).toBeDefined();
		if (longMatch === undefined) {
			throw new Error("Expected long sentence match");
		}
		expect(longMatch.metricId).toBe(READABILITY_METRIC_ID);
		expect(longMatch.threshold).toBe(
			READABILITY_THRESHOLDS.en.longSentenceWords,
		);
		expect(moderateWithOneLong.slice(longMatch.start, longMatch.end)).toBe(
			longMatch.text,
		);

		const moderateAvgText =
			"Modern engineering teams review every deployment carefully before pushing critical schema migrations into production clusters on Friday afternoons. Automated rollback policies protect customer sessions while maintaining steady throughput across regional edge nodes during peak traffic.";
		const moderateAvg = analyzeReadability(moderateAvgText, "en");
		expect(moderateAvg.verdict).toBe("Moderate");
		expect(moderateAvg.longSentenceCount).toBe(0);

		const denseText =
			"Because cross-functional stakeholders across regional finance, procurement, compliance, and security departments maintain separate spreadsheet trackers for every quarterly vendor renewal, leadership frequently discovers redundant software licenses weeks after automatic billing cycles have already renewed. Without centralized visibility into upcoming contract milestones and usage telemetry, operational budgets continue to absorb preventable recurring expenses while analysts spend hours reconciling conflicting records manually.";
		const dense = analyzeReadability(denseText, "en");
		expect(dense.verdict).toBe("Dense");
		expect(dense.longSentenceCount).toBe(2);
		expect(dense.matches).toHaveLength(2);
		for (const match of dense.matches) {
			expect(denseText.slice(match.start, match.end)).toBe(match.text);
			expect(match.wordCount).toBeGreaterThanOrEqual(
				READABILITY_THRESHOLDS.en.longSentenceWords,
			);
		}
	});

	it("applies Turkish-calibrated thresholds and respects abbreviations, decimals, and paragraph breaks", () => {
		const trEasyText =
			"Ekibiniz her hafta zaman kazanır.\n\nDr. Yılmaz raporu 2.5 saatte bitirdi.\n\nSonuçlar net ve anlaşılır.";
		const trEasy = analyzeReadability(trEasyText);
		expect(trEasy.language).toBe("tr");
		expect(trEasy.verdict).toBe("Easy");
		expect(trEasy.sentenceCount).toBe(3);
		expect(trEasy.longSentenceCount).toBe(0);

		const trDenseText =
			"Büyük ölçekli kurumsal ekipler her çeyrek sonunda farklı departmanlardan gelen dağınık tabloları, onay e-postalarını, sözleşme eklerini ve bütçe revizyonlarını tek tek manuel biçimde birleştirmeye çalışırken ciddi zaman kaybı yaşıyor. Üstelik bu süreçte ortaya çıkan tutarsızlıklar karar alma hızını düşürerek yöneticilerin güncel verilere zamanında ulaşmasını ve doğru stratejik planlar oluşturmasını doğrudan zorlaştırıyor.";
		const trDense = analyzeReadability(trDenseText);
		expect(trDense.language).toBe("tr");
		expect(trDense.verdict).toBe("Dense");
		expect(trDense.longSentenceCount).toBe(2);
		expect(trDense.longSentenceThreshold).toBe(
			READABILITY_THRESHOLDS.tr.longSentenceWords,
		);
		for (const match of trDense.matches) {
			expect(trDenseText.slice(match.start, match.end)).toBe(match.text);
			expect(match.wordCount).toBeGreaterThanOrEqual(
				READABILITY_THRESHOLDS.tr.longSentenceWords,
			);
		}
	});

	it("escalates Easy to Moderate when multiple sentences exceed the long-sentence threshold", () => {
		const mixedText =
			"Short. Brief. Clear. One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo twentythree twentyfour twentyfive. Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega extra.";
		const result = analyzeReadability(mixedText, "en");
		expect(result.sentenceCount).toBe(5);
		expect(result.longSentenceCount).toBe(2);
		expect(result.roundedAverageWords).toBe(11);
		expect(result.verdict).toBe("Moderate");
	});
});
