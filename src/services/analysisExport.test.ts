import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeAuthority } from "../engine/authority";
import type { BenefitVsSpecResult } from "../engine/benefitVsSpec";
import { analyzeEgoRatio } from "../engine/egoRatio";
import type { OpeningHookResult } from "../engine/openingHook";
import { analyzePassiveVoice } from "../engine/passiveVoice";
import { analyzeReadability } from "../engine/readability";
import { estimateReadingTime } from "../engine/readingTime";
import { analyzeSensoryConcrete } from "../engine/sensoryConcrete";
import { analyzeSpamDeterministic, combineSpamSignals } from "../engine/spam";
import {
	calibrateToneVoice,
	evaluateToneAlignment,
} from "../engine/toneAlignment";
import {
	copyTextToClipboard,
	formatCopyAnalysisReport,
	MAX_REPORT_FLAGGED_ITEMS,
} from "./analysisExport";

function buildSampleInput(
	copyText: string,
	language: "en" | "tr",
	uiLanguage: "en" | "tr",
	targetTone: "Casual" | "Corporate" | "Sales" | "Technical",
) {
	const readingTime = estimateReadingTime(copyText);
	const egoRatio = analyzeEgoRatio(copyText, language);
	const authority = analyzeAuthority(copyText, language);
	const passiveVoice = analyzePassiveVoice(copyText, language);
	const sensoryConcrete = analyzeSensoryConcrete(copyText, language);
	const readability = analyzeReadability(copyText, language);
	const spam = combineSpamSignals(
		analyzeSpamDeterministic(copyText, language),
		0.12,
	);
	const benefitVsSpec: BenefitVsSpecResult = {
		verdict: "Benefit-led",
		benefitCount: 1,
		specCount: 0,
		evaluatedSentences: 2,
		benefitPercent: 100,
		statDisplay: "100% benefit",
		matches: [
			{
				start: 0,
				end: 36,
				label: "benefit",
				text: copyText.slice(0, 36),
			},
		],
	};
	const openingHook: OpeningHookResult = {
		verdict: "Promise",
		confidencePercent: 76,
		openerSentenceCount: 2,
		totalSentences: 2,
		statDisplay: "76% · first 2 of 2 sentences",
	};
	const voice = calibrateToneVoice({
		Casual: 0.16,
		Corporate: 0.2,
		Sales: 0.44,
		Technical: 0.2,
	});
	const toneAlignment = evaluateToneAlignment(targetTone, voice, {
		egoRatio: egoRatio.verdict,
		authority: authority.verdict,
		passiveVoice: passiveVoice.verdict,
		sensoryConcrete: sensoryConcrete.verdict,
		readability: readability.verdict,
		spam: spam.verdict,
		benefitVsSpec: benefitVsSpec.verdict,
		openingHook: openingHook.verdict,
		bvsClaimCount: benefitVsSpec.benefitCount + benefitVsSpec.specCount,
	});

	return {
		copyText,
		uiLanguage,
		detectedLanguage: language,
		readingTime,
		targetTone,
		egoRatio,
		authority,
		passiveVoice,
		sensoryConcrete,
		readability,
		spam,
		benefitVsSpec,
		openingHook,
		toneAlignment,
	};
}

describe("formatCopyAnalysisReport", () => {
	it("formats a complete English report containing original copy, overview, Tone Alignment, all 8 metrics, and flagged spans", () => {
		const copy =
			"You save $50 every week, though maybe the draft was written with some synergy.";
		const report = formatCopyAnalysisReport(
			buildSampleInput(copy, "en", "en", "Sales"),
		);

		expect(report).toContain("# cintexx — Copy Analysis Report");
		expect(report).toContain(`## Original Copy\n${copy}`);
		expect(report).toContain("- Detected Language: English");
		expect(report).toContain("- Target Tone: Sales");
		expect(report).toContain("## Tone Alignment");
		expect(report).toMatch(/- Alignment Score: \d+\/100/);
		expect(report).toContain("## Copy Metrics (8)");
		expect(report).toContain("- Ego Ratio: You-led (0:1 I/We:You)");
		expect(report).toContain("- Authority: Weak (1 weakener)");
		expect(report).toContain('  - Flagged: "maybe"');
		expect(report).toContain("- Passive Voice: Passive-heavy (1 passive)");
		expect(report).toContain('  - Flagged: "was written"');
		expect(report).toContain(
			"- Sensory & Concrete: Concrete (2 anchors · 1 buzzword)",
		);
		expect(report).toContain('  - Anchors: "$50", "every week"');
		expect(report).toContain('  - Buzzwords: "synergy"');
		expect(report).toContain("- Readability: Easy");
		expect(report).toContain("- Spam: Clean (88% confidence)");
		expect(report).toContain("- Benefit vs. Spec: Benefit-led (100% benefit)");
		expect(report).toContain("[Benefit]");
		expect(report).toContain(
			"- Opening Hook: Promise (76% · first 2 of 2 sentences)",
		);
	});

	it("localizes headings, verdicts, stats, and low-confidence tags in Turkish UI mode", () => {
		const copy =
			"Ekibiniz 5 günde %20 zaman kazanır ve belki bu plan hızlandırabilir.";
		const report = formatCopyAnalysisReport(
			buildSampleInput(copy, "tr", "tr", "Sales"),
		);

		expect(report).toContain("# cintexx — Metin Analiz Raporu");
		expect(report).toContain("## Orijinal Metin");
		expect(report).toContain("- Algılanan Dil: Türkçe");
		expect(report).toContain("- Hedef Ton: Satış");
		expect(report).toContain("## Ton Uyumu");
		expect(report).toContain("## Metin Metrikleri (8)");
		expect(report).toContain("- Otorite:");
		expect(report).toContain('"hızlandırabilir" (olası)');
		expect(report).toContain("- Somutluk:");
		expect(report).toContain("- Fayda / Özellik: Fayda odaklı (%100 fayda)");
		expect(report).toContain("[Fayda]");
		expect(report).toContain("- Açılış Kancası: Vaat (%76 · ilk 2 / 2 cümle)");
	});

	it("caps oversized flagged lists cleanly with an overflow indicator", () => {
		const manyWeakeners = Array.from(
			{ length: MAX_REPORT_FLAGGED_ITEMS + 4 },
			() => "maybe clear",
		).join(" ");
		const report = formatCopyAnalysisReport(
			buildSampleInput(manyWeakeners, "en", "en", "Corporate"),
		);
		expect(report).toContain("(+4 more)");
	});
});

describe("copyTextToClipboard", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("writes text via navigator.clipboard.writeText and handles failures safely", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(globalThis, "navigator", {
			configurable: true,
			value: { clipboard: { writeText } },
		});

		await expect(copyTextToClipboard("hello report")).resolves.toBe(true);
		expect(writeText).toHaveBeenCalledWith("hello report");

		writeText.mockRejectedValueOnce(new Error("Permission denied"));
		await expect(copyTextToClipboard("hello report")).resolves.toBe(false);

		Object.defineProperty(globalThis, "navigator", {
			configurable: true,
			value: {},
		});
		await expect(copyTextToClipboard("hello report")).resolves.toBe(false);
	});
});
