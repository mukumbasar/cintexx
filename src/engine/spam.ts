import { BoundedLruCache } from "./benefitVsSpec";
import {
	detectLanguage,
	normalizeCase,
	type SupportedLanguage,
	splitTextIntoChunks,
	tokenizeWords,
	type WordToken,
} from "./textHelpers";
import type { DiagnosticMatch } from "./types";

export const SPAM_METRIC_ID = "spam";
export const SPAM_METRIC_LABEL = "Spam";

/** Per-chunk character cap staying safely inside MiniLMv2's 512-token context window (EN & TR). */
export const SPAM_ML_CHUNK_MAX_CHARS = 1500;

/** Maximum number of sentence-aligned chunks evaluated for semantic spam classification. */
export const SPAM_ML_MAX_CHUNKS = 2;

/** Maximum total character length covered by semantic spam NLI (`SPAM_ML_CHUNK_MAX_CHARS * SPAM_ML_MAX_CHUNKS`). */
export const SPAM_ML_MAX_CHARS = SPAM_ML_CHUNK_MAX_CHARS * SPAM_ML_MAX_CHUNKS;

export const SPAM_LRU_CACHE_MAX_ENTRIES = 300;
export const SPAM_CACHE_KEY_PREFIX = "spam:";

/** Minimum word count required before running whole-document semantic spam NLI (prevents noisy short-greeting false positives). */
export const SPAM_ML_MIN_WORDS = 4;

/** Debounce interval (ms) for triggering ML spam inference after typing stops. */
export const SPAM_ML_DEBOUNCE_MS = 500;

/**
 * Semantic NLI confidence thresholds for the spam/manipulation class
 * (calibrated against quantized MiniLMv2-L6-mnli-xnli on browser WASM):
 * - score < SPAM_SEMANTIC_CAUTION_MIN_SCORE (0.55) -> "Clean"
 * - 0.55 <= score < SPAM_SEMANTIC_RISK_MIN_SCORE (0.75) -> "Caution"
 * - score >= 0.75 -> "Spam risk"
 */
export const SPAM_SEMANTIC_CAUTION_MIN_SCORE = 0.55;
export const SPAM_SEMANTIC_RISK_MIN_SCORE = 0.75;

/**
 * Deterministic surface trigger thresholds:
 * - 0 triggers -> "Clean"
 * - 1 trigger -> at least "Caution"
 * - 2+ triggers -> "Spam risk"
 */
export const SPAM_DETERMINISTIC_CAUTION_MIN_TRIGGERS = 1;
export const SPAM_DETERMINISTIC_RISK_MIN_TRIGGERS = 2;

/** Minimum letter length for a standalone ALL CAPS word trigger (or 2+ consecutive ALL CAPS words). */
export const SPAM_ALL_CAPS_MIN_WORD_LENGTH = 5;
export const SPAM_ALL_CAPS_MIN_CONSECUTIVE_WORDS = 2;

/** Minimum consecutive identical words (ignoring 1-char tokens) to flag word-flooding spam. */
export const SPAM_WORD_REPETITION_MIN_RUN = 3;

/** Minimum consecutive identical characters inside a single word (e.g., "hemennnnn"). */
export const SPAM_REPEATED_CHAR_MIN_RUN = 4;

export type SpamVerdict = "Clean" | "Caution" | "Spam risk";
export type SpamTriggerKind =
	| "all-caps"
	| "excessive-punctuation"
	| "spam-phrase"
	| "word-repetition"
	| "gibberish-spam";

export interface SpamMatch extends DiagnosticMatch {
	readonly kind: SpamTriggerKind;
}

export interface SpamDeterministicResult {
	readonly language: SupportedLanguage;
	readonly triggerCount: number;
	readonly verdict: SpamVerdict;
	readonly matches: readonly SpamMatch[];
}

export interface SpamAnalysisResult {
	readonly language: SupportedLanguage;
	readonly verdict: SpamVerdict;
	readonly deterministicVerdict: SpamVerdict;
	readonly semanticVerdict: SpamVerdict | null;
	readonly triggerCount: number;
	/** Probability in [0, 1] assigned to the spam/manipulation label, or `null` if ML has not run. */
	readonly semanticConfidence: number | null;
	readonly statDisplay: string;
	readonly matches: readonly SpamMatch[];
}

