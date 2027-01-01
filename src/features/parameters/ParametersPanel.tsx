import {
	type ChangeEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { AUTHORITY_METRIC_ID, analyzeAuthority } from "../../engine/authority";
import { BENEFIT_VS_SPEC_METRIC_ID } from "../../engine/benefitVsSpec";
import {
	type HighlightMetricId,
	isHighlightableMetricId,
} from "../../engine/editorHighlights";
import { analyzeEgoRatio, EGO_METRIC_ID } from "../../engine/egoRatio";
import { OPENING_HOOK_METRIC_ID } from "../../engine/openingHook";
import {
	analyzePassiveVoice,
	PASSIVE_VOICE_METRIC_ID,
} from "../../engine/passiveVoice";
import {
	analyzeReadability,
	READABILITY_METRIC_ID,
} from "../../engine/readability";
import { estimateReadingTime } from "../../engine/readingTime";
import {
	analyzeSensoryConcrete,
	SENSORY_CONCRETE_METRIC_ID,
} from "../../engine/sensoryConcrete";
import {
	analyzeSpamDeterministic,
	combineSpamSignals,
	SPAM_METRIC_ID,
} from "../../engine/spam";
import { detectLanguage, hasLetters } from "../../engine/textHelpers";
import {
	evaluateToneAlignment,
	isMetricAttentionForTone,
} from "../../engine/toneAlignment";
import {
	copyTextToClipboard,
	formatCopyAnalysisReport,
} from "../../services/analysisExport";
import {
	type CopyMetricId,
	formatAuthorityStat,
	formatBenefitVsSpecStat,
	formatDetectedToneVoice,
	formatEgoStat,
	formatMetricInfoAriaLabel,
	formatOpeningHookStatLocalized,
	formatPassiveStat,
	formatReadabilityStat,
	formatSampleButtonTitle,
	formatSensoryStat,
	formatSpamStat,
	formatToneAlignmentScore,
	formatToneAlignmentVerdict,
	formatToneDriver,
	formatToneProfileButtonAriaLabel,
	formatToneProfilePercent,
	getUiTranslations,
} from "../../services/i18n";
import {
	TARGET_TONE_PROFILES,
	type TargetToneProfile,
} from "../../services/preferences";
import { getSampleCopy } from "../../services/sampleCopy";
import { useAppStore } from "../../store/useAppStore";
import { MetricInfoButton } from "./MetricInfoButton";

interface CopyMetricDescriptor {
	readonly id: CopyMetricId;
	readonly label: string;
}

export const COPY_METRICS: readonly CopyMetricDescriptor[] = [
	{ id: "ego-ratio", label: "Ego Ratio" },
	{ id: "authority", label: "Authority" },
	{ id: "passive-voice", label: "Passive Voice" },
	{ id: "sensory-concrete", label: "Sensory & Concrete" },
	{ id: "readability", label: "Readability" },
	{ id: "spam", label: "Spam" },
	{ id: "benefit-vs-spec", label: "Benefit vs. Spec" },
	{ id: "opening-hook", label: "Opening Hook" },
] as const;

export function ParametersPanel() {
	const copyText = useAppStore((state) => state.copyText);
	const targetTone = useAppStore((state) => state.targetTone);
	const setTargetTone = useAppStore((state) => state.setTargetTone);
	const loadExternalCopyText = useAppStore(
		(state) => state.loadExternalCopyText,
	);
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const spamResult = useAppStore((state) => state.spamResult);
	const spamAnalyzedText = useAppStore((state) => state.spamAnalyzedText);
	const isAnalyzingSpam = useAppStore((state) => state.isAnalyzingSpam);
	const benefitVsSpecResult = useAppStore((state) => state.benefitVsSpecResult);
	const benefitVsSpecAnalyzedText = useAppStore(
		(state) => state.benefitVsSpecAnalyzedText,
	);
	const isAnalyzingBenefitVsSpec = useAppStore(
		(state) => state.isAnalyzingBenefitVsSpec,
	);
	const openingHookResult = useAppStore((state) => state.openingHookResult);
	const openingHookAnalyzedText = useAppStore(
		(state) => state.openingHookAnalyzedText,
	);
	const isAnalyzingOpeningHook = useAppStore(
		(state) => state.isAnalyzingOpeningHook,
	);
	const toneVoiceResult = useAppStore((state) => state.toneVoiceResult);
	const toneVoiceAnalyzedText = useAppStore(
		(state) => state.toneVoiceAnalyzedText,
	);
	const isAnalyzingToneVoice = useAppStore(
		(state) => state.isAnalyzingToneVoice,
	);
	const hoveredHighlightMetric = useAppStore(
		(state) => state.hoveredHighlightMetric,
	);
	const pinnedHighlightMetric = useAppStore(
		(state) => state.pinnedHighlightMetric,
	);
	const setHoveredHighlightMetric = useAppStore(
		(state) => state.setHoveredHighlightMetric,
	);
	const togglePinnedHighlightMetric = useAppStore(
		(state) => state.togglePinnedHighlightMetric,
	);
	const activeSpotlightMetric = hoveredHighlightMetric ?? pinnedHighlightMetric;

	const t = getUiTranslations(uiLanguage);
	const hasCopy = copyText.trim().length > 0;
	const hasAlphabeticCopy = useMemo(() => hasLetters(copyText), [copyText]);
	const readingTime = useMemo(() => estimateReadingTime(copyText), [copyText]);
	const detectedLanguage = useMemo(
		() => (hasCopy ? detectLanguage(copyText) : undefined),
		[copyText, hasCopy],
	);
	const displayDetectedLanguage = hasAlphabeticCopy
		? (detectedLanguage ?? null)
		: null;
	const egoRatio = useMemo(
		() => (hasCopy ? analyzeEgoRatio(copyText, detectedLanguage) : null),
		[copyText, detectedLanguage, hasCopy],
	);
	const authority = useMemo(
		() => (hasCopy ? analyzeAuthority(copyText, detectedLanguage) : null),
		[copyText, detectedLanguage, hasCopy],
	);
	const passiveVoice = useMemo(
		() => (hasCopy ? analyzePassiveVoice(copyText, detectedLanguage) : null),
		[copyText, detectedLanguage, hasCopy],
	);
	const sensoryConcrete = useMemo(
		() => (hasCopy ? analyzeSensoryConcrete(copyText, detectedLanguage) : null),
		[copyText, detectedLanguage, hasCopy],
	);
	const readability = useMemo(
		() => (hasCopy ? analyzeReadability(copyText, detectedLanguage) : null),
		[copyText, detectedLanguage, hasCopy],
	);
	const deterministicSpam = useMemo(
		() =>
			hasCopy
				? combineSpamSignals(
						analyzeSpamDeterministic(copyText, detectedLanguage),
						null,
					)
				: null,
		[copyText, detectedLanguage, hasCopy],
	);
	const hasFreshSpamMl =
		hasCopy && spamResult !== null && spamAnalyzedText === copyText;
	const activeSpam = hasFreshSpamMl ? spamResult : deterministicSpam;
	const hasFreshBvsMl =
		hasCopy &&
		benefitVsSpecResult !== null &&
		benefitVsSpecAnalyzedText === copyText;
	const hasFreshOpeningHookMl =
		hasCopy &&
		openingHookResult !== null &&
		openingHookAnalyzedText === copyText;
	const hasFreshToneVoiceMl =
		hasCopy && toneVoiceResult !== null && toneVoiceAnalyzedText === copyText;
	const isAnalyzingTone =
		hasCopy &&
		(isAnalyzingSpam ||
			isAnalyzingBenefitVsSpec ||
			isAnalyzingOpeningHook ||
			isAnalyzingToneVoice);

	const toneAlignment = useMemo(() => {
		if (
			!hasCopy ||
			!hasFreshSpamMl ||
			!hasFreshBvsMl ||
			!hasFreshOpeningHookMl ||
			!hasFreshToneVoiceMl ||
			egoRatio === null ||
			authority === null ||
			passiveVoice === null ||
			sensoryConcrete === null ||
			readability === null ||
			spamResult === null ||
			benefitVsSpecResult === null ||
			openingHookResult === null ||
			toneVoiceResult === null
		) {
			return null;
		}
		return evaluateToneAlignment(targetTone, toneVoiceResult, {
			egoRatio: egoRatio.verdict,
			authority: authority.verdict,
			passiveVoice: passiveVoice.verdict,
			sensoryConcrete: sensoryConcrete.verdict,
			readability: readability.verdict,
			spam: spamResult.verdict,
			benefitVsSpec: benefitVsSpecResult.verdict,
			openingHook: openingHookResult.verdict,
			bvsClaimCount:
				benefitVsSpecResult.benefitCount + benefitVsSpecResult.specCount,
		});
	}, [
		hasCopy,
		hasFreshSpamMl,
		hasFreshBvsMl,
		hasFreshOpeningHookMl,
		hasFreshToneVoiceMl,
		egoRatio,
		authority,
		passiveVoice,
		sensoryConcrete,
		readability,
		spamResult,
		benefitVsSpecResult,
		openingHookResult,
		toneVoiceResult,
		targetTone,
	]);

	const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
		"idle",
	);
	const copyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		return () => {
			if (copyResetTimerRef.current !== null) {
				clearTimeout(copyResetTimerRef.current);
			}
		};
	}, []);

	// Reset feedback badge when copy text or UI language changes
	useEffect(() => {
		void copyText;
		void uiLanguage;
		if (copyResetTimerRef.current !== null) {
			clearTimeout(copyResetTimerRef.current);
			copyResetTimerRef.current = null;
		}
		setCopyStatus("idle");
	}, [copyText, uiLanguage]);

	const canCopyReport =
		hasCopy &&
		!isAnalyzingTone &&
		toneAlignment !== null &&
		egoRatio !== null &&
		authority !== null &&
		passiveVoice !== null &&
		sensoryConcrete !== null &&
		readability !== null &&
		spamResult !== null &&
		benefitVsSpecResult !== null &&
		openingHookResult !== null;

	const handleCopyReport = useCallback(async () => {
		if (
			!canCopyReport ||
			egoRatio === null ||
			authority === null ||
			passiveVoice === null ||
			sensoryConcrete === null ||
			readability === null ||
			spamResult === null ||
			benefitVsSpecResult === null ||
			openingHookResult === null ||
			toneAlignment === null
		) {
			return;
		}

		const formattedReport = formatCopyAnalysisReport({
			copyText,
			uiLanguage,
			detectedLanguage: displayDetectedLanguage,
			readingTime,
			targetTone,
			egoRatio,
			authority,
			passiveVoice,
			sensoryConcrete,
			readability,
			spam: spamResult,
			benefitVsSpec: benefitVsSpecResult,
			openingHook: openingHookResult,
			toneAlignment,
		});

		const ok = await copyTextToClipboard(formattedReport);
		setCopyStatus(ok ? "copied" : "error");
		if (copyResetTimerRef.current !== null) {
			clearTimeout(copyResetTimerRef.current);
		}
		copyResetTimerRef.current = setTimeout(() => {
			setCopyStatus("idle");
			copyResetTimerRef.current = null;
		}, 2000);
	}, [
		canCopyReport,
		copyText,
		uiLanguage,
		displayDetectedLanguage,
		readingTime,
		targetTone,
		egoRatio,
		authority,
		passiveVoice,
		sensoryConcrete,
		readability,
		spamResult,
		benefitVsSpecResult,
		openingHookResult,
		toneAlignment,
	]);

	const copyButtonLabel =
		copyStatus === "copied"
			? t.parameters.copyReportCopied
			: copyStatus === "error"
				? t.parameters.copyReportFailed
				: t.parameters.copyReportButton;

	const copyButtonTitle = !hasCopy
		? t.parameters.copyReportEmptyTitle
		: !canCopyReport
			? t.parameters.copyReportPendingTitle
			: t.parameters.copyReportReadyTitle;

	const handleToneChange = (event: ChangeEvent<HTMLSelectElement>) => {
		setTargetTone(event.target.value as TargetToneProfile);
	};

	const handleLoadSample = useCallback(() => {
		loadExternalCopyText(getSampleCopy(targetTone, uiLanguage));
	}, [loadExternalCopyText, targetTone, uiLanguage]);

	const sampleButtonTitle = formatSampleButtonTitle(targetTone, uiLanguage);

	const isToneOffTone = toneAlignment?.verdict === "Off-tone";

	return (
		<section
			aria-label={t.parameters.sectionAriaLabel}
			className="flex min-h-0 flex-col gap-5 bg-page lg:sticky lg:top-6 lg:self-start lg:gap-6"
		>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="inline-flex w-fit max-w-full flex-wrap items-center gap-2 rounded-full border border-tactile bg-toolbar py-1.5 pr-1.5 pl-3.5 shadow-tactile">
					<svg
						aria-hidden="true"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.75"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="h-4 w-4 shrink-0 text-icon"
					>
						<line x1="4" x2="10" y1="8" y2="8" />
						<line x1="14" x2="20" y1="8" y2="8" />
						<circle cx="12" cy="8" r="2" />
						<line x1="4" x2="6" y1="16" y2="16" />
						<line x1="10" x2="20" y1="16" y2="16" />
						<circle cx="8" cy="16" r="2" />
					</svg>
					<label
						htmlFor="target-tone-profile"
						className="whitespace-nowrap text-xs font-medium tracking-wide text-ink sm:text-sm"
					>
						{t.editor.targetToneLabel}
					</label>
					<select
						id="target-tone-profile"
						aria-label={t.editor.targetToneAriaLabel}
						value={targetTone}
						onChange={handleToneChange}
						className="cursor-pointer rounded-[12px] border border-tactile bg-active px-3 py-1 text-xs font-semibold text-ink shadow-tactile-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent-ring sm:text-sm"
					>
						{TARGET_TONE_PROFILES.map((profile) => (
							<option key={profile} value={profile}>
								{t.toneProfiles[profile]}
							</option>
						))}
					</select>

					<span aria-hidden="true" className="mx-0.5 h-4 w-px bg-line-strong" />

					<button
						type="button"
						data-testid="load-sample-button"
						aria-label={sampleButtonTitle}
						title={sampleButtonTitle}
						onClick={handleLoadSample}
						className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-transparent px-2.5 py-1 text-xs font-medium text-ink-muted transition-all hover:border-tactile hover:bg-active hover:text-ink hover:shadow-tactile-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring sm:text-sm"
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.75"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-3.5 w-3.5 shrink-0 text-icon"
						>
							<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
						</svg>
						<span className="whitespace-nowrap">
							{t.parameters.sampleButton}
						</span>
					</button>
				</div>

				<div className="inline-flex items-center rounded-full border border-tactile bg-toolbar p-1.5 shadow-tactile">
					<button
						type="button"
						data-testid="copy-analysis-report-button"
						aria-label={t.parameters.copyReportAriaLabel}
						title={copyButtonTitle}
						disabled={!canCopyReport}
						onClick={() => {
							void handleCopyReport();
						}}
						className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-tactile bg-active px-3 py-1 text-xs font-semibold text-ink shadow-tactile-sm transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring disabled:cursor-not-allowed disabled:border-transparent disabled:bg-transparent disabled:opacity-45 disabled:shadow-none sm:text-sm"
					>
						{copyStatus === "copied" ? (
							<svg
								aria-hidden="true"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.75"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="h-3.5 w-3.5 shrink-0 text-icon"
							>
								<path d="M20 6 9 17l-5-5" />
							</svg>
						) : (
							<svg
								aria-hidden="true"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.75"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="h-3.5 w-3.5 shrink-0 text-icon"
							>
								<rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
								<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
							</svg>
						)}
						<span className="whitespace-nowrap">{copyButtonLabel}</span>
					</button>
				</div>
			</div>

			<div className="flex flex-col gap-3">
				<div className="flex items-center justify-between px-1">
					<h2 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
						{t.parameters.heading}
					</h2>
					<span className="text-xs font-medium text-ink-muted">
						{t.parameters.countLabel}
					</span>
				</div>

				<div
					data-testid="metrics-grid"
					className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2"
				>
					{COPY_METRICS.map((metric) => {
						let verdict = "—";
						let stat = t.parameters.awaitingAnalysis;
						let highlightAttention = false;

						if (metric.id === EGO_METRIC_ID && egoRatio !== null) {
							verdict = t.verdicts.ego[egoRatio.verdict];
							stat = formatEgoStat(egoRatio, uiLanguage);
							highlightAttention = isMetricAttentionForTone(
								targetTone,
								"ego-ratio",
								egoRatio.verdict,
							);
						} else if (
							metric.id === AUTHORITY_METRIC_ID &&
							authority !== null
						) {
							verdict = t.verdicts.authority[authority.verdict];
							stat = formatAuthorityStat(authority, uiLanguage);
							highlightAttention = isMetricAttentionForTone(
								targetTone,
								"authority",
								authority.verdict,
							);
						} else if (
							metric.id === PASSIVE_VOICE_METRIC_ID &&
							passiveVoice !== null
						) {
							verdict = t.verdicts.passive[passiveVoice.verdict];
							stat = formatPassiveStat(passiveVoice, uiLanguage);
							highlightAttention = isMetricAttentionForTone(
								targetTone,
								"passive-voice",
								passiveVoice.verdict,
							);
						} else if (
							metric.id === SENSORY_CONCRETE_METRIC_ID &&
							sensoryConcrete !== null
						) {
							verdict = t.verdicts.sensory[sensoryConcrete.verdict];
							stat = formatSensoryStat(sensoryConcrete, uiLanguage);
							highlightAttention = isMetricAttentionForTone(
								targetTone,
								"sensory-concrete",
								sensoryConcrete.verdict,
							);
						} else if (
							metric.id === READABILITY_METRIC_ID &&
							readability !== null
						) {
							verdict = t.verdicts.readability[readability.verdict];
							stat = formatReadabilityStat(readability, uiLanguage);
							highlightAttention = isMetricAttentionForTone(
								targetTone,
								"readability",
								readability.verdict,
							);
						} else if (metric.id === SPAM_METRIC_ID && activeSpam !== null) {
							verdict = t.verdicts.spam[activeSpam.verdict];
							stat =
								!hasFreshSpamMl && isAnalyzingSpam
									? t.parameters.analyzing
									: formatSpamStat(activeSpam, uiLanguage);
							highlightAttention = isMetricAttentionForTone(
								targetTone,
								"spam",
								activeSpam.verdict,
							);
						} else if (metric.id === BENEFIT_VS_SPEC_METRIC_ID && hasCopy) {
							if (hasFreshBvsMl && benefitVsSpecResult !== null) {
								verdict = t.verdicts.benefitVsSpec[benefitVsSpecResult.verdict];
								stat = formatBenefitVsSpecStat(benefitVsSpecResult, uiLanguage);
								highlightAttention = isMetricAttentionForTone(
									targetTone,
									"benefit-vs-spec",
									benefitVsSpecResult.verdict,
								);
							} else {
								verdict = "—";
								stat = isAnalyzingBenefitVsSpec
									? t.parameters.analyzing
									: t.parameters.awaitingAnalysis;
							}
						} else if (metric.id === OPENING_HOOK_METRIC_ID && hasCopy) {
							if (hasFreshOpeningHookMl && openingHookResult !== null) {
								verdict = t.verdicts.openingHook[openingHookResult.verdict];
								stat = formatOpeningHookStatLocalized(
									openingHookResult,
									uiLanguage,
								);
								highlightAttention = isMetricAttentionForTone(
									targetTone,
									"opening-hook",
									openingHookResult.verdict,
								);
							} else {
								verdict = "—";
								stat = isAnalyzingOpeningHook
									? t.parameters.analyzing
									: t.parameters.awaitingAnalysis;
							}
						}

						const isHighlightable = isHighlightableMetricId(metric.id);
						const highlightMetricId: HighlightMetricId | null = isHighlightable
							? metric.id
							: null;
						const isPinned =
							highlightMetricId !== null &&
							pinnedHighlightMetric === highlightMetricId;
						const isSpotlighted =
							highlightMetricId !== null &&
							activeSpotlightMetric === highlightMetricId;

						const cardSurfaceClass = isSpotlighted
							? highlightAttention
								? "border-accent bg-active shadow-tactile ring-1 ring-accent"
								: "border-tactile bg-active shadow-tactile ring-1 ring-accent-ring"
							: highlightAttention
								? "border-accent bg-panel shadow-tactile-sm hover:bg-active"
								: "border-tactile bg-panel shadow-tactile-sm hover:bg-active";

						if (highlightMetricId !== null) {
							return (
								<article
									key={metric.id}
									data-testid={`metric-card-${metric.id}`}
									data-spotlight-active={isSpotlighted ? "true" : "false"}
									data-spotlight-pinned={isPinned ? "true" : "false"}
									className={`relative flex min-h-[5.5rem] flex-col rounded-[16px] border transition-all ${cardSurfaceClass}`}
								>
									<button
										type="button"
										aria-pressed={isPinned}
										title={t.highlights.spotlightActionHint}
										onMouseEnter={() =>
											setHoveredHighlightMetric(highlightMetricId)
										}
										onMouseLeave={() => setHoveredHighlightMetric(null)}
										onFocus={() => setHoveredHighlightMetric(highlightMetricId)}
										onBlur={() => setHoveredHighlightMetric(null)}
										onClick={() =>
											togglePinnedHighlightMetric(highlightMetricId)
										}
										className="flex h-full w-full cursor-pointer flex-col justify-between rounded-[16px] p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
									>
										<div className="flex items-center justify-between gap-2 pr-6">
											<span className="text-sm font-semibold tracking-wider text-ink uppercase">
												{t.parameters.metricLabels[metric.id]}
											</span>
											<div className="flex items-center gap-1.5">
												{isPinned ? (
													<span className="rounded-full bg-badge px-2 py-0.5 text-[10px] font-medium text-on-badge">
														{t.highlights.spotlightPinnedLabel}
													</span>
												) : null}
												{highlightAttention ? (
													<span
														aria-hidden="true"
														className="inline-block h-2 w-2 rounded-full bg-accent"
													/>
												) : null}
											</div>
										</div>
										<div className="mt-2 flex flex-col">
											<p className="text-sm font-medium text-ink-secondary">
												{verdict}
											</p>
											<p className="text-xs font-normal text-ink-muted">
												{stat}
											</p>
										</div>
									</button>

									<MetricInfoButton
										metricId={metric.id}
										label={t.parameters.metricLabels[metric.id]}
										description={t.parameters.metricDescriptions[metric.id]}
										ariaLabel={formatMetricInfoAriaLabel(metric.id, uiLanguage)}
									/>
								</article>
							);
						}

						return (
							<article
								key={metric.id}
								data-testid={`metric-card-${metric.id}`}
								className={`relative flex min-h-[5.5rem] flex-col justify-between rounded-[16px] border p-3.5 ${cardSurfaceClass}`}
							>
								<div className="flex items-center justify-between gap-2 pr-6">
									<h3 className="text-sm font-semibold tracking-wider text-ink uppercase">
										{t.parameters.metricLabels[metric.id]}
									</h3>
									{highlightAttention ? (
										<span
											aria-hidden="true"
											className="inline-block h-2 w-2 rounded-full bg-accent"
										/>
									) : null}
								</div>
								<div className="mt-2 flex flex-col">
									<p className="text-sm font-medium text-ink-secondary">
										{verdict}
									</p>
									<p className="text-xs font-normal text-ink-muted">{stat}</p>
								</div>

								<MetricInfoButton
									metricId={metric.id}
									label={t.parameters.metricLabels[metric.id]}
									description={t.parameters.metricDescriptions[metric.id]}
									ariaLabel={formatMetricInfoAriaLabel(metric.id, uiLanguage)}
								/>
							</article>
						);
					})}
				</div>
			</div>

			<section
				aria-label={t.parameters.toneSectionAriaLabel}
				data-testid="tone-alignment-panel"
				className={`w-full rounded-[20px] border bg-tone p-4 shadow-tactile sm:p-5 ${
					isToneOffTone ? "border-accent" : "border-tactile"
				}`}
			>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="flex items-center gap-1.5">
						<h2 className="text-lg font-semibold tracking-wider text-ink uppercase sm:text-xl">
							{t.parameters.toneHeading}
						</h2>
						<MetricInfoButton
							metricId="tone-alignment"
							label={t.parameters.toneHeading}
							description={t.parameters.toneDescription}
							ariaLabel={t.parameters.toneInfoAriaLabel}
							inline
						/>
					</div>

					<div className="flex items-center gap-2">
						<span
							data-testid="tone-target-badge"
							className="inline-flex items-center rounded-full border border-tactile bg-active px-3 py-1 text-xs font-medium text-ink shadow-tactile-sm"
						>
							{t.parameters.targetPrefix}: {t.toneProfiles[targetTone]}
						</span>
						<span
							aria-hidden="true"
							className={`inline-block h-2 w-2 rounded-full ${
								isToneOffTone ? "bg-accent" : "bg-icon"
							}`}
						/>
					</div>
				</div>

				<div className="mt-3 flex flex-col gap-1">
					{toneAlignment !== null ? (
						(() => {
							const driverMetricId: HighlightMetricId | null =
								toneAlignment.driver.kind === "spam-guard"
									? SPAM_METRIC_ID
									: (toneAlignment.driver.kind === "strong-match" ||
												toneAlignment.driver.kind === "metric-gap") &&
											isHighlightableMetricId(toneAlignment.driver.metricId)
										? toneAlignment.driver.metricId
										: null;
							const isDriverPinned =
								driverMetricId !== null &&
								pinnedHighlightMetric === driverMetricId;

							return (
								<>
									<div className="flex flex-wrap items-baseline justify-between gap-2">
										<div className="flex flex-wrap items-baseline gap-2">
											<p
												data-testid="tone-alignment-verdict"
												className="text-base font-semibold tracking-tight text-ink-secondary"
											>
												{formatToneAlignmentVerdict(toneAlignment, uiLanguage)}
											</p>
											<span
												data-testid="tone-alignment-score"
												className="rounded-full border border-tactile bg-active px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink shadow-tactile-sm"
											>
												{formatToneAlignmentScore(toneAlignment.alignmentScore)}
											</span>
										</div>
										<span
											data-testid="tone-detected-voice"
											className="text-xs font-medium text-ink-secondary"
										>
											{formatDetectedToneVoice(
												toneAlignment.dominantProfile,
												toneAlignment.dominantPercent,
												uiLanguage,
											)}
										</span>
									</div>
									{driverMetricId !== null ? (
										<button
											type="button"
											data-testid="tone-alignment-driver"
											aria-pressed={isDriverPinned}
											title={t.highlights.driverHighlightTitle}
											onMouseEnter={() =>
												setHoveredHighlightMetric(driverMetricId)
											}
											onMouseLeave={() => setHoveredHighlightMetric(null)}
											onFocus={() => setHoveredHighlightMetric(driverMetricId)}
											onBlur={() => setHoveredHighlightMetric(null)}
											onClick={() =>
												togglePinnedHighlightMetric(driverMetricId)
											}
											className="group inline-flex w-fit max-w-full cursor-pointer items-center gap-1 rounded-[8px] text-left text-xs font-normal text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
										>
											<span className="underline decoration-line-strong underline-offset-2 group-hover:decoration-ink">
												{formatToneDriver(toneAlignment.driver, uiLanguage)}
											</span>
											<svg
												aria-hidden="true"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												strokeWidth="1.9"
												strokeLinecap="round"
												strokeLinejoin="round"
												className="h-3 w-3 shrink-0 text-icon transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
											>
												<path d="M7 17 17 7" />
												<path d="M9 7h8v8" />
											</svg>
										</button>
									) : (
										<p
											data-testid="tone-alignment-driver"
											className="text-xs font-normal text-ink-muted"
										>
											{formatToneDriver(toneAlignment.driver, uiLanguage)}
										</p>
									)}
								</>
							);
						})()
					) : (
						<>
							<p
								data-testid="tone-alignment-verdict"
								className="text-base font-semibold text-ink-secondary"
							>
								—
							</p>
							<p className="text-xs font-normal text-ink-muted">
								{isAnalyzingTone
									? t.parameters.analyzing
									: t.parameters.tonePlaceholder}
							</p>
						</>
					)}
				</div>

				<div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
					{TARGET_TONE_PROFILES.map((profile) => {
						const isSelected = profile === targetTone;
						const rawPercent =
							toneAlignment !== null ? toneAlignment.percentages[profile] : 0;
						const profilePercent =
							toneAlignment !== null
								? formatToneProfilePercent(rawPercent, uiLanguage)
								: "—";
						const isDominant =
							toneAlignment !== null &&
							toneAlignment.dominantProfile === profile;
						return (
							<button
								key={profile}
								type="button"
								aria-pressed={isSelected}
								aria-label={formatToneProfileButtonAriaLabel(
									profile,
									profilePercent,
									uiLanguage,
								)}
								data-testid={`tone-profile-slot-${profile.toLowerCase()}`}
								onClick={() => setTargetTone(profile)}
								className={`flex cursor-pointer flex-col rounded-[12px] border px-3 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
									isSelected
										? "border-tactile bg-active shadow-tactile-sm"
										: "border-line bg-tone-slot hover:border-tactile hover:bg-active"
								}`}
							>
								<span
									className={`text-xs ${
										isSelected
											? "font-semibold text-ink"
											: "font-medium text-ink-secondary"
									}`}
								>
									{t.toneProfiles[profile]}
								</span>
								<span className="mt-0.5 text-xs font-normal tabular-nums text-ink-muted">
									{profilePercent}
								</span>
								<span
									aria-hidden="true"
									className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-line"
								>
									<span
										data-testid={`tone-profile-bar-${profile.toLowerCase()}`}
										style={{ width: `${rawPercent}%` }}
										className={`block h-full rounded-full transition-all ${
											isSelected || isDominant ? "bg-ink" : "bg-ink-muted"
										}`}
									/>
								</span>
							</button>
						);
					})}
				</div>
			</section>
		</section>
	);
}
