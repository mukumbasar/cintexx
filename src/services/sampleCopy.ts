import type { TargetToneProfile, UiLanguage } from "./preferences";

const EN_SAMPLE_COPY = new Map<TargetToneProfile, string>([
	[
		"Casual",
		`Hey everyone, quick heads up before the weekend! We are grabbing coffee after standup on Friday at 10:30 AM if you want to join.

No agenda at all—just a relaxed 30-minute hangout to catch up and swap weekend plans. Ping me in chat if you are in so I can grab a big enough table for everyone.`,
	],
	[
		"Corporate",
		`Dear Stakeholders, please be advised that the Board of Directors has approved our Q3 fiscal governance summary and updated compliance policy effective October 1.

Operating margin improved by 4.2% this quarter, and external audit teams confirmed full alignment with regulatory standards across all 12 regional offices. Please review the executive briefing on the corporate portal before Friday.`,
	],
	[
		"Sales",
		`Stop losing 6 hours every week to manual follow-ups. Automate your outreach in 5 minutes to double reply rates and close 38% more qualified deals.

You get instant alerts whenever a buyer opens your proposal, helping your team reduce customer churn and grow revenue faster. Start your 14-day free trial today.`,
	],
	[
		"Technical",
		`The ingestion service runs on PostgreSQL with PgBouncer connection pooling and a Redis cache layer. All REST API endpoints enforce TLS 1.3 encryption and validate OAuth2 tokens for role-based access control.

Write-ahead logs stream to read replicas over mTLS across Kubernetes pods monitored by Prometheus, keeping p99 query latency under 18 ms at 12,000 requests per second.`,
	],
]);

const TR_SAMPLE_COPY = new Map<TargetToneProfile, string>([
	[
		"Casual",
		`Selam arkadaşlar, cuma günü öğleden sonra ofisten çıkıp 30 dakikalık kısa bir kahve molası veriyoruz. Vaktiniz varsa siz de mutlaka gelin, biraz sohbet edip haftanın yorgunluğunu atalım.

Resmi bir toplantı değil, tamamen kafa dağıtmak için ufak bir buluşma. Gelecekseniz bana mesaj atın, ona göre bahçede büyük bir masa ayırayım. Şimdiden keyifli bir hafta sonu dilerim!`,
	],
	[
		"Corporate",
		`Sayın Paydaşlarımız, 2026 yılı üçüncü çeyrek faaliyet özetini ve denetim komitesi raporunu bilginize sunarız. Yönetim kurulumuzun aldığı karar doğrultusunda yeni uyum politikası 1 Ekim itibarıyla yürürlüğe girecektir.

Bu çeyrekte operasyonel kârlılık %14 artarken, tüm iştiraklerimizde güncel mevzuat standartlarına tam uyum sağlandı. Ayrıntılı mali tabloları kurumsal portal üzerinden inceleyebilirsiniz.`,
	],
	[
		"Sales",
		`Manuel fatura takibiyle her hafta 6 saat kaybetmeyi bırakın. Akıllı otomasyonla tahsilat sürecinizi 5 dakikada kurun, satış ekibinizin dönüşüm oranlarını %35 artırın ve müşteri kaybını yarıya indirin.

Müşterilerinize otomatik hatırlatmalar göndererek nakit akışınızı hızlandırın. 14 günlük ücretsiz deneme hesabınızı hemen başlatın ve farkı ilk haftadan görün.`,
	],
	[
		"Technical",
		`Servis, PostgreSQL veritabanı üzerinde PgBouncer bağlantı havuzu ve Redis önbelleği ile çalışır. Tüm REST API uç noktaları TLS 1.3 üzerinden şifreli iletişim kurar ve OAuth2 belirteçleri ile rol tabanlı erişim denetimi uygular.

Konteyner kümesi Kubernetes üzerinde otomatik ölçekleme ile yönetilir ve Prometheus metrikleriyle izlenir. Ortalama yanıt süresi 18 ms altında kalır; 262 kHz örnekleme gibi yüksek frekanslı telemetri verileri gerçek zamanlı indekslenir.`,
	],
]);

const SAMPLES_BY_LANGUAGE = new Map<
	UiLanguage,
	ReadonlyMap<TargetToneProfile, string>
>([
	["en", EN_SAMPLE_COPY],
	["tr", TR_SAMPLE_COPY],
]);

export function getSampleCopy(
	targetTone: TargetToneProfile,
	uiLanguage: UiLanguage,
): string {
	const localizedMap = SAMPLES_BY_LANGUAGE.get(uiLanguage) ?? EN_SAMPLE_COPY;
	return localizedMap.get(targetTone) ?? EN_SAMPLE_COPY.get("Casual") ?? "";
}
