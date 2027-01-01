import { describe, expect, it } from "vitest";
import {
	aggregateToneVoiceChunkScores,
	buildToneCacheKey,
	calibrateToneVoice,
	evaluateToneAlignment,
	isMetricAttentionForTone,
	prepareToneMlChunks,
	prepareToneMlInput,
	TONE_CACHE_KEY_PREFIX,
	TONE_ML_CHUNK_MAX_CHARS,
	TONE_ML_MAX_CHARS,
	TONE_ML_MAX_CHUNKS,
	TONE_PROFILES,
	TONE_SPAM_RISK_SCORE_CAP,
	type ToneMetricVerdicts,
} from "./toneAlignment";

describe("prepareToneMlInput, prepareToneMlChunks & buildToneCacheKey", () => {
	it("collapses whitespace, caps at 3000 chars across up to 2 chunks, aggregates length-weighted scores, and namespaces cache keys", () => {
		expect(TONE_ML_CHUNK_MAX_CHARS).toBe(1500);
		expect(TONE_ML_MAX_CHUNKS).toBe(2);
		expect(TONE_ML_MAX_CHARS).toBe(3000);
		expect(prepareToneMlInput("   \n\t  ")).toBe("");
		const normalized = prepareToneMlInput("Hello   team.\n\nReady   for Q3.");
		expect(normalized).toBe("Hello team. Ready for Q3.");
		expect(buildToneCacheKey(normalized)).toBe(
			`${TONE_CACHE_KEY_PREFIX}Hello team. Ready for Q3.`,
		);

		const longText = "word ".repeat(800);
		expect(prepareToneMlInput(longText).length).toBeLessThanOrEqual(
			TONE_ML_MAX_CHARS,
		);
		const chunks = prepareToneMlChunks(longText);
		expect(chunks).toHaveLength(TONE_ML_MAX_CHUNKS);
		expect(chunks[0]?.length).toBeLessThanOrEqual(TONE_ML_CHUNK_MAX_CHARS);
		expect(chunks[1]?.length).toBeLessThanOrEqual(TONE_ML_CHUNK_MAX_CHARS);

		// Length-weighted average across chunks (weight 3 vs weight 1)
		const weighted = aggregateToneVoiceChunkScores([
			{
				scores: { Casual: 0.4, Corporate: 0.2, Sales: 0.2, Technical: 0.2 },
				weight: 1500,
			},
			{
				scores: { Casual: 0.0, Corporate: 0.2, Sales: 0.6, Technical: 0.2 },
				weight: 500,
			},
		]);
		expect(weighted.Casual).toBeCloseTo(0.3, 6);
		expect(weighted.Sales).toBeCloseTo(0.3, 6);
		expect(weighted.Corporate).toBeCloseTo(0.2, 6);
		expect(weighted.Technical).toBeCloseTo(0.2, 6);

		expect(aggregateToneVoiceChunkScores([])).toEqual({
			Casual: 0.25,
			Corporate: 0.25,
			Sales: 0.25,
			Technical: 0.25,
		});
	});
});

