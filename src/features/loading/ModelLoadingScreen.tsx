import { getUiTranslations } from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";
import type { WorkerInitStatus } from "../../workers/nliProtocol";
import { BrandWordmark } from "../header/Header";

interface ModelLoadingScreenProps {
	readonly status: Exclude<WorkerInitStatus, "ready">;
	readonly progress: number;
	readonly file: string | null;
	readonly errorMessage: string | null;
	readonly onRetry: () => void;
}

export function ModelLoadingScreen({
	status,
	progress,
	file,
	errorMessage,
	onRetry,
}: ModelLoadingScreenProps) {
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const t = getUiTranslations(uiLanguage);
	const safeProgress = Math.max(0, Math.min(100, Math.round(progress)));

	return (
		<div
			data-testid="model-loading-screen"
			className="flex min-h-screen flex-col items-center justify-center bg-page px-6 py-12 text-ink"
		>
			<div className="w-full max-w-md rounded-[20px] border border-tactile bg-panel p-6 shadow-tactile sm:p-8">
				<BrandWordmark className="text-2xl" />

				<p className="mt-2 text-sm font-normal text-ink-secondary">
					{t.loading.subtitle}
				</p>

				{status === "downloading" ? (
					<div className="mt-6 flex flex-col gap-2.5">
						<div className="flex items-center justify-between text-xs font-medium">
							<span className="text-ink-secondary">
								{t.loading.downloadingLabel}
							</span>
							<span
								data-testid="model-loading-progress"
								className="font-semibold text-ink"
							>
								{safeProgress}%
							</span>
						</div>

						<div
							role="progressbar"
							aria-label={t.loading.progressAriaLabel}
							aria-valuenow={safeProgress}
							aria-valuemin={0}
							aria-valuemax={100}
							className="h-2.5 w-full overflow-hidden rounded-full border border-tactile bg-subtle"
						>
							<div
								className="h-full rounded-full bg-ink transition-all duration-200"
								style={{ width: `${safeProgress}%` }}
							/>
						</div>

						{file !== null ? (
							<p className="truncate text-xs text-ink-muted">{file}</p>
						) : null}

						<p className="mt-2 text-xs text-ink-muted">
							{t.loading.privacyNote}
						</p>
					</div>
				) : (
					<div className="mt-6 flex flex-col gap-4">
						<div
							role="alert"
							className="rounded-[12px] border border-accent bg-accent-soft p-3.5 text-xs text-ink"
						>
							<p className="font-semibold">{t.loading.errorHeading}</p>
							<p className="mt-1 font-normal text-ink-secondary">
								{errorMessage ?? t.loading.defaultError}
							</p>
						</div>

						<button
							type="button"
							onClick={onRetry}
							className="inline-flex cursor-pointer items-center justify-center rounded-[12px] border border-tactile bg-active px-4 py-2 text-sm font-semibold text-ink shadow-tactile-sm transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
						>
							{t.loading.retryButton}
						</button>
					</div>
				)}
			</div>
		</div>
	);
}