const VERDICT_SEVERITY: ReadonlyMap<SpamVerdict, number> = new Map([
	["Clean", 0],
	["Caution", 1],
	["Spam risk", 2],
]);

/** Common acronyms ignored by the ALL CAPS trigger to prevent false positives. */
const IGNORED_ACRONYMS: ReadonlySet<string> = new Set([
	"AI",
	"API",
	"ARR",
	"ATM",
	"AWS",
	"B2B",
	"B2C",
	"BDDK",
	"CAC",
	"CDN",
	"CEO",
	"CFO",
	"CHANGELOG",
	"CLI",
	"CPU",
	"CRM",
	"CSS",
	"CSV",
	"CTA",
	"CTO",
	"DNS",
	"DOCKER",
	"EFT",
	"EN",
	"ERP",
	"EU",
	"EUR",
	"FAQ",
	"FPS",
	"GBP",
	"GCP",
	"GDPR",
	"GITHUB",
	"GPU",
	"GRAPHQL",
	"HIPAA",
	"HR",
	"HTML",
	"HTTP",
	"HTTPS",
	"IBAN",
	"ID",
	"INC",
	"IP",
	"ISO",
	"IT",
	"İŞKUR",
	"JSON",
	"JWT",
	"KDV",
	"KMS",
	"KOBİ",
	"KPI",
	"KVKK",
	"LLC",
	"LLM",
	"LTD",
	"LTV",
	"MFA",
	"ML",
	"MRR",
	"MVP",
	"NLI",
	"NPS",
	"OAUTH",
	"OIDC",
	"OKR",
	"ONNX",
	"OPENAI",
	"OS",
	"PCI",
	"PDF",
	"PIN",
	"PR",
	"QA",
	"RAG",
	"RAM",
	"README",
	"ROI",
	"SAAS",
	"SAML",
	"SDK",
	"SEO",
	"SGK",
	"SLA",
	"SMS",
	"SOC",
	"SPK",
	"SQL",
	"SSL",
	"SSO",
	"TBMM",
	"TC",
	"TCMB",
	"TL",
	"TLS",
	"TR",
	"TRY",
	"TÜBİTAK",
	"TÜİK",
	"UI",
	"UK",
	"URL",
	"US",
	"USB",
	"USD",
	"UX",
	"VAT",
	"VIP",
	"WASM",
	"WPM",
]);

const EXCESSIVE_PUNCTUATION_REGEX = /[!?]{3,}/g;
const UPPERCASE_LETTER_REGEX = /\p{Lu}/gu;
const LOWERCASE_LETTER_REGEX = /\p{Ll}/u;
const NON_LETTER_OR_APOSTROPHE_REGEX = /[^\p{L}]/u;
const PHRASE_GAP_REGEX = /^(?:[ \t]+|[ \t]*\r?\n[ \t]*)$/u;
const REPETITION_GAP_REGEX = /^(?:[ \t]+|[ \t]*[,;][ \t]*|[ \t]*\r?\n[ \t]*)$/u;

/** QWERTY / TR-Q key coordinates for dictionary-free keyboard-mash detection. */
const KEYBOARD_KEY_POSITIONS: ReadonlyMap<
	string,
	{ readonly row: number; readonly col: number }
> = new Map([
	// Top row
	["q", { row: 0, col: 0 }],
	["w", { row: 0, col: 1 }],
	["e", { row: 0, col: 2 }],
	["r", { row: 0, col: 3 }],
	["t", { row: 0, col: 4 }],
	["y", { row: 0, col: 5 }],
	["u", { row: 0, col: 6 }],
	["ı", { row: 0, col: 7 }],
	["i", { row: 0, col: 7 }],
	["o", { row: 0, col: 8 }],
	["p", { row: 0, col: 9 }],
	["ğ", { row: 0, col: 10 }],
	["ü", { row: 0, col: 11 }],
	// Home row
	["a", { row: 1, col: 0 }],
	["s", { row: 1, col: 1 }],
	["d", { row: 1, col: 2 }],
	["f", { row: 1, col: 3 }],
	["g", { row: 1, col: 4 }],
	["h", { row: 1, col: 5 }],
	["j", { row: 1, col: 6 }],
	["k", { row: 1, col: 7 }],
	["l", { row: 1, col: 8 }],
	["ş", { row: 1, col: 9 }],
	// Bottom row
	["z", { row: 2, col: 0 }],
	["x", { row: 2, col: 1 }],
	["c", { row: 2, col: 2 }],
	["v", { row: 2, col: 3 }],
	["b", { row: 2, col: 4 }],
	["n", { row: 2, col: 5 }],
	["m", { row: 2, col: 6 }],
	["ö", { row: 2, col: 7 }],
	["ç", { row: 2, col: 8 }],
]);

