import { getUiTranslations } from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";

export function Footer() {
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const openTerms = useAppStore((state) => state.openTerms);
	const t = getUiTranslations(uiLanguage);

	return (
		<footer className="w-full shrink-0 border-t border-line bg-header px-4 py-4 sm:px-6 lg:px-12">
			<div className="flex w-full items-center justify-center text-center">
				<p className="text-sm font-normal leading-relaxed text-ink-secondary">
					<span className="font-semibold text-ink">
						{t.footer.disclaimerLabel}
					</span>{" "}
					{t.footer.disclaimerLead}{" "}
					<button
						type="button"
						onClick={openTerms}
						aria-haspopup="dialog"
						aria-label={t.footer.disclaimerResponsibilityAriaLabel}
						data-testid="footer-terms-trigger"
						className="inline cursor-pointer border-0 bg-transparent p-0 font-normal text-ink-secondary underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-ink-secondary focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
					>
						{t.footer.disclaimerResponsibility}
					</button>
				</p>
			</div>
		</footer>
	);
}
