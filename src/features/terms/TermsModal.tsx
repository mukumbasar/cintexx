import { useEffect, useRef } from "react";
import { getUiTranslations } from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";

export function TermsModal() {
	const isTermsOpen = useAppStore((state) => state.isTermsOpen);
	const closeTerms = useAppStore((state) => state.closeTerms);
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const t = getUiTranslations(uiLanguage);

	const closeButtonRef = useRef<HTMLButtonElement | null>(null);
	const previousFocusRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		if (!isTermsOpen) {
			return;
		}

		previousFocusRef.current =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		closeButtonRef.current?.focus();

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				closeTerms();
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			document.body.style.overflow = previousOverflow;
			previousFocusRef.current?.focus();
			previousFocusRef.current = null;
		};
	}, [isTermsOpen, closeTerms]);

	if (!isTermsOpen) {
		return null;
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
			<button
				type="button"
				tabIndex={-1}
				aria-label={t.terms.closeAriaLabel}
				data-testid="terms-modal-backdrop"
				onClick={closeTerms}
				className="fixed inset-0 cursor-default border-0 bg-black/45 p-0 backdrop-blur-[2px]"
			/>
			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby="terms-modal-title"
				aria-describedby="terms-modal-subtitle"
				data-testid="terms-modal"
				className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[20px] border border-tactile bg-panel text-ink shadow-tactile"
			>
				<div className="flex items-start justify-between gap-4 border-b border-line bg-toolbar px-6 py-4">
					<div className="space-y-1">
						<h2
							id="terms-modal-title"
							className="text-lg font-semibold tracking-tight text-ink sm:text-xl"
						>
							{t.terms.title}
						</h2>
						<p id="terms-modal-subtitle" className="text-sm text-ink-secondary">
							{t.terms.subtitle}
						</p>
					</div>

					<button
						ref={closeButtonRef}
						type="button"
						onClick={closeTerms}
						aria-label={t.terms.closeAriaLabel}
						className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-tactile bg-active text-icon shadow-tactile-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.75"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-4 w-4"
						>
							<path d="M18 6 6 18M6 6l12 12" />
						</svg>
					</button>
				</div>

				<div className="tiptap-copy-editor flex-1 space-y-4 overflow-y-auto px-6 py-5">
					{t.terms.sections.map((section, index) => (
						<section
							key={section.title}
							className="rounded-[14px] border border-line bg-editor px-4 py-3.5"
						>
							<h3 className="text-sm font-semibold text-ink">
								{index + 1}. {section.title}
							</h3>
							<p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
								{section.body}
							</p>
						</section>
					))}
				</div>
			</div>
		</div>
	);
}
