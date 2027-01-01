import type { AuthorityResult, AuthorityVerdict } from "../engine/authority";
import type {
	BenefitVsSpecResult,
	BenefitVsSpecVerdict,
} from "../engine/benefitVsSpec";
import type {
	HighlightHitMetadata,
	HighlightReasonKey,
} from "../engine/editorHighlights";
import type { EgoRatioResult, EgoVerdict } from "../engine/egoRatio";
import type {
	OpeningHookResult,
	OpeningHookVerdict,
} from "../engine/openingHook";
import type {
	PassiveVoiceResult,
	PassiveVoiceVerdict,
} from "../engine/passiveVoice";
import {
	READABILITY_THRESHOLDS,
	type ReadabilityResult,
	type ReadabilityVerdict,
} from "../engine/readability";
import type { ReadingTimeResult } from "../engine/readingTime";
import type {
	SensoryConcreteResult,
	SensoryConcreteVerdict,
} from "../engine/sensoryConcrete";
import type { SpamAnalysisResult, SpamVerdict } from "../engine/spam";
import {
	detectLanguage,
	type SupportedLanguage,
	tokenizeWords,
} from "../engine/textHelpers";
import type {
	ToneAlignmentDriver,
	ToneAlignmentResult,
	ToneMetricKey,
	ToneProfile,
} from "../engine/toneAlignment";
import type {
	FileValidationErrorCode,
	PasteValidationErrorCode,
} from "./fileImport";
import type { TargetToneProfile, UiLanguage } from "./preferences";

export type CopyMetricId =
	| "ego-ratio"
	| "authority"
	| "passive-voice"
	| "sensory-concrete"
	| "readability"
	| "spam"
	| "benefit-vs-spec"
	| "opening-hook";

export interface TermsSection {
	readonly title: string;
	readonly body: string;
}

export interface UiTranslations {
	readonly header: {
		readonly subtitle: string;
		readonly switchToLight: string;
		readonly switchToDark: string;
		readonly lightModeIcon: string;
		readonly darkModeIcon: string;
		readonly lightLabel: string;
		readonly darkLabel: string;
		readonly languageGroupLabel: string;
		readonly switchToEnglish: string;
		readonly switchToTurkish: string;
		readonly termsLabel: string;
		readonly termsAriaLabel: string;
	};
	readonly loading: {
		readonly subtitle: string;
		readonly downloadingLabel: string;
		readonly progressAriaLabel: string;
		readonly privacyNote: string;
		readonly errorHeading: string;
		readonly defaultError: string;
		readonly retryButton: string;
	};
	readonly editor: {
		readonly ariaLabel: string;
		readonly readingTimeLabel: string;
		readonly languageLabel: string;
		readonly detectedLanguageTooltipEmpty: string;
		readonly targetToneLabel: string;
		readonly targetToneAriaLabel: string;
		readonly placeholder: string;
		readonly dismissButton: string;
		readonly undoButton: string;
		readonly undoAriaLabel: string;
		readonly undoEmptyTooltip: string;
		readonly clearButton: string;
		readonly clearAriaLabel: string;
		readonly dropErrors: {
			readonly "unsupported-type": string;
			readonly "file-too-large": string;
			readonly "paste-too-large": string;
			readonly readFailed: string;
		};
		readonly detectedLanguages: Readonly<Record<SupportedLanguage, string>>;
	};
	readonly parameters: {
		readonly sectionAriaLabel: string;
		readonly heading: string;
		readonly countLabel: string;
		readonly awaitingAnalysis: string;
		readonly analyzing: string;
		readonly metricLabels: Readonly<Record<CopyMetricId, string>>;
		readonly metricDescriptions: Readonly<Record<CopyMetricId, string>>;
		readonly toneSectionAriaLabel: string;
		readonly toneHeading: string;
		readonly toneDescription: string;
		readonly toneInfoAriaLabel: string;
		readonly targetPrefix: string;
		readonly tonePlaceholder: string;
		readonly sampleButton: string;
		readonly copyReportButton: string;
		readonly copyReportAriaLabel: string;
		readonly copyReportCopied: string;
		readonly copyReportFailed: string;
		readonly copyReportEmptyTitle: string;
		readonly copyReportPendingTitle: string;
		readonly copyReportReadyTitle: string;
	};
	readonly exportReport: {
		readonly title: string;
		readonly originalCopyHeading: string;
		readonly overviewHeading: string;
		readonly detectedLanguageLabel: string;
		readonly wordCountLabel: string;
		readonly readingTimeLabel: string;
		readonly targetToneLabel: string;
		readonly toneAlignmentHeading: string;
		readonly verdictLabel: string;
		readonly alignmentScoreLabel: string;
		readonly detectedVoiceLabel: string;
		readonly diagnosticDriverLabel: string;
		readonly voiceBreakdownLabel: string;
		readonly metricsHeading: string;
		readonly flaggedLabel: string;
		readonly anchorsLabel: string;
		readonly buzzwordsLabel: string;
		readonly longSentencesLabel: string;
		readonly claimsLabel: string;
		readonly benefitClaimLabel: string;
		readonly specClaimLabel: string;
		readonly possibleTag: string;
	};
	readonly footer: {
		readonly disclaimerLabel: string;
		readonly disclaimerLead: string;
		readonly disclaimerResponsibility: string;
		readonly disclaimerResponsibilityAriaLabel: string;
	};
	readonly terms: {
		readonly title: string;
		readonly subtitle: string;
		readonly closeButton: string;
		readonly closeAriaLabel: string;
		readonly sections: readonly TermsSection[];
	};
	readonly toneProfiles: Readonly<Record<TargetToneProfile, string>>;
	readonly verdicts: {
		readonly ego: Readonly<Record<EgoVerdict, string>>;
		readonly authority: Readonly<Record<AuthorityVerdict, string>>;
		readonly passive: Readonly<Record<PassiveVoiceVerdict, string>>;
		readonly sensory: Readonly<Record<SensoryConcreteVerdict, string>>;
		readonly readability: Readonly<Record<ReadabilityVerdict, string>>;
		readonly spam: Readonly<Record<SpamVerdict, string>>;
		readonly benefitVsSpec: Readonly<Record<BenefitVsSpecVerdict, string>>;
		readonly openingHook: Readonly<Record<OpeningHookVerdict, string>>;
	};
	readonly highlights: {
		readonly tooltipAriaLabel: string;
		readonly lowConfidenceBadge: string;
		readonly spotlightPinnedLabel: string;
		readonly spotlightActionHint: string;
		readonly driverHighlightTitle: string;
		readonly tipLabel: string;
		readonly reasons: Readonly<Record<HighlightReasonKey, string>>;
		readonly tips: Readonly<Partial<Record<HighlightReasonKey, string>>>;
	};
}

