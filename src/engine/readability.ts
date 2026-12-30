import {
	detectLanguage,
	type SupportedLanguage,
	splitSentences,
	tokenizeWords,
} from "./textHelpers";
import type { DiagnosticMatch } from "./types";

export const READABILITY_METRIC_ID = "readability";
export const READABILITY_METRIC_LABEL = "Readability";

export type ReadabilityVerdict = "Easy" | "Moderate" | "Dense";

export interface ReadabilityThresholds {
	readonly longSentenceWords: number;
	readonly easyMaxAvgWords: number;
	readonly moderateMaxAvgWords: number;
}

/**
 * Language-aware readability thresholds:
 * - English (`en`) is analytic (more separate function words per clause).
 * - Turkish (`tr`) is agglutinative (~20% fewer whitespace-delimited words for
 *   equivalent clause complexity).
 */
export const READABILITY_THRESHOLDS: Readonly<
	Record<SupportedLanguage, ReadabilityThresholds>
> = {
	en: {
		longSentenceWords: 25,
		easyMaxAvgWords: 15,
		moderateMaxAvgWords: 21,
	},
	tr: {
		longSentenceWords: 20,
		easyMaxAvgWords: 12,
		moderateMaxAvgWords: 17,
	},
};

export const READABILITY_DENSE_LONG_RATIO = 0.5;
export const READABILITY_MODERATE_ESCALATION_RATIO = 0.34;
export const READABILITY_MODERATE_ESCALATION_MIN_COUNT = 2;
export const READABILITY_DENSE_ESCALATION_RATIO = 0.4;
export const READABILITY_DENSE_ESCALATION_MIN_COUNT = 3;

export interface ReadabilityMatch extends DiagnosticMatch {
	readonly wordCount: number;
	readonly threshold: number;
}

export interface ReadabilityResult {
	readonly language: SupportedLanguage;
	readonly verdict: ReadabilityVerdict;
	readonly wordCount: number;
	readonly sentenceCount: number;
	readonly averageWordsPerSentence: number;
	readonly roundedAverageWords: number;
	readonly longSentenceCount: number;
	readonly longSentenceThreshold: number;
	readonly statDisplay: string;
	readonly matches: readonly ReadabilityMatch[];
}

function formatReadabilityStatDisplay(
	roundedAvg: number,
	longSentenceCount: number,
): string {
	const wordLabel = roundedAvg === 1 ? "word" : "words";
	const longLabel =
		longSentenceCount === 1 ? "long sentence" : "long sentences";
	return `Avg ${roundedAvg} ${wordLabel} · ${longSentenceCount} ${longLabel}`;
}

function resolveReadabilityVerdict(
	averageWordsPerSentence: number,
	sentenceCount: number,
	longSentenceCount: number,
	thresholds: ReadabilityThresholds,
): ReadabilityVerdict {
	if (sentenceCount <= 0) {
		return "Easy";
	}

	let verdict: ReadabilityVerdict;
	if (averageWordsPerSentence <= thresholds.easyMaxAvgWords) {
		verdict = "Easy";
	} else if (averageWordsPerSentence <= thresholds.moderateMaxAvgWords) {
		verdict = "Moderate";
	} else {
		verdict = "Dense";
	}

	const longRatio = longSentenceCount / sentenceCount;

	if (longRatio >= READABILITY_DENSE_LONG_RATIO) {
		return "Dense";
	}

	if (
		verdict === "Easy" &&
		(longSentenceCount >= READABILITY_MODERATE_ESCALATION_MIN_COUNT ||
			longRatio >= READABILITY_MODERATE_ESCALATION_RATIO)
	) {
		return "Moderate";
	}

	if (
		verdict === "Moderate" &&
		(longSentenceCount >= READABILITY_DENSE_ESCALATION_MIN_COUNT ||
			longRatio >= READABILITY_DENSE_ESCALATION_RATIO)
	) {
		return "Dense";
	}

	return verdict;
}

export function analyzeReadability(
	text: string,
	languageOverride?: SupportedLanguage,
): ReadabilityResult {
	const language = languageOverride ?? detectLanguage(text);
	const thresholds = READABILITY_THRESHOLDS[language];

	if (text.trim().length === 0) {
		return {
			language,
			verdict: "Easy",
			wordCount: 0,
			sentenceCount: 0,
			averageWordsPerSentence: 0,
			roundedAverageWords: 0,
			longSentenceCount: 0,
			longSentenceThreshold: thresholds.longSentenceWords,
			statDisplay: formatReadabilityStatDisplay(0, 0),
			matches: [],
		};
	}

	const sentences = splitSentences(text);
	let totalWords = 0;
	let validSentenceCount = 0;
	const matches: ReadabilityMatch[] = [];

	for (const sentence of sentences) {
		const words = tokenizeWords(sentence.text);
		if (words.length === 0) {
			continue;
		}
		validSentenceCount += 1;
		totalWords += words.length;

		if (words.length >= thresholds.longSentenceWords) {
			matches.push({
				start: sentence.start,
				end: sentence.end,
				text: sentence.text,
				metricId: READABILITY_METRIC_ID,
				metricLabel: READABILITY_METRIC_LABEL,
				reason: `Long sentence (${words.length} words; threshold ${thresholds.longSentenceWords}+)`,
				wordCount: words.length,
				threshold: thresholds.longSentenceWords,
			});
		}
	}

	if (validSentenceCount === 0) {
		return {
			language,
			verdict: "Easy",
			wordCount: 0,
			sentenceCount: 0,
			averageWordsPerSentence: 0,
			roundedAverageWords: 0,
			longSentenceCount: 0,
			longSentenceThreshold: thresholds.longSentenceWords,
			statDisplay: formatReadabilityStatDisplay(0, 0),
			matches: [],
		};
	}

	const averageWordsPerSentence = totalWords / validSentenceCount;
	const roundedAverageWords = Math.round(averageWordsPerSentence);
	const longSentenceCount = matches.length;
	const verdict = resolveReadabilityVerdict(
		averageWordsPerSentence,
		validSentenceCount,
		longSentenceCount,
		thresholds,
	);

	return {
		language,
		verdict,
		wordCount: totalWords,
		sentenceCount: validSentenceCount,
		averageWordsPerSentence,
		roundedAverageWords,
		longSentenceCount,
		longSentenceThreshold: thresholds.longSentenceWords,
		statDisplay: formatReadabilityStatDisplay(
			roundedAverageWords,
			longSentenceCount,
		),
		matches,
	};
}
