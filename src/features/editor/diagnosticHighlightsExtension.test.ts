// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { buildEditorHighlightSegments } from "../../engine/editorHighlights";
import {
	DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY,
	DiagnosticHighlightsExtension,
	dispatchDiagnosticHighlights,
	findHighlightSegmentIdAtPos,
} from "./diagnosticHighlightsExtension";

describe("DiagnosticHighlightsExtension", () => {
	it("maps existing inline decorations smoothly across live keystrokes via tr.mapping between analysis passes", () => {
		const editor = new Editor({
			extensions: [StarterKit, DiagnosticHighlightsExtension],
			content: "<p>Maybe launch soon.</p>",
		});

		try {
			const initialText = editor.getText({ blockSeparator: "\n\n" });
			const initialJson = editor.getJSON();
			const segments = buildEditorHighlightSegments(
				editor.state.doc,
				initialText,
				"en",
			);

			// With no active spotlight, zero decorations are rendered
			dispatchDiagnosticHighlights(editor, segments, null);
			expect(
				DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY.getState(
					editor.state,
				)?.decorations.find(),
			).toHaveLength(0);

			// Activating Authority renders the inline decoration without mutating document JSON
			dispatchDiagnosticHighlights(editor, segments, "authority");
			expect(editor.getJSON()).toEqual(initialJson);

			const beforeState = DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY.getState(
				editor.state,
			);
			const beforeDecos = beforeState?.decorations.find();
			expect(beforeDecos).toHaveLength(1);
			expect(beforeDecos?.[0]?.from).toBe(1);
			expect(beforeDecos?.[0]?.to).toBe(6);
			expect(
				editor.state.doc.textBetween(
					beforeDecos?.[0]?.from ?? 0,
					beforeDecos?.[0]?.to ?? 0,
				),
			).toBe("Maybe");

			// Insert "Hello " at position 1 without re-running analysis
			editor.view.dispatch(editor.state.tr.insertText("Hello ", 1));

			const mappedState = DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY.getState(
				editor.state,
			);
			const mappedDecos = mappedState?.decorations.find();
			expect(mappedDecos).toHaveLength(1);
			expect(mappedDecos?.[0]?.from).toBe(7);
			expect(mappedDecos?.[0]?.to).toBe(12);
			expect(
				editor.state.doc.textBetween(
					mappedDecos?.[0]?.from ?? 0,
					mappedDecos?.[0]?.to ?? 0,
				),
			).toBe("Maybe");

			// Caret position lookup finds the shifted segment ID
			expect(findHighlightSegmentIdAtPos(editor.state, 9)).not.toBeNull();
			expect(findHighlightSegmentIdAtPos(editor.state, 2)).toBeNull();
		} finally {
			editor.destroy();
		}
	});
});