const EN_TRANSLATIONS: UiTranslations = {
	header: {
		subtitle: "Real-time copywriting and tone diagnostics",
		switchToLight: "Switch to light theme",
		switchToDark: "Switch to dark theme",
		lightModeIcon: "Light mode icon",
		darkModeIcon: "Dark mode icon",
		lightLabel: "Light",
		darkLabel: "Dark",
		languageGroupLabel: "Interface language",
		switchToEnglish: "Switch interface language to English",
		switchToTurkish: "Switch interface language to Turkish",
		termsLabel: "Terms",
		termsAriaLabel: "Open Terms of Use and Disclaimer",
	},
	loading: {
		subtitle:
			"Preparing the client-side English & Turkish diagnostics model in your browser.",
		downloadingLabel: "Downloading model",
		progressAriaLabel: "Model download progress",
		privacyNote:
			"100% client-side — your copy never leaves your device, and model weights are cached locally after the first load.",
		errorHeading: "Unable to load the ML model",
		defaultError: "Check your internet connection and try again.",
		retryButton: "Retry",
	},
	editor: {
		ariaLabel: "Copy editor",
		readingTimeLabel: "Reading Time",
		languageLabel: "Language",
		detectedLanguageTooltipEmpty: "Detected copy language",
		targetToneLabel: "Target Tone",
		targetToneAriaLabel: "Target Tone Profile",
		placeholder:
			"Write or paste English or Turkish copy here, or drop a .txt / .md file (up to 500 KB)...",
		dismissButton: "Dismiss",
		undoButton: "Undo",
		undoAriaLabel: "Undo last edit (up to 3 steps)",
		undoEmptyTooltip: "Nothing to undo",
		clearButton: "Clear",
		clearAriaLabel: "Clear all editor content",
		dropErrors: {
			"unsupported-type":
				"Unsupported file type. Please drop a .txt or .md file.",
			"file-too-large":
				"File exceeds the 500 KB limit. Please choose a smaller file.",
			"paste-too-large":
				"Pasted text exceeds the 500 KB limit. Please paste a shorter excerpt.",
			readFailed: "Unable to read the dropped file.",
		},
		detectedLanguages: {
			en: "English",
			tr: "Turkish",
		},
	},
	parameters: {
		sectionAriaLabel: "Copy diagnostics parameters",
		heading: "Copy Metrics",
		countLabel: "8 parameters",
		awaitingAnalysis: "Awaiting analysis",
		analyzing: "Analyzing...",
		metricLabels: {
			"ego-ratio": "Ego Ratio",
			authority: "Authority",
			"passive-voice": "Passive Voice",
			"sensory-concrete": "Sensory & Concrete",
			readability: "Readability",
			spam: "Spam",
			"benefit-vs-spec": "Benefit vs. Spec",
			"opening-hook": "Opening Hook",
		},
		metricDescriptions: {
			"ego-ratio":
				"Measures reader focus ('you') vs. self-focus ('I'/'we') across the full draft, giving extra weight to your opening sentences.",
			authority:
				"Detects hedging words, qualifiers, and softeners across the full draft that weaken conviction and certainty.",
			"passive-voice":
				"Flags passive verb constructions across the full draft that obscure who performs the action and slow momentum.",
			"sensory-concrete":
				"Contrasts concrete proof (numbers, currencies, timeframes, units) against vague corporate buzzwords across the full draft.",
			readability:
				"Measures average sentence length across the full draft and flags long sentences (25+ words in EN, 20+ in TR) that raise reading friction.",
			spam: "Evaluates deliverability and trust risk by combining full-text promotional triggers with AI phishing and hype detection (first 3,000 chars; min 4 words).",
			"benefit-vs-spec":
				"Classifies claims into customer outcomes (benefits) vs. technical features (specs) across the first 20 valid sentences (min 4 words; up to 400 chars per sentence).",
			"opening-hook":
				"Evaluates your first 1–3 sentences (up to 500 chars; min 3 words) to see whether they open with a clear problem, a promise, or a flat intro.",
		},
		toneSectionAriaLabel: "Tone Alignment",
		toneHeading: "Tone Alignment",
		toneDescription:
			"Synthesizes all 8 copy metrics with AI voice classification (first 3,000 chars) against your Target Tone. Spam risk caps alignment at 58/100.",
		toneInfoAriaLabel: "About Tone Alignment",
		targetPrefix: "Target",
		tonePlaceholder:
			"Tone synthesis across all 8 copy metrics will appear here.",
		sampleButton: "Sample",
		copyReportButton: "Copy Report",
		copyReportAriaLabel: "Copy text and analysis report",
		copyReportCopied: "Copied",
		copyReportFailed: "Copy failed",
		copyReportEmptyTitle: "Enter copy to copy the analysis report",
		copyReportPendingTitle: "Wait for analysis to finish before copying",
		copyReportReadyTitle:
			"Copy draft and full diagnostics as formatted text (up to 12 flagged items per metric, 96 chars each)",
	},
	exportReport: {
		title: "cintexx — Copy Analysis Report",
		originalCopyHeading: "Original Copy",
		overviewHeading: "Overview",
		detectedLanguageLabel: "Detected Language",
		wordCountLabel: "Word Count",
		readingTimeLabel: "Reading Time",
		targetToneLabel: "Target Tone",
		toneAlignmentHeading: "Tone Alignment",
		verdictLabel: "Verdict",
		alignmentScoreLabel: "Alignment Score",
		detectedVoiceLabel: "Detected Voice",
		diagnosticDriverLabel: "Driver",
		voiceBreakdownLabel: "Profile Breakdown",
		metricsHeading: "Copy Metrics (8)",
		flaggedLabel: "Flagged",
		anchorsLabel: "Anchors",
		buzzwordsLabel: "Buzzwords",
		longSentencesLabel: "Long sentences",
		claimsLabel: "Classified sentences",
		benefitClaimLabel: "Benefit",
		specClaimLabel: "Spec",
		possibleTag: "possible",
	},
	footer: {
		disclaimerLabel: "Disclaimer:",
		disclaimerLead:
			"cintexx provides automated heuristic and AI estimates for informational purposes only, with no guarantees of accuracy or outcomes.",
		disclaimerResponsibility:
			"You are solely responsible for any copy you publish or send and its consequences.",
		disclaimerResponsibilityAriaLabel:
			"You are solely responsible for any copy you publish or send and its consequences — open Terms of Use and Disclaimer",
	},
	terms: {
		title: "Terms of Use & Disclaimer",
		subtitle: "By using cintexx, you agree to the terms below.",
		closeButton: "Close",
		closeAriaLabel: "Close Terms of Use and Disclaimer",
		sections: [
			{
				title: "Nature of the Service",
				body: "cintexx is a free, client-side diagnostic tool that generates automated rule-based and machine-learning estimates for informational and editing assistance only. Its outputs do not constitute legal, regulatory, compliance, marketing, PR, or professional advice.",
			},
			{
				title: 'No Warranties ("As Is")',
				body: 'The tool is provided "as is" and "as available" without warranties of any kind, express or implied. Heuristic rules and AI models can misread context, culture, or nuance and may produce inaccurate scores, false positives, or false negatives. cintexx does not guarantee email deliverability, spam-filter clearance, conversions, engagement, or any specific outcome.',
			},
			{
				title: "User Responsibility",
				body: "You are solely responsible for reviewing, verifying, and deciding whether to use, publish, or send any copy—regardless of the scores shown. You remain solely responsible for ensuring your content complies with applicable laws, platform rules, industry regulations, and third-party rights.",
			},
			{
				title: "Limitation of Liability",
				body: "To the maximum extent permitted by applicable law, the creator and operator of cintexx shall not be liable for any direct, indirect, incidental, consequential, special, reputational, financial, or data loss arising from your use of, reliance on, or inability to use the tool.",
			},
			{
				title: "Privacy & Local Processing",
				body: "Copy analysis runs 100% client-side in your browser; your text and diagnostics are never transmitted to a server. Drafts and interface preferences are stored only in your browser's local storage (localStorage). You are responsible for backing up important drafts and clearing local data on shared or public devices.",
			},
			{
				title: "Ownership & Changes",
				body: "You retain full ownership of the copy you write or import. cintexx may be updated, modified, or discontinued at any time without prior notice. Continued use of the site after changes to these terms constitutes acceptance of the updated terms.",
			},
		],
	},
	toneProfiles: {
		Casual: "Casual",
		Corporate: "Corporate",
		Sales: "Sales",
		Technical: "Technical",
	},
	verdicts: {
		ego: {
			"You-led": "You-led",
			Balanced: "Balanced",
			"I-heavy": "I-heavy",
			"We-heavy": "We-heavy",
			"No pronouns": "No pronouns",
		},
		authority: {
			Strong: "Strong",
			Moderate: "Moderate",
			Weak: "Weak",
		},
		passive: {
			Active: "Active",
			Mixed: "Mixed",
			"Passive-heavy": "Passive-heavy",
		},
		sensory: {
			Concrete: "Concrete",
			Mixed: "Mixed",
			"Too abstract": "Too abstract",
			Neutral: "Neutral",
		},
		readability: {
			Easy: "Easy",
			Moderate: "Moderate",
			Dense: "Dense",
		},
		spam: {
			Clean: "Clean",
			Caution: "Caution",
			"Spam risk": "Spam risk",
		},
		benefitVsSpec: {
			"Benefit-led": "Benefit-led",
			Balanced: "Balanced",
			"Spec-heavy": "Spec-heavy",
			"No claims": "No claims",
		},
		openingHook: {
			Pain: "Problem",
			Promise: "Promise",
			"Flat intro": "Flat intro",
		},
	},
	highlights: {
		tooltipAriaLabel: "Highlight diagnostic details",
		lowConfidenceBadge: "Possible",
		spotlightPinnedLabel: "Pinned",
		spotlightActionHint: "Hover or click to highlight in editor",
		driverHighlightTitle: "Click to spotlight this metric in the editor",
		tipLabel: "Tip",
		reasons: {
			"ego-sender-singular-pronoun": "Singular sender pronoun (I focus)",
			"ego-sender-singular-pronoun-opening":
				"Singular sender pronoun (I focus) in opening (1.5×)",
			"ego-sender-plural-pronoun": "Plural sender pronoun (We focus)",
			"ego-sender-plural-pronoun-opening":
				"Plural sender pronoun (We focus) in opening (1.5×)",
			"ego-reader-pronoun": "Reader pronoun (You focus)",
			"ego-reader-pronoun-opening":
				"Reader pronoun (You focus) in opening (1.5×)",
			"ego-tr-sender-singular-verb":
				"Turkish 1st-person singular verb ending (I focus)",
			"ego-tr-sender-singular-verb-opening":
				"Turkish 1st-person singular verb ending (I focus) in opening (1.5×)",
			"ego-tr-sender-plural-verb":
				"Turkish 1st-person plural verb ending (We focus)",
			"ego-tr-sender-plural-verb-opening":
				"Turkish 1st-person plural verb ending (We focus) in opening (1.5×)",
			"ego-tr-reader-verb": "Turkish 2nd-person ending (reader focus)",
			"ego-tr-reader-verb-opening":
				"Turkish 2nd-person ending (reader focus) in opening (1.5×)",
			"authority-qualifier": "Qualifier softens certainty",
			"authority-tentative-framing": "Tentative phrasing weakens conviction",
			"authority-softener": "Softening phrase reduces authority",
			"authority-tr-negative-possibility":
				"Negative possibility (-mAyAbilir) softens certainty",
			"authority-tr-possibility-interrogative":
				"Possible hedge (interrogative -(y)Abilir)",
			"authority-tr-possibility":
				"Possible hedge (-(y)Abilir may express ability or possibility)",
			"passive-voice-en": "Passive voice construction obscures the actor",
			"passive-voice-tr": "Turkish passive verb suffix obscures the actor",
			"sensory-anchor-currency": "Concrete currency anchor",
			"sensory-anchor-percentage": "Concrete percentage anchor",
			"sensory-anchor-timeframe": "Concrete timeframe anchor",
			"sensory-anchor-metric": "Concrete metric / unit anchor",
			"sensory-anchor-number": "Concrete numeric anchor",
			"sensory-buzzword": "Vague corporate buzzword weakens concreteness",
			"readability-long-sentence": "Long sentence slows readability",
			"spam-phrase": "Promotional spam trigger phrase",
			"spam-excessive-punctuation": "Excessive punctuation increases spam risk",
			"spam-all-caps": "ALL CAPS shouting reduces trust and deliverability",
			"spam-word-repetition":
				"Repeated word flooding reduces trust and readability",
			"spam-gibberish":
				"Key-mash or repetitive character stuffing looks like spam",
			"opening-hook-pain": "Opening hook leads with a clear problem",
			"opening-hook-promise": "Opening hook leads with a compelling promise",
			"opening-hook-flat":
				"Flat opening — consider leading with a clearer problem or promise",
			"opening-hook-flat-neutral":
				"Neutral opening — standard for this target tone",
			"opening-hook-pending": "Opening window evaluated for hook strength",
			"benefit-vs-spec-benefit":
				"Customer benefit claim (outcome or value focus)",
			"benefit-vs-spec-spec":
				"Technical spec claim (feature or specification focus)",
		},
		tips: {
			"authority-qualifier":
				"Remove the qualifier and state the claim directly.",
			"authority-tentative-framing":
				"Drop the tentative lead-in to sound more decisive.",
			"authority-softener": "Replace with direct, clear wording.",
			"authority-tr-negative-possibility":
				"Use a definitive statement if the outcome is certain.",
			"authority-tr-possibility-interrogative":
				"Confirm whether this is a direct request or an avoidable hedge.",
			"authority-tr-possibility":
				"Clarify if you mean capability; otherwise state it directly.",
			"passive-voice-en": "Name the actor and switch to an active verb.",
			"passive-voice-tr": "Make the subject explicit with an active verb.",
			"sensory-buzzword":
				"Replace with a concrete number, timeframe, or observable detail.",
			"readability-long-sentence":
				"Split into two shorter sentences for easier scanning.",
			"spam-phrase": "Rewrite calmly without hype or urgency clichés.",
			"spam-excessive-punctuation": "Keep punctuation to a single mark.",
			"spam-all-caps": "Use standard sentence casing instead of ALL CAPS.",
			"spam-word-repetition":
				"Remove repeated words to keep the message clean.",
			"spam-gibberish": "Remove key-mash or repeated character stuffing.",
			"opening-hook-flat":
				"Open with the reader's core problem or concrete outcome.",
			"benefit-vs-spec-spec":
				"Tie this technical detail to a clear customer outcome.",
			"benefit-vs-spec-benefit":
				"Replace marketing framing with concrete system specs for Technical copy.",
		},
	},
};

