// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	analyzeSpamDeterministic,
	combineSpamSignals,
} from "../../engine/spam";
import { calibrateToneVoice } from "../../engine/toneAlignment";
import { useAppStore } from "../../store/useAppStore";
import { ParametersPanel } from "./ParametersPanel";

function resetStore() {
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
		pendingExternalText: null,
	});
	localStorage.clear();
}

describe("ParametersPanel (Ego Ratio)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder state for Ego Ratio when copy is empty and updates Target Tone Profile from the top bar", async () => {
		const user = userEvent.setup();
		render(<ParametersPanel />);

		const select = screen.getByRole("combobox", {
			name: "Target Tone Profile",
		});
		expect(select).toHaveValue("Casual");
		await user.selectOptions(select, "Technical");
		expect(select).toHaveValue("Technical");
		expect(useAppStore.getState().targetTone).toBe("Technical");
		expect(localStorage.getItem("analyze-text:target-tone")).toBe("Technical");

		const egoCard = screen.getByTestId("metric-card-ego-ratio");
		expect(egoCard).toHaveTextContent("Ego Ratio");
		expect(egoCard).toHaveTextContent("—");
		expect(egoCard).toHaveTextContent("Awaiting analysis");
	});

	it("updates the Ego Ratio card live for English and Turkish copy", () => {
		render(<ParametersPanel />);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("You save 3 hours a day while your team stays focused.");
		});
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"You-led",
		);
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"0:2 I/We:You",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("I built my product myself because I trust my vision.");
		});
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"I-heavy",
		);
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"5:0 I/We:You",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("We built our product because we love our roadmap.");
		});
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"We-heavy",
		);
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"4:0 I/We:You",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Siz ve ekibiniz için sürekli çalışıyoruz.");
		});
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"You-led",
		);
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"1:2 I/We:You",
		);

		act(() => {
			useAppStore.getState().setCopyText("Fast tools for modern teams.");
		});
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"No pronouns",
		);
		expect(screen.getByTestId("metric-card-ego-ratio")).toHaveTextContent(
			"0:0 I/We:You",
		);
	});
});

describe("ParametersPanel (Authority)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder state for Authority when copy is empty", () => {
		render(<ParametersPanel />);

		const authorityCard = screen.getByTestId("metric-card-authority");
		expect(authorityCard).toHaveTextContent("Authority");
		expect(authorityCard).toHaveTextContent("—");
		expect(authorityCard).toHaveTextContent("Awaiting analysis");
	});

	it("updates the Authority card live across Strong, Moderate, and Weak English and Turkish copy", () => {
		render(<ParametersPanel />);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Ship verified updates faster with zero guesswork.");
		});
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"Strong",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"0 weakeners",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					`Maybe ${Array(30).fill("clear").join(" ")} copy delivers steady growth.`,
				);
		});
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"Moderate",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"1 weakener",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"Just reaching out because I think we might sort of delay launch.",
				);
		});
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"Weak",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"4 weakeners",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Sadece sormak istedim, belki yarın konuşabiliriz.");
		});
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"Weak",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"2 weakeners",
		);

		// Low-confidence Turkish -(y)Abilir and 2nd-person polite requests do not affect card score
		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"Bu araç işinizi hızlandırabilir. Raporu inceleyebilir misiniz?",
				);
		});
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"Strong",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"0 weakeners",
		);

		// Negative possibility (-mAyAbilir) counts as high-confidence weakener
		act(() => {
			useAppStore
				.getState()
				.setCopyText("Bu yöntem her senaryoda çalışmayabilir.");
		});
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"Weak",
		);
		expect(screen.getByTestId("metric-card-authority")).toHaveTextContent(
			"1 weakener",
		);
	});
});

