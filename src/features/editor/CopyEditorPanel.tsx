import type { Editor, JSONContent } from "@tiptap/core";
import {
	closeHistory,
	isHistoryTransaction,
	undoDepth,
	undoNoScroll,
} from "@tiptap/pm/history";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	buildEditorHighlightSegments,
	type FlattenedHighlightSegment,
} from "../../engine/editorHighlights";
import { estimateReadingTime } from "../../engine/readingTime";
import { detectLanguage, hasLetters } from "../../engine/textHelpers";
import { debounce } from "../../services/debounce";
import { EDITOR_PERSIST_DEBOUNCE_MS } from "../../services/editorStorage";
import {
	type FileValidationErrorCode,
	MAX_IMPORT_FILE_SIZE_BYTES,
	measureUtf8ByteLength,
	type PasteValidationErrorCode,
	plainTextToTipTapDoc,
	readPlainTextFile,
	validateImportFile,
	validatePastedText,
} from "../../services/fileImport";
import {
	formatDetectedLanguageTooltip,
	formatDropError,
	formatReadingTimeDisplay,
	formatWordCountTooltip,
	getUiTranslations,
} from "../../services/i18n";
import { useAppStore } from "../../store/useAppStore";
import {
	DiagnosticHighlightsExtension,
	dispatchDiagnosticHighlights,
	findHighlightSegmentIdAtPos,
	getHighlightSegmentById,
} from "./diagnosticHighlightsExtension";
import { HighlightTooltip, type TooltipAnchorRect } from "./HighlightTooltip";

export const MAX_EDITOR_UNDO_STEPS = 3;

interface ActiveTooltipState {
	readonly segmentId: string;
	readonly anchorRect: TooltipAnchorRect;
}

const KEYBOARD_NAV_KEYS: ReadonlySet<string> = new Set([
	"ArrowLeft",
	"ArrowRight",
	"ArrowUp",
	"ArrowDown",
	"Home",
	"End",
]);

function findHighlightElement(target: EventTarget | null): HTMLElement | null {
	if (!(target instanceof Element)) {
		return null;
	}
	const match = target.closest("[data-highlight-id]");
	return match instanceof HTMLElement ? match : null;
}

function readAnchorRect(
	element: HTMLElement,
	pointer?: { readonly x: number; readonly y: number },
): TooltipAnchorRect {
	const rawRects =
		typeof element.getClientRects === "function"
			? Array.from(element.getClientRects()).filter(
					(rect) => rect.width > 0 || rect.height > 0,
				)
			: [];

	if (rawRects.length > 1) {
		if (pointer !== undefined) {
			let best = rawRects[0] as DOMRect;
			let bestScore = Number.POSITIVE_INFINITY;
			for (const rect of rawRects) {
				const dy =
					pointer.y < rect.top
						? rect.top - pointer.y
						: pointer.y > rect.bottom
							? pointer.y - rect.bottom
							: 0;
				const dx =
					pointer.x < rect.left
						? rect.left - pointer.x
						: pointer.x > rect.right
							? pointer.x - rect.right
							: 0;
				// Prioritize the exact line containing pointer.y, then horizontal proximity
				const score = dy * 1000 + dx;
				if (score < bestScore) {
					bestScore = score;
					best = rect;
				}
			}
			return {
				top: best.top,
				bottom: best.bottom,
				left: best.left,
				width: best.width,
			};
		}
		const first = rawRects[0] as DOMRect;
		return {
			top: first.top,
			bottom: first.bottom,
			left: first.left,
			width: first.width,
		};
	}

	const rect = rawRects[0] ?? element.getBoundingClientRect();
	return {
		top: rect.top,
		bottom: rect.bottom,
		left: rect.left,
		width: rect.width,
	};
}

function isSameAnchorRect(a: TooltipAnchorRect, b: TooltipAnchorRect): boolean {
	return (
		Math.round(a.top) === Math.round(b.top) &&
		Math.round(a.bottom) === Math.round(b.bottom) &&
		Math.round(a.left) === Math.round(b.left) &&
		Math.round(a.width) === Math.round(b.width)
	);
}