const TR_TRANSLATIONS: UiTranslations = {
	header: {
		subtitle: "Gerçek zamanlı metin yazarlığı ve ton analizi",
		switchToLight: "Açık temaya geç",
		switchToDark: "Koyu temaya geç",
		lightModeIcon: "Açık tema simgesi",
		darkModeIcon: "Koyu tema simgesi",
		lightLabel: "Açık",
		darkLabel: "Koyu",
		languageGroupLabel: "Arayüz dili",
		switchToEnglish: "Arayüz dilini İngilizce yap",
		switchToTurkish: "Arayüz dilini Türkçe yap",
		termsLabel: "Koşullar",
		termsAriaLabel: "Kullanım Koşulları ve Sorumluluk Reddini aç",
	},
	loading: {
		subtitle:
			"İstemci taraflı İngilizce ve Türkçe analiz modeli tarayıcınızda hazırlanıyor.",
		downloadingLabel: "Model indiriliyor",
		progressAriaLabel: "Model indirme ilerlemesi",
		privacyNote:
			"%100 istemci taraflı — metniniz cihazınızdan asla çıkmaz ve model dosyaları ilk yüklemeden sonra yerel olarak önbelleğe alınır.",
		errorHeading: "Yapay zeka modeli yüklenemedi",
		defaultError: "İnternet bağlantınızı kontrol edip tekrar deneyin.",
		retryButton: "Tekrar Dene",
	},
	editor: {
		ariaLabel: "Metin editörü",
		readingTimeLabel: "Okuma Süresi",
		languageLabel: "Dil",
		detectedLanguageTooltipEmpty: "Algılanan metin dili",
		targetToneLabel: "Hedef Ton",
		targetToneAriaLabel: "Hedef Ton Profili",
		placeholder:
			"İngilizce veya Türkçe metninizi buraya yazın ya da yapıştırın, veya bir .txt / .md dosyası bırakın (en fazla 500 KB)...",
		dismissButton: "Kapat",
		undoButton: "Geri Al",
		undoAriaLabel: "Son değişikliği geri al (en fazla 3 adım)",
		undoEmptyTooltip: "Geri alınacak değişiklik yok",
		clearButton: "Temizle",
		clearAriaLabel: "Tüm editör içeriğini temizle",
		dropErrors: {
			"unsupported-type":
				"Desteklenmeyen dosya türü. Lütfen bir .txt veya .md dosyası bırakın.",
			"file-too-large":
				"Dosya 500 KB sınırını aşıyor. Lütfen daha küçük bir dosya seçin.",
			"paste-too-large":
				"Yapıştırılan metin 500 KB sınırını aşıyor. Lütfen daha kısa bir bölüm yapıştırın.",
			readFailed: "Bırakılan dosya okunamadı.",
		},
		detectedLanguages: {
			en: "İngilizce",
			tr: "Türkçe",
		},
	},
	parameters: {
		sectionAriaLabel: "Metin analiz parametreleri",
		heading: "Metin Metrikleri",
		countLabel: "8 parametre",
		awaitingAnalysis: "Analiz bekleniyor",
		analyzing: "Analiz ediliyor...",
		metricLabels: {
			"ego-ratio": "Ego Oranı",
			authority: "Otorite",
			"passive-voice": "Edilgen Ses",
			"sensory-concrete": "Somutluk",
			readability: "Okunabilirlik",
			spam: "Spam",
			"benefit-vs-spec": "Fayda / Özellik",
			"opening-hook": "Açılış Kancası",
		},
		metricDescriptions: {
			"ego-ratio":
				"Tüm metinde okur odağını ('siz') gönderen odağıyla ('ben'/'biz') karşılaştırır; açılış cümlelerine ekstra ağırlık verir.",
			authority:
				"Tüm metinde kesinliği ve ikna gücünü zayıflatan çekingen ifadeleri, yumuşatıcıları ve olasılık eklerini tespit eder.",
			"passive-voice":
				"Tüm metinde eylemi yapanı belirsizleştiren ve anlatım temposunu düşüren edilgen fiil yapılarını işaretler.",
			"sensory-concrete":
				"Tüm metinde somut kanıtları (sayılar, para birimleri, süreler, ölçüler) belirsiz kurumsal klişelerle karşılaştırır.",
			readability:
				"Tüm metinde ortalama cümle uzunluğunu ölçer ve okuma akıcılığını zorlaştıran uzun cümleleri (EN 25+, TR 20+ kelime) işaretler.",
			spam: "Tüm metindeki promosyonel ve biçimsel tetikleyicileri yapay zeka destekli spam analiziyle birleştirerek güven riskini ölçer (yapay zeka ilk 3.000 karakterde; en az 4 kelimede çalışır).",
			"benefit-vs-spec":
				"Metindeki iddiaları müşteri faydası (sonuç) ve teknik özellik (detay) olarak sınıflandırır; ilk 20 geçerli cümleyi değerlendirir (en az 4 kelime; cümle başına en fazla 400 karakter).",
			"opening-hook":
				"İlk 1–3 cümleyi (en fazla 500 karakter; en az 3 kelime) inceleyerek metnin net bir sorunla mı, güçlü bir vaatle mi yoksa düz bir girişle mi açıldığını değerlendirir.",
		},
		toneSectionAriaLabel: "Ton Uyumu",
		toneHeading: "Ton Uyumu",
		toneDescription:
			"8 metin metriğini yapay zeka ses sınıflandırmasıyla (ilk 3.000 karakter) birleştirerek Hedef Ton uyumunu hesaplar. Spam riski uyumu 58/100 ile sınırlar.",
		toneInfoAriaLabel: "Ton Uyumu hakkında bilgi",
		targetPrefix: "Hedef",
		tonePlaceholder:
			"8 metin metriğinin tamamından elde edilen ton sentezi burada görünecektir.",
		sampleButton: "Örnek",
		copyReportButton: "Raporu Kopyala",
		copyReportAriaLabel: "Metni ve analiz raporunu kopyala",
		copyReportCopied: "Kopyalandı",
		copyReportFailed: "Kopyalanamadı",
		copyReportEmptyTitle: "Analiz raporunu kopyalamak için metin girin",
		copyReportPendingTitle:
			"Kopyalamadan önce analizin tamamlanmasını bekleyin",
		copyReportReadyTitle:
			"Taslağı ve tüm analiz sonuçlarını metin olarak kopyala (metrik başına en fazla 12 işaretli ifade, 96 karakter)",
	},
	exportReport: {
		title: "cintexx — Metin Analiz Raporu",
		originalCopyHeading: "Orijinal Metin",
		overviewHeading: "Genel Bakış",
		detectedLanguageLabel: "Algılanan Dil",
		wordCountLabel: "Kelime Sayısı",
		readingTimeLabel: "Okuma Süresi",
		targetToneLabel: "Hedef Ton",
		toneAlignmentHeading: "Ton Uyumu",
		verdictLabel: "Sonuç",
		alignmentScoreLabel: "Uyum Skoru",
		detectedVoiceLabel: "Algılanan Ses",
		diagnosticDriverLabel: "Ana Etken",
		voiceBreakdownLabel: "Profil Dağılımı",
		metricsHeading: "Metin Metrikleri (8)",
		flaggedLabel: "İşaretlenenler",
		anchorsLabel: "Somut veriler",
		buzzwordsLabel: "Klişeler",
		longSentencesLabel: "Uzun cümleler",
		claimsLabel: "Sınıflandırılan cümleler",
		benefitClaimLabel: "Fayda",
		specClaimLabel: "Özellik",
		possibleTag: "olası",
	},
	footer: {
		disclaimerLabel: "Sorumluluk Reddi:",
		disclaimerLead:
			"cintexx yalnızca bilgilendirme amaçlı otomatik kural ve yapay zeka tahminleri sunar; doğruluk veya sonuç garantisi vermez.",
		disclaimerResponsibility:
			"Yayınladığınız ya da gönderdiğiniz metinlerin ve bunların doğuracağı sonuçların tüm sorumluluğu size aittir.",
		disclaimerResponsibilityAriaLabel:
			"Yayınladığınız ya da gönderdiğiniz metinlerin ve bunların doğuracağı sonuçların tüm sorumluluğu size aittir — Kullanım Koşulları ve Sorumluluk Reddini aç",
	},
	terms: {
		title: "Kullanım Koşulları ve Sorumluluk Reddi",
		subtitle:
			"cintexx'i kullanarak aşağıdaki koşulları kabul etmiş sayılırsınız.",
		closeButton: "Kapat",
		closeAriaLabel: "Kullanım Koşulları ve Sorumluluk Reddini kapat",
		sections: [
			{
				title: "Hizmetin Niteliği",
				body: "cintexx, yalnızca bilgilendirme ve metin düzenleme desteği amacıyla otomatik kural tabanlı ve yapay zeka tahminleri üreten ücretsiz, istemci taraflı bir analiz aracıdır. Sunulan çıktılar hukuki, mevzuat uyumu, pazarlama, halkla ilişkiler veya profesyonel danışmanlık niteliği taşımaz.",
			},
			{
				title: 'Garanti Verilmemesi ("Olduğu Gibi")',
				body: 'Araç, açık veya zımni hiçbir garanti verilmeksizin "olduğu gibi" ve "mevcut olduğu şekliyle" sunulur. Kural tabanlı kontroller ve yapay zeka modelleri bağlamı, kültürel nüansları veya niyeti yanlış yorumlayabilir; hatalı skorlar, yanlış pozitif veya yanlış negatif sonuçlar üretebilir. E-posta teslimatı, spam filtrelerinden geçiş, dönüşüm, etkileşim veya herhangi bir ticari/kişisel sonuç garanti edilmez.',
			},
			{
				title: "Kullanıcı Sorumluluğu",
				body: "Gösterilen skorlardan bağımsız olarak, metinlerinizi gözden geçirmek, doğruluğunu teyit etmek ve yayınlama ya da gönderme kararını vermek tamamen sizin sorumluluğunuzdadır. İçeriğinizin yürürlükteki yasalara, platform kurallarına, sektörel düzenlemelere ve üçüncü taraf haklarına uygunluğundan yalnızca siz sorumlusunuz.",
			},
			{
				title: "Sorumluluğun Sınırlandırılması",
				body: "Yürürlükteki hukukun izin verdiği azami ölçüde, cintexx'in geliştiricisi ve işleticisi; aracın kullanımından, sonuçlarına güvenilmesinden veya araca erişilememesinden doğabilecek hiçbir doğrudan, dolaylı, arızi, sonuçsal, itibar, maddi ya da veri kaybından sorumlu tutulamaz.",
			},
			{
				title: "Gizlilik ve Yerel İşleme",
				body: "Metin analizi %100 tarayıcınızda istemci taraflı olarak çalışır; yazdığınız metinler ve analiz sonuçları hiçbir sunucuya gönderilmez. Taslaklar ve arayüz tercihleri yalnızca tarayıcınızın yerel depolamasında (localStorage) saklanır. Önemli metinlerinizi yedeklemek ve paylaşılan cihazlarda yerel verileri temizlemek sizin sorumluluğunuzdadır.",
			},
			{
				title: "Fikri Mülkiyet ve Değişiklikler",
				body: "Yazdığınız veya içe aktardığınız metinlerin tüm hakları size aittir. cintexx önceden bildirim yapılmaksızın güncellenebilir, değiştirilebilir veya sonlandırılabilir. Bu koşullardaki güncellemelerden sonra siteyi kullanmaya devam etmeniz güncel koşulları kabul ettiğiniz anlamına gelir.",
			},
		],
	},
	toneProfiles: {
		Casual: "Samimi",
		Corporate: "Kurumsal",
		Sales: "Satış",
		Technical: "Teknik",
	},
	verdicts: {
		ego: {
			"You-led": "Okur odaklı",
			Balanced: "Dengeli",
			"I-heavy": "Ben ağırlıklı",
			"We-heavy": "Biz ağırlıklı",
			"No pronouns": "Zamir yok",
		},
		authority: {
			Strong: "Güçlü",
			Moderate: "Orta",
			Weak: "Zayıf",
		},
		passive: {
			Active: "Etken",
			Mixed: "Karma",
			"Passive-heavy": "Edilgen ağırlıklı",
		},
		sensory: {
			Concrete: "Somut",
			Mixed: "Karma",
			"Too abstract": "Fazla soyut",
			Neutral: "Nötr",
		},
		readability: {
			Easy: "Kolay",
			Moderate: "Orta",
			Dense: "Yoğun",
		},
		spam: {
			Clean: "Temiz",
			Caution: "Dikkat",
			"Spam risk": "Spam riski",
		},
		benefitVsSpec: {
			"Benefit-led": "Fayda odaklı",
			Balanced: "Dengeli",
			"Spec-heavy": "Özellik ağırlıklı",
			"No claims": "İddia yok",
		},
		openingHook: {
			Pain: "Sorun",
			Promise: "Vaat",
			"Flat intro": "Düz giriş",
		},
	},
	highlights: {
		tooltipAriaLabel: "Vurgu analiz ayrıntıları",
		lowConfidenceBadge: "Olası",
		spotlightPinnedLabel: "Sabitlendi",
		spotlightActionHint: "Editörde vurgulamak için üzerine gelin veya tıklayın",
		driverHighlightTitle: "Bu metriği editörde vurgulamak için tıklayın",
		tipLabel: "İpucu",
		reasons: {
			"ego-sender-singular-pronoun": "Tekil gönderen zamiri (Ben odağı)",
			"ego-sender-singular-pronoun-opening":
				"Açılışta tekil gönderen zamiri (Ben odağı, 1,5×)",
			"ego-sender-plural-pronoun": "Çoğul gönderen zamiri (Biz odağı)",
			"ego-sender-plural-pronoun-opening":
				"Açılışta çoğul gönderen zamiri (Biz odağı, 1,5×)",
			"ego-reader-pronoun": "Okur zamiri (Siz odağı)",
			"ego-reader-pronoun-opening": "Açılışta okur zamiri (Siz odağı, 1,5×)",
			"ego-tr-sender-singular-verb": "1. tekil şahıs fiil eki (Ben odağı)",
			"ego-tr-sender-singular-verb-opening":
				"Açılışta 1. tekil şahıs fiil eki (Ben odağı, 1,5×)",
			"ego-tr-sender-plural-verb": "1. çoğul şahıs fiil eki (Biz odağı)",
			"ego-tr-sender-plural-verb-opening":
				"Açılışta 1. çoğul şahıs fiil eki (Biz odağı, 1,5×)",
			"ego-tr-reader-verb": "2. şahıs fiil eki (okur odağı)",
			"ego-tr-reader-verb-opening":
				"Açılışta 2. şahıs fiil eki (okur odağı, 1,5×)",
			"authority-qualifier": "Niteleyici kesinliği zayıflatıyor",
			"authority-tentative-framing": "Çekingen ifade ikna gücünü azaltıyor",
			"authority-softener": "Yumuşatıcı ifade otoriteyi azaltıyor",
			"authority-tr-negative-possibility":
				"Olumsuz olasılık (-mAyAbilir) kesinliği zayıflatıyor",
			"authority-tr-possibility-interrogative":
				"Olası zayıflatıcı (soru ekiyle -(y)Abilir)",
			"authority-tr-possibility":
				"Olası zayıflatıcı (-(y)Abilir yeterlilik veya olasılık bildirebilir)",
			"passive-voice-en": "Edilgen yapı eylemi yapanı belirsizleştiriyor",
			"passive-voice-tr": "Edilgen fiil eki eylemi yapanı belirsizleştiriyor",
			"sensory-anchor-currency": "Somut para birimi verisi",
			"sensory-anchor-percentage": "Somut yüzde verisi",
			"sensory-anchor-timeframe": "Somut zaman dilimi verisi",
			"sensory-anchor-metric": "Somut ölçü / birim verisi",
			"sensory-anchor-number": "Somut sayısal veri",
			"sensory-buzzword": "Belirsiz kurumsal klişe somutluğu zayıflatıyor",
			"readability-long-sentence": "Uzun cümle okunabilirliği zorlaştırıyor",
			"spam-phrase": "Promosyonel spam tetikleyici ifade",
			"spam-excessive-punctuation": "Aşırı noktalama spam riskini artırıyor",
			"spam-all-caps":
				"TAMAMI BÜYÜK HARF kullanımı güveni ve teslimatı azaltıyor",
			"spam-word-repetition":
				"Ardışık kelime tekrarı güveni ve okunabilirliği azaltıyor",
			"spam-gibberish":
				"Klavye karalaması veya yapışık karakter tekrarı spam görünümü veriyor",
			"opening-hook-pain": "Açılış kancası net bir sorunla başlıyor",
			"opening-hook-promise": "Açılış kancası güçlü bir vaatle başlıyor",
			"opening-hook-flat":
				"Düz giriş — daha güçlü bir sorun veya vaatle başlamayı düşünün",
			"opening-hook-flat-neutral":
				"Düz giriş — seçili hedef ton için doğal açılış",
			"opening-hook-pending":
				"Açılış kancası için değerlendirilen giriş cümleleri",
			"benefit-vs-spec-benefit":
				"Müşteri faydası ifadesi (sonuç veya değer odağı)",
			"benefit-vs-spec-spec":
				"Teknik özellik ifadesi (donanım veya teknik detay odağı)",
		},
		tips: {
			"authority-qualifier": "Niteleyiciyi kaldırıp ifadeyi doğrudan kurun.",
			"authority-tentative-framing":
				"Çekingen başlangıcı çıkarıp daha net bir cümle kurun.",
			"authority-softener": "Daha doğrudan ve sade bir ifadeyle değiştirin.",
			"authority-tr-negative-possibility":
				"Sonuç kesinse olasılık eki yerine net bir yargı kullanın.",
			"authority-tr-possibility-interrogative":
				"Kibar istek değilse daha doğrudan ifade etmeyi düşünün.",
			"authority-tr-possibility":
				"Yeterlilik kastedilmiyorsa kesin ifadeye çevirin.",
			"passive-voice-en": "Eylemi yapanı ekleyip etken fiile çevirin.",
			"passive-voice-tr": "Özneyi açıkça yazıp etken fiil kullanın.",
			"sensory-buzzword":
				"Klişe yerine somut sayı, süre veya ölçülebilir detay ekleyin.",
			"readability-long-sentence":
				"Daha kolay taranması için iki kısa cümleye bölün.",
			"spam-phrase": "Abartılı veya aciliyet klişesi olmadan sade yazın.",
			"spam-excessive-punctuation": "Tek noktalama işareti kullanın.",
			"spam-all-caps": "Tamamı büyük harf yerine normal yazım kullanın.",
			"spam-word-repetition": "Tekrarlanan kelimeleri temizleyin.",
			"spam-gibberish": "Anlamsız veya tekrarlı karakter dizisini silin.",
			"opening-hook-flat":
				"Okurun temel sorunu veya somut bir kazanımla açılış yapın.",
			"benefit-vs-spec-spec":
				"Bu teknik detayı okura sağladığı somut faydaya bağlayın.",
			"benefit-vs-spec-benefit":
				"Teknik tonda pazarlama vaadi yerine somut sistem özelliği verin.",
		},
	},
};