/** Percent-containing spam phrases matched with Unicode boundaries (since `%` is outside word tokens). */
const EN_PERCENT_SPAM_REGEX =
	/(?<![\p{L}\p{N}])100[ \t]*%[ \t]+(?:free|guaranteed|satisfied)(?![\p{L}\p{N}])/giu;
const TR_PERCENT_SPAM_REGEX =
	/(?<![\p{L}\p{N}])(?:%[ \t]*100|100[ \t]*%)[ \t]+(?:ücretsiz|garantili|bedava)(?![\p{L}\p{N}])/giu;

const EN_SPAM_PHRASES: readonly string[] = [
	"congratulations you won",
	"you have been selected",
	"once in a lifetime",
	"do not miss out",
	"double your income",
	"claim your prize",
	"earn money fast",
	"make money fast",
	"don't miss out",
	"you've been selected",
	"exclusive deal",
	"limited offer",
	"expires today",
	"final notice",
	"limited time",
	"no obligation",
	"lowest price",
	"last chance",
	"cash bonus",
	"click here",
	"click now",
	"free gift",
	"hurry up",
	"no catch",
	"act now",
	"buy now",
	"guaranteed",
	"miracle",
	"winner",
];

const TR_SPAM_PHRASES: readonly string[] = [
	"yüzde yüz ücretsiz",
	"yüzde yüz garantili",
	"hemen satın al",
	"fırsatı kaçırmayın",
	"fırsatı kaçırma",
	"inanılmaz fırsat",
	"tamamen ücretsiz",
	"ödülünüzü alın",
	"hediye kazanın",
	"hemen tıklayın",
	"sınırlı sayıda",
	"sadece bugün",
	"hemen tıkla",
	"sınırlı süre",
	"büyük fırsat",
	"tıkla kazan",
	"özel teklif",
	"hızlı para",
	"kolay para",
	"son uyarı",
	"zengin ol",
	"hemen al",
	"son şans",
	"kaçırmayın",
	"garantili",
	"kazandınız",
	"kaçırma",
	"risksiz",
	"şartsız",
	"bedava",
	"mucize",
];

interface PhraseIndex {
	readonly maxLength: number;
	readonly byLength: ReadonlyMap<number, ReadonlySet<string>>;
}

function buildPhraseIndex(
	phrases: readonly string[],
	language: SupportedLanguage,
): PhraseIndex {
	const byLength = new Map<number, Set<string>>();
	let maxLength = 0;

	for (const phrase of phrases) {
		const normalized = normalizeCase(phrase, language);
		const length = normalized.split(" ").length;
		if (length > maxLength) {
			maxLength = length;
		}
		let bucket = byLength.get(length);
		if (bucket === undefined) {
			bucket = new Set<string>();
			byLength.set(length, bucket);
		}
		bucket.add(normalized);
	}

	return { maxLength, byLength };
}

const EN_PHRASE_INDEX = buildPhraseIndex(EN_SPAM_PHRASES, "en");
const TR_PHRASE_INDEX = buildPhraseIndex(TR_SPAM_PHRASES, "tr");

function hasContinuousGap(
	text: string,
	tokens: readonly WordToken[],
	startIndex: number,
	length: number,
): boolean {
	for (let offset = 0; offset < length - 1; offset += 1) {
		const current = tokens[startIndex + offset];
		const next = tokens[startIndex + offset + 1];
		if (current === undefined || next === undefined) {
			return false;
		}
		if (!PHRASE_GAP_REGEX.test(text.slice(current.end, next.start))) {
			return false;
		}
	}
	return true;
}

