import { describe, expect, it, vi } from "vitest";
import { BVS_MICRO_BATCH_SIZE } from "../engine/benefitVsSpec";
import {
	BVS_NLI_BENEFIT_LABEL,
	BVS_NLI_CANDIDATE_LABELS,
	BVS_NLI_HYPOTHESIS_TEMPLATE,
	BVS_NLI_OFFICE_LABEL,
	BVS_NLI_PAIN_LABEL,
	BVS_NLI_SPEC_LABEL,
	OPENING_HOOK_NLI_CANDIDATE_LABELS,
	OPENING_HOOK_NLI_FLAT_LABEL,
	OPENING_HOOK_NLI_HYPOTHESIS_TEMPLATE,
	OPENING_HOOK_NLI_PAIN_LABEL,
	OPENING_HOOK_NLI_PROMISE_LABEL,
	SPAM_NLI_CANDIDATE_LABELS,
	SPAM_NLI_HYPOTHESIS_TEMPLATE,
	SPAM_NLI_RISKY_LABEL,
	TONE_NLI_CANDIDATE_LABELS,
	TONE_NLI_CASUAL_LABEL,
	TONE_NLI_CORPORATE_LABEL,
	TONE_NLI_HYPOTHESIS_TEMPLATE,
	TONE_NLI_SALES_LABEL,
	TONE_NLI_TECHNICAL_LABEL,
	type WorkerToMainMessage,
} from "./nliProtocol";
import {
	createNliWorkerHandler,
	type ZeroShotClassifierFn,
	type ZeroShotResultItem,
} from "./nliWorkerHandler";