describe("ParametersPanel (Passive Voice)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder state for Passive Voice when copy is empty", () => {
		render(<ParametersPanel />);

		const passiveCard = screen.getByTestId("metric-card-passive-voice");
		expect(passiveCard).toHaveTextContent("Passive Voice");
		expect(passiveCard).toHaveTextContent("—");
		expect(passiveCard).toHaveTextContent("Awaiting analysis");
	});

	it("updates the Passive Voice card live across Active, Mixed, and Passive-heavy English and Turkish copy", () => {
		render(<ParametersPanel />);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Your team launches updates faster every single week.");
		});
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"Active",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"0 passive",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"The draft was sent. Teams ship fast. Metrics guide choices. Users stay happy.",
				);
		});
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"Mixed",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"1 passive",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"The report was written yesterday and emails were automatically sent.",
				);
		});
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"Passive-heavy",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"2 passive",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Rapor dün yazıldı ve ödemeler otomatik olarak alındı.");
		});
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"Passive-heavy",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"2 passive",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Hemen tıklayın, ürünü deneyin ve sonuçlara bakın.");
		});
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"Active",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"0 passive",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Ben yapabilirim. Bu yapılabilir. Onay bekleniyor.");
		});
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"Passive-heavy",
		);
		expect(screen.getByTestId("metric-card-passive-voice")).toHaveTextContent(
			"2 passive",
		);
	});
});

describe("ParametersPanel (Sensory & Concrete)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder state for Sensory & Concrete when copy is empty", () => {
		render(<ParametersPanel />);

		const card = screen.getByTestId("metric-card-sensory-concrete");
		expect(card).toHaveTextContent("Sensory & Concrete");
		expect(card).toHaveTextContent("—");
		expect(card).toHaveTextContent("Awaiting analysis");
	});

	it("updates Sensory & Concrete live across Concrete, Mixed, Too abstract, and Neutral copy in English and Turkish", () => {
		render(<ParametersPanel />);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"Save $50 in 14 days with 20% faster builds, 30 min setup, and 5x throughput without synergy fluff.",
				);
		});
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("Concrete");
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("5 anchors · 1 buzzword");

		act(() => {
			useAppStore
				.getState()
				.setCopyText("Cut latency by 20% with innovative workflow tools.");
		});
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("Mixed");
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("1 anchor · 1 buzzword");

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"Uçtan uca katma değer sağlayan yenilikçi ve bütünsel çözümlerimizle sinerji yaratın.",
				);
		});
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("Too abstract");
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("0 anchors · 5 buzzwords");

		act(() => {
			useAppStore.getState().setCopyText("Write clear sentences for readers.");
		});
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("Neutral");
		expect(
			screen.getByTestId("metric-card-sensory-concrete"),
		).toHaveTextContent("0 anchors · 0 buzzwords");
	});
});

describe("ParametersPanel (Readability)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder state for Readability and positions it before ML-based metric cards", () => {
		render(<ParametersPanel />);

		const card = screen.getByTestId("metric-card-readability");
		expect(card).toHaveTextContent("Readability");
		expect(card).toHaveTextContent("—");
		expect(card).toHaveTextContent("Awaiting analysis");

		const metricIds = Array.from(
			screen.getByTestId("metrics-grid").children,
		).map((el) => el.getAttribute("data-testid"));
		const readabilityIndex = metricIds.indexOf("metric-card-readability");
		const spamIndex = metricIds.indexOf("metric-card-spam");
		const bvsIndex = metricIds.indexOf("metric-card-benefit-vs-spec");
		const hookIndex = metricIds.indexOf("metric-card-opening-hook");
		expect(readabilityIndex).toBeGreaterThan(-1);
		expect(readabilityIndex).toBeLessThan(spamIndex);
		expect(readabilityIndex).toBeLessThan(bvsIndex);
		expect(readabilityIndex).toBeLessThan(hookIndex);
	});

	it("updates Readability live across Easy, Moderate, and Dense copy in English and Turkish", () => {
		render(<ParametersPanel />);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"Keep every sentence crisp. Cut filler words quickly. Help readers scan fast.",
				);
		});
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			"Easy",
		);
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			"Avg 4 words · 0 long sentences",
		);

		act(() => {
			useAppStore
				.getState()
				.setCopyText(
					"Because cross-functional stakeholders across regional finance, procurement, compliance, and security departments maintain separate spreadsheet trackers for every quarterly vendor renewal, leadership frequently discovers redundant software licenses weeks after automatic billing cycles have already renewed.",
				);
		});
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			"Dense",
		);
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			/Avg \d+ words · 1 long sentence$/,
		);

		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			"Okunabilirlik",
		);
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			"Yoğun",
		);
		expect(screen.getByTestId("metric-card-readability")).toHaveTextContent(
			/Ort\. \d+ kelime · 1 uzun cümle/,
		);
	});
});

