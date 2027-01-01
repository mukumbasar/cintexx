import {
	AUTHORITY_METRIC_ID,
	type AuthorityMatch,
	analyzeAuthority,
} from "./authority";
import {
	BENEFIT_VS_SPEC_METRIC_ID,
	type BenefitVsSpecSentenceMatch,
} from "./benefitVsSpec";
import { analyzeEgoRatio, EGO_METRIC_ID, type EgoMatch } from "./egoRatio";
import {
	OPENING_HOOK_METRIC_ID,
	type OpeningHookVerdict,
	prepareOpeningHook,
} from "./openingHook";
import {
	analyzePassiveVoice,
	PASSIVE_VOICE_METRIC_ID,
	type PassiveMatch,
} from "./passiveVoice";
import { analyzeReadability, READABILITY_METRIC_ID } from "./readability";
import {
	analyzeSensoryConcrete,
	SENSORY_CONCRETE_METRIC_ID,
	type SensoryConcreteMatch,
} from "./sensoryConcrete";
import {
	analyzeSpamDeterministic,
	SPAM_METRIC_ID,
	type SpamMatch,
} from "./spam";
import { detectLanguage, type SupportedLanguage } from "./textHelpers";
import type { ToneProfile } from "./toneAlignment";

export type HighlightMetricId =
	| typeof EGO_METRIC_ID
	| typeof AUTHORITY_METRIC_ID
	| typeof PASSIVE_VOICE_METRIC_ID
	| typeof SENSORY_CONCRETE_METRIC_ID
	| typeof READABILITY_METRIC_ID
	| typeof SPAM_METRIC_ID
	| typeof BENEFIT_VS_SPEC_METRIC_ID
	| typeof OPENING_HOOK_METRIC_ID;

export const HIGHLIGHTABLE_METRIC_IDS: ReadonlySet<HighlightMetricId> = new Set(
	[
		EGO_METRIC_ID,
		AUTHORITY_METRIC_ID,
		PASSIVE_VOICE_METRIC_ID,
		SENSORY_CONCRETE_METRIC_ID,
		READABILITY_METRIC_ID,
		SPAM_METRIC_ID,
		BENEFIT_VS_SPEC_METRIC_ID,
		OPENING_HOOK_METRIC_ID,
	],
);

export function isHighlightableMetricId(
	metricId: string,
): metricId is HighlightMetricId {
	return HIGHLIGHTABLE_METRIC_IDS.has(metricId as HighlightMetricId);
}

export type HighlightSignalKind = "friction" | "structural";
export type HighlightConfidence = "high" | "low";

export type HighlightReasonKey =
	| "ego-sender-singular-pronoun"
	| "ego-sender-singular-pronoun-opening"
	| "ego-sender-plural-pronoun"
	| "ego-sender-plural-pronoun-opening"
	| "ego-reader-pronoun"
	| "ego-reader-pronoun-opening"
	| "ego-tr-sender-singular-verb"
	| "ego-tr-sender-singular-verb-opening"
	| "ego-tr-sender-plural-verb"
	| "ego-tr-sender-plural-verb-opening"
	| "ego-tr-reader-verb"
	| "ego-tr-reader-verb-opening"
	| "authority-qualifier"
	| "authority-tentative-framing"
	| "authority-softener"
	| "authority-tr-negative-possibility"
	| "authority-tr-possibility-interrogative"
	| "authority-tr-possibility"
	| "passive-voice-en"
	| "passive-voice-tr"
	| "sensory-anchor-currency"
	| "sensory-anchor-percentage"
	| "sensory-anchor-timeframe"
	| "sensory-anchor-metric"
	| "sensory-anchor-number"
	| "sensory-buzzword"
	| "readability-long-sentence"
	| "spam-phrase"
	| "spam-excessive-punctuation"
	| "spam-all-caps"
	| "spam-word-repetition"
	| "spam-gibberish"
	| "opening-hook-pain"
	| "opening-hook-promise"
	| "opening-hook-flat"
	| "opening-hook-flat-neutral"
	| "opening-hook-pending"
	| "benefit-vs-spec-benefit"
	| "benefit-vs-spec-spec";

