import { getUiTranslations } from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";

interface BrandWordmarkProps {
	readonly className?: string;
}

export function BrandWordmark({ className = "" }: BrandWordmarkProps) {
	return (
		<h1
			aria-label="cintexx"
			className={`font-semibold italic tracking-tight text-brand lowercase ${className}`.trim()}
		>
			<span
				aria-hidden="true"
				className="inline-flex items-baseline leading-none"
			>
				c
				<span className="relative inline-block leading-none">
					ı
					<span className="absolute top-[0.09em] left-[70%] h-[0.16em] w-[0.16em] -translate-x-1/2 rounded-full bg-accent" />
				</span>
				ntexx
			</span>
		</h1>
	);
}

export function Header() {
	const theme = useAppStore((state) => state.theme);
	const toggleTheme = useAppStore((state) => state.toggleTheme);
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const setUiLanguage = useAppStore((state) => state.setUiLanguage);
	const isDark = theme === "dark";
	const t = getUiTranslations(uiLanguage);

	return (
		<header className="w-full shrink-0 bg-header px-4 pt-5 pb-0 sm:px-6 lg:px-12 lg:pt-6">
			<div className="grid w-full grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
				<div className="flex items-center lg:justify-center">
					<BrandWordmark className="text-3xl sm:text-4xl" />
				</div>

				<div className="flex items-center justify-end">
					<div className="inline-flex items-center gap-1.5 rounded-full border border-tactile bg-toolbar p-1.5 shadow-tactile">
						<fieldset
							aria-label={t.header.languageGroupLabel}
							data-testid="ui-language-switcher"
							className="m-0 inline-flex items-center gap-0.5 border-0 p-0 text-xs font-medium sm:text-sm"
						>
							<button
								type="button"
								onClick={() => setUiLanguage("en")}
								aria-pressed={uiLanguage === "en"}
								aria-label={t.header.switchToEnglish}
								className={`cursor-pointer rounded-[12px] px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
									uiLanguage === "en"
										? "border border-tactile bg-active font-semibold text-ink shadow-tactile-sm"
										: "border border-transparent text-ink-muted hover:text-ink"
								}`}
							>
								EN
							</button>
							<button
								type="button"
								onClick={() => setUiLanguage("tr")}
								aria-pressed={uiLanguage === "tr"}
								aria-label={t.header.switchToTurkish}
								className={`cursor-pointer rounded-[12px] px-2.5 py-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring ${
									uiLanguage === "tr"
										? "border border-tactile bg-active font-semibold text-ink shadow-tactile-sm"
										: "border border-transparent text-ink-muted hover:text-ink"
								}`}
							>
								TR
							</button>
						</fieldset>

						<span
							aria-hidden="true"
							className="mx-0.5 h-4 w-px bg-line-strong"
						/>

						<button
							type="button"
							onClick={toggleTheme}
							aria-pressed={isDark}
							aria-label={
								isDark ? t.header.switchToLight : t.header.switchToDark
							}
							className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] border border-tactile bg-active px-3 py-1 text-xs font-medium text-ink shadow-tactile-sm transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring sm:text-sm"
						>
							<span
								aria-hidden="true"
								className="inline-flex h-4 w-4 items-center justify-center text-icon"
							>
								{isDark ? (
									<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="1.75"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="h-4 w-4"
									>
										<title>{t.header.lightModeIcon}</title>
										<circle cx="12" cy="12" r="4" />
										<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
									</svg>
								) : (
									<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="1.75"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="h-4 w-4"
									>
										<title>{t.header.darkModeIcon}</title>
										<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
									</svg>
								)}
							</span>
							<span>{isDark ? t.header.lightLabel : t.header.darkLabel}</span>
						</button>
					</div>
				</div>
			</div>
		</header>
	);
}