function isAllCapsCandidateToken(token: WordToken): {
	readonly isAllCaps: boolean;
	readonly letterCount: number;
} {
	// Skip tokens containing digits, apostrophes, or any lowercase letter
	if (
		NON_LETTER_OR_APOSTROPHE_REGEX.test(token.text) ||
		LOWERCASE_LETTER_REGEX.test(token.text)
	) {
		return { isAllCaps: false, letterCount: 0 };
	}

	const upperMatches = token.text.match(UPPERCASE_LETTER_REGEX);
	const letterCount = upperMatches?.length ?? 0;
	if (letterCount < 2) {
		return { isAllCaps: false, letterCount };
	}

	if (IGNORED_ACRONYMS.has(token.text.toUpperCase())) {
		return { isAllCaps: false, letterCount };
	}

	return { isAllCaps: true, letterCount };
}

function collectPercentPhraseMatches(
	text: string,
	language: SupportedLanguage,
): SpamMatch[] {
	const pattern =
		language === "tr" ? TR_PERCENT_SPAM_REGEX : EN_PERCENT_SPAM_REGEX;
	const regex = new RegExp(pattern.source, pattern.flags);
	const matches: SpamMatch[] = [];

	for (const match of text.matchAll(regex)) {
		const start = match.index;
		const matched = match[0];
		if (start !== undefined && matched.length > 0) {
			matches.push({
				start,
				end: start + matched.length,
				text: matched,
				metricId: SPAM_METRIC_ID,
				metricLabel: SPAM_METRIC_LABEL,
				reason: "Promotional spam trigger phrase",
				kind: "spam-phrase",
			});
		}
	}

	return matches;
}

function collectTokenPhraseMatches(
	text: string,
	tokens: readonly WordToken[],
	language: SupportedLanguage,
): SpamMatch[] {
	const normalizedTokens = tokens.map((token) =>
		normalizeCase(token.text, language).replace(/’/g, "'"),
	);
	const index = language === "tr" ? TR_PHRASE_INDEX : EN_PHRASE_INDEX;
	const matches: SpamMatch[] = [];

	let tokenIndex = 0;
	while (tokenIndex < tokens.length) {
		let matchedLength = 0;

		for (let length = index.maxLength; length >= 1; length -= 1) {
			if (tokenIndex + length > tokens.length) {
				continue;
			}
			const bucket = index.byLength.get(length);
			if (bucket === undefined) {
				continue;
			}

			const candidate =
				length === 1
					? (normalizedTokens[tokenIndex] ?? "")
					: normalizedTokens.slice(tokenIndex, tokenIndex + length).join(" ");

			if (!bucket.has(candidate)) {
				continue;
			}

			if (length > 1 && !hasContinuousGap(text, tokens, tokenIndex, length)) {
				continue;
			}

			const startToken = tokens[tokenIndex];
			const endToken = tokens[tokenIndex + length - 1];
			if (startToken !== undefined && endToken !== undefined) {
				matches.push({
					start: startToken.start,
					end: endToken.end,
					text: text.slice(startToken.start, endToken.end),
					metricId: SPAM_METRIC_ID,
					metricLabel: SPAM_METRIC_LABEL,
					reason: "Promotional spam trigger phrase",
					kind: "spam-phrase",
				});
			}
			matchedLength = length;
			break;
		}

		tokenIndex += matchedLength > 0 ? matchedLength : 1;
	}

	return matches;
}

function collectExcessivePunctuationMatches(text: string): SpamMatch[] {
	const regex = new RegExp(
		EXCESSIVE_PUNCTUATION_REGEX.source,
		EXCESSIVE_PUNCTUATION_REGEX.flags,
	);
	const matches: SpamMatch[] = [];

	for (const match of text.matchAll(regex)) {
		const start = match.index;
		const matched = match[0];
		if (start !== undefined && matched.length > 0) {
			matches.push({
				start,
				end: start + matched.length,
				text: matched,
				metricId: SPAM_METRIC_ID,
				metricLabel: SPAM_METRIC_LABEL,
				reason: "Excessive punctuation increases spam risk",
				kind: "excessive-punctuation",
			});
		}
	}

	return matches;
}