describe("ParametersPanel (Spam)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder state for Spam when copy is empty", () => {
		render(<ParametersPanel />);

		const card = screen.getByTestId("metric-card-spam");
		expect(card).toHaveTextContent("Spam");
		expect(card).toHaveTextContent("—");
		expect(card).toHaveTextContent("Awaiting analysis");
	});

	it("renders deterministic triggers immediately and displays fused ML confidence once ready", () => {
		render(<ParametersPanel />);

		const spammyCopy = "ACT NOW for 100% free guaranteed savings!!!";
		act(() => {
			useAppStore.getState().setCopyText(spammyCopy);
		});
		expect(screen.getByTestId("metric-card-spam")).toHaveTextContent(
			"Spam risk",
		);
		expect(screen.getByTestId("metric-card-spam")).toHaveTextContent(
			"4 triggers",
		);

		const cleanCopy = "Your weekly product summary is ready to review.";
		const cleanFused = combineSpamSignals(
			analyzeSpamDeterministic(cleanCopy, "en"),
			0.06,
		);
		act(() => {
			useAppStore.setState({
				copyText: cleanCopy,
				spamResult: cleanFused,
				spamAnalyzedText: cleanCopy,
				isAnalyzingSpam: false,
			});
		});
		expect(screen.getByTestId("metric-card-spam")).toHaveTextContent("Clean");
		expect(screen.getByTestId("metric-card-spam")).toHaveTextContent(
			"94% confidence",
		);
	});
});

describe("ParametersPanel (Benefit vs. Spec)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder when empty, Analyzing while pending, and ML verdicts once ready", () => {
		render(<ParametersPanel />);

		const card = screen.getByTestId("metric-card-benefit-vs-spec");
		expect(card).toHaveTextContent("Benefit vs. Spec");
		expect(card).toHaveTextContent("—");
		expect(card).toHaveTextContent("Awaiting analysis");

		const sample = "You save 4 hours every week with zero manual steps.";
		act(() => {
			useAppStore.setState({
				copyText: sample,
				isAnalyzingBenefitVsSpec: true,
			});
		});
		expect(card).toHaveTextContent("Analyzing...");

		act(() => {
			useAppStore.setState({
				benefitVsSpecResult: {
					verdict: "Benefit-led",
					benefitCount: 5,
					specCount: 2,
					evaluatedSentences: 7,
					benefitPercent: 71,
					statDisplay: "71% benefit",
					matches: [],
				},
				benefitVsSpecAnalyzedText: sample,
				isAnalyzingBenefitVsSpec: false,
			});
		});
		expect(card).toHaveTextContent("Benefit-led");
		expect(card).toHaveTextContent("71% benefit");

		act(() => {
			useAppStore.setState({
				benefitVsSpecResult: {
					verdict: "No claims",
					benefitCount: 0,
					specCount: 0,
					evaluatedSentences: 0,
					benefitPercent: null,
					statDisplay: "—",
					matches: [],
				},
				benefitVsSpecAnalyzedText: sample,
				isAnalyzingBenefitVsSpec: false,
			});
		});
		expect(card).toHaveTextContent("No claims");
		expect(card).toHaveTextContent("—");
	});
});

describe("ParametersPanel (Opening Hook)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders placeholder when empty, Analyzing while pending, and ML verdicts once ready", () => {
		render(<ParametersPanel />);

		const card = screen.getByTestId("metric-card-opening-hook");
		expect(card).toHaveTextContent("Opening Hook");
		expect(card).toHaveTextContent("—");
		expect(card).toHaveTextContent("Awaiting analysis");

		const sample =
			"Every Friday afternoon, your finance team wastes four hours chasing missing receipts. One delayed approval stalls the close.";
		act(() => {
			useAppStore.setState({
				copyText: sample,
				isAnalyzingOpeningHook: true,
			});
		});
		expect(card).toHaveTextContent("Analyzing...");

		act(() => {
			useAppStore.setState({
				openingHookResult: {
					verdict: "Pain",
					confidencePercent: 68,
					openerSentenceCount: 2,
					totalSentences: 2,
					statDisplay: "68% · first 2 of 2 sentences",
				},
				openingHookAnalyzedText: sample,
				isAnalyzingOpeningHook: false,
			});
		});
		expect(card).toHaveTextContent("Problem");
		expect(card).toHaveTextContent("68% · first 2 of 2 sentences");

		act(() => {
			useAppStore.setState({
				openingHookResult: {
					verdict: "Flat intro",
					confidencePercent: 74,
					openerSentenceCount: 2,
					totalSentences: 5,
					statDisplay: "74% · first 2 of 5 sentences",
				},
				openingHookAnalyzedText: sample,
				isAnalyzingOpeningHook: false,
			});
		});
		expect(card).toHaveTextContent("Flat intro");
		expect(card).toHaveTextContent("74% · first 2 of 5 sentences");
	});
});