export interface HighlightHitMetadata {
	readonly metricId: HighlightMetricId;
	readonly reasonKey: HighlightReasonKey;
	readonly signalKind: HighlightSignalKind;
	readonly confidence: HighlightConfidence;
	readonly matchedText: string;
}

export interface TextOffsetRange {
	readonly start: number;
	readonly end: number;
}

export interface TextHighlightRange
	extends TextOffsetRange,
		HighlightHitMetadata {}

export interface MappedDocRange<T extends TextOffsetRange = TextOffsetRange> {
	readonly from: number;
	readonly to: number;
	readonly source: T;
}

export interface MappedDocHighlightRange extends HighlightHitMetadata {
	readonly from: number;
	readonly to: number;
}

export interface FlattenedHighlightSegment {
	readonly id: string;
	readonly from: number;
	readonly to: number;
	readonly hits: readonly HighlightHitMetadata[];
	readonly metricIds: readonly HighlightMetricId[];
	readonly hasFriction: boolean;
	readonly hasHighConfidenceFriction: boolean;
	readonly hasLowConfidenceFriction: boolean;
	readonly hasStructural: boolean;
}

export type HighlightVisualVariant =
	| "friction-high"
	| "friction-low"
	| "structural";

export interface SegmentVisualStyle {
	readonly variant: HighlightVisualVariant;
	readonly isSpotlighted: boolean;
}

/**
 * Structural subset of a ProseMirror Node required for pure plain-text to
 * document-position translation without importing ProseMirror/DOM into `src/engine/`.
 */
export interface ProseMirrorNodeLike {
	readonly isBlock: boolean;
	readonly isText: boolean;
	readonly text?: string | undefined;
	readonly nodeSize: number;
	readonly type: {
		readonly name: string;
		readonly spec?: Readonly<Record<string, unknown>> | undefined;
	};
	readonly content: {
		readonly size: number;
	};
}

export interface ProseMirrorDocLike {
	readonly content: {
		readonly size: number;
	};
	descendants(
		f: (
			node: ProseMirrorNodeLike,
			pos: number,
			parent: ProseMirrorNodeLike | null,
			index: number,
		) => boolean | undefined,
	): void;
}

export interface MapTextOffsetsOptions {
	readonly blockSeparator?: string;
}

interface DocTextPiece {
	readonly textStart: number;
	readonly textEnd: number;
	readonly docFrom: number;
	readonly docTo: number;
	readonly isAtomic: boolean;
}

const METRIC_PRIORITY: ReadonlyMap<HighlightMetricId, number> = new Map([
	[SPAM_METRIC_ID, 0],
	[AUTHORITY_METRIC_ID, 1],
	[PASSIVE_VOICE_METRIC_ID, 2],
	[SENSORY_CONCRETE_METRIC_ID, 3],
	[READABILITY_METRIC_ID, 4],
	[EGO_METRIC_ID, 5],
	[OPENING_HOOK_METRIC_ID, 6],
	[BENEFIT_VS_SPEC_METRIC_ID, 7],
]);

function mapEgoReasonKey(match: EgoMatch): HighlightReasonKey {
	if (match.source === "tr-verb-ending") {
		if (match.role === "sender") {
			if (match.senderNumber === "singular") {
				return match.inOpening
					? "ego-tr-sender-singular-verb-opening"
					: "ego-tr-sender-singular-verb";
			}
			return match.inOpening
				? "ego-tr-sender-plural-verb-opening"
				: "ego-tr-sender-plural-verb";
		}
		return match.inOpening
			? "ego-tr-reader-verb-opening"
			: "ego-tr-reader-verb";
	}

	if (match.role === "sender") {
		if (match.senderNumber === "singular") {
			return match.inOpening
				? "ego-sender-singular-pronoun-opening"
				: "ego-sender-singular-pronoun";
		}
		return match.inOpening
			? "ego-sender-plural-pronoun-opening"
			: "ego-sender-plural-pronoun";
	}

	return match.inOpening ? "ego-reader-pronoun-opening" : "ego-reader-pronoun";
}