function collectAllCapsMatches(
	text: string,
	tokens: readonly WordToken[],
): SpamMatch[] {
	const matches: SpamMatch[] = [];
	let i = 0;

	while (i < tokens.length) {
		const token = tokens[i];
		if (token === undefined) {
			break;
		}

		const info = isAllCapsCandidateToken(token);
		if (!info.isAllCaps) {
			i += 1;
			continue;
		}

		// Extend run across consecutive ALL CAPS tokens separated only by horizontal whitespace
		let endIndex = i;
		let maxWordLetters = info.letterCount;

		while (endIndex + 1 < tokens.length) {
			const curr = tokens[endIndex];
			const next = tokens[endIndex + 1];
			if (curr === undefined || next === undefined) {
				break;
			}
			if (!PHRASE_GAP_REGEX.test(text.slice(curr.end, next.start))) {
				break;
			}
			const nextInfo = isAllCapsCandidateToken(next);
			if (!nextInfo.isAllCaps) {
				break;
			}
			endIndex += 1;
			if (nextInfo.letterCount > maxWordLetters) {
				maxWordLetters = nextInfo.letterCount;
			}
		}

		const runWordCount = endIndex - i + 1;
		if (
			runWordCount >= SPAM_ALL_CAPS_MIN_CONSECUTIVE_WORDS ||
			maxWordLetters >= SPAM_ALL_CAPS_MIN_WORD_LENGTH
		) {
			const endToken = tokens[endIndex];
			if (endToken !== undefined) {
				matches.push({
					start: token.start,
					end: endToken.end,
					text: text.slice(token.start, endToken.end),
					metricId: SPAM_METRIC_ID,
					metricLabel: SPAM_METRIC_LABEL,
					reason: "ALL CAPS shouting reduces trust and deliverability",
					kind: "all-caps",
				});
			}
		}

		i = endIndex + 1;
	}

	return matches;
}

function hasExcessiveCharRun(normalized: string): boolean {
	if (normalized.length < SPAM_REPEATED_CHAR_MIN_RUN) {
		return false;
	}
	let run = 1;
	for (let i = 1; i < normalized.length; i += 1) {
		if (normalized[i] === normalized[i - 1]) {
			run += 1;
			if (run >= SPAM_REPEATED_CHAR_MIN_RUN) {
				return true;
			}
		} else {
			run = 1;
		}
	}
	return false;
}

/**
 * Detects glued/stuffed substring repetition inside a single word (`>= 9` chars)
 * without regex backtracking:
 * - Any 4–12 char chunk repeated immediately back-to-back (e.g., `anlayınanlayın`)
 * - Any 3-char chunk appearing >= 3 non-overlapping times (e.g., `asdasdasd`, `qweqweqwe`)
 * Leaves natural 6–8 char reduplicated words (`berber`, `bülbül`, `murmur`, `couscous`) untouched.
 */
function hasRepeatedInternalChunk(normalized: string): boolean {
	const len = normalized.length;
	if (len < 9) {
		return false;
	}

	const maxChunk = Math.min(12, Math.floor(len / 2));
	for (let chunkLen = 4; chunkLen <= maxChunk; chunkLen += 1) {
		for (let i = 0; i <= len - chunkLen * 2; i += 1) {
			const chunk = normalized.slice(i, i + chunkLen);
			if (normalized.startsWith(chunk, i + chunkLen)) {
				return true;
			}
		}
	}

	for (let i = 0; i <= len - 9; i += 1) {
		const tri = normalized.slice(i, i + 3);
		let count = 1;
		let searchPos = i + 3;
		while (searchPos <= len - 3) {
			const nextIdx = normalized.indexOf(tri, searchPos);
			if (nextIdx < 0) {
				break;
			}
			count += 1;
			if (count >= 3) {
				return true;
			}
			searchPos = nextIdx + 3;
		}
	}

	return false;
}

type KeyboardMashStrength = "none" | "weak" | "strong";