export function CopyEditorPanel() {
	const copyText = useAppStore((state) => state.copyText);
	const setCopyContent = useAppStore((state) => state.setCopyContent);
	const pendingExternalText = useAppStore((state) => state.pendingExternalText);
	const consumePendingExternalText = useAppStore(
		(state) => state.consumePendingExternalText,
	);
	const uiLanguage = useAppStore((state) => state.uiLanguage);
	const targetTone = useAppStore((state) => state.targetTone);
	const hoveredHighlightMetric = useAppStore(
		(state) => state.hoveredHighlightMetric,
	);
	const pinnedHighlightMetric = useAppStore(
		(state) => state.pinnedHighlightMetric,
	);
	const benefitVsSpecResult = useAppStore((state) => state.benefitVsSpecResult);
	const benefitVsSpecAnalyzedText = useAppStore(
		(state) => state.benefitVsSpecAnalyzedText,
	);
	const openingHookResult = useAppStore((state) => state.openingHookResult);
	const openingHookAnalyzedText = useAppStore(
		(state) => state.openingHookAnalyzedText,
	);
	const freshOpeningHookVerdict =
		openingHookResult !== null && openingHookAnalyzedText === copyText
			? openingHookResult.verdict
			: null;
	const activeSpotlightMetric = hoveredHighlightMetric ?? pinnedHighlightMetric;
	const t = getUiTranslations(uiLanguage);

	const initialEditorContent = useMemo<JSONContent | string>(() => {
		const { copyDoc, copyText: initialText } = useAppStore.getState();
		if (copyDoc !== null) {
			return copyDoc;
		}
		if (initialText.length > 0) {
			return plainTextToTipTapDoc(initialText);
		}
		return "";
	}, []);

	const readingTime = useMemo(() => estimateReadingTime(copyText), [copyText]);
	const hasAlphabeticCopy = useMemo(() => hasLetters(copyText), [copyText]);
	const detectedLanguage = useMemo(
		() => (hasAlphabeticCopy ? detectLanguage(copyText) : null),
		[copyText, hasAlphabeticCopy],
	);
	const languageDisplay =
		detectedLanguage === null
			? "—"
			: t.editor.detectedLanguages[detectedLanguage];

	const [isEmpty, setIsEmpty] = useState(
		() =>
			useAppStore.getState().copyText.length === 0 &&
			useAppStore.getState().copyDoc === null,
	);
	const [isDraggingFile, setIsDraggingFile] = useState(false);
	const [dropErrorCode, setDropErrorCode] = useState<
		FileValidationErrorCode | PasteValidationErrorCode | "read-failed" | null
	>(null);
	const [tooltipTarget, setTooltipTarget] = useState<ActiveTooltipState | null>(
		null,
	);
	const [remainingUndoSteps, setRemainingUndoSteps] = useState(0);

	const editorRef = useRef<Editor | null>(null);
	const highlightSegmentsRef = useRef<readonly FlattenedHighlightSegment[]>([]);
	const activeSpotlightMetricRef = useRef(activeSpotlightMetric);
	activeSpotlightMetricRef.current = activeSpotlightMetric;
	const keyboardNavActiveRef = useRef(false);
	const undoUsedSinceEditRef = useRef(0);
	const isRunningUndoRef = useRef(false);

	const syncUndoSteps = useCallback((activeEditor: Editor) => {
		if (activeEditor.isDestroyed) {
			setRemainingUndoSteps(0);
			return;
		}
		const depth = undoDepth(activeEditor.state);
		const available = Math.max(
			0,
			Math.min(depth, MAX_EDITOR_UNDO_STEPS - undoUsedSinceEditRef.current),
		);
		setRemainingUndoSteps(available);
	}, []);

	const debouncedSetCopyContent = useMemo(
		() =>
			debounce(() => {
				const activeEditor = editorRef.current;
				if (!activeEditor || activeEditor.isDestroyed) {
					return;
				}
				const nextText = activeEditor.getText({ blockSeparator: "\n\n" });
				setIsEmpty(nextText.length === 0);
				setCopyContent(
					nextText,
					nextText.length > 0 ? activeEditor.getJSON() : null,
				);
			}, EDITOR_PERSIST_DEBOUNCE_MS),
		[setCopyContent],
	);

	useEffect(() => {
		const handlePageHide = () => {
			debouncedSetCopyContent.flush();
		};
		window.addEventListener("pagehide", handlePageHide);
		return () => {
			window.removeEventListener("pagehide", handlePageHide);
			debouncedSetCopyContent.cancel();
		};
	}, [debouncedSetCopyContent]);

	const handleFileDropEvent = useCallback(
		(event: globalThis.DragEvent): boolean => {
			const files = event.dataTransfer?.files;
			if (!files || files.length === 0) {
				return false;
			}

			event.preventDefault();
			setIsDraggingFile(false);

			const file = files[0];
			if (!file) {
				return true;
			}

			const validation = validateImportFile(file);
			if (!validation.ok) {
				setDropErrorCode(validation.code);
				return true;
			}

			setDropErrorCode(null);

			void readPlainTextFile(file)
				.then((rawText) => {
					const activeEditor = editorRef.current;
					if (!activeEditor || activeEditor.isDestroyed) {
						return;
					}
					const doc = plainTextToTipTapDoc(rawText);
					activeEditor.view.dispatch(closeHistory(activeEditor.state.tr));
					activeEditor.commands.setContent(doc, { emitUpdate: true });
				})
				.catch(() => {
					setDropErrorCode("read-failed");
				});

			return true;
		},
		[],
	);

	const editor = useEditor({
		extensions: [
			StarterKit.configure({ link: { openOnClick: false } }),
			DiagnosticHighlightsExtension,
		],
		content: initialEditorContent,
		editorProps: {
			attributes: {
				role: "textbox",
				"aria-label": t.editor.ariaLabel,
				"aria-multiline": "true",
				class:
					"w-full flex-1 px-5 py-4 text-base font-normal leading-relaxed text-ink focus:outline-none",
			},
			handleDOMEvents: {
				dragover: (_view, event) => {
					if (event.dataTransfer?.types?.includes("Files")) {
						event.preventDefault();
						setIsDraggingFile(true);
						return true;
					}
					return false;
				},
				dragleave: (view, event) => {
					if (!view.dom.contains(event.relatedTarget as Node | null)) {
						setIsDraggingFile(false);
					}
					return false;
				},
				drop: (_view, event) => handleFileDropEvent(event),
			},
			handleDrop: (_view, event) => handleFileDropEvent(event),
			handlePaste: (view, event) => {
				const pastedText = event.clipboardData?.getData("text/plain") ?? "";
				if (pastedText.length === 0) {
					return false;
				}
				const pastedBytes = measureUtf8ByteLength(pastedText);
				let existingUnselectedBytes = 0;
				if (pastedBytes <= MAX_IMPORT_FILE_SIZE_BYTES) {
					const { doc, selection } = view.state;
					const totalBytes = measureUtf8ByteLength(
						doc.textBetween(0, doc.content.size, "\n\n"),
					);
					const selectedBytes =
						selection.from < selection.to
							? measureUtf8ByteLength(
									doc.textBetween(selection.from, selection.to, "\n\n"),
								)
							: 0;
					existingUnselectedBytes = Math.max(0, totalBytes - selectedBytes);
				}

				const validation = validatePastedText(
					pastedText,
					existingUnselectedBytes,
				);
				if (!validation.ok) {
					event.preventDefault();
					setDropErrorCode(validation.code);
					return true;
				}

				setDropErrorCode(null);
				return false;
			},
		},
		onCreate: ({ editor: createdEditor }) => {
			const plainText = createdEditor.getText({ blockSeparator: "\n\n" });
			setIsEmpty(plainText.length === 0);
			syncUndoSteps(createdEditor);
			if (
				plainText.length > 0 &&
				useAppStore.getState().copyText.length === 0
			) {
				setCopyContent(plainText, createdEditor.getJSON());
			}
		},
		onUpdate: ({ editor: activeEditor, transaction }) => {
			setIsEmpty(activeEditor.state.doc.content.size <= 2);
			setDropErrorCode(null);
			if (!isRunningUndoRef.current && !isHistoryTransaction(transaction)) {
				undoUsedSinceEditRef.current = 0;
			}
			syncUndoSteps(activeEditor);
			debouncedSetCopyContent();
		},
		onSelectionUpdate: ({ editor: activeEditor }) => {
			if (!keyboardNavActiveRef.current) {
				return;
			}
			keyboardNavActiveRef.current = false;

			if (!activeEditor.state.selection.empty) {
				setTooltipTarget(null);
				return;
			}

			const segmentId = findHighlightSegmentIdAtPos(
				activeEditor.state,
				activeEditor.state.selection.from,
			);
			if (segmentId === null) {
				setTooltipTarget(null);
				return;
			}

			const span = activeEditor.view.dom.querySelector(
				`[data-highlight-id="${segmentId}"]`,
			);
			if (span instanceof HTMLElement) {
				setTooltipTarget({
					segmentId,
					anchorRect: readAnchorRect(span),
				});
			} else {
				setTooltipTarget(null);
			}
		},
	});

	editorRef.current = editor;

	useEffect(() => {
		if (editor && !editor.isDestroyed) {
			editor.view.dom.setAttribute("aria-label", t.editor.ariaLabel);
		}
	}, [editor, t.editor.ariaLabel]);

	// Apply externally loaded copy (e.g. Target Tone sample text) into TipTap while
	// closing history first so the user can Undo back to their previous draft.
	useEffect(() => {
		if (pendingExternalText === null || !editor || editor.isDestroyed) {
			return;
		}
		debouncedSetCopyContent.cancel();
		const doc = plainTextToTipTapDoc(pendingExternalText.text);
		editor.view.dispatch(closeHistory(editor.state.tr));
		undoUsedSinceEditRef.current = 0;
		editor.commands.setContent(doc, { emitUpdate: false });
		const plainText = editor.getText({ blockSeparator: "\n\n" });
		setIsEmpty(plainText.length === 0);
		setDropErrorCode(null);
		setTooltipTarget(null);
		setCopyContent(plainText, plainText.length > 0 ? editor.getJSON() : null);
		syncUndoSteps(editor);
		consumePendingExternalText(pendingExternalText.id);
	}, [
		pendingExternalText,
		editor,
		debouncedSetCopyContent,
		setCopyContent,
		syncUndoSteps,
		consumePendingExternalText,
	]);

	// Recompute deterministic inline highlights on mount and on the ~250 ms
	// deterministic/editor update cycle without waiting for the ML worker.
	useEffect(() => {
		if (!editor || editor.isDestroyed) {
			highlightSegmentsRef.current = [];
			return;
		}
		// Track copyText so updates fire on the ~250 ms deterministic cycle.
		void copyText;
		const plainText = editor.getText({ blockSeparator: "\n\n" });
		const activeBenefitVsSpecMatches =
			benefitVsSpecResult !== null && benefitVsSpecAnalyzedText === plainText
				? benefitVsSpecResult.matches
				: null;
		const nextSegments = buildEditorHighlightSegments(
			editor.state.doc,
			plainText,
			undefined,
			freshOpeningHookVerdict,
			activeBenefitVsSpecMatches,
			targetTone,
		);
		highlightSegmentsRef.current = nextSegments;
		dispatchDiagnosticHighlights(
			editor,
			nextSegments,
			activeSpotlightMetricRef.current,
		);
		setTooltipTarget((current) => {
			if (current === null) {
				return null;
			}
			return getHighlightSegmentById(editor.state, current.segmentId) !== null
				? current
				: null;
		});
	}, [
		editor,
		copyText,
		freshOpeningHookVerdict,
		benefitVsSpecResult,
		benefitVsSpecAnalyzedText,
		targetTone,
	]);

	// Update spotlight styling immediately on card hover/click without re-running analysis.
	useEffect(() => {
		if (!editor || editor.isDestroyed) {
			return;
		}
		dispatchDiagnosticHighlights(
			editor,
			highlightSegmentsRef.current,
			activeSpotlightMetric,
		);
		setTooltipTarget((current) => {
			if (current === null) {
				return null;
			}
			return getHighlightSegmentById(editor.state, current.segmentId) !== null
				? current
				: null;
		});
	}, [editor, activeSpotlightMetric]);

	// Delegated hover & keyboard focus listeners on ProseMirror's root DOM element.
	useEffect(() => {
		if (!editor || editor.isDestroyed) {
			return;
		}
		const dom = editor.view.dom;

		const handleMouseOver = (event: MouseEvent) => {
			const highlightEl = findHighlightElement(event.target);
			if (highlightEl === null) {
				return;
			}
			const segmentId = highlightEl.getAttribute("data-highlight-id");
			if (segmentId === null) {
				return;
			}
			const nextAnchor = readAnchorRect(highlightEl, {
				x: event.clientX,
				y: event.clientY,
			});
			setTooltipTarget((current) => {
				if (
					current !== null &&
					current.segmentId === segmentId &&
					isSameAnchorRect(current.anchorRect, nextAnchor)
				) {
					return current;
				}
				return {
					segmentId,
					anchorRect: nextAnchor,
				};
			});
		};

		const handleMouseMove = (event: MouseEvent) => {
			const highlightEl = findHighlightElement(event.target);
			if (highlightEl === null) {
				return;
			}
			const segmentId = highlightEl.getAttribute("data-highlight-id");
			if (segmentId === null) {
				return;
			}
			const nextAnchor = readAnchorRect(highlightEl, {
				x: event.clientX,
				y: event.clientY,
			});
			setTooltipTarget((current) => {
				if (
					current === null ||
					current.segmentId !== segmentId ||
					isSameAnchorRect(current.anchorRect, nextAnchor)
				) {
					return current;
				}
				return {
					segmentId,
					anchorRect: nextAnchor,
				};
			});
		};

		const handleMouseOut = (event: MouseEvent) => {
			const fromEl = findHighlightElement(event.target);
			if (fromEl === null) {
				return;
			}
			const toEl = findHighlightElement(event.relatedTarget);
			if (
				toEl !== null &&
				toEl.getAttribute("data-highlight-id") ===
					fromEl.getAttribute("data-highlight-id")
			) {
				return;
			}
			setTooltipTarget(null);
		};

		const handleFocusCapture = (event: FocusEvent) => {
			const highlightEl = findHighlightElement(event.target);
			if (highlightEl === null) {
				return;
			}
			const segmentId = highlightEl.getAttribute("data-highlight-id");
			if (segmentId === null) {
				return;
			}
			setTooltipTarget({
				segmentId,
				anchorRect: readAnchorRect(highlightEl),
			});
		};

		const handleBlurCapture = (event: FocusEvent) => {
			const fromEl = findHighlightElement(event.target);
			const toEl = findHighlightElement(event.relatedTarget);
			if (
				fromEl !== null &&
				toEl !== null &&
				toEl.getAttribute("data-highlight-id") ===
					fromEl.getAttribute("data-highlight-id")
			) {
				return;
			}
			setTooltipTarget(null);
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setTooltipTarget(null);
				return;
			}
			if (KEYBOARD_NAV_KEYS.has(event.key)) {
				keyboardNavActiveRef.current = true;
			}
		};

		dom.addEventListener("mouseover", handleMouseOver);
		dom.addEventListener("mousemove", handleMouseMove);
		dom.addEventListener("mouseout", handleMouseOut);
		dom.addEventListener("focus", handleFocusCapture, true);
		dom.addEventListener("blur", handleBlurCapture, true);
		dom.addEventListener("keydown", handleKeyDown);

		return () => {
			dom.removeEventListener("mouseover", handleMouseOver);
			dom.removeEventListener("mousemove", handleMouseMove);
			dom.removeEventListener("mouseout", handleMouseOut);
			dom.removeEventListener("focus", handleFocusCapture, true);
			dom.removeEventListener("blur", handleBlurCapture, true);
			dom.removeEventListener("keydown", handleKeyDown);
		};
	}, [editor]);

	const activeTooltipSegment =
		tooltipTarget !== null && editor && !editor.isDestroyed
			? getHighlightSegmentById(editor.state, tooltipTarget.segmentId)
			: null;

	const handleClearAll = useCallback(() => {
		const activeEditor = editorRef.current;
		if (!activeEditor || activeEditor.isDestroyed || isEmpty) {
			return;
		}
		debouncedSetCopyContent.cancel();
		activeEditor.view.dispatch(closeHistory(activeEditor.state.tr));
		undoUsedSinceEditRef.current = 0;
		activeEditor.commands.clearContent(true);
		debouncedSetCopyContent.cancel();
		setIsEmpty(true);
		setDropErrorCode(null);
		setTooltipTarget(null);
		setCopyContent("", null);
		syncUndoSteps(activeEditor);
	}, [debouncedSetCopyContent, isEmpty, setCopyContent, syncUndoSteps]);

	const handleUndo = useCallback(() => {
		const activeEditor = editorRef.current;
		if (!activeEditor || activeEditor.isDestroyed || remainingUndoSteps <= 0) {
			return;
		}
		debouncedSetCopyContent.cancel();
		isRunningUndoRef.current = true;
		let didUndo = false;
		try {
			didUndo = undoNoScroll(activeEditor.state, (tr) => {
				activeEditor.view.dispatch(tr);
			});
		} finally {
			isRunningUndoRef.current = false;
		}
		debouncedSetCopyContent.cancel();

		if (didUndo) {
			undoUsedSinceEditRef.current = Math.min(
				MAX_EDITOR_UNDO_STEPS,
				undoUsedSinceEditRef.current + 1,
			);
			const restoredText = activeEditor.getText({ blockSeparator: "\n\n" });
			setIsEmpty(restoredText.length === 0);
			setTooltipTarget(null);
			setCopyContent(
				restoredText,
				restoredText.length > 0 ? activeEditor.getJSON() : null,
			);
		}
		syncUndoSteps(activeEditor);
	}, [
		debouncedSetCopyContent,
		remainingUndoSteps,
		setCopyContent,
		syncUndoSteps,
	]);

	const dropError =
		dropErrorCode !== null ? formatDropError(dropErrorCode, uiLanguage) : null;

	return (
		<div className="lg:relative lg:min-h-[36rem]">
			<section
				aria-label={t.editor.ariaLabel}
				className="flex h-[28rem] min-h-0 flex-col overflow-hidden rounded-[20px] border border-tactile bg-editor shadow-tactile lg:absolute lg:inset-0 lg:h-full"
			>
				<div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-toolbar px-4 py-3 sm:px-5">
					<div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-tactile bg-toolbar px-3 py-1 text-xs shadow-tactile-sm sm:text-sm">
						<div
							data-testid="reading-time-slot"
							className="flex items-center gap-1.5"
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
								<circle cx="12" cy="12" r="9" />
								<path d="M12 7v5l3 2" />
							</svg>
							<span className="font-medium text-ink-muted">
								{t.editor.readingTimeLabel}
							</span>
							<span
								data-testid="reading-time-value"
								title={formatWordCountTooltip(
									readingTime.wordCount,
									uiLanguage,
								)}
								className="rounded-[12px] border border-tactile bg-active px-2.5 py-0.5 font-semibold text-ink shadow-tactile-sm"
							>
								{formatReadingTimeDisplay(readingTime, uiLanguage)}
							</span>
						</div>

						<span
							aria-hidden="true"
							className="hidden h-3.5 w-px bg-line-strong sm:inline-block"
						/>

						<div
							data-testid="language-detection-slot"
							className="flex items-center gap-1.5"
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
								<circle cx="12" cy="12" r="9" />
								<path d="M3 12h18" />
								<path d="M12 3a14 14 0 0 1 0 18" />
								<path d="M12 3a14 14 0 0 0 0 18" />
							</svg>
							<span className="font-medium text-ink-muted">
								{t.editor.languageLabel}
							</span>
							<span
								data-testid="language-detection-value"
								title={formatDetectedLanguageTooltip(
									detectedLanguage,
									uiLanguage,
								)}
								className="rounded-[12px] border border-tactile bg-active px-2.5 py-0.5 font-semibold text-ink shadow-tactile-sm"
							>
								{languageDisplay}
							</span>
						</div>
					</div>

					<div className="inline-flex items-center gap-1 rounded-full border border-tactile bg-toolbar p-1 shadow-tactile-sm">
						<button
							type="button"
							data-testid="editor-undo-button"
							aria-label={t.editor.undoAriaLabel}
							disabled={remainingUndoSteps <= 0}
							onClick={handleUndo}
							className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-tactile bg-active px-2.5 py-1 text-xs font-medium text-ink shadow-tactile-sm transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring disabled:cursor-not-allowed disabled:border-transparent disabled:bg-transparent disabled:opacity-45 disabled:shadow-none sm:text-sm"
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
								<path d="M9 14 4 9l5-5" />
								<path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
							</svg>
							<span>{t.editor.undoButton}</span>
							{remainingUndoSteps > 0 ? (
								<span
									data-testid="editor-undo-count"
									className="rounded-full bg-badge px-1.5 py-0 text-[10px] font-semibold text-on-badge"
								>
									{remainingUndoSteps}
								</span>
							) : null}
						</button>

						<button
							type="button"
							data-testid="editor-clear-button"
							aria-label={t.editor.clearAriaLabel}
							disabled={isEmpty}
							onClick={handleClearAll}
							className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-tactile bg-active px-2.5 py-1 text-xs font-medium text-ink shadow-tactile-sm transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring disabled:cursor-not-allowed disabled:border-transparent disabled:bg-transparent disabled:opacity-45 disabled:shadow-none sm:text-sm"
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
								<path d="M3 6h18" />
								<path d="M8 6V4h8v2" />
								<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
							</svg>
							<span>{t.editor.clearButton}</span>
						</button>
					</div>
				</div>

				{dropError !== null ? (
					<div
						role="alert"
						className="flex shrink-0 items-center justify-between gap-3 border-b border-accent bg-accent-soft px-4 py-2 text-xs font-medium text-ink sm:px-5"
					>
						<span>{dropError}</span>
						<button
							type="button"
							onClick={() => setDropErrorCode(null)}
							className="cursor-pointer rounded-[12px] px-2 py-0.5 text-xs font-semibold text-ink underline decoration-accent underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ring"
						>
							{t.editor.dismissButton}
						</button>
					</div>
				) : null}

				<div
					data-testid="copy-editor-scroll-container"
					onScroll={() => setTooltipTarget(null)}
					className={`tiptap-copy-editor relative flex min-h-0 flex-1 flex-col overflow-y-auto transition-colors ${
						isDraggingFile
							? "bg-accent-soft ring-2 ring-inset ring-accent"
							: "bg-editor"
					}`}
				>
					{isEmpty ? (
						<p
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-5 top-4 text-base font-normal text-ink-muted"
						>
							{t.editor.placeholder}
						</p>
					) : null}

					<EditorContent editor={editor} className="flex flex-1 flex-col" />

					{pinnedHighlightMetric !== null &&
					activeTooltipSegment !== null &&
					tooltipTarget !== null ? (
						<HighlightTooltip
							segment={activeTooltipSegment}
							anchorRect={tooltipTarget.anchorRect}
							uiLanguage={uiLanguage}
							pinnedMetric={pinnedHighlightMetric}
						/>
					) : null}
				</div>
			</section>
		</div>
	);
}
