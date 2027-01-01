import { describe, expect, it } from "vitest";
import {
	analyzeBvsSentenceDeterministic,
	BoundedLruCache,
	BVS_CACHE_KEY_PREFIX,
	BVS_MAX_SENTENCE_CHARS,
	BVS_MAX_SENTENCES,
	BVS_MIN_CONFIDENCE,
	BVS_MIN_MARGIN,
	classifyBvsSentence,
	prepareBenefitVsSpecSentences,
	scoreBenefitVsSpec,
} from "./benefitVsSpec";

describe("prepareBenefitVsSpecSentences", () => {
	it("returns empty array for empty, whitespace, and short (< 4 word) sentences", () => {
		expect(prepareBenefitVsSpecSentences("")).toEqual([]);
		expect(prepareBenefitVsSpecSentences("   \n\n  ")).toEqual([]);
		expect(
			prepareBenefitVsSpecSentences("Too short. Only three words! Hi."),
		).toEqual([]);
	});

	it("preserves decimals and en/tr abbreviations without fragmenting sentences, collapses whitespace, truncates at 400 chars, and caps at 20 sentences", () => {
		const decimalsAndAbbr =
			"Save 1.500 TL and 2.5 hours daily, e.g. via automation, i.e. zero manual work. Raporları, örn. haftalık özetler vb. tek tıkla alın.";
		const parsed = prepareBenefitVsSpecSentences(decimalsAndAbbr);
		expect(parsed).toHaveLength(2);
		expect(parsed[0]?.text).toBe(
			"Save 1.500 TL and 2.5 hours daily, e.g. via automation, i.e. zero manual work.",
		);
		expect(decimalsAndAbbr.slice(parsed[0]?.start, parsed[0]?.end)).toBe(
			parsed[0]?.text,
		);
		expect(parsed[0]?.cacheKey).toBe(
			`${BVS_CACHE_KEY_PREFIX}${parsed[0]?.text}`,
		);
		expect(parsed[1]?.text).toBe(
			"Raporları, örn. haftalık özetler vb. tek tıkla alın.",
		);
		expect(decimalsAndAbbr.slice(parsed[1]?.start, parsed[1]?.end)).toBe(
			parsed[1]?.text,
		);

		// Collapses whitespace & truncates at BVS_MAX_SENTENCE_CHARS (400 chars)
		const longSentence = `You   save   hours\t${"word ".repeat(100)}today.`;
		const truncated = prepareBenefitVsSpecSentences(longSentence);
		expect(truncated).toHaveLength(1);
		expect(truncated[0]?.text.length).toBeLessThanOrEqual(
			BVS_MAX_SENTENCE_CHARS,
		);
		expect(truncated[0]?.text.length).toBeGreaterThan(250);
		expect(truncated[0]?.text).not.toContain("  ");
		expect(truncated[0]?.cacheKey).toBe(
			`${BVS_CACHE_KEY_PREFIX}${truncated[0]?.text}`,
		);

		// Caps at first 20 valid sentences
		expect(BVS_MAX_SENTENCES).toBe(20);
		const twentyFourValid = Array.from(
			{ length: 24 },
			(_, idx) => `Sentence number ${idx + 1} has enough words.`,
		).join(" ");
		const capped = prepareBenefitVsSpecSentences(twentyFourValid);
		expect(capped).toHaveLength(BVS_MAX_SENTENCES);
		expect(capped[19]?.text).toBe("Sentence number 20 has enough words.");
	});
});