const TRANSLATIONS_BY_LANGUAGE = new Map<UiLanguage, UiTranslations>([
	["en", EN_TRANSLATIONS],
	["tr", TR_TRANSLATIONS],
]);

export function getUiTranslations(language: UiLanguage): UiTranslations {
	return TRANSLATIONS_BY_LANGUAGE.get(language) ?? EN_TRANSLATIONS;
}

export function formatReadingTimeDisplay(
	readingTime: ReadingTimeResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return readingTime.display;
	}
	if (readingTime.wordCount === 0) {
		return "0 dk";
	}
	if (readingTime.display.startsWith("<")) {
		return "< 1 dk";
	}
	return `${readingTime.minutes} dk`;
}

export function formatWordCountTooltip(
	wordCount: number,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "tr") {
		return `${wordCount} kelime`;
	}
	return `${wordCount} ${wordCount === 1 ? "word" : "words"}`;
}

export function formatUndoTooltip(
	remainingSteps: number,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	if (remainingSteps <= 0) {
		return t.editor.undoEmptyTooltip;
	}
	if (uiLanguage === "tr") {
		return `Geri al (${remainingSteps} hak kaldı)`;
	}
	return `Undo (${remainingSteps} left)`;
}

export function formatDetectedLanguageTooltip(
	detectedLanguage: SupportedLanguage | null,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	if (detectedLanguage === null) {
		return t.editor.detectedLanguageTooltipEmpty;
	}
	const display = t.editor.detectedLanguages[detectedLanguage];
	if (uiLanguage === "tr") {
		return `Algılanan dil: ${display} (${detectedLanguage})`;
	}
	return `Detected language: ${display} (${detectedLanguage})`;
}