function mapAuthorityReasonKey(match: AuthorityMatch): HighlightReasonKey {
	switch (match.category) {
		case "qualifier":
			return "authority-qualifier";
		case "tentative-framing":
			return "authority-tentative-framing";
		case "softener":
			return "authority-softener";
		case "tr-negative-possibility":
			return "authority-tr-negative-possibility";
		case "tr-possibility":
			return match.phrase.includes(" ")
				? "authority-tr-possibility-interrogative"
				: "authority-tr-possibility";
	}
}

function mapPassiveReasonKey(match: PassiveMatch): HighlightReasonKey {
	return match.source === "tr-passive-suffix"
		? "passive-voice-tr"
		: "passive-voice-en";
}

function mapSensoryReasonKey(match: SensoryConcreteMatch): HighlightReasonKey {
	if (match.kind === "buzzword") {
		return "sensory-buzzword";
	}
	switch (match.subtype) {
		case "currency":
			return "sensory-anchor-currency";
		case "percentage":
			return "sensory-anchor-percentage";
		case "timeframe":
			return "sensory-anchor-timeframe";
		case "metric":
			return "sensory-anchor-metric";
		case "number":
			return "sensory-anchor-number";
		case "abstraction":
			return "sensory-buzzword";
	}
}

function mapSpamReasonKey(match: SpamMatch): HighlightReasonKey {
	switch (match.kind) {
		case "spam-phrase":
			return "spam-phrase";
		case "excessive-punctuation":
			return "spam-excessive-punctuation";
		case "all-caps":
			return "spam-all-caps";
		case "word-repetition":
			return "spam-word-repetition";
		case "gibberish-spam":
			return "spam-gibberish";
	}
}

function isValidOffsetRange(start: number, end: number): boolean {
	return (
		Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start
	);
}

/**
 * Collects deterministic plain-text character offset matches from Steps 3–6
 * (`Ego Ratio`, `Authority`, `Passive Voice`, `Sensory & Concrete`), Step 12
 * (`Readability` long sentences), Step 7's deterministic surface triggers
 * (`Spam`), and Step 9's deterministic adaptive opener window (`Opening Hook`).
 */
