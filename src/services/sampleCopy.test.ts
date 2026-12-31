import { describe, expect, it } from "vitest";
import { detectLanguage } from "../engine/textHelpers";
import { TARGET_TONE_PROFILES } from "./preferences";
import { getSampleCopy } from "./sampleCopy";

describe("getSampleCopy", () => {
	it("returns distinct, non-empty, language-appropriate samples for all 4 profiles in EN and TR", () => {
		const enSamples = new Set<string>();
		const trSamples = new Set<string>();

		for (const profile of TARGET_TONE_PROFILES) {
			const enSample = getSampleCopy(profile, "en");
			const trSample = getSampleCopy(profile, "tr");

			expect(enSample.trim().length).toBeGreaterThan(80);
			expect(trSample.trim().length).toBeGreaterThan(80);
			expect(detectLanguage(enSample)).toBe("en");
			expect(detectLanguage(trSample)).toBe("tr");

			enSamples.add(enSample);
			trSamples.add(trSample);
		}

		expect(enSamples.size).toBe(TARGET_TONE_PROFILES.length);
		expect(trSamples.size).toBe(TARGET_TONE_PROFILES.length);
	});
});
