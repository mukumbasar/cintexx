import { describe, expect, it } from "vitest";
import { analyzeAuthority } from "../engine/authority";
import {
	analyzeBvsSentenceDeterministic,
	type BenefitVsSpecVerdict,
	prepareBenefitVsSpecSentences,
} from "../engine/benefitVsSpec";
import { analyzeEgoRatio } from "../engine/egoRatio";
import {
	analyzeOpeningHookDeterministic,
	type OpeningHookVerdict,
	prepareOpeningHook,
} from "../engine/openingHook";
import { analyzePassiveVoice } from "../engine/passiveVoice";
import { analyzeReadability } from "../engine/readability";
import { analyzeSensoryConcrete } from "../engine/sensoryConcrete";
import { analyzeSpamDeterministic } from "../engine/spam";
import { detectLanguage, tokenizeWords } from "../engine/textHelpers";
import {
	calibrateToneVoice,
	evaluateToneAlignment,
	TONE_VOICE_NLI_PRIORS_BY_LANG,
} from "../engine/toneAlignment";
import { TARGET_TONE_PROFILES, type UiLanguage } from "./preferences";
import { getSampleCopy } from "./sampleCopy";

function inferDeterministicBvsVerdict(
	text: string,
	language: UiLanguage,
): { readonly verdict: BenefitVsSpecVerdict; readonly claimCount: number } {
	const prepared = prepareBenefitVsSpecSentences(text);
	let benefitCount = 0;
	let specCount = 0;

	for (const item of prepared) {
		const fullSentence = text.slice(item.start, item.end);
		const cues = analyzeBvsSentenceDeterministic(fullSentence, language);
		if (cues.benefitHits > cues.specHits && cues.benefitHits > 0) {
			benefitCount += 1;
		} else if (cues.specHits > cues.benefitHits && cues.specHits > 0) {
			specCount += 1;
		}
	}

	const claimCount = benefitCount + specCount;
	if (claimCount === 0) {
		return { verdict: "No claims", claimCount: 0 };
	}

	const benefitPercent = Math.round((benefitCount / claimCount) * 100);
	if (benefitPercent >= 60) {
		return { verdict: "Benefit-led", claimCount };
	}
	if (benefitPercent >= 40) {
		return { verdict: "Balanced", claimCount };
	}
	return { verdict: "Spec-heavy", claimCount };
}

function inferDeterministicHookVerdict(
	text: string,
	language: UiLanguage,
): OpeningHookVerdict {
	const prepared = prepareOpeningHook(text);
	if (prepared === null) {
		return "Flat intro";
	}
	const cues = analyzeOpeningHookDeterministic(prepared.text, language);
	if (cues.painHits > 0 && cues.painHits >= cues.promiseHits) {
		return "Pain";
	}
	if (cues.promiseHits > 0) {
		return "Promise";
	}
	return "Flat intro";
}

describe("getSampleCopy", () => {
	it("returns distinct, longer samples with varying lengths and accurate language detection for all 4 profiles in EN and TR", () => {
		const enSamples = new Set<string>();
		const trSamples = new Set<string>();
		const enWordCounts = new Map<string, number>();
		const trWordCounts = new Map<string, number>();

		for (const profile of TARGET_TONE_PROFILES) {
			const enSample = getSampleCopy(profile, "en");
			const trSample = getSampleCopy(profile, "tr");
			const enWords = tokenizeWords(enSample).length;
			const trWords = tokenizeWords(trSample).length;

			expect(enWords).toBeGreaterThanOrEqual(110);
			expect(trWords).toBeGreaterThanOrEqual(100);
			expect(detectLanguage(enSample)).toBe("en");
			expect(detectLanguage(trSample)).toBe("tr");

			enSamples.add(enSample);
			trSamples.add(trSample);
			enWordCounts.set(profile, enWords);
			trWordCounts.set(profile, trWords);
		}

		expect(enSamples.size).toBe(TARGET_TONE_PROFILES.length);
		expect(trSamples.size).toBe(TARGET_TONE_PROFILES.length);

		// Verify samples span clearly graduated lengths across profiles
		expect(enWordCounts.get("Casual") ?? 0).toBeLessThan(
			enWordCounts.get("Sales") ?? 0,
		);
		expect(enWordCounts.get("Sales") ?? 0).toBeLessThan(
			enWordCounts.get("Corporate") ?? 0,
		);
		expect(enWordCounts.get("Corporate") ?? 0).toBeLessThan(
			enWordCounts.get("Technical") ?? 0,
		);

		expect(trWordCounts.get("Casual") ?? 0).toBeLessThan(
			trWordCounts.get("Sales") ?? 0,
		);
		expect(trWordCounts.get("Sales") ?? 0).toBeLessThan(
			trWordCounts.get("Corporate") ?? 0,
		);
		expect(trWordCounts.get("Corporate") ?? 0).toBeLessThan(
			trWordCounts.get("Technical") ?? 0,
		);
	});

	it("aligns every EN and TR sample cleanly with its target tone profile and deterministic quality gates", () => {
		const languages: readonly UiLanguage[] = ["en", "tr"];

		for (const language of languages) {
			const neutralPriorScores = TONE_VOICE_NLI_PRIORS_BY_LANG[language];

			for (const profile of TARGET_TONE_PROFILES) {
				const sample = getSampleCopy(profile, language);
				const ego = analyzeEgoRatio(sample);
				const authority = analyzeAuthority(sample);
				const passive = analyzePassiveVoice(sample);
				const sensory = analyzeSensoryConcrete(sample);
				const readability = analyzeReadability(sample);
				const spam = analyzeSpamDeterministic(sample, language);
				const bvs = inferDeterministicBvsVerdict(sample, language);
				const hook = inferDeterministicHookVerdict(sample, language);

				expect(spam.verdict).toBe("Clean");
				expect(authority.verdict).toBe("Strong");
				expect(sensory.verdict).toBe("Concrete");

				const voice = calibrateToneVoice(neutralPriorScores, sample, language);
				const alignment = evaluateToneAlignment(profile, voice, {
					egoRatio: ego.verdict,
					authority: authority.verdict,
					passiveVoice: passive.verdict,
					sensoryConcrete: sensory.verdict,
					readability: readability.verdict,
					spam: spam.verdict,
					benefitVsSpec: bvs.verdict,
					openingHook: hook,
					bvsClaimCount: bvs.claimCount,
				});

				expect(alignment.dominantProfile).toBe(profile);
				expect(alignment.verdict).toBe("Matches");

				// Target profile must outscore every non-target profile
				for (const otherProfile of TARGET_TONE_PROFILES) {
					if (otherProfile === profile) {
						continue;
					}
					const otherAlignment = evaluateToneAlignment(otherProfile, voice, {
						egoRatio: ego.verdict,
						authority: authority.verdict,
						passiveVoice: passive.verdict,
						sensoryConcrete: sensory.verdict,
						readability: readability.verdict,
						spam: spam.verdict,
						benefitVsSpec: bvs.verdict,
						openingHook: hook,
						bvsClaimCount: bvs.claimCount,
					});
					expect(alignment.alignmentScore).toBeGreaterThan(
						otherAlignment.alignmentScore,
					);
				}
			}
		}
	});
});