describe("calibrateToneVoice", () => {
	it("prior-centers raw WASM scores into percentages summing to exactly 100%", () => {
		const corporateVoice = calibrateToneVoice({
			Casual: 0.14,
			Corporate: 0.35,
			Sales: 0.25,
			Technical: 0.26,
		});
		expect(corporateVoice.dominantProfile).toBe("Corporate");
		expect(corporateVoice.dominantPercent).toBeGreaterThan(50);

		const total = TONE_PROFILES.reduce(
			(sum, profile) => sum + corporateVoice.percentages[profile],
			0,
		);
		expect(total).toBe(100);
	});

	it("handles NaN and out-of-range raw scores safely", () => {
		const safe = calibrateToneVoice({
			Casual: Number.NaN,
			Corporate: Number.POSITIVE_INFINITY,
			Sales: -1,
			Technical: 2,
		});
		const total = TONE_PROFILES.reduce(
			(sum, profile) => sum + safe.percentages[profile],
			0,
		);
		expect(total).toBe(100);
		expect(Number.isFinite(safe.dominantPercent)).toBe(true);
	});

	it("incorporates bilingual voice cues so B2B SaaS Sales copy without an explicit CTA still detects Sales", () => {
		const b2bSales = calibrateToneVoice(
			{ Casual: 0.212, Corporate: 0.273, Sales: 0.251, Technical: 0.263 },
			"Automate your billing cycle to save 6 hours every week, reduce customer churn, and close deals twice as fast with a tailored proposal.",
			"en",
		);
		expect(b2bSales.dominantProfile).toBe("Sales");
	});

	it("synthesizes structural 8-metric signals so warm DTC consumer sales copy still detects Sales", () => {
		const warmConsumerVoice = calibrateToneVoice(
			{ Casual: 0.26, Corporate: 0.24, Sales: 0.23, Technical: 0.27 },
			"Tired of waking up stiff? Sleep deeper with organic cotton and start your 30-night trial today.",
			"en",
		);
		const result = evaluateToneAlignment("Sales", warmConsumerVoice, {
			egoRatio: "You-led",
			authority: "Strong",
			passiveVoice: "Active",
			sensoryConcrete: "Concrete",
			readability: "Easy",
			spam: "Clean",
			benefitVsSpec: "Benefit-led",
			openingHook: "Pain",
		});
		expect(result.dominantProfile).toBe("Sales");
		expect(result.verdict).toBe("Matches");
	});
	it("does not trigger a Technical cue on automotive 'sürücü' while still matching hardware/IT driver phrases", () => {
		const neutralRaw = {
			Casual: 0.25,
			Corporate: 0.25,
			Sales: 0.25,
			Technical: 0.25,
		};
		const baseline = calibrateToneVoice(
			neutralRaw,
			"Yeni nesil kokpit tasarımı.",
			"tr",
		);
		const automotiveDriver = calibrateToneVoice(
			neutralRaw,
			"Sürücü odaklı bir kokpit ve üst düzey yalıtım karşılıyor.",
			"tr",
		);
		expect(automotiveDriver.baseLogits.Technical).toBeCloseTo(
			baseline.baseLogits.Technical,
			6,
		);

		const hardwareDriver = calibrateToneVoice(
			neutralRaw,
			"Özel dinamik sürücü ve aygıt sürücüsü ile düşük gecikme.",
			"tr",
		);
		expect(hardwareDriver.baseLogits.Technical).toBeGreaterThan(
			baseline.baseLogits.Technical,
		);
	});
});