describe("scoreBenefitVsSpec", () => {
	it("ignores Neutral, low-confidence (< 0.44), and ambiguous near-tie (< 0.08 margin) predictions and returns No claims when B + S = 0", () => {
		const noClaims = scoreBenefitVsSpec([
			{ label: "neutral", confidence: 0.92, margin: 0.8 },
			{ label: "benefit", confidence: BVS_MIN_CONFIDENCE - 0.01, margin: 0.1 },
			{ label: "spec", confidence: 0.48, margin: BVS_MIN_MARGIN - 0.01 },
		]);
		expect(noClaims.verdict).toBe("No claims");
		expect(noClaims.benefitCount).toBe(0);
		expect(noClaims.specCount).toBe(0);
		expect(noClaims.benefitPercent).toBeNull();
		expect(noClaims.statDisplay).toBe("—");
		expect(noClaims.matches).toEqual([]);
	});

	it("records sentence matches only for qualifying benefit and spec classifications with valid offsets", () => {
		const scored = scoreBenefitVsSpec([
			{
				label: "benefit",
				confidence: 0.78,
				margin: 0.4,
				start: 0,
				end: 30,
				text: "You save 4 hours every week.",
			},
			{
				label: "spec",
				confidence: 0.72,
				margin: 0.35,
				start: 31,
				end: 65,
				text: "Built on WebAssembly and ONNX.",
			},
			{
				label: "neutral",
				confidence: 0.9,
				margin: 0.7,
				start: 66,
				end: 90,
				text: "Welcome to our note.",
			},
			{
				label: "benefit",
				confidence: BVS_MIN_CONFIDENCE - 0.05,
				margin: 0.2,
				start: 91,
				end: 120,
				text: "Low confidence sentence.",
			},
		]);
		expect(scored.matches).toEqual([
			{
				start: 0,
				end: 30,
				label: "benefit",
				text: "You save 4 hours every week.",
			},
			{
				start: 31,
				end: 65,
				label: "spec",
				text: "Built on WebAssembly and ONNX.",
			},
		]);
	});

	it("derives Benefit-led (>= 60%), Balanced (40–59%), and Spec-heavy (< 40%) from rounded benefitPercent", () => {
		// 3/5 = 60% -> Benefit-led
		const benefitLed = scoreBenefitVsSpec([
			{ label: "benefit", confidence: 0.8 },
			{ label: "benefit", confidence: 0.7 },
			{ label: "benefit", confidence: 0.6 },
			{ label: "spec", confidence: 0.75 },
			{ label: "spec", confidence: 0.65 },
			{ label: "neutral", confidence: 0.95 },
		]);
		expect(benefitLed.benefitPercent).toBe(60);
		expect(benefitLed.verdict).toBe("Benefit-led");
		expect(benefitLed.statDisplay).toBe("60% benefit");

		// 2/5 = 40% -> Balanced
		const balancedLower = scoreBenefitVsSpec([
			{ label: "benefit", confidence: 0.8 },
			{ label: "benefit", confidence: 0.5 },
			{ label: "spec", confidence: 0.75 },
			{ label: "spec", confidence: 0.65 },
			{ label: "spec", confidence: 0.55 },
		]);
		expect(balancedLower.benefitPercent).toBe(40);
		expect(balancedLower.verdict).toBe("Balanced");
		expect(balancedLower.statDisplay).toBe("40% benefit");

		// 1/3 = 33% -> Spec-heavy
		const specHeavy = scoreBenefitVsSpec([
			{ label: "benefit", confidence: 0.8 },
			{ label: "spec", confidence: 0.75 },
			{ label: "spec", confidence: 0.65 },
		]);
		expect(specHeavy.benefitPercent).toBe(33);
		expect(specHeavy.verdict).toBe("Spec-heavy");
		expect(specHeavy.statDisplay).toBe("33% benefit");

		// Rounding boundary: 13/22 = 59.09% -> rounds to 59 -> Balanced
		const balancedUpper = scoreBenefitVsSpec([
			...Array.from({ length: 13 }, () => ({
				label: "benefit" as const,
				confidence: 0.8,
			})),
			...Array.from({ length: 9 }, () => ({
				label: "spec" as const,
				confidence: 0.8,
			})),
		]);
		expect(balancedUpper.benefitPercent).toBe(59);
		expect(balancedUpper.verdict).toBe("Balanced");
	});
});

describe("BoundedLruCache", () => {
	it("evicts least-recently-used entries when capacity is exceeded", () => {
		const cache = new BoundedLruCache<string, number>(2);
		cache.set("a", 1);
		cache.set("b", 2);
		// Touch "a" so "b" becomes least recently used
		expect(cache.get("a")).toBe(1);
		cache.set("c", 3);

		expect(cache.size).toBe(2);
		expect(cache.get("b")).toBeUndefined();
		expect(cache.get("a")).toBe(1);
		expect(cache.get("c")).toBe(3);
	});
});