export function formatDropError(
	code: FileValidationErrorCode | PasteValidationErrorCode | "read-failed",
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	if (code === "read-failed") {
		return t.editor.dropErrors.readFailed;
	}
	return t.editor.dropErrors[code];
}

export function formatEgoStat(
	result: EgoRatioResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	return `${result.senderCount}:${result.readerCount} Ben/Biz:Siz`;
}

export function formatAuthorityStat(
	result: AuthorityResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	return `${result.count} zayıflatıcı`;
}

export function formatPassiveStat(
	result: PassiveVoiceResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	return `${result.count} edilgen`;
}

export function formatSensoryStat(
	result: SensoryConcreteResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	return `${result.anchorCount} somut veri · ${result.buzzwordCount} klişe`;
}

export function formatReadabilityStat(
	result: ReadabilityResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	return `Ort. ${result.roundedAverageWords} kelime · ${result.longSentenceCount} uzun cümle`;
}

const SPAM_SEVERITY: ReadonlyMap<SpamVerdict, number> = new Map([
	["Clean", 0],
	["Caution", 1],
	["Spam risk", 2],
]);

export function formatSpamStat(
	result: SpamAnalysisResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	const detSeverity = SPAM_SEVERITY.get(result.deterministicVerdict) ?? 0;
	const semSeverity =
		result.semanticVerdict !== null
			? (SPAM_SEVERITY.get(result.semanticVerdict) ?? 0)
			: -1;
	if (result.semanticConfidence !== null && semSeverity >= detSeverity) {
		const classConfidence =
			result.verdict === "Clean"
				? 1 - result.semanticConfidence
				: result.semanticConfidence;
		return `%${Math.round(classConfidence * 100)} güven`;
	}
	return `${result.triggerCount} tetikleyici`;
}