export function collectDeterministicHighlightHits(
	text: string,
	languageOverride?: SupportedLanguage,
	openingHookVerdict?: OpeningHookVerdict | null,
	benefitVsSpecMatches?: readonly BenefitVsSpecSentenceMatch[] | null,
	targetTone: ToneProfile = "Sales",
): TextHighlightRange[] {
	if (text.trim().length === 0) {
		return [];
	}

	const language = languageOverride ?? detectLanguage(text);
	const ego = analyzeEgoRatio(text, language);
	const authority = analyzeAuthority(text, language);
	const passive = analyzePassiveVoice(text, language);
	const sensory = analyzeSensoryConcrete(text, language);
	const readability = analyzeReadability(text, language);
	const spam = analyzeSpamDeterministic(text, language);
	const openingHook = prepareOpeningHook(text);

	const hits: TextHighlightRange[] = [];

	for (const match of ego.matches) {
		if (!isValidOffsetRange(match.start, match.end)) {
			continue;
		}
		hits.push({
			start: match.start,
			end: match.end,
			metricId: EGO_METRIC_ID,
			reasonKey: mapEgoReasonKey(match),
			signalKind: "structural",
			confidence: "high",
			matchedText: match.text,
		});
	}

	for (const match of authority.matches) {
		if (!isValidOffsetRange(match.start, match.end)) {
			continue;
		}
		hits.push({
			start: match.start,
			end: match.end,
			metricId: AUTHORITY_METRIC_ID,
			reasonKey: mapAuthorityReasonKey(match),
			signalKind: "friction",
			confidence: match.confidence,
			matchedText: match.text,
		});
	}

	for (const match of passive.matches) {
		if (!isValidOffsetRange(match.start, match.end)) {
			continue;
		}
		hits.push({
			start: match.start,
			end: match.end,
			metricId: PASSIVE_VOICE_METRIC_ID,
			reasonKey: mapPassiveReasonKey(match),
			signalKind: "friction",
			confidence: "high",
			matchedText: match.text,
		});
	}

	for (const match of sensory.matches) {
		if (!isValidOffsetRange(match.start, match.end)) {
			continue;
		}
		hits.push({
			start: match.start,
			end: match.end,
			metricId: SENSORY_CONCRETE_METRIC_ID,
			reasonKey: mapSensoryReasonKey(match),
			signalKind: match.kind === "buzzword" ? "friction" : "structural",
			confidence: "high",
			matchedText: match.text,
		});
	}

	for (const match of readability.matches) {
		if (!isValidOffsetRange(match.start, match.end)) {
			continue;
		}
		hits.push({
			start: match.start,
			end: match.end,
			metricId: READABILITY_METRIC_ID,
			reasonKey: "readability-long-sentence",
			signalKind: "friction",
			confidence: "high",
			matchedText: match.text,
		});
	}

	for (const match of spam.matches) {
		if (!isValidOffsetRange(match.start, match.end)) {
			continue;
		}
		hits.push({
			start: match.start,
			end: match.end,
			metricId: SPAM_METRIC_ID,
			reasonKey: mapSpamReasonKey(match),
			signalKind: "friction",
			confidence: "high",
			matchedText: match.text,
		});
	}

	if (
		openingHook !== null &&
		isValidOffsetRange(openingHook.start, openingHook.end)
	) {
		const isFlat = openingHookVerdict === "Flat intro";
		const isFlatFriction = isFlat && targetTone === "Sales";
		const reasonKey: HighlightReasonKey =
			openingHookVerdict === "Pain"
				? "opening-hook-pain"
				: openingHookVerdict === "Promise"
					? "opening-hook-promise"
					: isFlat
						? isFlatFriction
							? "opening-hook-flat"
							: "opening-hook-flat-neutral"
						: "opening-hook-pending";
		hits.push({
			start: openingHook.start,
			end: openingHook.end,
			metricId: OPENING_HOOK_METRIC_ID,
			reasonKey,
			signalKind: isFlatFriction ? "friction" : "structural",
			confidence: "high",
			matchedText: text.slice(openingHook.start, openingHook.end),
		});
	}

	if (benefitVsSpecMatches !== undefined && benefitVsSpecMatches !== null) {
		for (const match of benefitVsSpecMatches) {
			if (
				!isValidOffsetRange(match.start, match.end) ||
				match.end > text.length
			) {
				continue;
			}
			const isFrictionClaim =
				targetTone === "Technical"
					? match.label === "benefit"
					: match.label === "spec";
			hits.push({
				start: match.start,
				end: match.end,
				metricId: BENEFIT_VS_SPEC_METRIC_ID,
				reasonKey:
					match.label === "benefit"
						? "benefit-vs-spec-benefit"
						: "benefit-vs-spec-spec",
				signalKind: isFrictionClaim ? "friction" : "structural",
				confidence: "high",
				matchedText: text.slice(match.start, match.end),
			});
		}
	}

	return hits;
}

