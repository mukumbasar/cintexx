import type { AuthorityResult } from "../engine/authority";
import type { BenefitVsSpecResult } from "../engine/benefitVsSpec";
import type { EgoRatioResult } from "../engine/egoRatio";
import type { OpeningHookResult } from "../engine/openingHook";
import type { PassiveVoiceResult } from "../engine/passiveVoice";
import type { ReadabilityResult } from "../engine/readability";
import type { ReadingTimeResult } from "../engine/readingTime";
import type { SensoryConcreteResult } from "../engine/sensoryConcrete";
import type { SpamAnalysisResult } from "../engine/spam";
import type { SupportedLanguage } from "../engine/textHelpers";
import {
	TONE_PROFILES,
	type ToneAlignmentResult,
} from "../engine/toneAlignment";
import {
	formatAuthorityStat,
	formatBenefitVsSpecStat,
	formatDetectedToneVoice,
	formatEgoStat,
	formatOpeningHookStatLocalized,
	formatPassiveStat,
	formatReadabilityStat,
	formatReadingTimeDisplay,
	formatSensoryStat,
	formatSpamStat,
	formatToneAlignmentVerdict,
	formatToneDriver,
	formatToneProfilePercent,
	formatWordCountTooltip,
	getUiTranslations,
} from "./i18n";
import type { TargetToneProfile, UiLanguage } from "./preferences";

export const MAX_REPORT_FLAGGED_ITEMS = 12;
export const MAX_REPORT_SNIPPET_CHARS = 96;

export interface CopyAnalysisReportInput {
	readonly copyText: string;
	readonly uiLanguage: UiLanguage;
	readonly detectedLanguage: SupportedLanguage | null;
	readonly readingTime: ReadingTimeResult;
	readonly targetTone: TargetToneProfile;
	readonly egoRatio: EgoRatioResult;
	readonly authority: AuthorityResult;
	readonly passiveVoice: PassiveVoiceResult;
	readonly sensoryConcrete: SensoryConcreteResult;
	readonly readability: ReadabilityResult;
	readonly spam: SpamAnalysisResult;
	readonly benefitVsSpec: BenefitVsSpecResult;
	readonly openingHook: OpeningHookResult;
	readonly toneAlignment: ToneAlignmentResult;
}

function collapseSnippet(raw: string): string {
	const collapsed = raw.replace(/\s+/gu, " ").trim();
	if (collapsed.length <= MAX_REPORT_SNIPPET_CHARS) {
		return collapsed;
	}
	return `${collapsed.slice(0, MAX_REPORT_SNIPPET_CHARS - 1).trimEnd()}…`;
}

function formatBoundedList(
	items: readonly string[],
	uiLanguage: UiLanguage,
): string {
	if (items.length <= MAX_REPORT_FLAGGED_ITEMS) {
		return items.join(", ");
	}
	const visible = items.slice(0, MAX_REPORT_FLAGGED_ITEMS).join(", ");
	const overflow = items.length - MAX_REPORT_FLAGGED_ITEMS;
	const suffix =
		uiLanguage === "tr" ? `(+${overflow} daha)` : `(+${overflow} more)`;
	return `${visible} ${suffix}`;
}

function quoteSpan(raw: string): string {
	return `"${collapseSnippet(raw)}"`;
}

/**
 * Pure plain-text / Markdown-friendly serializer that formats the user's draft
 * alongside complete Tone Alignment and 8-metric diagnostics in the active UI
 * language so it can be pasted directly into docs, messages, or AI prompts.
 */