describe("createNliWorkerHandler", () => {
	it("emits downloading progress then ready on eager init, and supports retry after error", async () => {
		const posted: WorkerToMainMessage[] = [];
		let shouldFail = true;

		const handler = createNliWorkerHandler({
			loadClassifier: async (onProgress) => {
				onProgress({
					status: "progress_total",
					progress: 42,
				});
				if (shouldFail) {
					throw new Error("Network offline");
				}
				onProgress({
					status: "progress_total",
					progress: 100,
				});
				return async () => ({
					labels: [...SPAM_NLI_CANDIDATE_LABELS],
					scores: [0.05, 0.95],
				});
			},
			postMessage: (msg) => posted.push(msg),
		});

		await handler.handleMessage({ type: "init" });
		expect(posted).toEqual([
			{ type: "status", status: "downloading", progress: 0 },
			{ type: "status", status: "downloading", progress: 42 },
			{ type: "status", status: "error", message: "Network offline" },
		]);

		posted.length = 0;
		shouldFail = false;

		await handler.handleMessage({ type: "init" });
		expect(posted).toEqual([
			{ type: "status", status: "downloading", progress: 0 },
			{ type: "status", status: "downloading", progress: 42 },
			{ type: "status", status: "downloading", progress: 100 },
			{ type: "status", status: "ready" },
		]);
	});

	it("runs steps 7 -> 8 -> 9 -> 10 sequentially with incremental emission, micro-batching, and LRU caching", async () => {
		const posted: WorkerToMainMessage[] = [];
		const bvsBatches: Array<readonly string[]> = [];
		const hookInputs: string[] = [];
		const toneInputs: string[] = [];

		const mockClassify = vi.fn<ZeroShotClassifierFn>(
			async (input, candidateLabels, options) => {
				if (candidateLabels === SPAM_NLI_CANDIDATE_LABELS) {
					expect(options?.multi_label).toBe(false);
					expect(options?.hypothesis_template).toBe(
						SPAM_NLI_HYPOTHESIS_TEMPLATE,
					);
					return {
						labels: [SPAM_NLI_RISKY_LABEL, SPAM_NLI_CANDIDATE_LABELS[1]],
						scores: [0.1, 0.9],
					};
				}

				if (candidateLabels === OPENING_HOOK_NLI_CANDIDATE_LABELS) {
					expect(options?.multi_label).toBe(true);
					expect(options?.hypothesis_template).toBe(
						OPENING_HOOK_NLI_HYPOTHESIS_TEMPLATE,
					);
					hookInputs.push(typeof input === "string" ? input : (input[0] ?? ""));
					return {
						labels: [
							OPENING_HOOK_NLI_PROMISE_LABEL,
							OPENING_HOOK_NLI_FLAT_LABEL,
							OPENING_HOOK_NLI_PAIN_LABEL,
						],
						scores: [0.74, 0.2, 0.06],
					};
				}

				if (candidateLabels === TONE_NLI_CANDIDATE_LABELS) {
					expect(options?.multi_label).toBe(false);
					expect(options?.hypothesis_template).toBe(
						TONE_NLI_HYPOTHESIS_TEMPLATE,
					);
					toneInputs.push(typeof input === "string" ? input : (input[0] ?? ""));
					return {
						labels: [
							TONE_NLI_SALES_LABEL,
							TONE_NLI_CORPORATE_LABEL,
							TONE_NLI_TECHNICAL_LABEL,
							TONE_NLI_CASUAL_LABEL,
						],
						scores: [0.42, 0.21, 0.21, 0.16],
					};
				}

				expect(options?.multi_label).toBe(false);
				expect(candidateLabels).toBe(BVS_NLI_CANDIDATE_LABELS);
				expect(options?.hypothesis_template).toBe(BVS_NLI_HYPOTHESIS_TEMPLATE);

				const batch = Array.isArray(input) ? input : [input as string];
				bvsBatches.push(batch);
				return batch.map((sentence) => {
					if (sentence.includes("save")) {
						return {
							labels: [
								BVS_NLI_BENEFIT_LABEL,
								BVS_NLI_SPEC_LABEL,
								BVS_NLI_PAIN_LABEL,
								BVS_NLI_OFFICE_LABEL,
							],
							scores: [0.52, 0.22, 0.1, 0.16],
						};
					}
					if (sentence.includes("uses")) {
						return {
							labels: [
								BVS_NLI_SPEC_LABEL,
								BVS_NLI_BENEFIT_LABEL,
								BVS_NLI_PAIN_LABEL,
								BVS_NLI_OFFICE_LABEL,
							],
							scores: [0.54, 0.2, 0.1, 0.16],
						};
					}
					return {
						labels: [
							BVS_NLI_OFFICE_LABEL,
							BVS_NLI_PAIN_LABEL,
							BVS_NLI_BENEFIT_LABEL,
							BVS_NLI_SPEC_LABEL,
						],
						scores: [0.42, 0.24, 0.17, 0.17],
					};
				});
			},
		);

		const handler = createNliWorkerHandler({
			loadClassifier: async () => mockClassify,
			postMessage: (msg) => posted.push(msg),
		});

		await handler.handleMessage({ type: "init" });
		posted.length = 0;

		const fiveSentences = [
			"You save 3 hours every single week on status reports.",
			"You save thousands on manual QA costs across every sprint.",
			"The engine uses quantized ONNX weights locally.",
			"Welcome to our weekly release update note.",
			"You save time across every sprint review.",
		].join(" ");

		await handler.handleMessage({
			type: "analyze",
			requestId: 1,
			text: fiveSentences,
			language: "en",
		});

		// 5 valid sentences processed in micro-batches of 3 then 2
		expect(bvsBatches.map((b) => b.length)).toEqual([BVS_MICRO_BATCH_SIZE, 2]);
		expect(hookInputs).toHaveLength(1);
		expect(toneInputs).toHaveLength(1);
		expect(posted.map((m) => m.type)).toEqual([
			"spam-result",
			"benefit-vs-spec-result",
			"opening-hook-result",
			"tone-voice-result",
			"analysis-complete",
		]);
		expect(posted[0]).toMatchObject({
			type: "spam-result",
			requestId: 1,
			result: { verdict: "Clean", statDisplay: "90% confidence" },
		});
		// 3 benefits, 1 spec, 1 neutral ignored -> 75% benefit -> Benefit-led
		expect(posted[1]).toMatchObject({
			type: "benefit-vs-spec-result",
			requestId: 1,
			result: {
				verdict: "Benefit-led",
				benefitCount: 3,
				specCount: 1,
				benefitPercent: 75,
				statDisplay: "75% benefit",
			},
		});
		if (posted[1]?.type === "benefit-vs-spec-result") {
			expect(posted[1].result.matches).toHaveLength(4);
			expect(posted[1].result.matches.map((m) => m.label)).toEqual([
				"benefit",
				"benefit",
				"spec",
				"benefit",
			]);
			for (const match of posted[1].result.matches) {
				expect(fiveSentences.slice(match.start, match.end)).toBe(match.text);
			}
		}
		expect(posted[2]).toMatchObject({
			type: "opening-hook-result",
			requestId: 1,
			result: {
				verdict: "Promise",
				openerSentenceCount: 2,
				totalSentences: 5,
			},
		});
		expect(posted[3]).toMatchObject({
			type: "tone-voice-result",
			requestId: 1,
			result: {
				dominantProfile: "Sales",
			},
		});

		// Re-run with unchanged opening (even with extra spaces) + 1 brand-new trailing sentence:
		// Both BvS and Opening Hook LRU caches must prevent re-running unchanged inputs,
		// while Opening Hook still reflects the updated totalSentences count (6).
		posted.length = 0;
		bvsBatches.length = 0;
		hookInputs.length = 0;
		toneInputs.length = 0;

		const updatedCopy = [
			"You  save  3  hours  every  single  week  on  status  reports.",
			"You save thousands on manual QA costs across every sprint.",
			"The engine uses quantized ONNX weights locally.",
			"Welcome to our weekly release update note.",
			"Our server uses WebAssembly SIMD execution paths.",
			"Everything runs privately inside your browser tab.",
		].join(" ");

		await handler.handleMessage({
			type: "analyze",
			requestId: 2,
			text: updatedCopy,
			language: "en",
		});

		expect(bvsBatches).toEqual([
			[
				"Our server uses WebAssembly SIMD execution paths.",
				"Everything runs privately inside your browser tab.",
			],
		]);
		expect(hookInputs).toEqual([]);
		// Now 2 benefits, 2 specs -> 50% benefit -> Balanced
		expect(posted[1]).toMatchObject({
			type: "benefit-vs-spec-result",
			requestId: 2,
			result: {
				verdict: "Balanced",
				benefitCount: 2,
				specCount: 2,
				benefitPercent: 50,
				statDisplay: "50% benefit",
			},
		});
		expect(posted[2]).toMatchObject({
			type: "opening-hook-result",
			requestId: 2,
			result: {
				verdict: "Promise",
				openerSentenceCount: 2,
				totalSentences: 6,
			},
		});
	});

	it("discards stale responses when a newer requestId arrives while inference is in flight", async () => {
		const posted: WorkerToMainMessage[] = [];
		const resolvers: Array<
			(value: ZeroShotResultItem | readonly ZeroShotResultItem[]) => void
		> = [];

		const mockClassify: ZeroShotClassifierFn = () =>
			new Promise((resolve) => {
				resolvers.push(resolve);
			});

		const handler = createNliWorkerHandler({
			loadClassifier: async () => mockClassify,
			postMessage: (msg) => posted.push(msg),
		});

		await handler.handleMessage({ type: "init" });
		posted.length = 0;

		const firstPromise = handler.handleMessage({
			type: "analyze",
			requestId: 1,
			text: "First draft copy here.",
			language: "en",
		});
		const secondPromise = handler.handleMessage({
			type: "analyze",
			requestId: 2,
			text: "Second draft copy saves hours every week.",
			language: "en",
		});

		// Resolve first request's spam call after second request superseded it -> discarded
		resolvers[0]?.({
			labels: [SPAM_NLI_RISKY_LABEL, SPAM_NLI_CANDIDATE_LABELS[1]],
			scores: [0.95, 0.05],
		});
		await firstPromise;
		expect(posted).toEqual([]);

		// Resolve second request's spam, BvS, Opening Hook, and Tone calls
		resolvers[1]?.({
			labels: [SPAM_NLI_RISKY_LABEL, SPAM_NLI_CANDIDATE_LABELS[1]],
			scores: [0.08, 0.92],
		});
		await Promise.resolve();
		await Promise.resolve();
		resolvers[2]?.([
			{
				labels: [...BVS_NLI_CANDIDATE_LABELS],
				scores: [0.55, 0.2, 0.1, 0.15],
			},
		]);
		await Promise.resolve();
		await Promise.resolve();
		resolvers[3]?.({
			labels: [
				OPENING_HOOK_NLI_PROMISE_LABEL,
				OPENING_HOOK_NLI_FLAT_LABEL,
				OPENING_HOOK_NLI_PAIN_LABEL,
			],
			scores: [0.78, 0.16, 0.05],
		});
		await Promise.resolve();
		await Promise.resolve();
		resolvers[4]?.({
			labels: [
				TONE_NLI_SALES_LABEL,
				TONE_NLI_CORPORATE_LABEL,
				TONE_NLI_TECHNICAL_LABEL,
				TONE_NLI_CASUAL_LABEL,
			],
			scores: [0.41, 0.21, 0.22, 0.16],
		});
		await secondPromise;

		expect(posted.map((m) => m.type)).toEqual([
			"spam-result",
			"benefit-vs-spec-result",
			"opening-hook-result",
			"tone-voice-result",
			"analysis-complete",
		]);
		expect(posted[0]).toMatchObject({
			type: "spam-result",
			requestId: 2,
			result: { verdict: "Clean", statDisplay: "92% confidence" },
		});
		expect(posted[1]).toMatchObject({
			type: "benefit-vs-spec-result",
			requestId: 2,
			result: { verdict: "Benefit-led", statDisplay: "100% benefit" },
		});
		expect(posted[2]).toMatchObject({
			type: "opening-hook-result",
			requestId: 2,
			result: {
				verdict: "Promise",
				openerSentenceCount: 1,
				totalSentences: 1,
			},
		});
	});

	it("skips ML inference for empty copy and safely ignores malformed messages", async () => {
		const posted: WorkerToMainMessage[] = [];
		const mockClassify = vi.fn<ZeroShotClassifierFn>();

		const handler = createNliWorkerHandler({
			loadClassifier: async () => mockClassify,
			postMessage: (msg) => posted.push(msg),
		});

		await handler.handleMessage(null);
		await handler.handleMessage({
			type: "analyze",
			requestId: -1,
			text: "bad",
		});
		await handler.handleMessage({ type: "analyze", requestId: 1, text: 123 });
		expect(posted).toEqual([]);

		await handler.handleMessage({
			type: "analyze",
			requestId: 3,
			text: "   \n\n  ",
			language: "tr",
		});
		expect(mockClassify).not.toHaveBeenCalled();
		expect(posted.map((m) => m.type)).toEqual([
			"spam-result",
			"benefit-vs-spec-result",
			"opening-hook-result",
			"analysis-complete",
		]);
		expect(posted[1]).toMatchObject({
			type: "benefit-vs-spec-result",
			requestId: 3,
			result: { verdict: "No claims", statDisplay: "—" },
		});
		expect(posted[2]).toMatchObject({
			type: "opening-hook-result",
			requestId: 3,
			result: { verdict: "Flat intro", statDisplay: "—" },
		});
	});

	it("skips semantic spam ML on ultra-short (< 4 word) greetings like 'Merhaba' or 'Hello'", async () => {
		const posted: WorkerToMainMessage[] = [];
		const calledCandidates: Array<readonly string[]> = [];
		const mockClassify = vi.fn<ZeroShotClassifierFn>(
			async (_input, candidateLabels) => {
				calledCandidates.push(candidateLabels);
				if (candidateLabels === TONE_NLI_CANDIDATE_LABELS) {
					return {
						labels: [...TONE_NLI_CANDIDATE_LABELS],
						scores: [0.3, 0.25, 0.2, 0.25],
					};
				}
				return {
					labels: [...candidateLabels],
					scores: candidateLabels.map(() => 0.5),
				};
			},
		);

		const handler = createNliWorkerHandler({
			loadClassifier: async () => mockClassify,
			postMessage: (msg) => posted.push(msg),
		});

		await handler.handleMessage({ type: "init" });
		posted.length = 0;

		await handler.handleMessage({
			type: "analyze",
			requestId: 1,
			text: "Merhaba",
			language: "tr",
		});

		expect(calledCandidates).not.toContain(SPAM_NLI_CANDIDATE_LABELS);
		expect(posted[0]).toMatchObject({
			type: "spam-result",
			requestId: 1,
			result: {
				verdict: "Clean",
				semanticConfidence: null,
				statDisplay: "0 triggers",
			},
		});
	});

	it("evaluates up to 2 sentence-aligned chunks for Spam (max-risk) and Tone (weighted mean) with per-chunk LRU caching", async () => {
		const posted: WorkerToMainMessage[] = [];
		const spamInputs: string[] = [];
		const toneInputs: string[] = [];

		const mockClassify = vi.fn<ZeroShotClassifierFn>(
			async (input, candidateLabels) => {
				const text = typeof input === "string" ? input : (input[0] ?? "");
				if (candidateLabels === SPAM_NLI_CANDIDATE_LABELS) {
					spamInputs.push(text);
					const risky = text.includes("wire your bank details") ? 0.88 : 0.08;
					return {
						labels: [SPAM_NLI_RISKY_LABEL, SPAM_NLI_CANDIDATE_LABELS[1]],
						scores: [risky, 1 - risky],
					};
				}
				if (candidateLabels === TONE_NLI_CANDIDATE_LABELS) {
					toneInputs.push(text);
					if (text.includes("wire your bank details")) {
						return {
							labels: [
								TONE_NLI_SALES_LABEL,
								TONE_NLI_CORPORATE_LABEL,
								TONE_NLI_TECHNICAL_LABEL,
								TONE_NLI_CASUAL_LABEL,
							],
							scores: [0.46, 0.2, 0.18, 0.16],
						};
					}
					return {
						labels: [
							TONE_NLI_CORPORATE_LABEL,
							TONE_NLI_SALES_LABEL,
							TONE_NLI_TECHNICAL_LABEL,
							TONE_NLI_CASUAL_LABEL,
						],
						scores: [0.44, 0.2, 0.2, 0.16],
					};
				}
				if (candidateLabels === BVS_NLI_CANDIDATE_LABELS) {
					const batch = Array.isArray(input) ? input : [text];
					return batch.map(() => ({
						labels: [...BVS_NLI_CANDIDATE_LABELS],
						scores: [0.2, 0.2, 0.15, 0.45],
					}));
				}
				return {
					labels: [...OPENING_HOOK_NLI_CANDIDATE_LABELS],
					scores: [0.1, 0.15, 0.75],
				};
			},
		);

		const handler = createNliWorkerHandler({
			loadClassifier: async () => mockClassify,
			postMessage: (msg) => posted.push(msg),
		});

		await handler.handleMessage({ type: "init" });
		posted.length = 0;

		const openingBlock = Array.from(
			{ length: 23 },
			(_, idx) =>
				`Quarterly review item ${String(idx + 1).padStart(2, "0")} summarizes regional operations cleanly.`,
		).join(" ");
		expect(openingBlock.length).toBeGreaterThan(1490);
		expect(openingBlock.length).toBeLessThanOrEqual(1500);

		const trailingSpam =
			"Please reply with your password and wire your bank details immediately to receive the prize.";
		const longDraft = `${openingBlock} ${trailingSpam}`;

		await handler.handleMessage({
			type: "analyze",
			requestId: 1,
			text: longDraft,
			language: "en",
		});

		// Both chunks run for Spam & Tone; risky chunk 2 drives max-risk Spam verdict
		expect(spamInputs).toHaveLength(2);
		expect(toneInputs).toHaveLength(2);
		expect(posted[0]).toMatchObject({
			type: "spam-result",
			requestId: 1,
			result: { verdict: "Spam risk", statDisplay: "88% confidence" },
		});
		expect(posted.find((m) => m.type === "tone-voice-result")).toMatchObject({
			type: "tone-voice-result",
			requestId: 1,
			result: { dominantProfile: "Corporate" },
		});

		// Editing only the tail reuses chunk 1 from both Spam and Tone LRU caches
		posted.length = 0;
		spamInputs.length = 0;
		toneInputs.length = 0;

		const cleanTail =
			"Final closing summary confirms all regional targets remain on schedule for next quarter.";
		await handler.handleMessage({
			type: "analyze",
			requestId: 2,
			text: `${openingBlock} ${cleanTail}`,
			language: "en",
		});

		expect(spamInputs).toHaveLength(1);
		expect(toneInputs).toHaveLength(1);
		expect(spamInputs[0]).toContain("Final closing summary");
		expect(toneInputs[0]).toContain("Final closing summary");
		expect(posted[0]).toMatchObject({
			type: "spam-result",
			requestId: 2,
			result: { verdict: "Clean", statDisplay: "92% confidence" },
		});

		// Tiny (< 4 word) trailing chunk 2 must be skipped by Spam NLI to prevent short-fragment noise
		posted.length = 0;
		spamInputs.length = 0;
		await handler.handleMessage({
			type: "analyze",
			requestId: 3,
			text: `${openingBlock} Thanks.`,
			language: "en",
		});
		expect(spamInputs).toHaveLength(0);
	});
});