function collectDocTextPieces(
	doc: ProseMirrorDocLike,
	blockSeparator: string,
): DocTextPiece[] {
	const pieces: DocTextPiece[] = [];
	const fullRange = { from: 0, to: doc.content.size };
	let textOffset = 0;

	doc.descendants((node, pos, parent, index) => {
		if (node.isBlock && pos > 0) {
			textOffset += blockSeparator.length;
		}

		const toText = node.type.spec?.toText;
		if (typeof toText === "function") {
			if (parent !== null) {
				const serialized = String(
					(
						toText as (props: {
							node: ProseMirrorNodeLike;
							pos: number;
							parent: ProseMirrorNodeLike;
							index: number;
							range: { from: number; to: number };
						}) => string
					)({
						node,
						pos,
						parent,
						index,
						range: fullRange,
					}),
				);
				if (serialized.length > 0) {
					pieces.push({
						textStart: textOffset,
						textEnd: textOffset + serialized.length,
						docFrom: pos,
						docTo: pos + node.nodeSize,
						isAtomic: true,
					});
					textOffset += serialized.length;
				}
			}
			return false;
		}

		if (node.type.name === "hardBreak") {
			pieces.push({
				textStart: textOffset,
				textEnd: textOffset + 1,
				docFrom: pos,
				docTo: pos + node.nodeSize,
				isAtomic: true,
			});
			textOffset += 1;
			return false;
		}

		if (node.isText && typeof node.text === "string" && node.text.length > 0) {
			pieces.push({
				textStart: textOffset,
				textEnd: textOffset + node.text.length,
				docFrom: pos,
				docTo: pos + node.text.length,
				isAtomic: false,
			});
			textOffset += node.text.length;
		}

		return undefined;
	});

	return pieces;
}

function findFirstPieceEndingAfter(
	pieces: readonly DocTextPiece[],
	offset: number,
): DocTextPiece | null {
	let low = 0;
	let high = pieces.length - 1;
	let result: DocTextPiece | null = null;

	while (low <= high) {
		const mid = (low + high) >>> 1;
		const piece = pieces[mid];
		if (piece !== undefined && piece.textEnd > offset) {
			result = piece;
			high = mid - 1;
		} else {
			low = mid + 1;
		}
	}

	return result;
}

function findLastPieceStartingBefore(
	pieces: readonly DocTextPiece[],
	offset: number,
): DocTextPiece | null {
	let low = 0;
	let high = pieces.length - 1;
	let result: DocTextPiece | null = null;

	while (low <= high) {
		const mid = (low + high) >>> 1;
		const piece = pieces[mid];
		if (piece !== undefined && piece.textStart < offset) {
			result = piece;
			low = mid + 1;
		} else {
			high = mid - 1;
		}
	}

	return result;
}

/**
 * Pure plain-text → ProseMirror position mapper.
 * Walks `doc.descendants` mirroring `editor.getText({ blockSeparator: '\n\n' })`
 * to translate plain-text `{ start, end }` offsets into valid ProseMirror
 * `{ from, to }` document positions, guarding every span with `from < to` and
 * `to <= doc.content.size`.
 */
export function mapTextOffsetsToDocPositions<T extends TextOffsetRange>(
	doc: ProseMirrorDocLike,
	ranges: readonly T[],
	options?: MapTextOffsetsOptions,
): MappedDocRange<T>[] {
	const docSize = doc.content.size;
	if (docSize <= 0 || ranges.length === 0) {
		return [];
	}

	const blockSeparator = options?.blockSeparator ?? "\n\n";
	const pieces = collectDocTextPieces(doc, blockSeparator);
	if (pieces.length === 0) {
		return [];
	}

	const mapped: MappedDocRange<T>[] = [];

	for (const range of ranges) {
		if (!isValidOffsetRange(range.start, range.end)) {
			continue;
		}

		const startPiece = findFirstPieceEndingAfter(pieces, range.start);
		const endPiece = findLastPieceStartingBefore(pieces, range.end);

		if (
			startPiece === null ||
			endPiece === null ||
			startPiece.textStart >= range.end ||
			endPiece.textEnd <= range.start
		) {
			continue;
		}

		const rawFrom =
			startPiece.isAtomic || range.start <= startPiece.textStart
				? startPiece.docFrom
				: startPiece.docFrom + (range.start - startPiece.textStart);

		const rawTo =
			endPiece.isAtomic || range.end >= endPiece.textEnd
				? endPiece.docTo
				: endPiece.docFrom + (range.end - endPiece.textStart);

		const from = Math.max(0, Math.min(rawFrom, docSize));
		const to = Math.max(0, Math.min(rawTo, docSize));

		if (from < to && to <= docSize) {
			mapped.push({ from, to, source: range });
		}
	}

	return mapped;
}