describe("classifyBvsSentence (4-label WASM NLI + deterministic fusion)", () => {
	it("extracts bilingual benefit, spec, office, pain, and pure-fluff cues with Turkish casing", () => {
		const trSpec = analyzeBvsSentenceDeterministic(
			"14 inç OLED ekranı 120 Hz yenileme hızı sunar.",
			"tr",
		);
		expect(trSpec.specHits).toBeGreaterThanOrEqual(3);
		expect(trSpec.benefitHits).toBe(0);

		const trPain = analyzeBvsSentenceDeterministic(
			"Her ay sonunda ekibiniz eksik faturaların peşinde saatler kaybediyor.",
			"tr",
		);
		expect(trPain.painHits).toBeGreaterThanOrEqual(2);

		const enFluff = analyzeBvsSentenceDeterministic(
			"We deliver holistic, world-class transformation for next-gen enterprise alignment.",
			"en",
		);
		expect(enFluff.pureFluffPenalty).toBe(2);
	});

	it("separates Benefit, Spec, office notices, pain statements, buzzword fluff, and zero-keyword semantic specs", () => {
		const benefit = classifyBvsSentence(
			"Otomatik durum raporları ile ekibiniz her hafta 6 saat zaman kazanır.",
			{ benefit: 0.34, spec: 0.33, pain: 0.12, office: 0.21 },
			"tr",
		);
		expect(benefit.label).toBe("benefit");
		expect(benefit.confidence).toBeGreaterThanOrEqual(BVS_MIN_CONFIDENCE);

		const hwSpec = classifyBvsSentence(
			"14 inç OLED ekranı 120 Hz yenileme hızı sunar.",
			{ benefit: 0.36, spec: 0.31, pain: 0.12, office: 0.21 },
			"tr",
		);
		expect(hwSpec.label).toBe("spec");
		expect(hwSpec.confidence).toBeGreaterThanOrEqual(BVS_MIN_CONFIDENCE);

		const office = classifyBvsSentence(
			"Please review the attached meeting minutes and share any schedule conflicts.",
			{ benefit: 0.35, spec: 0.31, pain: 0.12, office: 0.22 },
			"en",
		);
		expect(office.label).toBe("neutral");

		const pain = classifyBvsSentence(
			"Manuel veri girişi küçük hataları büyük maliyetlere dönüştürüyor.",
			{ benefit: 0.36, spec: 0.3, pain: 0.14, office: 0.2 },
			"tr",
		);
		expect(pain.label).toBe("neutral");

		const fluff = classifyBvsSentence(
			"We deliver holistic, world-class transformation for next-gen enterprise alignment.",
			{ benefit: 0.3, spec: 0.36, pain: 0.12, office: 0.22 },
			"en",
		);
		expect(fluff.label).toBe("neutral");

		// Pure zero-keyword semantic Spec (no deterministic hits, strong NLI passes >= 0.62 / margin >= 0.20)
		const semanticSpec = classifyBvsSentence(
			"The microservice streams binary frames over gRPC using Protocol Buffers.",
			{ benefit: 0.25, spec: 0.48, pain: 0.11, office: 0.16 },
			"en",
		);
		expect(semanticSpec.label).toBe("spec");
		expect(semanticSpec.confidence).toBeGreaterThanOrEqual(BVS_MIN_CONFIDENCE);

		// Casual Turkish chatter with zero benefit cues & modest NLI drift stays Neutral
		const casualChatter = classifyBvsSentence(
			"Uzun bültenleri okumak hepimizi yoruyor, o yüzden bu notu kısa tuttum.",
			{ benefit: 0.39, spec: 0.33, pain: 0.1, office: 0.18 },
			"tr",
		);
		expect(casualChatter.label).toBe("neutral");

		// Corporate financial announcement & spam hype stay Neutral
		const corpReport = classifyBvsSentence(
			"Yıllık gelirimiz %14 artış gösterirken operasyonel giderlerimiz yönetim kurulu hedefleri doğrultusunda gerçekleşti.",
			{ benefit: 0.43, spec: 0.25, pain: 0.13, office: 0.19 },
			"tr",
		);
		expect(corpReport.label).toBe("neutral");

		const spamHype = classifyBvsSentence(
			"ACT NOW FOR 100% FREE GUARANTEED ACCESS BEFORE THIS LIMITED TIME OFFER EXPIRES!!!",
			{ benefit: 0.38, spec: 0.33, pain: 0.09, office: 0.2 },
			"en",
		);
		expect(spamHype.label).toBe("neutral");

		const casualLunch = classifyBvsSentence(
			"Dolaba soğuk kahve ve maden suyu da koyduk, öğleden sonra rahat rahat takılırız.",
			{ benefit: 0.44, spec: 0.22, pain: 0.12, office: 0.22 },
			"tr",
		);
		expect(casualLunch.label).toBe("neutral");
	});

	it("symmetrically matches bilingual EN hyphenated & TR suffixed physical-product specs and benefits without 'led' verb false positives", () => {
		const neutralScores = {
			benefit: 0.33,
			spec: 0.33,
			pain: 0.13,
			office: 0.21,
		};

		// English physical specs (hyphenated compounds, 360-degree, Matrix LED, hybrid engine) & benefit
		const enBenefit = classifyBvsSentence(
			"Combining city agility and long-distance comfort, the new model redefines your driving experience.",
			neutralScores,
			"en",
		);
		expect(enBenefit.label).toBe("benefit");

		const enSpec = classifyBvsSentence(
			"Matrix LED headlights, 19-inch wheels, and a 1.5-liter hybrid engine deliver 180 horsepower with lower fuel consumption.",
			neutralScores,
			"en",
		);
		expect(enSpec.label).toBe("spec");

		const enAssistSpec = classifyBvsSentence(
			"Autonomous driving assist systems and a 360-degree camera come standard alongside a 12.3-inch high-resolution multimedia display.",
			neutralScores,
			"en",
		);
		expect(enAssistSpec.label).toBe("spec");

		// Turkish suffixed physical specs (inçlik, litrelik, beygirlik, 360 derece) & benefit
		const trBenefit = classifyBvsSentence(
			"Şehir içi kıvraklığı ve uzun yol konforunu birleştiren yeni model, sürüş deneyiminizi baştan tanımlıyor.",
			neutralScores,
			"tr",
		);
		expect(trBenefit.label).toBe("benefit");

		const trSpec = classifyBvsSentence(
			"Matrix LED farları, 19 inçlik jantları ve 1.5 litrelik hibrit motoruyla 180 beygirlik performans ve sınıfının en düşük yakıt tüketimlerinden birini sunuyor.",
			neutralScores,
			"tr",
		);
		expect(trSpec.label).toBe("spec");

		const trAssistSpec = classifyBvsSentence(
			"Gelişmiş otonom sürüş destek sistemleri ve 360 derece kamera ile 12.3 inçlik yüksek çözünürlüklü multimedya ekranı sunar.",
			neutralScores,
			"tr",
		);
		expect(trAssistSpec.label).toBe("spec");

		// Guard: English past-tense verb "led" and "autonomous teams" must not trigger spec cues
		const enVerbGuard = analyzeBvsSentenceDeterministic(
			"She led autonomous teams across three regions this quarter.",
			"en",
		);
		expect(enVerbGuard.specHits).toBe(0);

		// Engineering & medical hardware specs (voltage, MPPT, IP65, baud, IEC, kalibrasyon)
		const inverterSpec = analyzeBvsSentenceDeterministic(
			"The inverter accepts 600 V DC input across dual MPPT trackers with IP65 ingress protection and 9600 baud Modbus RS485 telemetry.",
			"en",
		);
		expect(inverterSpec.specHits).toBeGreaterThanOrEqual(5);

		const medSpec = analyzeBvsSentenceDeterministic(
			"Kalibrasyon prosedürü IEC 60601-1 standardına göre 1000 Hz örnekleme hızında uygulanır.",
			"tr",
		);
		expect(medSpec.specHits).toBeGreaterThanOrEqual(3);

		// Horology / mechanical frequency specs (kHz, frekans, quartz, teknik özellik)
		const watchSentence =
			"Yeni 262 kHz frekanslı yüksek hassasiyetli quartz mekanizması, akıcı saniye hareketiyle bu serinin en belirgin teknik özelliklerinden biridir.";
		const watchDet = analyzeBvsSentenceDeterministic(watchSentence, "tr");
		expect(watchDet.specHits).toBeGreaterThanOrEqual(3);
		const watchBvs = classifyBvsSentence(
			watchSentence,
			{ benefit: 0.3633, spec: 0.3136, pain: 0.1255, office: 0.1976 },
			"tr",
		);
		expect(watchBvs.label).toBe("spec");

		// Distributed systems & infrastructure specs in EN and TR
		const enInfra = analyzeBvsSentenceDeterministic(
			"Write-ahead logs stream over mTLS across Kubernetes pods monitored by Prometheus, while Kafka brokers verify SHA-256 checksums.",
			"en",
		);
		expect(enInfra.specHits).toBeGreaterThanOrEqual(5);

		const enFailover = analyzeBvsSentenceDeterministic(
			"Automated failover completes within 900 ms using Raft leader election over gRPC and HTTP/2.",
			"en",
		);
		expect(enFailover.specHits).toBeGreaterThanOrEqual(4);

		const trInfra = analyzeBvsSentenceDeterministic(
			"Konteyner kümesi Kubernetes üzerinde otomatik ölçekleme ile çalışır ve Prometheus metrikleriyle kayıt tutar.",
			"tr",
		);
		expect(trInfra.specHits).toBeGreaterThanOrEqual(4);

		const trFailover = analyzeBvsSentenceDeterministic(
			"Raft lider seçimi, otomatik yük devretme sürecini 900 ms içinde tamamlar.",
			"tr",
		);
		expect(trFailover.specHits).toBeGreaterThanOrEqual(2);

		// Guard: non-technical homographs ("raft", "parquet", "envoy") must not trigger spec cues
		const homographGuard = analyzeBvsSentenceDeterministic(
			"The diplomatic envoy walked across oak parquet floors to announce a raft of new cultural events.",
			"en",
		);
		expect(homographGuard.specHits).toBe(0);
	});
});
