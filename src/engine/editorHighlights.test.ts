import { getSchema, getText, getTextSerializersFromSchema } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { plainTextToTipTapDoc } from "../services/fileImport";
import {
	buildEditorHighlightSegments,
	collectDeterministicHighlightHits,
	flattenOverlappingDocRanges,
	type MappedDocHighlightRange,
	mapTextOffsetsToDocPositions,
	resolveSegmentVisualVariant,
} from "./editorHighlights";

const schema = getSchema([StarterKit]);
const textSerializers = getTextSerializersFromSchema(schema);

function createDocFromPlainText(rawText: string): ProseMirrorNode {
	return ProseMirrorNode.fromJSON(schema, plainTextToTipTapDoc(rawText));
}

function extractExactTipTapText(doc: ProseMirrorNode): string {
	return getText(doc, {
		blockSeparator: "\n\n",
		textSerializers,
	});
}

describe("collectDeterministicHighlightHits", () => {
	it("returns empty array for empty or whitespace-only copy", () => {
		expect(collectDeterministicHighlightHits("")).toEqual([]);
		expect(collectDeterministicHighlightHits("   \n\n\t ")).toEqual([]);
	});

	it("collects English deterministic matches from Steps 3–7 with correct signal kinds and offsets", () => {
		const text =
			"I think the report was written yesterday for 100% free synergy.";
		const hits = collectDeterministicHighlightHits(text, "en");

		for (const hit of hits) {
			expect(text.slice(hit.start, hit.end)).toBe(hit.matchedText);
		}

		expect(hits).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					metricId: "ego-ratio",
					signalKind: "structural",
					confidence: "high",
					matchedText: "I",
				}),
				expect.objectContaining({
					metricId: "authority",
					reasonKey: "authority-tentative-framing",
					signalKind: "friction",
					confidence: "high",
					matchedText: "I think",
				}),
				expect.objectContaining({
					metricId: "passive-voice",
					reasonKey: "passive-voice-en",
					signalKind: "friction",
					matchedText: "was written",
				}),
				expect.objectContaining({
					metricId: "sensory-concrete",
					reasonKey: "sensory-anchor-percentage",
					signalKind: "structural",
					matchedText: "100%",
				}),
				expect.objectContaining({
					metricId: "spam",
					reasonKey: "spam-phrase",
					signalKind: "friction",
					matchedText: "100% free",
				}),
				expect.objectContaining({
					metricId: "sensory-concrete",
					reasonKey: "sensory-buzzword",
					signalKind: "friction",
					matchedText: "synergy",
				}),
			]),
		);
	});

	it("collects Turkish diacritic matches and separates high vs. low-confidence -(y)Abil authority hits", () => {
		const text =
			"Bence İstanbul ekibiniz için belki bu yöntem çalışmayabilir ama işinizi hızlandırabilir ve rapor yazıldı.";
		const hits = collectDeterministicHighlightHits(text, "tr");

		for (const hit of hits) {
			expect(text.slice(hit.start, hit.end)).toBe(hit.matchedText);
		}

		expect(hits).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					metricId: "ego-ratio",
					signalKind: "structural",
					confidence: "high",
					matchedText: "Bence",
				}),
				expect.objectContaining({
					metricId: "authority",
					reasonKey: "authority-tentative-framing",
					signalKind: "friction",
					confidence: "high",
					matchedText: "Bence",
				}),
				expect.objectContaining({
					metricId: "authority",
					reasonKey: "authority-qualifier",
					confidence: "high",
					matchedText: "belki",
				}),
				expect.objectContaining({
					metricId: "authority",
					reasonKey: "authority-tr-negative-possibility",
					confidence: "high",
					matchedText: "çalışmayabilir",
				}),
				expect.objectContaining({
					metricId: "authority",
					reasonKey: "authority-tr-possibility",
					confidence: "low",
					matchedText: "hızlandırabilir",
				}),
				expect.objectContaining({
					metricId: "passive-voice",
					reasonKey: "passive-voice-tr",
					signalKind: "friction",
					matchedText: "yazıldı",
				}),
			]),
		);
	});

	it("collects long-sentence Readability friction hits with exact character offsets", () => {
		const longSentence =
			"When cross-functional product teams wait until Friday evening to review twenty separate release checklists across four regional clusters, avoidable deployment regressions slip directly into customer environments.";
		const text = `Short intro. ${longSentence}`;
		const hits = collectDeterministicHighlightHits(text, "en");

		expect(hits).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					metricId: "readability",
					reasonKey: "readability-long-sentence",
					signalKind: "friction",
					confidence: "high",
					matchedText: longSentence,
				}),
			]),
		);
		const readabilityHit = hits.find((hit) => hit.metricId === "readability");
		expect(readabilityHit).toBeDefined();
		if (readabilityHit !== undefined) {
			expect(text.slice(readabilityHit.start, readabilityHit.end)).toBe(
				longSentence,
			);
		}
	});

	it("collects word-repetition and gibberish spam highlight hits with exact offsets", () => {
		const text =
			"Lütfen anlayın anlayın anlayın anlayın ve asdasd sadasdasdsad yazmayın.";
		const hits = collectDeterministicHighlightHits(text, "tr");

		expect(hits).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					metricId: "spam",
					reasonKey: "spam-word-repetition",
					signalKind: "friction",
					matchedText: "anlayın anlayın anlayın anlayın",
				}),
				expect.objectContaining({
					metricId: "spam",
					reasonKey: "spam-gibberish",
					signalKind: "friction",
					matchedText: "asdasd sadasdasdsad",
				}),
			]),
		);
	});

	it("collects Opening Hook adaptive opener window as structural for Pain/Promise and friction for Flat intro", () => {
		const text =
			"Every Friday afternoon, your finance team wastes four hours chasing missing receipts. One delayed approval stalls the entire monthly close across departments. Here is how we fix it.";
		const expectedOpener =
			"Every Friday afternoon, your finance team wastes four hours chasing missing receipts. One delayed approval stalls the entire monthly close across departments.";

		const painHits = collectDeterministicHighlightHits(text, "en", "Pain");
		const painHook = painHits.find((hit) => hit.metricId === "opening-hook");
		expect(painHook).toMatchObject({
			metricId: "opening-hook",
			reasonKey: "opening-hook-pain",
			signalKind: "structural",
			confidence: "high",
			matchedText: expectedOpener,
		});
		if (painHook !== undefined) {
			expect(text.slice(painHook.start, painHook.end)).toBe(expectedOpener);
		}

		const flatHits = collectDeterministicHighlightHits(
			text,
			"en",
			"Flat intro",
			null,
			"Sales",
		);
		const flatHook = flatHits.find((hit) => hit.metricId === "opening-hook");
		expect(flatHook).toMatchObject({
			metricId: "opening-hook",
			reasonKey: "opening-hook-flat",
			signalKind: "friction",
			confidence: "high",
			matchedText: expectedOpener,
		});

		const casualFlatHits = collectDeterministicHighlightHits(
			text,
			"en",
			"Flat intro",
			null,
			"Casual",
		);
		const casualFlatHook = casualFlatHits.find(
			(hit) => hit.metricId === "opening-hook",
		);
		expect(casualFlatHook).toMatchObject({
			metricId: "opening-hook",
			reasonKey: "opening-hook-flat-neutral",
			signalKind: "structural",
			confidence: "high",
			matchedText: expectedOpener,
		});
	});

	it("collects Benefit vs. Spec sentence matches as structural for benefit and friction for spec with bounds guards", () => {
		const benefitSentence =
			"Ekibiniz otomatik raporlarla her hafta 6 saat zaman kazanır.";
		const specSentence = "14 inç OLED ekran 120 Hz yenileme hızı sunar.";
		const text = `${benefitSentence} ${specSentence}`;
		const specStart = text.indexOf(specSentence);

		const hits = collectDeterministicHighlightHits(text, "tr", null, [
			{
				start: 0,
				end: benefitSentence.length,
				label: "benefit",
				text: benefitSentence,
			},
			{
				start: specStart,
				end: specStart + specSentence.length,
				label: "spec",
				text: specSentence,
			},
			{
				start: 0,
				end: text.length + 50,
				label: "spec",
				text: "out-of-bounds",
			},
		]);

		const bvsHits = hits.filter((hit) => hit.metricId === "benefit-vs-spec");
		expect(bvsHits).toEqual([
			{
				start: 0,
				end: benefitSentence.length,
				metricId: "benefit-vs-spec",
				reasonKey: "benefit-vs-spec-benefit",
				signalKind: "structural",
				confidence: "high",
				matchedText: benefitSentence,
			},
			{
				start: specStart,
				end: specStart + specSentence.length,
				metricId: "benefit-vs-spec",
				reasonKey: "benefit-vs-spec-spec",
				signalKind: "friction",
				confidence: "high",
				matchedText: specSentence,
			},
		]);

		// On Technical target tone, specs are structural (desired) and benefits flip to friction
		const techHits = collectDeterministicHighlightHits(
			text,
			"tr",
			null,
			[
				{
					start: 0,
					end: benefitSentence.length,
					label: "benefit",
					text: benefitSentence,
				},
				{
					start: specStart,
					end: specStart + specSentence.length,
					label: "spec",
					text: specSentence,
				},
			],
			"Technical",
		);
		const techBvsHits = techHits.filter(
			(hit) => hit.metricId === "benefit-vs-spec",
		);
		expect(techBvsHits[0]?.signalKind).toBe("friction");
		expect(techBvsHits[1]?.signalKind).toBe("structural");
	});
});

