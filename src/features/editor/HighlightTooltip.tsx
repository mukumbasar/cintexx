import type {
	FlattenedHighlightSegment,
	HighlightHitMetadata,
	HighlightMetricId,
} from "../../engine/editorHighlights";
import { formatHighlightReason, getUiTranslations } from "../../services/i18n";
import type { UiLanguage } from "../../services/preferences";

export interface TooltipAnchorRect {
	readonly top: number;
	readonly bottom: number;
	readonly left: number;
	readonly width: number;
}

export interface HighlightTooltipProps {
	readonly segment: FlattenedHighlightSegment;
	readonly anchorRect: TooltipAnchorRect;
	readonly uiLanguage: UiLanguage;
	readonly spotlightMetric: HighlightMetricId | null;
}

const VIEWPORT_HORIZONTAL_MARGIN_PX = 160;
const TOP_FLIP_THRESHOLD_PX = 120;
const ANCHOR_OFFSET_PX = 8;

function orderHitsForDisplay(
	hits: readonly HighlightHitMetadata[],
	spotlightMetric: HighlightMetricId | null,
): readonly HighlightHitMetadata[] {
	if (spotlightMetric === null || hits.length <= 1) {
		return hits;
	}
	return [...hits].sort((a, b) => {
		const aMatches = a.metricId === spotlightMetric ? 0 : 1;
		const bMatches = b.metricId === spotlightMetric ? 0 : 1;
		return aMatches - bMatches;
	});
}

function getSignalDotClass(hit: HighlightHitMetadata): string {
	if (hit.signalKind === "structural") {
		return "bg-brand";
	}
	if (hit.confidence === "low") {
		return "border border-dashed border-accent bg-transparent";
	}
	return "bg-accent";
}

export function HighlightTooltip({
	segment,
	anchorRect,
	uiLanguage,
	spotlightMetric,
}: HighlightTooltipProps) {
	const t = getUiTranslations(uiLanguage);
	const orderedHits = orderHitsForDisplay(segment.hits, spotlightMetric);

	const viewportWidth =
		typeof window !== "undefined" && window.innerWidth > 0
			? window.innerWidth
			: 1024;
	const rawCenterX = anchorRect.left + anchorRect.width / 2;
	const minCenterX = Math.min(VIEWPORT_HORIZONTAL_MARGIN_PX, viewportWidth / 2);
	const maxCenterX = Math.max(
		minCenterX,
		viewportWidth - VIEWPORT_HORIZONTAL_MARGIN_PX,
	);
	const clampedLeft = Math.min(Math.max(rawCenterX, minCenterX), maxCenterX);

	const placeBelow = anchorRect.top < TOP_FLIP_THRESHOLD_PX;
	const top = placeBelow
		? anchorRect.bottom + ANCHOR_OFFSET_PX
		: anchorRect.top - ANCHOR_OFFSET_PX;

	return (
		<div
			role="tooltip"
			aria-label={t.highlights.tooltipAriaLabel}
			data-testid="editor-highlight-tooltip"
			data-placement={placeBelow ? "bottom" : "top"}
			style={{
				top: `${Math.round(top)}px`,
				left: `${Math.round(clampedLeft)}px`,
				transform: placeBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
			}}
			className="pointer-events-none fixed z-50 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-line-strong bg-panel p-2.5 text-left text-xs text-ink shadow-lg"
		>
			<ul className="flex flex-col gap-2">
				{orderedHits.map((hit) => (
					<li
						key={`${hit.metricId}-${hit.reasonKey}-${hit.confidence}`}
						data-testid="editor-highlight-tooltip-hit"
						data-metric-id={hit.metricId}
						data-signal-kind={hit.signalKind}
						data-confidence={hit.confidence}
						className="flex items-start gap-2"
					>
						<span
							aria-hidden="true"
							className={`mt-1 inline-block h-2 w-2 shrink-0 rounded-full ${getSignalDotClass(hit)}`}
						/>
						<div className="min-w-0 flex-1">
							<div className="flex flex-wrap items-center gap-1.5">
								<span className="font-semibold text-ink">
									{t.parameters.metricLabels[hit.metricId]}
								</span>
								{hit.confidence === "low" ? (
									<span className="rounded border border-dashed border-accent px-1 py-0 text-[10px] font-medium text-accent-ink">
										{t.highlights.lowConfidenceBadge}
									</span>
								) : null}
							</div>
							<p className="mt-0.5 leading-snug text-ink-secondary">
								{formatHighlightReason(hit.reasonKey, uiLanguage)}
							</p>
						</div>
					</li>
				))}
			</ul>
		</div>
	);
}
