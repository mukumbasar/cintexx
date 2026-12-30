import { type Editor, Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { type EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import {
	type FlattenedHighlightSegment,
	type HighlightMetricId,
	resolveSegmentVisualVariant,
} from "../../engine/editorHighlights";

export interface DiagnosticHighlightsPluginState {
	readonly decorations: DecorationSet;
	readonly segmentsById: ReadonlyMap<string, FlattenedHighlightSegment>;
	readonly spotlightMetric: HighlightMetricId | null;
}

export interface DiagnosticHighlightsMeta {
	readonly segments: readonly FlattenedHighlightSegment[];
	readonly spotlightMetric: HighlightMetricId | null;
}

export const DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY =
	new PluginKey<DiagnosticHighlightsPluginState>("diagnostic-highlights");

function buildDecorationsForDoc(
	doc: ProseMirrorNode,
	segments: readonly FlattenedHighlightSegment[],
	spotlightMetric: HighlightMetricId | null,
): DiagnosticHighlightsPluginState {
	if (spotlightMetric === null) {
		return {
			decorations: DecorationSet.empty,
			segmentsById: new Map(),
			spotlightMetric: null,
		};
	}

	const docSize = doc.content.size;
	const decorations: Decoration[] = [];
	const segmentsById = new Map<string, FlattenedHighlightSegment>();

	for (const segment of segments) {
		if (
			segment.from < 0 ||
			segment.from >= segment.to ||
			segment.to > docSize
		) {
			continue;
		}

		const visual = resolveSegmentVisualVariant(segment, spotlightMetric);
		if (visual === null) {
			continue;
		}

		segmentsById.set(segment.id, segment);

		const classNames = [
			"editor-highlight",
			`editor-highlight--${visual.variant}`,
		];
		if (visual.isSpotlighted) {
			classNames.push("editor-highlight--spotlight");
		}

		decorations.push(
			Decoration.inline(
				segment.from,
				segment.to,
				{
					class: classNames.join(" "),
					"data-highlight-id": segment.id,
					"data-highlight-variant": visual.variant,
					"data-highlight-spotlight": visual.isSpotlighted ? "true" : "false",
					"data-highlight-metrics": segment.metricIds.join(","),
				},
				{ segmentId: segment.id },
			),
		);
	}

	return {
		decorations: DecorationSet.create(doc, decorations),
		segmentsById,
		spotlightMetric,
	};
}

export const DiagnosticHighlightsExtension = Extension.create({
	name: "diagnosticHighlights",

	addProseMirrorPlugins() {
		return [
			new Plugin<DiagnosticHighlightsPluginState>({
				key: DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY,
				state: {
					init(): DiagnosticHighlightsPluginState {
						return {
							decorations: DecorationSet.empty,
							segmentsById: new Map(),
							spotlightMetric: null,
						};
					},
					apply(
						tr,
						value,
						_oldState,
						newState,
					): DiagnosticHighlightsPluginState {
						const meta = tr.getMeta(DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY) as
							| DiagnosticHighlightsMeta
							| undefined;

						if (meta !== undefined) {
							return buildDecorationsForDoc(
								newState.doc,
								meta.segments,
								meta.spotlightMetric,
							);
						}

						if (tr.docChanged) {
							return {
								decorations: value.decorations.map(tr.mapping, tr.doc),
								segmentsById: value.segmentsById,
								spotlightMetric: value.spotlightMetric,
							};
						}

						return value;
					},
				},
				props: {
					decorations(state) {
						return (
							DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY.getState(state)?.decorations ??
							DecorationSet.empty
						);
					},
				},
			}),
		];
	},
});

/**
 * Dispatches a view-only meta transaction updating the editor's `DecorationSet`
 * without mutating ProseMirror document content, triggering `onUpdate`, or
 * polluting undo history.
 */
export function dispatchDiagnosticHighlights(
	editor: Editor,
	segments: readonly FlattenedHighlightSegment[],
	spotlightMetric: HighlightMetricId | null,
): void {
	if (editor.isDestroyed) {
		return;
	}
	const tr = editor.state.tr
		.setMeta(DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY, {
			segments,
			spotlightMetric,
		} satisfies DiagnosticHighlightsMeta)
		.setMeta("addToHistory", false);
	editor.view.dispatch(tr);
}

export function getHighlightSegmentById(
	state: EditorState,
	segmentId: string,
): FlattenedHighlightSegment | null {
	return (
		DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY.getState(state)?.segmentsById.get(
			segmentId,
		) ?? null
	);
}

export function findHighlightSegmentIdAtPos(
	state: EditorState,
	pos: number,
): string | null {
	const pluginState = DIAGNOSTIC_HIGHLIGHTS_PLUGIN_KEY.getState(state);
	if (pluginState === undefined) {
		return null;
	}
	const found = pluginState.decorations.find(pos, pos);
	for (const decoration of found) {
		const spec = decoration.spec as { segmentId?: unknown } | undefined;
		if (typeof spec?.segmentId === "string") {
			return spec.segmentId;
		}
	}
	return null;
}
