import type { AuthorityResult, AuthorityVerdict } from "../engine/authority";
import type {
	BenefitVsSpecResult,
	BenefitVsSpecVerdict,
} from "../engine/benefitVsSpec";
import type { HighlightReasonKey } from "../engine/editorHighlights";
import type { EgoRatioResult, EgoVerdict } from "../engine/egoRatio";
import type {
	OpeningHookResult,
	OpeningHookVerdict,
} from "../engine/openingHook";
import type {
	PassiveVoiceResult,
	PassiveVoiceVerdict,
} from "../engine/passiveVoice";
import type {
	ReadabilityResult,
	ReadabilityVerdict,
} from "../engine/readability";
import type { ReadingTimeResult } from "../engine/readingTime";
import type {
	SensoryConcreteResult,
	SensoryConcreteVerdict,
} from "../engine/sensoryConcrete";
import type { SpamAnalysisResult, SpamVerdict } from "../engine/spam";
import type { SupportedLanguage } from "../engine/textHelpers";
import type {
	ToneAlignmentDriver,
	ToneAlignmentResult,
	ToneMetricKey,
	ToneProfile,
} from "../engine/toneAlignment";
import type { FileValidationErrorCode } from "./fileImport";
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
		readonly toneSectionAriaLabel: string;
		readonly toneHeading: string;
		readonly targetPrefix: string;
		readonly tonePlaceholder: string;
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
		readonly disclaimerBody: string;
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
		readonly reasons: Readonly<Record<HighlightReasonKey, string>>;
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
		undoAriaLabel: "Undo last edit",
		undoEmptyTooltip: "Nothing to undo",
		clearButton: "Clear",
		clearAriaLabel: "Clear all editor content",
		dropErrors: {
			"unsupported-type":
				"Unsupported file type. Please drop a .txt or .md file.",
			"file-too-large":
				"File exceeds the 500 KB limit. Please choose a smaller file.",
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
		toneSectionAriaLabel: "Tone Alignment",
		toneHeading: "Tone Alignment",
		targetPrefix: "Target",
		tonePlaceholder:
			"Tone synthesis across all 8 copy metrics will appear here.",
		copyReportButton: "Copy Report",
		copyReportAriaLabel: "Copy text and analysis report",
		copyReportCopied: "Copied",
		copyReportFailed: "Copy failed",
		copyReportEmptyTitle: "Enter copy to copy the analysis report",
		copyReportPendingTitle: "Wait for analysis to finish before copying",
		copyReportReadyTitle: "Copy draft and full diagnostics as formatted text",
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
		disclaimerBody:
			"Scores and classifications are automated heuristic and ML predictions, not guarantees. You are solely responsible for the copy you publish or send. Drafts are saved locally in your browser.",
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
			Pain: "Pain",
			Promise: "Promise",
			"Flat intro": "Flat intro",
		},
	},
	highlights: {
		tooltipAriaLabel: "Highlight diagnostic details",
		lowConfidenceBadge: "Possible",
		spotlightPinnedLabel: "Pinned",
		spotlightActionHint: "Hover or click to highlight in editor",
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
			"readability-long-sentence":
				"Long sentence slows readability (consider splitting)",
			"spam-phrase": "Promotional spam trigger phrase",
			"spam-excessive-punctuation": "Excessive punctuation increases spam risk",
			"spam-all-caps": "ALL CAPS shouting reduces trust and deliverability",
			"spam-word-repetition":
				"Repeated word flooding reduces trust and readability",
			"spam-gibberish":
				"Key-mash or repetitive character stuffing looks like spam",
			"opening-hook-pain": "Opening hook leads with a clear pain point",
			"opening-hook-promise": "Opening hook leads with a compelling promise",
			"opening-hook-flat":
				"Flat opening — consider leading with a clearer pain or promise",
			"opening-hook-pending": "Opening window evaluated for hook strength",
			"benefit-vs-spec-benefit":
				"Customer benefit claim (outcome or value focus)",
			"benefit-vs-spec-spec":
				"Technical spec claim (feature or specification focus)",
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
		undoAriaLabel: "Son değişikliği geri al",
		undoEmptyTooltip: "Geri alınacak değişiklik yok",
		clearButton: "Temizle",
		clearAriaLabel: "Tüm editör içeriğini temizle",
		dropErrors: {
			"unsupported-type":
				"Desteklenmeyen dosya türü. Lütfen bir .txt veya .md dosyası bırakın.",
			"file-too-large":
				"Dosya 500 KB sınırını aşıyor. Lütfen daha küçük bir dosya seçin.",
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
		toneSectionAriaLabel: "Ton Uyumu",
		toneHeading: "Ton Uyumu",
		targetPrefix: "Hedef",
		tonePlaceholder:
			"8 metin metriğinin tamamından elde edilen ton sentezi burada görünecektir.",
		copyReportButton: "Raporu Kopyala",
		copyReportAriaLabel: "Metni ve analiz raporunu kopyala",
		copyReportCopied: "Kopyalandı",
		copyReportFailed: "Kopyalanamadı",
		copyReportEmptyTitle: "Analiz raporunu kopyalamak için metin girin",
		copyReportPendingTitle:
			"Kopyalamadan önce analizin tamamlanmasını bekleyin",
		copyReportReadyTitle:
			"Taslağı ve tüm analiz sonuçlarını metin olarak kopyala",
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
		disclaimerBody:
			"Skorlar ve sınıflandırmalar höristik ve yapay zeka tahminleridir, garanti değildir. Yayınladığınız veya gönderdiğiniz metinlerden yalnızca siz sorumlusunuz. Taslaklar tarayıcınızda yerel olarak saklanır.",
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
			"readability-long-sentence":
				"Uzun cümle okunabilirliği zorlaştırıyor (bölmeyi düşünün)",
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
			"opening-hook-pending":
				"Açılış kancası için değerlendirilen giriş cümleleri",
			"benefit-vs-spec-benefit":
				"Müşteri faydası ifadesi (sonuç veya değer odağı)",
			"benefit-vs-spec-spec":
				"Teknik özellik ifadesi (donanım veya teknik detay odağı)",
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
	code: FileValidationErrorCode | "read-failed",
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

export function formatHighlightReason(
	reasonKey: HighlightReasonKey,
	uiLanguage: UiLanguage,
): string {
	const t = getUiTranslations(uiLanguage);
	return t.highlights.reasons[reasonKey];
}