describe("ParametersPanel (Tone Alignment)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		cleanup();
	});

	it("shows Analyzing while ML is in flight, renders alignment & 4-profile breakdown once ready, and recomputes synchronously on profile switch", () => {
		render(<ParametersPanel />);

		const sample =
			"Save your team 6 hours every week by automating repetitive status updates. You close deals twice as fast with instant proposals.";

		act(() => {
			useAppStore.setState({
				copyText: sample,
				targetTone: "Sales",
				isAnalyzingToneVoice: true,
			});
		});
		expect(screen.getByTestId("tone-alignment-panel")).toHaveTextContent(
			"Analyzing...",
		);

		const spamClean = combineSpamSignals(
			analyzeSpamDeterministic(sample, "en"),
			0.08,
		);
		const salesVoice = calibrateToneVoice({
			Casual: 0.16,
			Corporate: 0.2,
			Sales: 0.42,
			Technical: 0.22,
		});

		act(() => {
			useAppStore.setState({
				spamResult: spamClean,
				spamAnalyzedText: sample,
				isAnalyzingSpam: false,
				benefitVsSpecResult: {
					verdict: "Benefit-led",
					benefitCount: 2,
					specCount: 0,
					evaluatedSentences: 2,
					benefitPercent: 100,
					statDisplay: "100% benefit",
					matches: [],
				},
				benefitVsSpecAnalyzedText: sample,
				isAnalyzingBenefitVsSpec: false,
				openingHookResult: {
					verdict: "Promise",
					confidencePercent: 78,
					openerSentenceCount: 2,
					totalSentences: 2,
					statDisplay: "78% · first 2 of 2 sentences",
				},
				openingHookAnalyzedText: sample,
				isAnalyzingOpeningHook: false,
				toneVoiceResult: salesVoice,
				toneVoiceAnalyzedText: sample,
				isAnalyzingToneVoice: false,
			});
		});

		expect(screen.getByTestId("tone-alignment-verdict")).toHaveTextContent(
			"Matches Sales",
		);
		expect(screen.getByTestId("tone-detected-voice")).toHaveTextContent(
			/Detected: Sales \(\d+%\)/,
		);
		expect(screen.getByTestId("tone-alignment-driver")).toHaveTextContent(
			/Strong signal:/,
		);
		expect(screen.getByTestId("tone-profile-slot-sales")).toHaveTextContent(
			/\d+%/,
		);

		// Switching Target Tone Profile recomputes synchronously in engine without worker rerun
		act(() => {
			useAppStore.getState().setTargetTone("Technical");
		});
		expect(screen.getByTestId("tone-alignment-verdict")).toHaveTextContent(
			"Off-tone",
		);
		expect(screen.getByTestId("tone-alignment-driver")).toHaveTextContent(
			/Copy reads as Sales rather than Technical/,
		);

		// Switching UI language to TR translates Tone Alignment verdict, detected voice, driver, and % format
		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		expect(screen.getByTestId("tone-alignment-verdict")).toHaveTextContent(
			"Ton uyumsuz",
		);
		expect(screen.getByTestId("tone-detected-voice")).toHaveTextContent(
			/Algılanan: Satış \(%\d+\)/,
		);
	});
});

