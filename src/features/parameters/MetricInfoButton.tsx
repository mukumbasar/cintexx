import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CopyMetricId } from "../../services/i18n";

export type InfoTooltipMetricId = CopyMetricId | "tone-alignment";

export interface MetricInfoButtonProps {
	readonly metricId: InfoTooltipMetricId;
	readonly label: string;
	readonly description: string;
	readonly ariaLabel: string;
	readonly inline?: boolean;
}

interface AnchorRect {
	readonly top: number;
	readonly bottom: number;
	readonly left: number;
	readonly width: number;
}

const VIEWPORT_HORIZONTAL_MARGIN_PX = 144;
const TOP_FLIP_THRESHOLD_PX = 120;
const ANCHOR_OFFSET_PX = 8;

export function MetricInfoButton({
	metricId,
	label,
	description,
	ariaLabel,
	inline = false,
}: MetricInfoButtonProps) {
	const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null);
	const buttonRef = useRef<HTMLButtonElement | null>(null);
	const tooltipId = useId();

	const openTooltip = useCallback(() => {
		const el = buttonRef.current;
		if (el === null) {
			return;
		}
		const rect = el.getBoundingClientRect();
		setAnchorRect({
			top: rect.top,
			bottom: rect.bottom,
			left: rect.left,
			width: rect.width,
		});
	}, []);

	const closeTooltip = useCallback(() => {
		setAnchorRect(null);
	}, []);

	useEffect(() => {
		if (anchorRect === null) {
			return;
		}
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setAnchorRect(null);
				buttonRef.current?.blur();
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [anchorRect]);

	const isOpen = anchorRect !== null;

	let tooltipStyle:
		| {
				readonly top: string;
				readonly left: string;
				readonly transform: string;
		  }
		| undefined;
	let placeBelow = false;

	if (anchorRect !== null) {
		const viewportWidth =
			typeof window !== "undefined" && window.innerWidth > 0
				? window.innerWidth
				: 1024;
		const rawCenterX = anchorRect.left + anchorRect.width / 2;
		const minCenterX = Math.min(
			VIEWPORT_HORIZONTAL_MARGIN_PX,
			viewportWidth / 2,
		);
		const maxCenterX = Math.max(
			minCenterX,
			viewportWidth - VIEWPORT_HORIZONTAL_MARGIN_PX,
		);
		const clampedLeft = Math.min(Math.max(rawCenterX, minCenterX), maxCenterX);

		placeBelow = anchorRect.top < TOP_FLIP_THRESHOLD_PX;
		const top = placeBelow
			? anchorRect.bottom + ANCHOR_OFFSET_PX
			: anchorRect.top - ANCHOR_OFFSET_PX;

		tooltipStyle = {
			top: `${Math.round(top)}px`,
			left: `${Math.round(clampedLeft)}px`,
			transform: placeBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
		};
	}

	return (
		<>
			<button
				ref={buttonRef}
				type="button"
				aria-label={ariaLabel}
				aria-describedby={isOpen ? tooltipId : undefined}
				data-testid={`metric-info-trigger-${metricId}`}
				onMouseEnter={openTooltip}
				onMouseLeave={closeTooltip}
				onFocus={openTooltip}
				onBlur={closeTooltip}
				className={`${
					inline ? "relative" : "absolute top-3 right-3 z-10"
				} inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-icon transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring`}
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.9"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="h-3.5 w-3.5"
				>
					<circle cx="12" cy="12" r="9.5" />
					<line x1="12" y1="7.5" x2="12" y2="13" />
					<circle
						cx="12"
						cy="16.5"
						r="0.75"
						fill="currentColor"
						stroke="none"
					/>
				</svg>
			</button>

			{isOpen && tooltipStyle !== undefined ? (
				<div
					id={tooltipId}
					role="tooltip"
					data-testid={`metric-info-tooltip-${metricId}`}
					data-placement={placeBelow ? "bottom" : "top"}
					style={tooltipStyle}
					className="pointer-events-none fixed z-50 w-64 max-w-[calc(100vw-2rem)] rounded-[12px] border border-tactile bg-active p-3 text-left shadow-tactile"
				>
					<p className="text-xs font-semibold text-ink">{label}</p>
					<p className="mt-1 text-xs font-normal leading-relaxed text-ink-secondary">
						{description}
					</p>
				</div>
			) : null}
		</>
	);
}