describe("mapTextOffsetsToDocPositions", () => {
	it("mirrors TipTap getText across multiple paragraphs, empty paragraphs, and soft hardBreaks", () => {
		const rawText =
			"First maybe.\n\n\n\nSecond paragraph with sort\nof pause.\n\nThird was written.";
		const doc = createDocFromPlainText(rawText);
		const plainText = extractExactTipTapText(doc);
		expect(plainText).toBe(rawText);

		const targets = ["maybe", "sort\nof", "was written"];
		const ranges = targets.map((needle) => {
			const start = plainText.indexOf(needle);
			return { start, end: start + needle.length, needle };
		});

		const mapped = mapTextOffsetsToDocPositions(doc, ranges);
		expect(mapped).toHaveLength(3);

		for (const entry of mapped) {
			expect(entry.from).toBeGreaterThanOrEqual(0);
			expect(entry.from).toBeLessThan(entry.to);
			expect(entry.to).toBeLessThanOrEqual(doc.content.size);
			const sliceText = doc.textBetween(entry.from, entry.to, "\n\n", "\n");
			expect(sliceText).toBe(entry.source.needle);
		}
	});

	it("maps spans cleanly across inline formatted text nodes (e.g., bold marks splitting a phrase)", () => {
		const doc = ProseMirrorNode.fromJSON(schema, {
			type: "doc",
			content: [
				{
					type: "paragraph",
					content: [
						{ type: "text", text: "I " },
						{ type: "text", text: "think", marks: [{ type: "bold" }] },
						{ type: "text", text: " this works." },
					],
				},
			],
		});
		const plainText = extractExactTipTapText(doc);
		expect(plainText).toBe("I think this works.");

		const mapped = mapTextOffsetsToDocPositions(doc, [{ start: 0, end: 7 }]);
		expect(mapped).toHaveLength(1);
		const first = mapped[0];
		expect(first).toBeDefined();
		if (first === undefined) {
			throw new Error("Expected mapped range");
		}
		expect(first.from).toBe(1);
		expect(first.to).toBe(8);
		expect(doc.textBetween(first.from, first.to)).toBe("I think");
	});

	it("guards against invalid, inverted, empty, or out-of-bounds ranges", () => {
		const doc = createDocFromPlainText("Hello world.");
		const mapped = mapTextOffsetsToDocPositions(doc, [
			{ start: -5, end: 3 },
			{ start: 5, end: 5 },
			{ start: 8, end: 4 },
			{ start: 500, end: 520 },
			{ start: Number.NaN, end: 4 },
			{ start: 0, end: 5 },
		]);

		expect(mapped).toHaveLength(1);
		expect(mapped[0]).toMatchObject({ from: 1, to: 6 });
	});
});

