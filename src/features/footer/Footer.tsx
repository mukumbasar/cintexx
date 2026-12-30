import { getUiTranslations } from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";

export function Footer() {
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const t = getUiTranslations(uiLanguage);

	return (
		<footer className="w-full shrink-0 border-t border-line bg-header px-4 py-3.5 sm:px-6 lg:px-12">
			<div className="flex w-full items-center justify-center text-center">
				<p className="text-xs font-normal leading-relaxed text-ink-muted">
					{t.footer.disclaimerBody}
				</p>
			</div>
		</footer>
	);
}
