import { useEffect, useMemo, useRef } from "react";
import { SPAM_ML_DEBOUNCE_MS } from "./engine/spam";
import { detectLanguage } from "./engine/textHelpers";
import { CopyEditorPanel } from "./features/editor/CopyEditorPanel";
import { Footer } from "./features/footer/Footer";
import { Header } from "./features/header/Header";
import { ModelLoadingScreen } from "./features/loading/ModelLoadingScreen";
import { ParametersPanel } from "./features/parameters/ParametersPanel";
import { TermsModal } from "./features/terms/TermsModal";
import { debounce } from "./services/debounce";
import { useAppStore } from "./store/useAppStore";

function App() {
	const theme = useAppStore((state) => state.theme);
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const copyText = useAppStore((state) => state.copyText);
	const isTermsOpen = useAppStore((state) => state.isTermsOpen);
	const openTerms = useAppStore((state) => state.openTerms);
	const closeTerms = useAppStore((state) => state.closeTerms);
	const workerStatus = useAppStore((state) => state.workerStatus);
	const workerProgress = useAppStore((state) => state.workerProgress);
	const workerProgressFile = useAppStore((state) => state.workerProgressFile);
	const workerError = useAppStore((state) => state.workerError);
	const initWorker = useAppStore((state) => state.initWorker);
	const retryWorker = useAppStore((state) => state.retryWorker);
	const analyzeWithWorker = useAppStore((state) => state.analyzeWithWorker);
	const clearMlAnalysis = useAppStore((state) => state.clearMlAnalysis);

	const hasRunInitialMlRef = useRef(false);
	const prevIsTermsOpenRef = useRef(isTermsOpen);

	useEffect(() => {
		document.documentElement.dataset.theme = theme;
	}, [theme]);

	useEffect(() => {
		document.documentElement.lang = uiLanguage;
	}, [uiLanguage]);

	useEffect(() => {
		initWorker();
	}, [initWorker]);

	useEffect(() => {
		const syncFromHash = () => {
			if (window.location.hash === "#terms") {
				openTerms();
			} else if (useAppStore.getState().isTermsOpen) {
				closeTerms();
			}
		};

		syncFromHash();
		window.addEventListener("hashchange", syncFromHash);
		return () => {
			window.removeEventListener("hashchange", syncFromHash);
		};
	}, [openTerms, closeTerms]);

	useEffect(() => {
		if (prevIsTermsOpenRef.current === isTermsOpen) {
			return;
		}
		prevIsTermsOpenRef.current = isTermsOpen;
		try {
			if (isTermsOpen && window.location.hash !== "#terms") {
				window.history.replaceState(
					null,
					"",
					`${window.location.pathname}${window.location.search}#terms`,
				);
			} else if (!isTermsOpen && window.location.hash === "#terms") {
				window.history.replaceState(
					null,
					"",
					`${window.location.pathname}${window.location.search}`,
				);
			}
		} catch {
			// Ignore history restrictions in sandboxed environments
		}
	}, [isTermsOpen]);

	const debouncedAnalyzeMl = useMemo(
		() =>
			debounce((text: string) => {
				analyzeWithWorker(text, detectLanguage(text));
			}, SPAM_ML_DEBOUNCE_MS),
		[analyzeWithWorker],
	);

	useEffect(() => {
		return () => {
			debouncedAnalyzeMl.cancel();
		};
	}, [debouncedAnalyzeMl]);

	useEffect(() => {
		if (workerStatus !== "ready") {
			hasRunInitialMlRef.current = false;
			debouncedAnalyzeMl.cancel();
			return;
		}

		if (copyText.trim().length === 0) {
			hasRunInitialMlRef.current = true;
			debouncedAnalyzeMl.cancel();
			clearMlAnalysis();
			return;
		}

		// Run immediately once when the worker becomes ready with restored content;
		// debounce subsequent typing updates (~500ms).
		if (!hasRunInitialMlRef.current) {
			hasRunInitialMlRef.current = true;
			debouncedAnalyzeMl.cancel();
			analyzeWithWorker(copyText, detectLanguage(copyText));
			return;
		}

		debouncedAnalyzeMl(copyText);
	}, [
		workerStatus,
		copyText,
		analyzeWithWorker,
		clearMlAnalysis,
		debouncedAnalyzeMl,
	]);

	if (workerStatus !== "ready") {
		return (
			<ModelLoadingScreen
				status={workerStatus}
				progress={workerProgress}
				file={workerProgressFile}
				errorMessage={workerError}
				onRetry={retryWorker}
			/>
		);
	}

	return (
		<div className="flex min-h-screen flex-col gap-5 bg-page text-ink lg:gap-6">
			<Header />

			<main className="grid w-full flex-1 grid-cols-1 gap-5 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8 lg:px-12">
				<CopyEditorPanel />
				<ParametersPanel />
			</main>

			<Footer />
			<TermsModal />
		</div>
	);
}

export default App;