describe("evaluateToneAlignment", () => {
	const salesMetrics: ToneMetricVerdicts = {
		egoRatio: "You-led",
		authority: "Strong",
		passiveVoice: "Active",
		sensoryConcrete: "Concrete",
		readability: "Easy",
		spam: "Clean",
		benefitVsSpec: "Benefit-led",
		openingHook: "Promise",
	};

	const technicalMetrics: ToneMetricVerdicts = {
		egoRatio: "No pronouns",
		authority: "Strong",
		passiveVoice: "Active",
		sensoryConcrete: "Concrete",
		readability: "Moderate",
		spam: "Clean",
		benefitVsSpec: "Spec-heavy",
		openingHook: "Flat intro",
	};

	it("produces distinct alignment verdicts when switching Target Tone Profile synchronously on the same ML voice", () => {
		const salesVoice = calibrateToneVoice({
			Casual: 0.16,
			Corporate: 0.2,
			Sales: 0.42,
			Technical: 0.22,
		});

		const asSales = evaluateToneAlignment("Sales", salesVoice, salesMetrics);
		expect(asSales.verdict).toBe("Matches");
		expect(asSales.alignmentScore).toBeGreaterThanOrEqual(70);
		expect(asSales.driver.kind).toBe("strong-match");

		// Re-evaluating the exact same Sales draft against Technical should drop to Off-tone
		const asTechnical = evaluateToneAlignment(
			"Technical",
			salesVoice,
			salesMetrics,
		);
		expect(asTechnical.verdict).toBe("Off-tone");
		expect(asTechnical.alignmentScore).toBeLessThan(45);
	});

	it("rewards Technical specs and stays lenient on Flat intro / No pronouns for Technical target", () => {
		const techVoice = calibrateToneVoice({
			Casual: 0.15,
			Corporate: 0.21,
			Sales: 0.22,
			Technical: 0.42,
		});

		const result = evaluateToneAlignment(
			"Technical",
			techVoice,
			technicalMetrics,
		);
		expect(result.verdict).toBe("Matches");
		expect(result.alignmentScore).toBeGreaterThanOrEqual(80);
	});

	it("applies a hard Spam risk cap so spammy copy never scores Matches on Sales, Corporate, or Technical", () => {
		const salesVoice = calibrateToneVoice({
			Casual: 0.15,
			Corporate: 0.2,
			Sales: 0.45,
			Technical: 0.2,
		});

		const spammySalesMetrics: ToneMetricVerdicts = {
			...salesMetrics,
			spam: "Spam risk",
		};

		const result = evaluateToneAlignment(
			"Sales",
			salesVoice,
			spammySalesMetrics,
		);
		expect(result.spamCapApplied).toBe(true);
		expect(result.alignmentScore).toBeLessThanOrEqual(TONE_SPAM_RISK_SCORE_CAP);
		expect(result.verdict).not.toBe("Matches");
		expect(result.driver.kind).toBe("spam-guard");
	});

	it("handles neutral short Casual copy fairly without over-penalizing No claims or Flat intro", () => {
		const casualVoice = calibrateToneVoice({
			Casual: 0.32,
			Corporate: 0.2,
			Sales: 0.24,
			Technical: 0.24,
		});

		const casualMetrics: ToneMetricVerdicts = {
			egoRatio: "Balanced",
			authority: "Moderate",
			passiveVoice: "Active",
			sensoryConcrete: "Neutral",
			readability: "Easy",
			spam: "Clean",
			benefitVsSpec: "No claims",
			openingHook: "Flat intro",
		};

		const result = evaluateToneAlignment("Casual", casualVoice, casualMetrics);
		expect(result.verdict).toBe("Matches");
		expect(result.alignmentScore).toBeGreaterThanOrEqual(70);
	});

	it("weights Readability differently across Target Tone Profiles (penalizing Dense much more on Casual/Sales than Technical)", () => {
		const neutralVoice = calibrateToneVoice({
			Casual: 0.25,
			Corporate: 0.25,
			Sales: 0.25,
			Technical: 0.25,
		});

		const baseMetrics: ToneMetricVerdicts = {
			egoRatio: "Balanced",
			authority: "Strong",
			passiveVoice: "Active",
			sensoryConcrete: "Concrete",
			readability: "Easy",
			spam: "Clean",
			benefitVsSpec: "Balanced",
			openingHook: "Promise",
		};
		const denseMetrics: ToneMetricVerdicts = {
			...baseMetrics,
			readability: "Dense",
		};

		const casualDrop =
			evaluateToneAlignment("Casual", neutralVoice, baseMetrics).metricsScore -
			evaluateToneAlignment("Casual", neutralVoice, denseMetrics).metricsScore;
		const salesDrop =
			evaluateToneAlignment("Sales", neutralVoice, baseMetrics).metricsScore -
			evaluateToneAlignment("Sales", neutralVoice, denseMetrics).metricsScore;
		const corporateDrop =
			evaluateToneAlignment("Corporate", neutralVoice, baseMetrics)
				.metricsScore -
			evaluateToneAlignment("Corporate", neutralVoice, denseMetrics)
				.metricsScore;
		const technicalDrop =
			evaluateToneAlignment("Technical", neutralVoice, baseMetrics)
				.metricsScore -
			evaluateToneAlignment("Technical", neutralVoice, denseMetrics)
				.metricsScore;

		// Distinct readability penalty across profiles: Casual > Sales > Corporate > Technical
		expect(casualDrop).toBeGreaterThan(salesDrop);
		expect(salesDrop).toBeGreaterThan(corporateDrop);
		expect(corporateDrop).toBeGreaterThan(technicalDrop);
		expect(technicalDrop).toBeGreaterThan(0);
	});

	it("applies the Spam risk cap to Casual as well and uses per-language priors + single-claim BvS dampening", () => {
		const casualVoice = calibrateToneVoice({
			Casual: 0.45,
			Corporate: 0.15,
			Sales: 0.2,
			Technical: 0.2,
		});
		const spammyCasual = evaluateToneAlignment("Casual", casualVoice, {
			egoRatio: "You-led",
			authority: "Strong",
			passiveVoice: "Active",
			sensoryConcrete: "Neutral",
			readability: "Easy",
			spam: "Spam risk",
			benefitVsSpec: "No claims",
			openingHook: "Flat intro",
		});
		expect(spammyCasual.spamCapApplied).toBe(true);
		expect(spammyCasual.alignmentScore).toBeLessThanOrEqual(
			TONE_SPAM_RISK_SCORE_CAP,
		);
		expect(spammyCasual.verdict).not.toBe("Matches");
		expect(spammyCasual.driver.kind).toBe("spam-guard");

		// Turkish WASM raw NLI has a higher Sales/Technical baseline (~0.285) and lower Casual baseline (~0.195);
		// per-language WASM priors recover Casual on a Turkish personal note.
		const trCasualVoice = calibrateToneVoice(
			{ Casual: 0.25, Corporate: 0.21, Sales: 0.28, Technical: 0.26 },
			"Dün akşam yağmurda eve yürürken sıcak çay demledim.",
			"tr",
		);
		expect(trCasualVoice.dominantProfile).toBe("Casual");

		// Turkish hardware/horology copy with realistic WASM raw scores must detect Technical (not invert to Casual)
		const watchSpecText =
			"Yeni 262 kHz frekanslı yüksek hassasiyetli quartz mekanizması, akıcı saniye hareketiyle bu serinin en belirgin teknik özelliklerinden biridir.";
		const trWatchVoice = calibrateToneVoice(
			{ Casual: 0.2278, Corporate: 0.2307, Sales: 0.2334, Technical: 0.3082 },
			watchSpecText,
			"tr",
		);
		expect(trWatchVoice.dominantProfile).toBe("Technical");
		const trWatchAlignment = evaluateToneAlignment("Technical", trWatchVoice, {
			egoRatio: "No pronouns",
			authority: "Strong",
			passiveVoice: "Mixed",
			sensoryConcrete: "Concrete",
			readability: "Dense",
			spam: "Clean",
			benefitVsSpec: "Spec-heavy",
			openingHook: "Flat intro",
			bvsClaimCount: 2,
		});
		expect(trWatchAlignment.dominantProfile).toBe("Technical");
		expect(trWatchAlignment.verdict).toBe("Matches");

		// Single-sentence BvS Spec-heavy dampens the Technical structural swing compared to multi-claim Spec-heavy
		const singleClaim = evaluateToneAlignment("Casual", trCasualVoice, {
			egoRatio: "No pronouns",
			authority: "Strong",
			passiveVoice: "Active",
			sensoryConcrete: "Neutral",
			readability: "Easy",
			spam: "Clean",
			benefitVsSpec: "Spec-heavy",
			openingHook: "Flat intro",
			bvsClaimCount: 1,
		});
		const multiClaim = evaluateToneAlignment("Casual", trCasualVoice, {
			egoRatio: "No pronouns",
			authority: "Strong",
			passiveVoice: "Active",
			sensoryConcrete: "Neutral",
			readability: "Easy",
			spam: "Clean",
			benefitVsSpec: "Spec-heavy",
			openingHook: "Flat intro",
			bvsClaimCount: 4,
		});
		expect(singleClaim.percentages.Technical).toBeLessThan(
			multiClaim.percentages.Technical,
		);
	});

	it("applies hybrid Target-Tone-aware attention warnings (universal hygiene + tone-relative style)", () => {
		// Universal hygiene always warns across all 4 profiles
		for (const tone of TONE_PROFILES) {
			expect(isMetricAttentionForTone(tone, "spam", "Spam risk")).toBe(true);
			expect(isMetricAttentionForTone(tone, "authority", "Weak")).toBe(true);
			expect(
				isMetricAttentionForTone(tone, "sensory-concrete", "Too abstract"),
			).toBe(true);
			// Neutral / empty states never warn
			expect(isMetricAttentionForTone(tone, "ego-ratio", "No pronouns")).toBe(
				false,
			);
			expect(
				isMetricAttentionForTone(tone, "sensory-concrete", "Neutral"),
			).toBe(false);
			expect(
				isMetricAttentionForTone(tone, "benefit-vs-spec", "No claims"),
			).toBe(false);
		}

		// Opening Hook: Flat intro warns only on Sales
		expect(
			isMetricAttentionForTone("Sales", "opening-hook", "Flat intro"),
		).toBe(true);
		expect(
			isMetricAttentionForTone("Casual", "opening-hook", "Flat intro"),
		).toBe(false);
		expect(
			isMetricAttentionForTone("Corporate", "opening-hook", "Flat intro"),
		).toBe(false);
		expect(
			isMetricAttentionForTone("Technical", "opening-hook", "Flat intro"),
		).toBe(false);

		// Benefit vs. Spec: Spec-heavy warns on Sales/Casual, Benefit-led warns on Technical
		expect(
			isMetricAttentionForTone("Sales", "benefit-vs-spec", "Spec-heavy"),
		).toBe(true);
		expect(
			isMetricAttentionForTone("Technical", "benefit-vs-spec", "Spec-heavy"),
		).toBe(false);
		expect(
			isMetricAttentionForTone("Technical", "benefit-vs-spec", "Benefit-led"),
		).toBe(true);
		expect(
			isMetricAttentionForTone("Corporate", "benefit-vs-spec", "Spec-heavy"),
		).toBe(false);

		// Ego, Passive, Readability respect tone tolerances
		expect(isMetricAttentionForTone("Sales", "ego-ratio", "We-heavy")).toBe(
			true,
		);
		expect(isMetricAttentionForTone("Corporate", "ego-ratio", "We-heavy")).toBe(
			false,
		);
		expect(isMetricAttentionForTone("Technical", "readability", "Dense")).toBe(
			false,
		);
		expect(isMetricAttentionForTone("Casual", "readability", "Dense")).toBe(
			true,
		);
		expect(
			isMetricAttentionForTone("Technical", "passive-voice", "Passive-heavy"),
		).toBe(false);
		expect(
			isMetricAttentionForTone("Sales", "passive-voice", "Passive-heavy"),
		).toBe(true);
	});
});