export function formatBenefitVsSpecStat(
	result: BenefitVsSpecResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	if (result.benefitPercent === null) {
		return "—";
	}
	return `%${result.benefitPercent} fayda`;
}

export function formatOpeningHookStatLocalized(
	result: OpeningHookResult,
	uiLanguage: UiLanguage,
): string {
	if (uiLanguage === "en") {
		return result.statDisplay;
	}
	if (result.totalSentences <= 0 || result.openerSentenceCount <= 0) {
		return "—";
	}
	return `%${result.confidencePercent} · ilk ${result.openerSentenceCount} / ${result.totalSentences} cümle`;
}

function translateMetricVerdict(
	metricId: ToneMetricKey,
	verdict: string,
	t: UiTranslations,
): string {
	switch (metricId) {
		case "ego-ratio":
			return t.verdicts.ego[verdict as keyof typeof t.verdicts.ego] ?? verdict;
		case "authority":
			return (
				t.verdicts.authority[verdict as keyof typeof t.verdicts.authority] ??
				verdict
			);
		case "passive-voice":
			return (
				t.verdicts.passive[verdict as keyof typeof t.verdicts.passive] ??
				verdict
			);
		case "sensory-concrete":
			return (
				t.verdicts.sensory[verdict as keyof typeof t.verdicts.sensory] ??
				verdict
			);
		case "readability":
			return (
				t.verdicts.readability[
					verdict as keyof typeof t.verdicts.readability
				] ?? verdict
			);
		case "spam":
			return (
				t.verdicts.spam[verdict as keyof typeof t.verdicts.spam] ?? verdict
			);
		case "benefit-vs-spec":
			return (
				t.verdicts.benefitVsSpec[
					verdict as keyof typeof t.verdicts.benefitVsSpec
				] ?? verdict
			);
		case "opening-hook":
			return (
				t.verdicts.openingHook[
					verdict as keyof typeof t.verdicts.openingHook
				] ?? verdict
			);
	}
}