/**
 * Dictionary-free keyboard-mash detector using QWERTY/TR-Q `(row, col)` coordinates:
 * requires single-row letters, low unique-letter diversity, and >= 75% adjacent
 * horizontal key transitions (`|colA - colB| <= 2`).
 */
function classifyKeyboardMash(normalized: string): KeyboardMashStrength {
	const len = normalized.length;
	if (len < 5) {
		return "none";
	}

	const firstPos = KEYBOARD_KEY_POSITIONS.get(normalized[0] ?? "");
	if (firstPos === undefined) {
		return "none";
	}

	const uniqueChars = new Set<string>([normalized[0] ?? ""]);
	let prevCol = firstPos.col;
	let adjacentPairs = 0;
	let strictlyAdjacentPairs = 0;

	for (let i = 1; i < len; i += 1) {
		const ch = normalized[i] ?? "";
		const pos = KEYBOARD_KEY_POSITIONS.get(ch);
		if (pos === undefined || pos.row !== firstPos.row) {
			return "none";
		}
		uniqueChars.add(ch);
		const colDelta = Math.abs(pos.col - prevCol);
		if (colDelta <= 2) {
			adjacentPairs += 1;
		}
		if (colDelta === 1) {
			strictlyAdjacentPairs += 1;
		}
		prevCol = pos.col;
	}

	const uniqueCount = uniqueChars.size;
	if (uniqueCount < 2) {
		return "none";
	}

	// Catch full-row sliding key-mashes (e.g., "qwertyuiop", "asdfghjkl", "zxcvbnm")
	const strictAdjacencyRatio = strictlyAdjacentPairs / (len - 1);
	if (len >= 6 && uniqueCount >= 5 && strictAdjacencyRatio >= 0.85) {
		return "strong";
	}

	if (uniqueCount > 4) {
		return "none";
	}

	const adjacencyRatio = adjacentPairs / (len - 1);
	if (adjacencyRatio < 0.75) {
		return "none";
	}

	const repetitionRatio = len / uniqueCount;
	if (len >= 7 && repetitionRatio >= 2.0) {
		return "strong";
	}
	if (
		len === 6 &&
		uniqueCount <= 3 &&
		adjacencyRatio === 1 &&
		firstPos.row === 1
	) {
		return "strong";
	}
	if (repetitionRatio >= 1.6) {
		return "weak";
	}

	return "none";
}

function collectWordRepetitionMatches(
	text: string,
	tokens: readonly WordToken[],
	language: SupportedLanguage,
): SpamMatch[] {
	const matches: SpamMatch[] = [];
	let i = 0;

	while (i < tokens.length) {
		const token = tokens[i];
		if (
			token === undefined ||
			token.text.length < 2 ||
			NON_LETTER_OR_APOSTROPHE_REGEX.test(token.text)
		) {
			i += 1;
			continue;
		}

		const normalized = normalizeCase(token.text, language);
		let endIndex = i;

		while (endIndex + 1 < tokens.length) {
			const curr = tokens[endIndex];
			const next = tokens[endIndex + 1];
			if (
				curr === undefined ||
				next === undefined ||
				NON_LETTER_OR_APOSTROPHE_REGEX.test(next.text)
			) {
				break;
			}
			if (!REPETITION_GAP_REGEX.test(text.slice(curr.end, next.start))) {
				break;
			}
			if (normalizeCase(next.text, language) !== normalized) {
				break;
			}
			endIndex += 1;
		}

		const runLength = endIndex - i + 1;
		if (runLength >= SPAM_WORD_REPETITION_MIN_RUN) {
			const endToken = tokens[endIndex];
			if (endToken !== undefined) {
				matches.push({
					start: token.start,
					end: endToken.end,
					text: text.slice(token.start, endToken.end),
					metricId: SPAM_METRIC_ID,
					metricLabel: SPAM_METRIC_LABEL,
					reason: "Repeated word flooding reduces trust and readability",
					kind: "word-repetition",
				});
			}
		}

		i = endIndex + 1;
	}

	return matches;
}

