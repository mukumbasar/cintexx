// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import { EDITOR_CONTENT_STORAGE_KEY } from "../../services/editorStorage";
import {
	MAX_IMPORT_FILE_SIZE_BYTES,
	plainTextToTipTapDoc,
} from "../../services/fileImport";
import { setNliWorkerClient } from "../../services/nliWorkerClient";
import { resetWorkerSubscription, useAppStore } from "../../store/useAppStore";
import { CopyEditorPanel } from "./CopyEditorPanel";

function resetStore() {
	resetWorkerSubscription();
	setNliWorkerClient({
		init: () => {},
		analyze: () => 1,
		cancelPending: () => {},
		subscribe: () => () => {},
		terminate: () => {},
	});
	localStorage.clear();
	useAppStore.setState({
		copyText: "",
		copyDoc: null,
		targetTone: "Casual",
		theme: "light",
		uiLanguage: "en",
		workerStatus: "ready",
		workerProgress: 100,
		workerProgressFile: null,
		workerError: null,
		spamResult: null,
		spamAnalyzedText: null,
		isAnalyzingSpam: false,
		benefitVsSpecResult: null,
		benefitVsSpecAnalyzedText: null,
		isAnalyzingBenefitVsSpec: false,
		openingHookResult: null,
		openingHookAnalyzedText: null,
		isAnalyzingOpeningHook: false,
		toneVoiceResult: null,
		toneVoiceAnalyzedText: null,
		isAnalyzingToneVoice: false,
		hoveredHighlightMetric: null,
		pinnedHighlightMetric: null,
	});
	localStorage.clear();
}

