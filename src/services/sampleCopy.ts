import type { TargetToneProfile, UiLanguage } from "./preferences";

const EN_SAMPLE_COPY = new Map<TargetToneProfile, string>([
	[
		"Casual",
		`Hey everyone, quick heads up before the weekend! We are grabbing coffee after standup on Friday at 10:30 AM. Come join us if you are free. The corner roastery two blocks away finally opened its sunny patio, and the weather looks great.

There is no agenda at all—just a relaxed 30-minute hangout to catch up and swap weekend plans. Leave your laptop at your desk and take a breather. If you joined the team this month, it is an easy way to meet folks outside your usual chat channels.

Ping me in chat before Thursday at 4:00 PM if you are in. That gives me plenty of time to grab a big table and save extra chairs for everyone. You can also bring a friend from another squad. Hope to see you there, and have an awesome weekend!`,
	],
	[
		"Sales",
		`Stop losing 6 hours every week to manual follow-ups and messy spreadsheets. Automate your outreach in 5 minutes to double reply rates and close 38% more qualified deals.

Your reps waste valuable afternoons chasing silent leads instead of talking to ready buyers. Smart timing rules send each message when your prospect is most active. You get instant alerts the second a buyer opens your proposal. That helps your team cut response times in half and keep every deal moving forward.

More than 2,400 revenue teams rely on this workflow to reduce customer churn and grow recurring revenue faster. You connect your CRM in 3 clicks, import your best templates, and launch your first sequence before lunch. Live reply tracking shows which messages win meetings, so you focus your energy on high-value conversations.

You never wait weeks for IT setup or pay for unused seats. Most teams recover 12 hours per rep within their first 14 days and lift booked demos by 27%. Every follow-up stays personal, timely, and easy to manage from one clean inbox. Your managers also get clear weekly forecasts without digging through scattered notes.

Start your 14-day free trial today and give your sales team a faster path to quota.`,
	],
	[
		"Corporate",
		`Dear Stakeholders, please be advised that the Board of Directors has approved our Q3 fiscal governance summary and updated compliance policy effective October 1. This quarterly briefing outlines financial performance, regional audit findings, and operational milestones across all 12 regional offices.

Operating margin improved by 4.2% this quarter, supported by $18.4 million in recurring enterprise contracts and disciplined vendor spending. External audit teams completed their annual review on September 18 and confirmed full conformance with regional regulatory standards. Zero material deficiencies were identified during the 6-week assessment period.

To strengthen internal controls, Legal Counsel and the Compliance Committee have standardized procurement approvals for contracts exceeding $50,000. Department directors must submit their quarterly risk attestations through the corporate portal by October 15. Human Resources will also publish updated ethics training schedules for all 1,450 full-time employees next Monday.

Customer retention across enterprise accounts reached 96.4% in Q3, reflecting steady service delivery across North America and Europe. Regional finance leads reduced invoice settlement cycles from 34 days to 22 days while maintaining strict treasury oversight. Quarterly supplier scorecards will now include mandatory continuity reviews for all tier-one logistics partners.

Capital allocation for Q4 remains focused on regional branch capacity and European market expansion. Executive leadership has earmarked $6.2 million for office consolidation and treasury reporting upgrades scheduled to conclude before December 20. Detailed cash-flow tables, subsidiary breakdowns, and independent auditor statements are available in Section 4 of the investor relations packet.

Please review the full executive briefing on the corporate portal before Friday at 5:00 PM. Regional managers should direct policy questions to the Corporate Secretary or Investor Relations ahead of the Q4 General Meeting on November 12. Consolidated attendance records, committee charters, and proxy voting materials will be distributed to all registered shareholders 14 days prior to the session.`,
	],
	[
		"Technical",
		`The ingestion service runs on PostgreSQL 16 with PgBouncer connection pooling and a clustered Redis cache layer. All REST API endpoints enforce TLS 1.3 encryption and validate OAuth2 JWT tokens for role-based access control. Incoming payloads follow strict JSON Schema validation and reject malformed frames at the Envoy edge proxy before reaching application workers.

Write-ahead logs stream synchronously to hot read replicas over mTLS across Kubernetes pods monitored by Prometheus. Each shard stores 4 TB on NVMe SSD volumes attached over PCIe Gen4 lanes, maintaining sustained write throughput at 48,000 IOPS. Automated failover completes within 900 ms using Raft leader election without dropping committed transactions.

Telemetry pipelines ingest binary frames via gRPC and Protocol Buffers over HTTP/2 multiplexed streams. High-frequency hardware sensors sample at 262 kHz with 24-bit ADC resolution and flush compressed Parquet batches to object storage every 30 seconds. A dedicated Kafka broker partitions incoming events across 32 topics with SHA-256 checksum verification on every segment.

Query planners rely on composite B-tree and BRIN indexes to avoid sequential scans across 180-day time-series tables. Connection pools cap active backend sessions at 120 per node while queuing burst traffic inside PgBouncer transaction mode. Under peak load of 12,000 requests per second, p99 query latency remains below 18 ms and median latency stays at 4.2 ms.

Background compaction jobs execute inside isolated worker containers constrained to 4 vCPU cores and 8 GB RAM limits. Memory allocators pin ring buffers at startup to prevent garbage-collection stalls during traffic spikes. Prometheus alert rules trigger on error budgets exceeding 0.05% over a 5-minute rolling window, routing structured traces to OpenTelemetry collectors.

Storage nodes encrypt blocks at rest with AES-256-GCM keys rotated every 90 days through the hardware security module. Cross-region replication transfers incremental WAL snapshots over dedicated 10 Gbps links with zstd compression enabled. Checksum verifiers audit cold archive buckets every 24 hours and quarantine corrupted blocks automatically before replica hydration.

Client SDKs negotiate HTTP/2 flow-control windows and apply exponential backoff with bounded jitter on HTTP 429 or 503 responses. Circuit breakers open after 15 consecutive upstream timeouts within 10 seconds and probe recovery endpoints every 5 seconds. Local LRU caches store 50,000 normalized lookup keys per worker thread to keep hot reads under 1.2 ms.

Deployment manifests enforce immutable container digests, read-only root filesystems, and seccomp runtime profiles across staging and production clusters. Canary rollouts shift 5%, 25%, and 100% of live traffic in 10-minute intervals while verifying HTTP 5xx rates and replication lag thresholds. Rollback hooks restore the previous container digest in under 20 seconds whenever latency budgets cross configured limits.

Load generators replay anonymized production traces at 2x peak concurrency prior to each release cut. Kernel telemetry captures TCP retransmissions, socket queue depth, and page cache hit ratios across all 16 broker nodes. Continuous benchmark gates fail the CI pipeline automatically if p99 tail latency regresses by more than 1.5 ms.`,
	],
]);