describe("ParametersPanel (Copy Report Pill)", () => {
	beforeEach(() => {
		resetStore();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		cleanup();
	});

	it("stays disabled when empty or analyzing, then copies formatted EN and TR reports with localized confirmation", async () => {
		const user = userEvent.setup();
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText },
		});

		render(<ParametersPanel />);

		const copyButton = screen.getByTestId("copy-analysis-report-button");
		expect(copyButton).toBeDisabled();
		expect(copyButton).toHaveTextContent("Copy Report");

		const sample =
			"Save your team 6 hours every week by automating repetitive status updates. You close deals twice as fast with instant proposals.";

		act(() => {
			useAppStore.setState({
				copyText: sample,
				targetTone: "Sales",
				isAnalyzingToneVoice: true,
			});
		});
		expect(copyButton).toBeDisabled();

		const spamClean = combineSpamSignals(
			analyzeSpamDeterministic(sample, "en"),
			0.08,
		);
		const salesVoice = calibrateToneVoice({
			Casual: 0.16,
			Corporate: 0.2,
			Sales: 0.42,
			Technical: 0.22,
		});

		act(() => {
			useAppStore.setState({
				spamResult: spamClean,
				spamAnalyzedText: sample,
				isAnalyzingSpam: false,
				benefitVsSpecResult: {
					verdict: "Benefit-led",
					benefitCount: 2,
					specCount: 0,
					evaluatedSentences: 2,
					benefitPercent: 100,
					statDisplay: "100% benefit",
					matches: [
						{
							start: 0,
							end: 74,
							label: "benefit",
							text: "Save your team 6 hours every week by automating repetitive status updates.",
						},
					],
				},
				benefitVsSpecAnalyzedText: sample,
				isAnalyzingBenefitVsSpec: false,
				openingHookResult: {
					verdict: "Promise",
					confidencePercent: 78,
					openerSentenceCount: 2,
					totalSentences: 2,
					statDisplay: "78% · first 2 of 2 sentences",
				},
				openingHookAnalyzedText: sample,
				isAnalyzingOpeningHook: false,
				toneVoiceResult: salesVoice,
				toneVoiceAnalyzedText: sample,
				isAnalyzingToneVoice: false,
			});
		});

		expect(copyButton).toBeEnabled();
		await user.click(copyButton);

		expect(writeText).toHaveBeenCalledTimes(1);
		const copiedEn = writeText.mock.calls[0]?.[0] as string;
		expect(copiedEn).toContain("# cintexx — Copy Analysis Report");
		expect(copiedEn).toContain(sample);
		expect(copiedEn).toContain("- Target Tone: Sales");
		expect(copiedEn).toContain(
			"- Benefit vs. Spec: Benefit-led (100% benefit)",
		);
		expect(copyButton).toHaveTextContent("Copied");

		// Switch UI language to TR -> button translates and copies localized Turkish report
		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		expect(copyButton).toHaveTextContent("Raporu Kopyala");

		await user.click(copyButton);
		expect(writeText).toHaveBeenCalledTimes(2);
		const copiedTr = writeText.mock.calls[1]?.[0] as string;
		expect(copiedTr).toContain("# cintexx — Metin Analiz Raporu");
		expect(copiedTr).toContain("- Hedef Ton: Satış");
		expect(copiedTr).toContain("## Metin Metrikleri (8)");
		expect(copyButton).toHaveTextContent("Kopyalandı");
	});

	it("renders exclamation info triggers on all 8 metric cards that show localized explanations on hover without pinning", async () => {
		const user = userEvent.setup();
		render(<ParametersPanel />);

		const egoTrigger = screen.getByTestId("metric-info-trigger-ego-ratio");
		expect(egoTrigger).toHaveAccessibleName("About Ego Ratio");
		expect(
			screen.queryByTestId("metric-info-tooltip-ego-ratio"),
		).not.toBeInTheDocument();

		await user.hover(egoTrigger);
		const enTooltip = screen.getByTestId("metric-info-tooltip-ego-ratio");
		expect(enTooltip).toHaveRole("tooltip");
		expect(enTooltip).toHaveTextContent(/Measures reader focus/i);

		// Clicking the info icon must not pin the metric card
		await user.click(egoTrigger);
		expect(useAppStore.getState().pinnedHighlightMetric).toBeNull();

		await user.unhover(egoTrigger);
		expect(
			screen.queryByTestId("metric-info-tooltip-ego-ratio"),
		).not.toBeInTheDocument();

		// Switch UI language to TR and verify localized tooltip content
		act(() => {
			useAppStore.getState().setUiLanguage("tr");
		});
		const spamTrigger = screen.getByTestId("metric-info-trigger-spam");
		expect(spamTrigger).toHaveAccessibleName("Spam hakkında bilgi");
		await user.hover(spamTrigger);
		expect(screen.getByTestId("metric-info-tooltip-spam")).toHaveTextContent(
			/güven riskini ölçer.*3\.000 karakter/i,
		);
		await user.unhover(spamTrigger);

		// Verify Benefit vs. Spec and Tone Alignment tooltips surface their input caps
		const bvsTrigger = screen.getByTestId(
			"metric-info-trigger-benefit-vs-spec",
		);
		await user.hover(bvsTrigger);
		expect(
			screen.getByTestId("metric-info-tooltip-benefit-vs-spec"),
		).toHaveTextContent(/ilk 20 geçerli cümle.*400 karakter/i);
		await user.unhover(bvsTrigger);

		const toneTrigger = screen.getByTestId(
			"metric-info-trigger-tone-alignment",
		);
		expect(toneTrigger).toHaveAccessibleName("Ton Uyumu hakkında bilgi");
		await user.hover(toneTrigger);
		expect(
			screen.getByTestId("metric-info-tooltip-tone-alignment"),
		).toHaveTextContent(/ilk 3\.000 karakter.*58\/100/i);
		await user.unhover(toneTrigger);

		act(() => {
			useAppStore.getState().setUiLanguage("en");
		});
		expect(toneTrigger).toHaveAccessibleName("About Tone Alignment");
		await user.hover(toneTrigger);
		expect(
			screen.getByTestId("metric-info-tooltip-tone-alignment"),
		).toHaveTextContent(/first 3,000 chars.*58\/100/i);
	});

	it("updates metric card attention styling synchronously when Target Tone changes", () => {
		const sample = "Hey everyone, quick update before Friday.";
		act(() => {
			useAppStore.setState({
				copyText: sample,
				targetTone: "Casual",
				openingHookResult: {
					verdict: "Flat intro",
					confidencePercent: 82,
					openerSentenceCount: 1,
					totalSentences: 1,
					statDisplay: "82% · first 1 of 1 sentence",
				},
				openingHookAnalyzedText: sample,
			});
		});

		render(<ParametersPanel />);

		const hookCard = screen.getByTestId("metric-card-opening-hook");
		// Flat intro is calm/neutral on Casual
		expect(hookCard.className).not.toContain("border-accent");

		// Switching to Sales highlights Flat intro with attention styling immediately
		act(() => {
			useAppStore.getState().setTargetTone("Sales");
		});
		expect(hookCard.className).toContain("border-accent");
	});

	it("renders numeric alignment score, proportional profile bars, clickable profile slots, and clickable metric driver", async () => {
		const user = userEvent.setup();
		const sample =
			"Stop losing 6 hours every week. Automate your workflow in 5 minutes to double replies and grow revenue faster.";
		const voice = calibrateToneVoice(
			{ Casual: 0.16, Corporate: 0.18, Sales: 0.44, Technical: 0.22 },
			sample,
			"en",
		);

		act(() => {
			useAppStore.setState({
				copyText: sample,
				targetTone: "Sales",
				spamResult: combineSpamSignals(
					analyzeSpamDeterministic(sample, "en"),
					0.08,
				),
				spamAnalyzedText: sample,
				benefitVsSpecResult: {
					verdict: "Benefit-led",
					benefitCount: 2,
					specCount: 0,
					evaluatedSentences: 2,
					benefitPercent: 100,
					statDisplay: "100% benefit",
					matches: [],
				},
				benefitVsSpecAnalyzedText: sample,
				openingHookResult: {
					verdict: "Pain",
					confidencePercent: 84,
					openerSentenceCount: 2,
					totalSentences: 2,
					statDisplay: "84% · first 2 of 2 sentences",
				},
				openingHookAnalyzedText: sample,
				toneVoiceResult: voice,
				toneVoiceAnalyzedText: sample,
			});
		});

		render(<ParametersPanel />);

		// Numeric score pill appears beside the verdict
		expect(screen.getByTestId("tone-alignment-score")).toHaveTextContent(
			/^\d+\/100$/,
		);

		// Proportional fill bar reflects the profile percentage
		const salesBar = screen.getByTestId("tone-profile-bar-sales");
		expect(salesBar.style.width).toMatch(/^\d+%$/);

		// Clicking the metric driver pins its metric in the editor spotlight
		const driverButton = screen.getByTestId("tone-alignment-driver");
		expect(driverButton.tagName).toBe("BUTTON");
		await user.click(driverButton);
		expect(useAppStore.getState().pinnedHighlightMetric).not.toBeNull();

		// Clicking a bottom profile tile switches Target Tone synchronously
		const techSlot = screen.getByTestId("tone-profile-slot-technical");
		expect(techSlot).toHaveAttribute("aria-pressed", "false");
		await user.click(techSlot);
		expect(useAppStore.getState().targetTone).toBe("Technical");
		expect(techSlot).toHaveAttribute("aria-pressed", "true");
	});
});
