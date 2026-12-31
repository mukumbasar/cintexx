import { describe, expect, it } from "vitest";
import { analyzeBvsSentenceDeterministic } from "./benefitVsSpec";
import { analyzeOpeningHookDeterministic } from "./openingHook";
import { analyzeSensoryConcrete } from "./sensoryConcrete";
import { calibrateToneVoice } from "./toneAlignment";

describe("shared measurement & spec regex coverage across engines", () => {
	it("captures hyphenated EN compounds, TR suffixed units, and modern hardware specs consistently in Sensory, BvS, Tone, and Opening Hook", () => {
		const technicalCases: ReadonlyArray<{
			readonly text: string;
			readonly lang: "en" | "tr";
			readonly expectedAnchor: string;
		}> = [
			{
				text: "Built around a 19-inch alloy frame for durability.",
				lang: "en",
				expectedAnchor: "19-inch",
			},
			{
				text: "19 inçlik alaşım jantlar standart sunulur.",
				lang: "tr",
				expectedAnchor: "19 inçlik",
			},
			{
				text: "Delivers 5000 mAh battery capacity with 65 W charging.",
				lang: "en",
				expectedAnchor: "5000 mAh",
			},
			{
				text: "75 kWh batarya paketi 220 kW hızlı şarj destekler.",
				lang: "tr",
				expectedAnchor: "75 kWh",
			},
			{
				text: "Sustains 10 Gbps throughput and 1,200 MB/s sequential reads.",
				lang: "en",
				expectedAnchor: "10 Gbps",
			},
			{
				text: "Ekran 1000 nits parlaklık ve 326 PPI yoğunluk sunar.",
				lang: "tr",
				expectedAnchor: "1000 nits",
			},
			{
				text: "Outputs 24-bit audio at 192 kHz with 115 dB dynamic range.",
				lang: "en",
				expectedAnchor: "24-bit",
			},
			{
				text: "Kasa 5 ATM su geçirmezlik ve 320 Nm tork dayanımı sağlar.",
				lang: "tr",
				expectedAnchor: "5 ATM",
			},
			{
				text: "Operates reliably at 180 °C and 15 bar line pressure.",
				lang: "en",
				expectedAnchor: "180 °C",
			},
			{
				text: "1.500 RPM hızında 600 V gerilimle çalışır.",
				lang: "tr",
				expectedAnchor: "1.500 RPM",
			},
		];

		const neutralRaw = {
			Casual: 0.25,
			Corporate: 0.25,
			Sales: 0.25,
			Technical: 0.25,
		};
		const baselineEn = calibrateToneVoice(neutralRaw, "Simple update.", "en");
		const baselineTr = calibrateToneVoice(neutralRaw, "Kısa not.", "tr");

		for (const item of technicalCases) {
			const sensory = analyzeSensoryConcrete(item.text, item.lang);
			expect(
				sensory.matches.some(
					(m) => m.subtype === "metric" && m.text === item.expectedAnchor,
				),
				`Sensory missing metric anchor "${item.expectedAnchor}" in: ${item.text}`,
			).toBe(true);

			const bvs = analyzeBvsSentenceDeterministic(item.text, item.lang);
			expect(
				bvs.specHits,
				`BvS missing spec cue in: ${item.text}`,
			).toBeGreaterThanOrEqual(1);

			const voice = calibrateToneVoice(neutralRaw, item.text, item.lang);
			const baseline = item.lang === "tr" ? baselineTr : baselineEn;
			expect(
				voice.baseLogits.Technical,
				`Tone missing Technical boost in: ${item.text}`,
			).toBeGreaterThan(baseline.baseLogits.Technical);

			const hook = analyzeOpeningHookDeterministic(item.text, item.lang);
			expect(
				hook.flatHits,
				`Opening Hook missing tech-spec cue in: ${item.text}`,
			).toBeGreaterThanOrEqual(1);
		}
	});

	it("captures hyphenated EN/TR timeframes in Sensory & Concrete without breaking single-letter boundaries", () => {
		const en = analyzeSensoryConcrete(
			"Start a 14-day trial with a 30-minute onboarding session.",
			"en",
		);
		expect(
			en.matches.filter((m) => m.subtype === "timeframe").map((m) => m.text),
		).toEqual(["14-day", "30-minute"]);

		const tr = analyzeSensoryConcrete(
			"30 dakikalık oturum ve 14 günlük deneme süresi.",
			"tr",
		);
		expect(
			tr.matches.filter((m) => m.subtype === "timeframe").map((m) => m.text),
		).toEqual(["30 dakikalık", "14 günlük"]);
	});

	it("prevents false-positive Technical/Spec hits on lifestyle distances, revenue scales, plural bars/bits, and plain prose", () => {
		const nonSpecCases: ReadonlyArray<{
			readonly text: string;
			readonly lang: "en" | "tr";
		}> = [
			{
				text: "I ran 5 km this morning and walked 10 ft to the cafe.",
				lang: "en",
			},
			{
				text: "We raised $5M from 10k active subscribers across 3 bars.",
				lang: "en",
			},
			{
				text: "Here are 2 bits of advice for a 14-day launch plan.",
				lang: "en",
			},
			{
				text: "Sabah sahilde 5 km koştum ve 2 milyon okura ulaştık.",
				lang: "tr",
			},
		];

		const neutralRaw = {
			Casual: 0.25,
			Corporate: 0.25,
			Sales: 0.25,
			Technical: 0.25,
		};
		const baselineEn = calibrateToneVoice(neutralRaw, "Simple update.", "en");
		const baselineTr = calibrateToneVoice(neutralRaw, "Kısa not.", "tr");

		for (const item of nonSpecCases) {
			const bvs = analyzeBvsSentenceDeterministic(item.text, item.lang);
			expect(bvs.specHits, `Unexpected BvS spec hit in: ${item.text}`).toBe(0);

			const voice = calibrateToneVoice(neutralRaw, item.text, item.lang);
			const baseline = item.lang === "tr" ? baselineTr : baselineEn;
			expect(
				voice.baseLogits.Technical,
				`Unexpected Tone Technical boost in: ${item.text}`,
			).toBeCloseTo(baseline.baseLogits.Technical, 6);
		}
	});
});