const TR_SAMPLE_COPY = new Map<TargetToneProfile, string>([
	[
		"Casual",
		`Selam arkadaşlar, cuma günü öğleden sonra ofisten çıkıp 30 dakikalık kısa bir kahve molası veriyoruz. Vaktiniz varsa siz de mutlaka gelin. İki sokak aşağıdaki yeni kahveci bahçesini açmış, hava da nihayet güneşli görünüyor.

Resmi bir toplantı değil, tamamen kafa dağıtmak için ufak bir buluşma. Bilgisayarları masada bırakıp rahatça sohbet edelim ve hafta sonu planlarımızı paylaşalım. Ekibe bu ay yeni katıldıysanız diğer arkadaşlarla yüz yüze tanışmak için harika bir fırsat olur. İsteyenler kahve yanında fırından taze tatlı da alabilir.

Gelecekseniz perşembe saat 16:00'ya kadar bana mesaj atın. Ona göre bahçede büyük bir masa ayırayım ve fazladan sandalye isteyeyim. Başka ekipten arkadaşlarınızı da çağırabilirsiniz, kalabalık olursak daha keyifli geçer. Şimdiden güzel bir hafta sonu dilerim, cuma görüşürüz!`,
	],
	[
		"Sales",
		`Manuel fatura takibiyle her hafta 6 saat kaybetmeyi bırakın. Akıllı otomasyonla tahsilat sürecinizi 5 dakikada kurun ve satış dönüşüm oranlarınızı %35 artırın.

Ekibiniz sıcak müşterilerle görüşmek yerine sessiz kalan kayıtların peşinde zaman kaybediyor. Otomatik hatırlatma kuralları her mesajı müşterinizin en aktif olduğu saatte iletir. Bir müşteri teklifinizi açtığı anda bildirim alırsınız. Böylece yanıt sürenizi yarıya indirir ve müşteri kaybını hızla önlersiniz.

2.400'den fazla işletme nakit akışını hızlandırmak ve düzenli gelirini büyütmek için bu sistemi kullanıyor. Mevcut CRM hesabınızı 3 tıklamayla bağlayın ve ilk akışınızı öğleden önce başlatın. Net raporlar hangi mesajların daha çok satış getirdiğini anında gösterir.

Uzun kurulum süreçleri veya karmaşık eğitimlerle vakit kaybetmezsiniz. Çoğu ekip ilk 14 günde temsilci başına 12 saat zaman kazanır ve toplantı sayısını %27 yükseltir. Tüm teklif, sözleşme ve hatırlatmalarınız tek ekranda düzenli kalır.

Müşteri destek ekibiniz yinelenen sorular yerine yeni fırsatlara zaman ayırır. Otomatik ödeme bağlantıları sayesinde bekleyen faturalarınız ortalama 8 gün daha erken kapanır. Yöneticileriniz dağınık tablolara bakmadan haftalık gelir tahminini saniyeler içinde görür. Müşterileriniz tek tıkla ödeme yapar, siz de yeni anlaşmalara odaklanırsınız.

14 günlük ücretsiz deneme hesabınızı hemen başlatın ve satış büyümenizi ilk haftadan görün.`,
	],
	[
		"Corporate",
		`Sayın Paydaşlarımız, 2026 yılı üçüncü çeyrek faaliyet özetini ve denetim komitesi raporunu bilginize sunarız. Yönetim kurulumuzun aldığı karar doğrultusunda güncellenen uyum politikası 1 Ekim itibarıyla yürürlüğe girecektir. Bu bülten, 12 bölge müdürlüğümüzdeki mali sonuçları ve denetim bulgularını özetlemektedir.

Bu çeyrekte operasyonel kârlılık %14 artarken, toplam sözleşme hacmimiz 42 milyon TL seviyesine ulaştı. Bağımsız denetim kuruluşu 18 Eylül tarihinde yıllık incelemesini tamamladı. Tüm iştiraklerimizde güncel mevzuat ve uluslararası kurumsal yönetim standartlarına tam uyum doğrulandı. Altı haftalık inceleme sürecinde herhangi bir kritik bulguya rastlanmadı.

İç kontrol mekanizmalarını güçlendirmek amacıyla Hukuk Müşavirliği yeni satın alma eşiklerini belirledi. 500.000 TL üzerindeki tüm tedarik onayları artık tek merkezden kayıt altına alınacaktır. Birim yöneticilerinin üç aylık risk beyanlarını 15 Ekim tarihine kadar kurumsal portal üzerinden iletmeleri gerekmektedir. İnsan Kaynakları ekibi, 1.450 çalışanımız için güncel etik eğitim takvimini pazartesi günü paylaşacaktır.

Kurumsal müşteri bağlılık oranımız üçüncü çeyrekte %96,4 seviyesinde gerçekleşti. Bölge finans ekipleri fatura tahsilat süresini 34 günden 22 güne indirerek nakit yönetimini güçlendirdi. Birinci kademe tedarikçiler için iş sürekliliği denetimleri yeni dönemde üçer aylık periyotlarla düzenli olarak raporlanacaktır.

Dördüncü çeyrek sermaye planlamamız, bölgesel şube kapasitesi ve Avrupa pazarı büyümesine odaklanmaktadır. Yönetim kurulu, şube ağı yenileme ve hazine raporlama çalışmaları için 18 milyon TL bütçe ayırdı. Ayrıntılı mali tablolar, iştirak dağılımları ve bağımsız denetçi görüşleri yatırımcı ilişkileri bölümünde yer almaktadır.

Ayrıntılı faaliyet raporunu cuma saat 17:00'ye kadar kurumsal portal üzerinden inceleyebilirsiniz. 12 Kasım tarihinde yapılacak Olağan Genel Kurul öncesinde sorularınızı Kurumsal Sekreterlik veya Yatırımcı İlişkileri birimine iletebilirsiniz. Vekâleten oy kullanım belgeleri ve komite çalışma esasları toplantıdan 14 gün önce tüm pay sahiplerine ulaştırılacaktır.`,
	],
	[
		"Technical",
		`Veri alım servisi, PostgreSQL 16 veritabanı üzerinde PgBouncer bağlantı havuzu ve Redis önbellek katmanı ile çalışır. Tüm REST API uç noktaları TLS 1.3 üzerinden şifreli iletişim kurar. Kimlik doğrulama katmanı OAuth2 belirteçleri ile rol tabanlı erişim denetimi uygular. Hatalı JSON şemaları uygulama sunucularına ulaşmadan Envoy kenar katmanında elenir.

İşlem günlükleri mTLS tüneli üzerinden sıcak okuma kopyalarına eşzamanlı akar. Her veri parçası, PCIe Gen4 kanallı 4 TB NVMe SSD diskler üzerinde 48.000 IOPS yazma hızını korur. Konteyner kümesi Kubernetes üzerinde otomatik ölçekleme ile çalışır ve Prometheus metrikleriyle kayıt tutar. Raft lider seçimi, otomatik yük devretme sürecini 900 ms içinde tamamlar.

Telemetri hattı, HTTP/2 akışları üzerinde gRPC ve Protocol Buffers ile ikili paketler işler. Yüksek frekanslı donanım sensörleri 262 kHz örnekleme ve 24-bit çözünürlükle veri üretir. Sıkıştırılmış Parquet dosyaları her 30 saniyede bir nesne depolamaya akar. Kafka aracıları 32 bölümde gelen olayları SHA-256 sağlama toplamı ile doğrular.

Sorgu planlayıcı, 180 günlük zaman serisi tablolarında birleşik B-tree ve BRIN indeksleri kullanır. Bağlantı havuzu, düğüm başına aktif oturum sayısını 120 ile sınırlar. Saniyede 12.000 istek altında p99 yanıt süresi 18 ms altında, medyan gecikme ise 4,2 ms düzeyinde kalır.

Arka plan sıkıştırma görevleri 4 vCPU çekirdeği ve 8 GB RAM sınırı olan izole konteynerlerde çalışır. Bellek tamponları başlangıçta sabit kalarak trafik artışlarında duraksamaları önler. Prometheus uyarı kuralları 5 dakikalık pencerede %0,05 hata eşiğini aşan durumları OpenTelemetry toplayıcılarına aktarır.

Depolama düğümleri disk üzerindeki blokları AES-256-GCM anahtarlarıyla şifreler ve anahtarları her 90 günde bir yeniler. Bölgeler arası çoğaltma, 10 Gbps bağlantılar üzerinden zstd sıkıştırmalı WAL anlık görüntüleri taşır. Doğrulama servisleri soğuk arşiv kovalarını 24 saatte bir tarar ve bozuk blokları otomatik karantinaya alır.

İstemci kitaplıkları HTTP/2 akış pencerelerini anlık olarak ayarlar ve HTTP 429 ya da 503 yanıtlarında kademeli bekleme uygular. Devre kesiciler 10 saniye içinde 15 ardışık zaman aşımı sonrası açılır ve her 5 saniyede bir sağlık ucunu yoklar. Yerel LRU önbellekleri iş parçacığı başına 50.000 anahtar tutarak sıcak okumaları 1,2 ms altında tutar.

Dağıtım tanımları tüm kümelerde salt okunur dosya sistemleri ve seccomp profilleri zorunlu kılar. Kademeli yayın akışı, canlı trafiği 10 dakikalık aralıklarla %5, %25 ve %100 oranında aktararak replikasyon gecikmesini sürekli denetler. Gecikme eşiği aşıldığında geri alma kancaları önceki konteyner özetini 20 saniyenin altında devreye alır.`,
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