describe("flattenOverlappingDocRanges & resolveSegmentVisualVariant", () => {
	it("flattens overlapping ranges ('I think' and '100% free') into disjoint segments carrying all hits", () => {
		const text = "I think you get 100% free access.";
		const doc = createDocFromPlainText(text);
		const segments = buildEditorHighlightSegments(doc, text, "en");

		// Segments must be strictly disjoint and ordered
		for (let i = 1; i < segments.length; i += 1) {
			const prev = segments[i - 1];
			const curr = segments[i];
			if (prev === undefined || curr === undefined) {
				throw new Error("Expected defined adjacent segments");
			}
			expect(prev.to).toBeLessThanOrEqual(curr.from);
		}

		// "I" overlaps Authority + Ego Ratio (+ Opening Hook)
		const iSegment = segments.find(
			(seg) => doc.textBetween(seg.from, seg.to) === "I",
		);
		expect(iSegment).toBeDefined();
		expect(iSegment?.metricIds).toEqual(
			expect.arrayContaining(["authority", "ego-ratio", "opening-hook"]),
		);
		expect(iSegment?.hits).toHaveLength(3);
		expect(iSegment?.hits[0]?.signalKind).toBe("friction");

		// "100%" overlaps Spam + Sensory & Concrete (+ Opening Hook)
		const pctSegment = segments.find(
			(seg) => doc.textBetween(seg.from, seg.to) === "100%",
		);
		expect(pctSegment).toBeDefined();
		expect(pctSegment?.metricIds).toEqual(
			expect.arrayContaining(["spam", "sensory-concrete", "opening-hook"]),
		);
		expect(pctSegment?.hits).toHaveLength(3);
	});

	it("hides all highlights by default and spotlights only matching spans when a metric card is active", () => {
		const ranges: MappedDocHighlightRange[] = [
			{
				from: 1,
				to: 2,
				metricId: "ego-ratio",
				reasonKey: "ego-sender-singular-pronoun-opening",
				signalKind: "structural",
				confidence: "high",
				matchedText: "I",
			},
			{
				from: 1,
				to: 8,
				metricId: "authority",
				reasonKey: "authority-tentative-framing",
				signalKind: "friction",
				confidence: "high",
				matchedText: "I think",
			},
			{
				from: 10,
				to: 13,
				metricId: "ego-ratio",
				reasonKey: "ego-reader-pronoun-opening",
				signalKind: "structural",
				confidence: "high",
				matchedText: "you",
			},
			{
				from: 20,
				to: 35,
				metricId: "authority",
				reasonKey: "authority-tr-possibility",
				signalKind: "friction",
				confidence: "low",
				matchedText: "hızlandırabilir",
			},
		];

		const segments = flattenOverlappingDocRanges(ranges);
		const overlapSeg = segments.find((s) => s.from === 1 && s.to === 2);
		const tailSeg = segments.find((s) => s.from === 2 && s.to === 8);
		const readerSeg = segments.find((s) => s.from === 10 && s.to === 13);
		const lowConfSeg = segments.find((s) => s.from === 20 && s.to === 35);
		if (!overlapSeg || !tailSeg || !readerSeg || !lowConfSeg) {
			throw new Error("Expected all flattened segments to be present");
		}

		// Default view (`spotlightMetric === null`): no spans highlighted at all
		expect(resolveSegmentVisualVariant(overlapSeg, null)).toBeNull();
		expect(resolveSegmentVisualVariant(tailSeg, null)).toBeNull();
		expect(resolveSegmentVisualVariant(readerSeg, null)).toBeNull();
		expect(resolveSegmentVisualVariant(lowConfSeg, null)).toBeNull();

		// Spotlighting Ego Ratio: reveals only Ego Ratio structural spans and hides unrelated friction
		expect(resolveSegmentVisualVariant(overlapSeg, "ego-ratio")).toEqual({
			variant: "structural",
			isSpotlighted: true,
		});
		expect(resolveSegmentVisualVariant(readerSeg, "ego-ratio")).toEqual({
			variant: "structural",
			isSpotlighted: true,
		});
		expect(resolveSegmentVisualVariant(tailSeg, "ego-ratio")).toBeNull();
		expect(resolveSegmentVisualVariant(lowConfSeg, "ego-ratio")).toBeNull();

		// Spotlighting Authority: highlights both high and low confidence Authority hits, hides bare Ego
		expect(resolveSegmentVisualVariant(overlapSeg, "authority")).toEqual({
			variant: "friction-high",
			isSpotlighted: true,
		});
		expect(resolveSegmentVisualVariant(lowConfSeg, "authority")).toEqual({
			variant: "friction-low",
			isSpotlighted: true,
		});
		expect(resolveSegmentVisualVariant(readerSeg, "authority")).toBeNull();
	});
});