function classifyGibberishToken(
	token: WordToken,
	language: SupportedLanguage,
): KeyboardMashStrength {
	if (
		token.text.length < 4 ||
		NON_LETTER_OR_APOSTROPHE_REGEX.test(token.text)
	) {
		return "none";
	}
	const normalized = normalizeCase(token.text, language);
	if (hasExcessiveCharRun(normalized) || hasRepeatedInternalChunk(normalized)) {
		return "strong";
	}
	return classifyKeyboardMash(normalized);
}

function collectGibberishMatches(
	text: string,
	tokens: readonly WordToken[],
	language: SupportedLanguage,
): SpamMatch[] {
	const matches: SpamMatch[] = [];
	let i = 0;

	while (i < tokens.length) {
		const token = tokens[i];
		if (token === undefined) {
			break;
		}

		const strength = classifyGibberishToken(token, language);
		if (strength === "none") {
			i += 1;
			continue;
		}

		let endIndex = i;
		let hasStrong = strength === "strong";

		while (endIndex + 1 < tokens.length) {
			const curr = tokens[endIndex];
			const next = tokens[endIndex + 1];
			if (curr === undefined || next === undefined) {
				break;
			}
			if (!REPETITION_GAP_REGEX.test(text.slice(curr.end, next.start))) {
				break;
			}
			const nextStrength = classifyGibberishToken(next, language);
			if (nextStrength === "none") {
				break;
			}
			if (nextStrength === "strong") {
				hasStrong = true;
			}
			endIndex += 1;
		}

		const runCount = endIndex - i + 1;
		if (hasStrong || runCount >= 2) {
			const endToken = tokens[endIndex];
			if (endToken !== undefined) {
				matches.push({
					start: token.start,
					end: endToken.end,
					text: text.slice(token.start, endToken.end),
					metricId: SPAM_METRIC_ID,
					metricLabel: SPAM_METRIC_LABEL,
					reason: "Key-mash or repetitive character stuffing looks like spam",
					kind: "gibberish-spam",
				});
			}
		}

		i = endIndex + 1;
	}

	return matches;
}

function deduplicateOverlappingMatches(
	phraseMatches: readonly SpamMatch[],
	punctuationMatches: readonly SpamMatch[],
	allCapsMatches: readonly SpamMatch[],
	wordRepetitionMatches: readonly SpamMatch[],
	gibberishMatches: readonly SpamMatch[],
): SpamMatch[] {
	const accepted: SpamMatch[] = [];

	const tryAdd = (candidate: SpamMatch) => {
		const overlaps = accepted.some(
			(existing) =>
				candidate.start < existing.end && candidate.end > existing.start,
		);
		if (!overlaps) {
			accepted.push(candidate);
		}
	};

	for (const match of wordRepetitionMatches) {
		tryAdd(match);
	}
	for (const match of gibberishMatches) {
		tryAdd(match);
	}
	for (const match of phraseMatches) {
		tryAdd(match);
	}
	for (const match of punctuationMatches) {
		tryAdd(match);
	}
	for (const match of allCapsMatches) {
		tryAdd(match);
	}

	accepted.sort((a, b) => a.start - b.start);
	return accepted;
}

export function classifySpamDeterministicVerdict(
	triggerCount: number,
): SpamVerdict {
	if (triggerCount >= SPAM_DETERMINISTIC_RISK_MIN_TRIGGERS) {
		return "Spam risk";
	}
	if (triggerCount >= SPAM_DETERMINISTIC_CAUTION_MIN_TRIGGERS) {
		return "Caution";
	}
	return "Clean";
}

export function classifySpamSemanticVerdict(
	spamConfidence: number,
): SpamVerdict {
	if (!Number.isFinite(spamConfidence)) {
		return "Clean";
	}
	if (spamConfidence >= SPAM_SEMANTIC_RISK_MIN_SCORE) {
		return "Spam risk";
	}
	if (spamConfidence >= SPAM_SEMANTIC_CAUTION_MIN_SCORE) {
		return "Caution";
	}
	return "Clean";
}

export function createSpamCache(
	maxEntries: number = SPAM_LRU_CACHE_MAX_ENTRIES,
): BoundedLruCache<string, number> {
	return new BoundedLruCache<string, number>(maxEntries);
}

export function buildSpamCacheKey(normalizedChunk: string): string {
	return `${SPAM_CACHE_KEY_PREFIX}${normalizedChunk}`;
}