export function formatToneAlignmentVerdict(
	result: ToneAlignmentResult,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	const profileLabel = t.toneProfiles[result.targetProfile];
	if (result.verdict === "Matches") {
		return uiLanguage === "tr"
			? `${profileLabel} ile uyumlu`
			: `Matches ${profileLabel}`;
	}
	if (result.verdict === "Mixed") {
		return uiLanguage === "tr" ? "Karma" : "Mixed";
	}
	return uiLanguage === "tr" ? "Ton uyumsuz" : "Off-tone";
}

export function formatDetectedToneVoice(
	dominantProfile: ToneProfile,
	dominantPercent: number,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	const profileLabel = t.toneProfiles[dominantProfile];
	if (uiLanguage === "tr") {
		return `Algılanan: ${profileLabel} (%${dominantPercent})`;
	}
	return `Detected: ${profileLabel} (${dominantPercent}%)`;
}

export function formatToneDriver(
	driver: ToneAlignmentDriver,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	const targetLabel = t.toneProfiles[driver.targetProfile];

	if (driver.kind === "spam-guard") {
		return uiLanguage === "tr"
			? `Spam riski ${targetLabel} uyumunu sınırlıyor.`
			: `Spam risk caps alignment for ${targetLabel}.`;
	}

	if (driver.kind === "voice-mismatch") {
		const detectedLabel = t.toneProfiles[driver.detectedProfile];
		return uiLanguage === "tr"
			? `Ana fark: ${targetLabel} hedefi için metin ${detectedLabel} sesinde.`
			: `Main gap: Copy reads as ${detectedLabel} rather than ${targetLabel}.`;
	}

	const metricName = t.parameters.metricLabels[driver.metricId];
	const localizedVerdict = translateMetricVerdict(
		driver.metricId,
		driver.metricVerdict,
		t,
	);

	if (driver.kind === "strong-match") {
		return uiLanguage === "tr"
			? `Güçlü uyum: ${metricName} (${localizedVerdict}).`
			: `Strong signal: ${metricName} (${localizedVerdict}).`;
	}

	return uiLanguage === "tr"
		? `En büyük fark: ${targetLabel} için ${metricName} (${localizedVerdict}).`
		: `Biggest gap: ${metricName} (${localizedVerdict}) for ${targetLabel}.`;
}