export function formatCopyAnalysisReport(
	input: CopyAnalysisReportInput,
): string {
	const {
		copyText,
		uiLanguage,
		detectedLanguage,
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
	} = input;

	const t = getUiTranslations(uiLanguage);
	const r = t.exportReport;

	const languageValue =
		detectedLanguage === null
			? "—"
			: t.editor.detectedLanguages[detectedLanguage];

	const profileBreakdown = TONE_PROFILES.map(
		(profile) =>
			`${t.toneProfiles[profile]} ${formatToneProfilePercent(toneAlignment.percentages[profile], uiLanguage)}`,
	).join(" · ");

	const lines: string[] = [
		`# ${r.title}`,
		"",
		`## ${r.originalCopyHeading}`,
		copyText.trim(),
		"",
		`## ${r.overviewHeading}`,
		`- ${r.detectedLanguageLabel}: ${languageValue}`,
		`- ${r.wordCountLabel}: ${formatWordCountTooltip(readingTime.wordCount, uiLanguage)}`,
		`- ${r.readingTimeLabel}: ${formatReadingTimeDisplay(readingTime, uiLanguage)}`,
		`- ${r.targetToneLabel}: ${t.toneProfiles[targetTone]}`,
		"",
		`## ${r.toneAlignmentHeading}`,
		`- ${r.verdictLabel}: ${formatToneAlignmentVerdict(toneAlignment, uiLanguage)}`,
		`- ${r.alignmentScoreLabel}: ${toneAlignment.alignmentScore}/100`,
		`- ${r.detectedVoiceLabel}: ${formatDetectedToneVoice(toneAlignment.dominantProfile, toneAlignment.dominantPercent, uiLanguage)}`,
		`- ${r.diagnosticDriverLabel}: ${formatToneDriver(toneAlignment.driver, uiLanguage)}`,
		`- ${r.voiceBreakdownLabel}: ${profileBreakdown}`,
		"",
		`## ${r.metricsHeading}`,
		`- ${t.parameters.metricLabels["ego-ratio"]}: ${t.verdicts.ego[egoRatio.verdict]} (${formatEgoStat(egoRatio, uiLanguage)})`,
	];

	// Authority
	const authorityLine = `- ${t.parameters.metricLabels.authority}: ${t.verdicts.authority[authority.verdict]} (${formatAuthorityStat(authority, uiLanguage)})`;
	lines.push(authorityLine);
	if (authority.matches.length > 0) {
		const authorityItems = authority.matches.map((match) =>
			match.confidence === "low"
				? `${quoteSpan(match.text)} (${r.possibleTag})`
				: quoteSpan(match.text),
		);
		lines.push(
			`  - ${r.flaggedLabel}: ${formatBoundedList(authorityItems, uiLanguage)}`,
		);
	}

	// Passive Voice
	lines.push(
		`- ${t.parameters.metricLabels["passive-voice"]}: ${t.verdicts.passive[passiveVoice.verdict]} (${formatPassiveStat(passiveVoice, uiLanguage)})`,
	);
	if (passiveVoice.matches.length > 0) {
		const passiveItems = passiveVoice.matches.map((match) =>
			quoteSpan(match.text),
		);
		lines.push(
			`  - ${r.flaggedLabel}: ${formatBoundedList(passiveItems, uiLanguage)}`,
		);
	}

	// Sensory & Concrete
	lines.push(
		`- ${t.parameters.metricLabels["sensory-concrete"]}: ${t.verdicts.sensory[sensoryConcrete.verdict]} (${formatSensoryStat(sensoryConcrete, uiLanguage)})`,
	);
	const anchorSpans = sensoryConcrete.matches
		.filter((match) => match.kind === "anchor")
		.map((match) => quoteSpan(match.text));
	const buzzwordSpans = sensoryConcrete.matches
		.filter((match) => match.kind === "buzzword")
		.map((match) => quoteSpan(match.text));
	if (anchorSpans.length > 0) {
		lines.push(
			`  - ${r.anchorsLabel}: ${formatBoundedList(anchorSpans, uiLanguage)}`,
		);
	}
	if (buzzwordSpans.length > 0) {
		lines.push(
			`  - ${r.buzzwordsLabel}: ${formatBoundedList(buzzwordSpans, uiLanguage)}`,
		);
	}

	// Readability
	lines.push(
		`- ${t.parameters.metricLabels.readability}: ${t.verdicts.readability[readability.verdict]} (${formatReadabilityStat(readability, uiLanguage)})`,
	);
	if (readability.matches.length > 0) {
		const longItems = readability.matches.map(
			(match) =>
				`${quoteSpan(match.text)} (${formatWordCountTooltip(match.wordCount, uiLanguage)})`,
		);
		lines.push(
			`  - ${r.longSentencesLabel}: ${formatBoundedList(longItems, uiLanguage)}`,
		);
	}

	// Spam
	lines.push(
		`- ${t.parameters.metricLabels.spam}: ${t.verdicts.spam[spam.verdict]} (${formatSpamStat(spam, uiLanguage)})`,
	);
	if (spam.matches.length > 0) {
		const spamItems = spam.matches.map((match) => quoteSpan(match.text));
		lines.push(
			`  - ${r.flaggedLabel}: ${formatBoundedList(spamItems, uiLanguage)}`,
		);
	}

	// Benefit vs. Spec
	lines.push(
		`- ${t.parameters.metricLabels["benefit-vs-spec"]}: ${t.verdicts.benefitVsSpec[benefitVsSpec.verdict]} (${formatBenefitVsSpecStat(benefitVsSpec, uiLanguage)})`,
	);
	if (benefitVsSpec.matches.length > 0) {
		const claimItems = benefitVsSpec.matches.map((match) => {
			const tag =
				match.label === "benefit" ? r.benefitClaimLabel : r.specClaimLabel;
			return `[${tag}] ${quoteSpan(match.text)}`;
		});
		lines.push(
			`  - ${r.claimsLabel}: ${formatBoundedList(claimItems, uiLanguage)}`,
		);
	}

	// Opening Hook
	lines.push(
		`- ${t.parameters.metricLabels["opening-hook"]}: ${t.verdicts.openingHook[openingHook.verdict]} (${formatOpeningHookStatLocalized(openingHook, uiLanguage)})`,
	);

	return lines.join("\n");
}

/**
 * Copies plain text to the system clipboard strictly client-side with safe
 * `try/catch` handling when clipboard APIs are unavailable or permission fails.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
	try {
		if (
			typeof navigator === "undefined" ||
			navigator.clipboard === undefined ||
			typeof navigator.clipboard.writeText !== "function"
		) {
			return false;
		}
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}