export function prepareSpamMlChunks(text: string): string[] {
	return splitTextIntoChunks(text, SPAM_ML_CHUNK_MAX_CHARS, SPAM_ML_MAX_CHUNKS);
}

export function prepareSpamMlInput(text: string): string {
	const trimmed = text.trim();
	if (trimmed.length <= SPAM_ML_MAX_CHARS) {
		return trimmed;
	}
	return trimmed.slice(0, SPAM_ML_MAX_CHARS).trimEnd();
}

/**
 * Aggregates semantic spam probabilities across chunks using max-risk so a
 * late-draft phishing or scam pitch is never diluted by a clean opening.
 */
export function aggregateSpamChunkScores(
	scores: readonly number[],
): number | null {
	let maxScore: number | null = null;
	for (const score of scores) {
		if (!Number.isFinite(score)) {
			continue;
		}
		const clamped = Math.min(1, Math.max(0, score));
		if (maxScore === null || clamped > maxScore) {
			maxScore = clamped;
		}
	}
	return maxScore;
}

export function formatTriggerStat(triggerCount: number): string {
	return triggerCount === 1 ? "1 trigger" : `${triggerCount} triggers`;
}

export function analyzeSpamDeterministic(
	text: string,
	languageOverride?: SupportedLanguage,
): SpamDeterministicResult {
	const language = languageOverride ?? detectLanguage(text);

	if (text.trim().length === 0) {
		return {
			language,
			triggerCount: 0,
			verdict: "Clean",
			matches: [],
		};
	}

	const tokens = tokenizeWords(text);
	const percentMatches = collectPercentPhraseMatches(text, language);
	const tokenPhraseMatches = collectTokenPhraseMatches(text, tokens, language);
	const phraseMatches = [...percentMatches, ...tokenPhraseMatches].sort(
		(a, b) => (a.start !== b.start ? a.start - b.start : b.end - a.end),
	);
	const punctuationMatches = collectExcessivePunctuationMatches(text);
	const allCapsMatches = collectAllCapsMatches(text, tokens);
	const wordRepetitionMatches = collectWordRepetitionMatches(
		text,
		tokens,
		language,
	);
	const gibberishMatches = collectGibberishMatches(text, tokens, language);

	const matches = deduplicateOverlappingMatches(
		phraseMatches,
		punctuationMatches,
		allCapsMatches,
		wordRepetitionMatches,
		gibberishMatches,
	);
	const triggerCount = matches.length;

	return {
		language,
		triggerCount,
		verdict: classifySpamDeterministicVerdict(triggerCount),
		matches,
	};
}

export function combineSpamSignals(
	deterministic: SpamDeterministicResult,
	semanticConfidence: number | null,
): SpamAnalysisResult {
	const safeConfidence =
		semanticConfidence !== null && Number.isFinite(semanticConfidence)
			? Math.min(1, Math.max(0, semanticConfidence))
			: null;

	const semanticVerdict =
		safeConfidence !== null
			? classifySpamSemanticVerdict(safeConfidence)
			: null;

	const detSeverity = VERDICT_SEVERITY.get(deterministic.verdict) ?? 0;
	const semSeverity =
		semanticVerdict !== null
			? (VERDICT_SEVERITY.get(semanticVerdict) ?? 0)
			: -1;

	const verdict: SpamVerdict =
		semanticVerdict !== null && semSeverity >= detSeverity
			? semanticVerdict
			: deterministic.verdict;

	let statDisplay: string;
	if (safeConfidence !== null && semSeverity >= detSeverity) {
		const classConfidence =
			verdict === "Clean" ? 1 - safeConfidence : safeConfidence;
		statDisplay = `${Math.round(classConfidence * 100)}% confidence`;
	} else {
		statDisplay = formatTriggerStat(deterministic.triggerCount);
	}

	return {
		language: deterministic.language,
		verdict,
		deterministicVerdict: deterministic.verdict,
		semanticVerdict,
		triggerCount: deterministic.triggerCount,
		semanticConfidence: safeConfidence,
		statDisplay,
		matches: deterministic.matches,
	};
}