describe("CopyEditorPanel", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		cleanup();
		resetWorkerSubscription();
		setNliWorkerClient(null);
	});

	it("renders Reading Time and Language slots and updates language detection live", () => {
		render(<CopyEditorPanel />);

		expect(screen.getByTestId("reading-time-slot")).toHaveTextContent(
			"Reading Time",
		);
		expect(screen.getByTestId("reading-time-value")).toHaveTextContent("0 min");
		expect(screen.getByTestId("language-detection-slot")).toHaveTextContent(
			"Language",
		);
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"—",
		);
		expect(screen.getByTestId("copy-editor-scroll-container")).toHaveClass(
			"overflow-y-auto",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Ship reliable updates faster every single week.");
		});
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"English",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Ekibiniz için hızlı ve güvenilir güncellemeler sunun.");
		});
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"Turkish",
		);

		act(() => {
			useAppStore.getState().setCopyText("   ");
		});
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"—",
		);

		expect(
			screen.queryByRole("combobox", { name: "Target Tone Profile" }),
		).not.toBeInTheDocument();
	});

	it("imports dropped .txt files strictly as plain text and syncs debounced paragraphs to store", async () => {
		render(<CopyEditorPanel />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const file = new File(
			["First paragraph\n\n<b>Not HTML</b> & Turkish: ığüşöç"],
			"copy.txt",
			{ type: "text/plain" },
		);

		await act(async () => {
			fireEvent.drop(editorTextbox, {
				dataTransfer: {
					files: [file],
					types: ["Files"],
				},
			});
		});

		await waitFor(
			() => {
				expect(useAppStore.getState().copyText).toBe(
					"First paragraph\n\n<b>Not HTML</b> & Turkish: ığüşöç",
				);
			},
			{ timeout: 1000 },
		);

		expect(screen.getByTestId("reading-time-value")).toHaveTextContent(
			"< 1 min",
		);
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"Turkish",
		);

		// Raw HTML tags must remain literal text, never parsed into DOM elements
		expect(editorTextbox.querySelector("b")).toBeNull();
		expect(editorTextbox).toHaveTextContent("<b>Not HTML</b>");

		// Persisted locally as ProseMirror JSON + plain text under app-scoped key (not raw HTML)
		const storedRaw = localStorage.getItem(EDITOR_CONTENT_STORAGE_KEY);
		expect(storedRaw).not.toBeNull();
		const parsed = JSON.parse(storedRaw ?? "{}") as {
			state?: { copyDoc?: { type?: string }; copyText?: string };
		};
		expect(parsed.state?.copyDoc?.type).toBe("doc");
		expect(parsed.state?.copyText).toBe(
			"First paragraph\n\n<b>Not HTML</b> & Turkish: ığüşöç",
		);
	});

	it("restores persisted ProseMirror JSON after refresh and immediately runs diagnostics", async () => {
		const restoredCopy =
			"You save $50 in 14 days because maybe the report was written yesterday.";
		const persistedPayload = JSON.stringify({
			state: {
				copyDoc: plainTextToTipTapDoc(restoredCopy),
				copyText: restoredCopy,
			},
			version: 0,
		});
		localStorage.setItem(EDITOR_CONTENT_STORAGE_KEY, persistedPayload);

		await act(async () => {
			await useAppStore.persist.rehydrate();
		});

		render(<App />);

		// Editor displays restored content immediately
		expect(
			screen.getByRole("textbox", { name: "Copy editor" }),
		).toHaveTextContent(restoredCopy);

		// Reading time, language, and all deterministic copy metrics run immediately on restored content
		expect(screen.getByTestId("reading-time-value")).toHaveTextContent(
			"< 1 min",
		);
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"English",
		);
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"You-led",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"1 weakener",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"1 passive",
		);
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("2 anchors · 0 buzzwords");
	});

	it("fails silently if localStorage throws a quota error when persisting editor updates", async () => {
		render(<CopyEditorPanel />);

		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new DOMException("QuotaExceededError");
		});

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const file = new File(["You save 20% every week."], "copy.txt", {
			type: "text/plain",
		});

		await act(async () => {
			fireEvent.drop(editorTextbox, {
				dataTransfer: {
					files: [file],
					types: ["Files"],
				},
			});
		});

		await waitFor(
			() => {
				expect(useAppStore.getState().copyText).toBe(
					"You save 20% every week.",
				);
			},
			{ timeout: 1000 },
		);

		expect(screen.getByTestId("reading-time-value")).toHaveTextContent(
			"< 1 min",
		);
	});

	it("rejects unsupported file types and files larger than 500 KB on drop", async () => {
		render(<CopyEditorPanel />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });

		const htmlFile = new File(["<p>unsafe</p>"], "unsafe.html", {
			type: "text/html",
		});
		fireEvent.drop(editorTextbox, {
			dataTransfer: {
				files: [htmlFile],
				types: ["Files"],
			},
		});

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Unsupported file type. Please drop a .txt or .md file.",
		);
		expect(useAppStore.getState().copyText).toBe("");

		const oversizedFile = new File(
			["a".repeat(MAX_IMPORT_FILE_SIZE_BYTES + 1)],
			"large.md",
			{ type: "text/markdown" },
		);
		fireEvent.drop(editorTextbox, {
			dataTransfer: {
				files: [oversizedFile],
				types: ["Files"],
			},
		});

		expect(screen.getByRole("alert")).toHaveTextContent("500 KB");
		expect(useAppStore.getState().copyText).toBe("");
	});

	it("rejects clipboard pastes exceeding 500 KB with a localized alert banner", () => {
		render(<CopyEditorPanel />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const oversizedText = "a".repeat(MAX_IMPORT_FILE_SIZE_BYTES + 1);

		fireEvent.paste(editorTextbox, {
			clipboardData: {
				getData: (format: string) =>
					format === "text/plain" ? oversizedText : "",
			},
		});

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Pasted text exceeds the 500 KB limit",
		);
		expect(useAppStore.getState().copyText).toBe("");

		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		expect(screen.getByRole("alert")).toHaveTextContent(
			"Yapıştırılan metin 500 KB sınırını aşıyor",
		);
	});

	it("keeps highlights off by default, renders view-only merged highlights when a metric is active, and shows a localized floating tooltip on hover and focus", async () => {
		const sampleCopy =
			"I think you get 100% free synergy while the draft was written.";
		const initialDoc = plainTextToTipTapDoc(sampleCopy);
		localStorage.setItem(
			EDITOR_CONTENT_STORAGE_KEY,
			JSON.stringify({
				state: { copyDoc: initialDoc, copyText: sampleCopy },
				version: 0,
			}),
		);
		await act(async () => {
			await useAppStore.persist.rehydrate();
		});

		render(<CopyEditorPanel />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });

		// Default view: zero highlights rendered when no metric card is hovered or pinned
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);

		// Pinning Authority renders only Authority spans ("I think" split at overlap "I")
		act(() => {
			useAppStore.getState().togglePinnedHighlightMetric("authority");
		});

		const authoritySpans = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		);
		expect(authoritySpans.length).toBeGreaterThan(0);

		// No nested highlight spans (flattened into disjoint segments) and zero native title attributes
		for (const span of authoritySpans) {
			expect(span.querySelector("[data-highlight-id]")).toBeNull();
			expect(span.hasAttribute("title")).toBe(false);
		}
		expect(authoritySpans.some((span) => span.textContent === "you")).toBe(
			false,
		);
		expect(
			authoritySpans.some((span) => span.textContent === "was written"),
		).toBe(false);

		// View-only guarantee: persisted ProseMirror JSON must remain untouched
		const storedAfterDecorations = JSON.parse(
			localStorage.getItem(EDITOR_CONTENT_STORAGE_KEY) ?? "{}",
		) as { state?: { copyDoc?: unknown; copyText?: string } };
		expect(storedAfterDecorations.state?.copyDoc).toEqual(initialDoc);
		expect(storedAfterDecorations.state?.copyText).toBe(sampleCopy);

		// Hovering overlapping segment "I" (Authority + Ego Ratio) while Authority is pinned shows ONLY Authority
		const overlapSpan = authoritySpans.find((span) => span.textContent === "I");
		if (overlapSpan === undefined) {
			throw new Error("Expected overlapping highlight span for 'I'");
		}

		fireEvent.mouseOver(overlapSpan);
		const tooltip = screen.getByTestId("editor-highlight-tooltip");
		expect(tooltip).toHaveTextContent("Authority");
		expect(tooltip).toHaveTextContent("Tentative phrasing weakens conviction");
		expect(tooltip).not.toHaveTextContent("Ego Ratio");
		expect(tooltip).not.toHaveTextContent("Opening Hook");

		// Toggling UI language EN -> TR translates the open tooltip immediately without re-running analysis
		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Otorite",
		);
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Çekingen ifade ikna gücünü azaltıyor",
		);
		expect(
			screen.getByTestId("editor-highlight-tooltip"),
		).not.toHaveTextContent("Ego Oranı");

		fireEvent.mouseOut(overlapSpan);
		expect(
			screen.queryByTestId("editor-highlight-tooltip"),
		).not.toBeInTheDocument();

		// Switching pin to Spam highlights "100% free"; keyboard focus/blur on "100%" shows ONLY Spam
		act(() => {
			useAppStore.getState().togglePinnedHighlightMetric("spam");
		});
		const spamSpans = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		);
		const pctSpan = spamSpans.find((span) => span.textContent === "100%");
		if (pctSpan === undefined) {
			throw new Error("Expected overlapping highlight span for '100%'");
		}
		fireEvent.focus(pctSpan);
		const focusTooltip = screen.getByTestId("editor-highlight-tooltip");
		expect(focusTooltip).toHaveTextContent("Spam");
		expect(focusTooltip).not.toHaveTextContent("Somutluk");

		fireEvent.blur(pctSpan);
		expect(
			screen.queryByTestId("editor-highlight-tooltip"),
		).not.toBeInTheDocument();
	});

	it("renders Turkish low-confidence -(y)Abil authority matches with dashed low-confidence styling when Authority is active", async () => {
		const trCopy = "Bu araç işinizi hızlandırabilir ve belki yardımcı olur.";
		localStorage.setItem(
			EDITOR_CONTENT_STORAGE_KEY,
			JSON.stringify({
				state: { copyDoc: plainTextToTipTapDoc(trCopy), copyText: trCopy },
				version: 0,
			}),
		);
		await act(async () => {
			await useAppStore.persist.rehydrate();
		});

		render(<CopyEditorPanel />);
		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });

		// No highlights on load until Authority is hovered or pinned
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);

		act(() => {
			useAppStore.getState().togglePinnedHighlightMetric("authority");
		});

		const lowConfSpan = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).find((span) => span.textContent === "hızlandırabilir");
		if (lowConfSpan === undefined) {
			throw new Error("Expected low-confidence highlight span");
		}
		expect(lowConfSpan).toHaveAttribute(
			"data-highlight-variant",
			"friction-low",
		);

		const highConfSpan = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).find((span) => span.textContent === "belki");
		expect(highConfSpan).toBeDefined();
		expect(highConfSpan).toHaveAttribute(
			"data-highlight-variant",
			"friction-high",
		);

		fireEvent.mouseOver(lowConfSpan);
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Possible",
		);
	});

	it("renders no highlights by default and strictly ties highlighting to hovering or pinning Steps 3–7 cards", async () => {
		const user = userEvent.setup();
		const sampleCopy =
			"You save $50 in 14 days because maybe the report was written yesterday.";
		localStorage.setItem(
			EDITOR_CONTENT_STORAGE_KEY,
			JSON.stringify({
				state: {
					copyDoc: plainTextToTipTapDoc(sampleCopy),
					copyText: sampleCopy,
				},
				version: 0,
			}),
		);
		await act(async () => {
			await useAppStore.persist.rehydrate();
		});

		render(<App />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const egoCard = screen.getByTestId("metric-card-ego-ratio");
		const egoButton = egoCard.querySelector("button");
		const passiveCard = screen.getByTestId("metric-card-passive-voice");
		const passiveButton = passiveCard.querySelector("button");
		if (egoButton === null || passiveButton === null) {
			throw new Error(
				"Expected spotlight buttons on Ego Ratio and Passive Voice cards",
			);
		}

		// Both Benefit vs. Spec (Step 8) and Opening Hook (Step 9) are spotlight buttons
		expect(
			screen.getByTestId("metric-card-benefit-vs-spec").querySelector("button"),
		).not.toBeNull();
		expect(
			screen.getByTestId("metric-card-opening-hook").querySelector("button"),
		).not.toBeNull();

		// Default view with cached copy: ZERO highlights (including passive voice / authority)
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);

		// Hovering Ego Ratio card highlights ONLY "You" (structural) and nothing else
		await user.hover(egoButton);
		const spansOnHover = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		);
		expect(spansOnHover).toHaveLength(1);
		expect(spansOnHover[0]).toHaveTextContent("You");
		expect(spansOnHover[0]).toHaveAttribute(
			"data-highlight-variant",
			"structural",
		);
		expect(spansOnHover[0]).toHaveAttribute("data-highlight-spotlight", "true");

		// Unhovering without pinning returns to zero highlights
		await user.unhover(egoButton);
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);

		// Clicking pins the spotlight even after moving the mouse away
		await user.click(egoButton);
		await user.unhover(egoButton);
		expect(egoCard).toHaveAttribute("data-spotlight-pinned", "true");
		expect(
			Array.from(
				editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
			).map((span) => span.textContent),
		).toEqual(["You"]);

		// Hovering Passive Voice while Ego Ratio is pinned previews ONLY Passive Voice
		await user.hover(passiveButton);
		const passiveHoverSpans = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		);
		expect(passiveHoverSpans).toHaveLength(1);
		expect(passiveHoverSpans[0]).toHaveTextContent("was written");
		expect(passiveHoverSpans[0]).toHaveAttribute(
			"data-highlight-variant",
			"friction-high",
		);

		// Leaving Passive Voice restores pinned Ego Ratio highlights
		await user.unhover(passiveButton);
		expect(
			Array.from(
				editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
			).map((span) => span.textContent),
		).toEqual(["You"]);

		// Clicking Ego Ratio again unpins and clears all highlights back to zero
		await user.click(egoButton);
		await user.unhover(egoButton);
		expect(egoCard).toHaveAttribute("data-spotlight-pinned", "false");
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);
	});

	it("highlights long sentences directly in the editor when Readability card is hovered or pinned", async () => {
		const user = userEvent.setup();
		const longSentence =
			"When cross-functional product teams wait until Friday evening to review twenty separate release checklists across four regional clusters, avoidable deployment regressions slip directly into customer environments.";
		const sampleCopy = `Keep releases short. ${longSentence}`;
		localStorage.setItem(
			EDITOR_CONTENT_STORAGE_KEY,
			JSON.stringify({
				state: {
					copyDoc: plainTextToTipTapDoc(sampleCopy),
					copyText: sampleCopy,
				},
				version: 0,
			}),
		);
		await act(async () => {
			await useAppStore.persist.rehydrate();
		});

		render(<App />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const readabilityCard = screen.getByTestId("metric-card-readability");
		const readabilityButton = readabilityCard.querySelector("button");
		if (readabilityButton === null) {
			throw new Error("Expected spotlight button on Readability card");
		}

		// Zero highlights by default
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);

		// Pinning Readability highlights the entire long sentence (potentially split across overlapping spans)
		await user.click(readabilityButton);
		const highlightedText = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		)
			.map((span) => span.textContent ?? "")
			.join("");
		expect(highlightedText).toBe(longSentence);

		const firstSpan = editorTextbox.querySelector<HTMLElement>(
			"[data-highlight-id]",
		);
		if (firstSpan === null) {
			throw new Error("Expected highlighted long sentence span");
		}
		fireEvent.mouseOver(firstSpan);
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Readability",
		);
		expect(
			screen.getByTestId("editor-highlight-tooltip-snippet"),
		).toHaveTextContent("27 words · 25+ threshold");
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Long sentence slows readability",
		);
		expect(
			screen.getByTestId("editor-highlight-tooltip-tip"),
		).toHaveTextContent("Tip: Split into two shorter sentences");

		// Multi-line span: hovering near the second line anchors the tooltip to line 2 via getClientRects()
		const originalGetClientRects = firstSpan.getClientRects;
		firstSpan.getClientRects = () =>
			({
				0: {
					top: 200,
					bottom: 220,
					left: 100,
					right: 400,
					width: 300,
					height: 20,
				},
				1: {
					top: 260,
					bottom: 280,
					left: 100,
					right: 260,
					width: 160,
					height: 20,
				},
				length: 2,
				item: (i: number) =>
					i === 0
						? {
								top: 200,
								bottom: 220,
								left: 100,
								right: 400,
								width: 300,
								height: 20,
							}
						: {
								top: 260,
								bottom: 280,
								left: 100,
								right: 260,
								width: 160,
								height: 20,
							},
				[Symbol.iterator]: function* () {
					yield {
						top: 200,
						bottom: 220,
						left: 100,
						right: 400,
						width: 300,
						height: 20,
					};
					yield {
						top: 260,
						bottom: 280,
						left: 100,
						right: 260,
						width: 160,
						height: 20,
					};
				},
			}) as unknown as DOMRectList;

		fireEvent.mouseMove(firstSpan, { clientX: 180, clientY: 270 });
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveStyle({
			top: "252px",
		});
		firstSpan.getClientRects = originalGetClientRects;
	});

	it("highlights the Opening Hook opener window on hover/pin using structural styling for Pain/Promise and friction styling for Flat intro", async () => {
		const user = userEvent.setup();
		const opener =
			"Every Friday afternoon, your finance team wastes four hours chasing missing receipts. One delayed approval stalls the entire monthly close across departments.";
		const trailing = "Sign up today to automate approvals.";
		const sampleCopy = `${opener} ${trailing}`;
		localStorage.setItem(
			EDITOR_CONTENT_STORAGE_KEY,
			JSON.stringify({
				state: {
					copyDoc: plainTextToTipTapDoc(sampleCopy),
					copyText: sampleCopy,
				},
				version: 0,
			}),
		);
		await act(async () => {
			await useAppStore.persist.rehydrate();
		});
		act(() => {
			useAppStore.setState({
				openingHookResult: {
					verdict: "Pain",
					confidencePercent: 78,
					openerSentenceCount: 2,
					totalSentences: 3,
					statDisplay: "78% · first 2 of 3 sentences",
				},
				openingHookAnalyzedText: sampleCopy,
			});
		});

		render(<App />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const hookCard = screen.getByTestId("metric-card-opening-hook");
		const hookButton = hookCard.querySelector("button");
		if (hookButton === null) {
			throw new Error("Expected spotlight button on Opening Hook card");
		}

		// Pinning Opening Hook highlights only the first 2 opener sentences as structural (neutral)
		await user.click(hookButton);
		const painSpans = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		);
		expect(painSpans.map((span) => span.textContent ?? "").join("")).toBe(
			opener,
		);
		expect(painSpans[0]).toHaveAttribute(
			"data-highlight-variant",
			"structural",
		);

		if (painSpans[0] === undefined) {
			throw new Error("Expected opening hook highlight span");
		}
		fireEvent.mouseOver(painSpans[0]);
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Opening Hook",
		);
		expect(screen.getByTestId("editor-highlight-tooltip")).toHaveTextContent(
			"Opening hook leads with a clear problem",
		);

		// On Casual (default), Flat intro is neutral (structural); switching to Sales makes it friction-high (orange)
		act(() => {
			useAppStore.setState({
				openingHookResult: {
					verdict: "Flat intro",
					confidencePercent: 64,
					openerSentenceCount: 2,
					totalSentences: 3,
					statDisplay: "64% · first 2 of 3 sentences",
				},
				openingHookAnalyzedText: sampleCopy,
			});
		});
		const casualFlatSpan = editorTextbox.querySelector<HTMLElement>(
			"[data-highlight-id]",
		);
		expect(casualFlatSpan).toHaveAttribute(
			"data-highlight-variant",
			"structural",
		);

		act(() => {
			useAppStore.getState().setTargetTone("Sales");
		});
		const salesFlatSpan = editorTextbox.querySelector<HTMLElement>(
			"[data-highlight-id]",
		);
		expect(salesFlatSpan).toHaveAttribute(
			"data-highlight-variant",
			"friction-high",
		);
	});

	it("spotlights Benefit vs. Spec sentences when hovered or pinned with structural for benefits and friction for specs", async () => {
		const user = userEvent.setup();
		const benefitSentence =
			"You save 6 hours every week with automated summaries.";
		const specSentence =
			"The engine runs quantized ONNX models inside Web Workers.";
		const sampleCopy = `${benefitSentence} ${specSentence}`;
		const specStart = sampleCopy.indexOf(specSentence);

		localStorage.setItem(
			EDITOR_CONTENT_STORAGE_KEY,
			JSON.stringify({
				state: {
					copyDoc: plainTextToTipTapDoc(sampleCopy),
					copyText: sampleCopy,
				},
				version: 0,
			}),
		);
		await act(async () => {
			await useAppStore.persist.rehydrate();
		});

		render(<App />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const bvsCard = screen.getByTestId("metric-card-benefit-vs-spec");
		const bvsButton = bvsCard.querySelector("button");
		if (bvsButton === null) {
			throw new Error("Expected spotlight button on Benefit vs. Spec card");
		}

		// Before ML result arrives, hovering shows no Benefit vs. Spec highlights
		await user.hover(bvsButton);
		expect(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		).toHaveLength(0);

		// Once fresh ML result arrives for the active text, Benefit renders structural and Spec renders friction
		act(() => {
			useAppStore.setState({
				benefitVsSpecResult: {
					verdict: "Balanced",
					benefitCount: 1,
					specCount: 1,
					evaluatedSentences: 2,
					benefitPercent: 50,
					statDisplay: "50% benefit",
					matches: [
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
				},
				benefitVsSpecAnalyzedText: sampleCopy,
				isAnalyzingBenefitVsSpec: false,
			});
		});

		await user.click(bvsButton);
		await user.unhover(bvsButton);
		expect(bvsCard).toHaveAttribute("data-spotlight-pinned", "true");

		const spans = Array.from(
			editorTextbox.querySelectorAll<HTMLElement>("[data-highlight-id]"),
		);
		const benefitSpans = spans.filter(
			(span) => span.getAttribute("data-highlight-variant") === "structural",
		);
		const specSpans = spans.filter(
			(span) => span.getAttribute("data-highlight-variant") === "friction-high",
		);
		expect(benefitSpans.map((span) => span.textContent).join("")).toBe(
			benefitSentence,
		);
		expect(specSpans.map((span) => span.textContent).join("")).toBe(
			specSentence,
		);
	});

	it("clears all editor content, restores cleared text via Undo, and caps Undo to at most 3 steps", async () => {
		const user = userEvent.setup();
		render(<CopyEditorPanel />);

		const editorTextbox = screen.getByRole("textbox", { name: "Copy editor" });
		const clearButton = screen.getByTestId("editor-clear-button");
		const undoButton = screen.getByTestId("editor-undo-button");

		// Initially empty: both Clear and Undo are disabled
		expect(clearButton).toBeDisabled();
		expect(undoButton).toBeDisabled();

		// Perform 4 distinct edits via plain-text drops (each closes history group)
		for (const draft of [
			"Draft one.",
			"Draft two.",
			"Draft three.",
			"Draft four.",
		]) {
			const file = new File([draft], "draft.txt", { type: "text/plain" });
			await act(async () => {
				fireEvent.drop(editorTextbox, {
					dataTransfer: { files: [file], types: ["Files"] },
				});
			});
			await waitFor(() => {
				expect(editorTextbox).toHaveTextContent(draft);
			});
		}

		// Clear All empties editor & store immediately and remains undoable
		await user.click(clearButton);
		expect(useAppStore.getState().copyText).toBe("");
		expect(clearButton).toBeDisabled();
		expect(undoButton).toBeEnabled();
		expect(screen.getByTestId("editor-undo-count")).toHaveTextContent("3");

		// Undo #1 restores "Draft four." (before Clear)
		await user.click(undoButton);
		expect(editorTextbox).toHaveTextContent("Draft four.");
		expect(useAppStore.getState().copyText).toBe("Draft four.");
		expect(screen.getByTestId("editor-undo-count")).toHaveTextContent("2");

		// Undo #2 restores "Draft three."
		await user.click(undoButton);
		expect(editorTextbox).toHaveTextContent("Draft three.");
		expect(screen.getByTestId("editor-undo-count")).toHaveTextContent("1");

		// Undo #3 restores "Draft two." and exhausts the 3-step limit
		await user.click(undoButton);
		expect(editorTextbox).toHaveTextContent("Draft two.");
		expect(undoButton).toBeDisabled();
		expect(screen.queryByTestId("editor-undo-count")).not.toBeInTheDocument();

		// Switching UI language to TR translates Undo/Clear labels
		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		expect(undoButton).toHaveTextContent("Geri Al");
		expect(clearButton).toHaveTextContent("Temizle");
	});

	it("displays '—' for detected language when input contains only punctuation, numbers, or emojis", () => {
		act(() => {
			useAppStore.getState().setCopyText("!!! 12345 ... 🚀🔥");
		});
		render(<CopyEditorPanel />);
		expect(screen.getByTestId("language-detection-value")).toHaveTextContent(
			"—",
		);
	});
});