function compareHighlightHits(
	a: HighlightHitMetadata,
	b: HighlightHitMetadata,
): number {
	if (a.signalKind !== b.signalKind) {
		return a.signalKind === "friction" ? -1 : 1;
	}
	if (a.confidence !== b.confidence) {
		return a.confidence === "high" ? -1 : 1;
	}
	const metricDelta =
		(METRIC_PRIORITY.get(a.metricId) ?? 99) -
		(METRIC_PRIORITY.get(b.metricId) ?? 99);
	if (metricDelta !== 0) {
		return metricDelta;
	}
	return a.reasonKey.localeCompare(b.reasonKey);
}

function hitSignature(hit: HighlightHitMetadata): string {
	return `${hit.metricId}|${hit.reasonKey}|${hit.signalKind}|${hit.confidence}|${hit.matchedText}`;
}

function hitsListSignature(hits: readonly HighlightHitMetadata[]): string {
	return hits.map(hitSignature).join(";;");
}

function buildFlattenedSegment(
	from: number,
	to: number,
	hits: readonly HighlightHitMetadata[],
): FlattenedHighlightSegment {
	let hasFriction = false;
	let hasHighConfidenceFriction = false;
	let hasLowConfidenceFriction = false;
	let hasStructural = false;
	const metricIdSet = new Set<HighlightMetricId>();

	for (const hit of hits) {
		metricIdSet.add(hit.metricId);
		if (hit.signalKind === "friction") {
			hasFriction = true;
			if (hit.confidence === "high") {
				hasHighConfidenceFriction = true;
			} else {
				hasLowConfidenceFriction = true;
			}
		} else {
			hasStructural = true;
		}
	}

	return {
		id: `hl-${from}-${to}`,
		from,
		to,
		hits,
		metricIds: Array.from(metricIdSet),
		hasFriction,
		hasHighConfidenceFriction,
		hasLowConfidenceFriction,
		hasStructural,
	};
}

/**
 * Flattens overlapping `[from, to]` ranges into disjoint segments, each carrying
 * all matching hits in deterministic priority order so nested spans never
 * double-stack opacity or swallow hover events.
 */
export function flattenOverlappingDocRanges(
	ranges: readonly MappedDocHighlightRange[],
): FlattenedHighlightSegment[] {
	const validRanges = ranges.filter(
		(range) =>
			Number.isFinite(range.from) &&
			Number.isFinite(range.to) &&
			range.from >= 0 &&
			range.from < range.to,
	);
	if (validRanges.length === 0) {
		return [];
	}

	const boundarySet = new Set<number>();
	for (const range of validRanges) {
		boundarySet.add(range.from);
		boundarySet.add(range.to);
	}
	const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

	const rawSegments: Array<{
		from: number;
		to: number;
		hits: readonly HighlightHitMetadata[];
		signature: string;
	}> = [];

	for (let i = 0; i < boundaries.length - 1; i += 1) {
		const segFrom = boundaries[i];
		const segTo = boundaries[i + 1];
		if (segFrom === undefined || segTo === undefined || segFrom >= segTo) {
			continue;
		}

		const coveringHits: HighlightHitMetadata[] = [];
		const seenSignatures = new Set<string>();

		for (const range of validRanges) {
			if (range.from <= segFrom && range.to >= segTo) {
				const hit: HighlightHitMetadata = {
					metricId: range.metricId,
					reasonKey: range.reasonKey,
					signalKind: range.signalKind,
					confidence: range.confidence,
					matchedText: range.matchedText,
				};
				const sig = hitSignature(hit);
				if (!seenSignatures.has(sig)) {
					seenSignatures.add(sig);
					coveringHits.push(hit);
				}
			}
		}

		if (coveringHits.length === 0) {
			continue;
		}

		coveringHits.sort(compareHighlightHits);
		const signature = hitsListSignature(coveringHits);
		const previous = rawSegments[rawSegments.length - 1];

		if (
			previous !== undefined &&
			previous.to === segFrom &&
			previous.signature === signature
		) {
			previous.to = segTo;
		} else {
			rawSegments.push({
				from: segFrom,
				to: segTo,
				hits: coveringHits,
				signature,
			});
		}
	}

	return rawSegments.map((segment) =>
		buildFlattenedSegment(segment.from, segment.to, segment.hits),
	);
}

