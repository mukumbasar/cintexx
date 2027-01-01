import { describe, expect, it } from "vitest";
import {
	MAX_IMPORT_FILE_SIZE_BYTES,
	measureUtf8ByteLength,
	plainTextToTipTapDoc,
	validateImportFile,
	validatePastedText,
} from "./fileImport";

describe("validateImportFile", () => {
	it("accepts .txt and .md files within the 500 KB limit", () => {
		expect(validateImportFile({ name: "draft.txt", size: 1024 })).toEqual({
			ok: true,
		});
		expect(
			validateImportFile({
				name: "CAMPAIGN.MD",
				size: MAX_IMPORT_FILE_SIZE_BYTES,
			}),
		).toEqual({ ok: true });
	});

	it("rejects unsupported file extensions", () => {
		const htmlResult = validateImportFile({ name: "page.html", size: 256 });
		expect(htmlResult.ok).toBe(false);

		const pdfResult = validateImportFile({ name: "brief.pdf", size: 256 });
		expect(pdfResult.ok).toBe(false);

		const noExtResult = validateImportFile({ name: "README", size: 256 });
		expect(noExtResult.ok).toBe(false);
	});

	it("rejects files exceeding 500 KB", () => {
		const result = validateImportFile({
			name: "huge.txt",
			size: MAX_IMPORT_FILE_SIZE_BYTES + 1,
		});
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error).toContain("500 KB");
		}
	});
});

describe("plainTextToTipTapDoc", () => {
	it("returns a single empty paragraph for empty text", () => {
		expect(plainTextToTipTapDoc("")).toEqual({
			type: "doc",
			content: [{ type: "paragraph" }],
		});
	});

	it("preserves paragraphs, CRLF line breaks, and keeps raw HTML as literal text", () => {
		const doc = plainTextToTipTapDoc(
			"First line\r\nSecond line\r\n\r\n<script>alert(1)</script> <b>bold</b>",
		);

		expect(doc).toEqual({
			type: "doc",
			content: [
				{
					type: "paragraph",
					content: [
						{ type: "text", text: "First line" },
						{ type: "hardBreak" },
						{ type: "text", text: "Second line" },
					],
				},
				{
					type: "paragraph",
					content: [
						{
							type: "text",
							text: "<script>alert(1)</script> <b>bold</b>",
						},
					],
				},
			],
		});
	});
});

describe("validatePastedText", () => {
	it("measures UTF-8 byte length accurately including multi-byte Turkish characters", () => {
		expect(measureUtf8ByteLength("")).toBe(0);
		expect(measureUtf8ByteLength("abc")).toBe(3);
		// Each of ğ, ş, İ is 2 bytes in UTF-8
		expect(measureUtf8ByteLength("ğşİ")).toBe(6);
	});

	it("accepts pasted text within the 500 KB limit and rejects oversized single or combined pastes", () => {
		expect(validatePastedText("Hello world")).toEqual({ ok: true });
		expect(validatePastedText("a".repeat(MAX_IMPORT_FILE_SIZE_BYTES))).toEqual({
			ok: true,
		});

		const singleOversized = validatePastedText(
			"a".repeat(MAX_IMPORT_FILE_SIZE_BYTES + 1),
		);
		expect(singleOversized.ok).toBe(false);
		if (!singleOversized.ok) {
			expect(singleOversized.code).toBe("paste-too-large");
			expect(singleOversized.error).toContain("500 KB");
		}

		const combinedOversized = validatePastedText(
			"a".repeat(1024),
			MAX_IMPORT_FILE_SIZE_BYTES - 512,
		);
		expect(combinedOversized.ok).toBe(false);
		if (!combinedOversized.ok) {
			expect(combinedOversized.code).toBe("paste-too-large");
		}
	});
});
