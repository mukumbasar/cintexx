import { getUiTranslations } from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";

export function Footer() {
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const t = getUiTranslations(uiLanguage);

	return (
		<footer className="w-full shrink-0 border-t border-line-strong bg-header px-4 py-3 sm:px-6 lg:px-12">
			<div className="flex w-full items-center justify-center text-center">
				<p className="text-xs leading-relaxed text-ink-secondary">
					<span className="font-semibold text-ink">
						{t.footer.disclaimerLabel}
					</span>{" "}
					{t.footer.disclaimerBody}
				</p>
			</div>
		</footer>
	);
}