/**
 * Resolves whether and how a flattened segment should be visually decorated
 * given the active metric-card spotlight state.
 *
 * - Default view (`spotlightMetric === null`): returns `null` so no highlights
 *   are rendered until a Steps 3–7 parameter button is hovered, focused, or
 *   pinned.
 * - Spotlight active (`spotlightMetric !== null`): highlights only spans
 *   matching the active metric (`friction-high`, `friction-low`, or
 *   `structural`) and returns `null` for all unrelated spans.
 */
export function resolveSegmentVisualVariant(
	segment: FlattenedHighlightSegment,
	spotlightMetric: HighlightMetricId | null,
): SegmentVisualStyle | null {
	if (spotlightMetric === null) {
		return null;
	}

	const matchingHits = segment.hits.filter(
		(hit) => hit.metricId === spotlightMetric,
	);
	if (matchingHits.length === 0) {
		return null;
	}

	const hasHighFriction = matchingHits.some(
		(hit) => hit.signalKind === "friction" && hit.confidence === "high",
	);
	if (hasHighFriction) {
		return { variant: "friction-high", isSpotlighted: true };
	}
	const hasLowFriction = matchingHits.some(
		(hit) => hit.signalKind === "friction" && hit.confidence === "low",
	);
	if (hasLowFriction) {
		return { variant: "friction-low", isSpotlighted: true };
	}
	return { variant: "structural", isSpotlighted: true };
}

/**
 * Convenience pipeline: collects deterministic hits (Steps 3–7), maps plain-text
 * offsets onto ProseMirror positions, and flattens overlapping spans into
 * disjoint segments ready for `Decoration.inline`.
 */
export function buildEditorHighlightSegments(
	doc: ProseMirrorDocLike,
	text: string,
	languageOverride?: SupportedLanguage,
	openingHookVerdict?: OpeningHookVerdict | null,
	benefitVsSpecMatches?: readonly BenefitVsSpecSentenceMatch[] | null,
	targetTone: ToneProfile = "Sales",
): FlattenedHighlightSegment[] {
	if (text.trim().length === 0 || doc.content.size <= 0) {
		return [];
	}

	const textHits = collectDeterministicHighlightHits(
		text,
		languageOverride,
		openingHookVerdict,
		benefitVsSpecMatches,
		targetTone,
	);
	if (textHits.length === 0) {
		return [];
	}

	const mappedRanges = mapTextOffsetsToDocPositions(doc, textHits, {
		blockSeparator: "\n\n",
	});

	const docRanges: MappedDocHighlightRange[] = mappedRanges.map((entry) => ({
		from: entry.from,
		to: entry.to,
		metricId: entry.source.metricId,
		reasonKey: entry.source.reasonKey,
		signalKind: entry.source.signalKind,
		confidence: entry.source.confidence,
		matchedText: entry.source.matchedText,
	}));

	return flattenOverlappingDocRanges(docRanges);
}