export function formatToneProfilePercent(
	percent: number,
	uiLanguage: UiLanguage,
): string {
	return uiLanguage === "tr" ? `%${percent}` : `${percent}%`;
}

export function formatToneAlignmentScore(score: number): string {
	return `${score}/100`;
}

export function formatToneProfileButtonAriaLabel(
	profile: TargetToneProfile,
	percent: string,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	const label = t.toneProfiles[profile];
	if (uiLanguage === "tr") {
		return `Hedef tonu ${label} yap (${percent})`;
	}
	return `Set target tone to ${label} (${percent})`;
}

export function formatHighlightReason(
	reasonKey: HighlightReasonKey,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	return t.highlights.reasons[reasonKey];
}

const HIGHLIGHT_SNIPPET_MAX_CHARS = 38;

export function formatHighlightSnippet(
	hit: HighlightHitMetadata,
	uiLanguage: UiLanguage,
): string | null {
	if (hit.reasonKey === "readability-long-sentence") {
		const wordCount = tokenizeWords(hit.matchedText).length;
		if (wordCount <= 0) {
			return null;
		}
		const detectedLang = detectLanguage(hit.matchedText);
		const threshold = READABILITY_THRESHOLDS[detectedLang].longSentenceWords;
		if (uiLanguage === "tr") {
			return `${wordCount} kelime · eşik ${threshold}+`;
		}
		return `${wordCount} words · ${threshold}+ threshold`;
	}

	const collapsed = hit.matchedText.replace(/\s+/gu, " ").trim();
	if (collapsed.length === 0) {
		return null;
	}
	const truncated =
		collapsed.length <= HIGHLIGHT_SNIPPET_MAX_CHARS
			? collapsed
			: `${collapsed.slice(0, HIGHLIGHT_SNIPPET_MAX_CHARS - 1).trimEnd()}…`;
	return `"${truncated}"`;
}

export function formatHighlightTip(
	hit: HighlightHitMetadata,
	uiLanguage: UiLanguage,
): string | null {
	if (hit.signalKind !== "friction") {
		return null;
	}
	const t = getUiTranslations(uiLanguage);
	return t.highlights.tips[hit.reasonKey] ?? null;
}

export function formatMetricInfoAriaLabel(
	metricId: CopyMetricId,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	const label = t.parameters.metricLabels[metricId];
	return uiLanguage === "tr" ? `${label} hakkında bilgi` : `About ${label}`;
}

export function formatSampleButtonTitle(
	targetTone: TargetToneProfile,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	const toneLabel = t.toneProfiles[targetTone];
	return uiLanguage === "tr"
		? `${toneLabel} tonu için örnek metin yükle`
		: `Load a ${toneLabel} sample copy`;
}
