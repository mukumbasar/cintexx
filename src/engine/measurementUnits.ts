/**
 * Shared, strictly linear-time (no nested quantifiers), Unicode-safe
 * measurement and hardware-spec regex fragments consumed across:
 * - `sensoryConcrete.ts` (concrete metric anchors)
 * - `benefitVsSpec.ts` (hardware/physical spec cues)
 * - `toneAlignment.ts` (Technical voice cues)
 * - `openingHook.ts` (flat tech-spec opener cues)
 *
 * Keeping unit coverage in one pure module ensures new units (e.g., `kHz`,
 * `mAh`, `kWh`, `Mbps`, `nits`, `PPI`, `24-bit`, `19-inch`, `19 inçlik`)
 * stay synchronized across all diagnostics without ReDoS or false-positive drift.
 */

/**
 * Locale-aware numeric core supporting English (`1,500.50`, `2.5`) and Turkish
 * (`1.500`, `1.500,50`, `2,5`) formats.
 */
export const NUMERIC_VALUE_PATTERN = String.raw`(?:\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)`;

/** Separator allowing adjacent (`500GB`), spaced (`19 inç`), or hyphenated (`19-inch`) multi-letter units. */
export const COMPOUND_UNIT_SEPARATOR = String.raw`(?:[ \t]+|-)?`;

/** Separator allowing adjacent (`50g`, `65W`) or spaced (`600 V`) single-letter units without hyphen noise. */
export const SPACE_UNIT_SEPARATOR = String.raw`[ \t]*`;

/**
 * Multi-letter physical, electrical, mechanical, optical, compute, and network
 * spec units (EN compound hyphens + TR agglutinated suffixes).
 * Deliberately excludes lifestyle/distance units (`km`, `mi`, `ft`, `lbs`, `oz`)
 * and business scales (`k`, `M`, `B`) so jogging stories or revenue numbers never
 * false-positive as technical specs.
 */
export const TECHNICAL_MULTI_LETTER_UNITS = [
	// Mass & volume
	"kg",
	"mg",
	"gr",
	"grams?",
	"gram\\p{L}*",
	"ml",
	"lt",
	"liters?",
	"litres?",
	"litre\\p{L}*",
	// Dimensions & display/optics
	"mm",
	"cm",
	"inch(?:es)?",
	"inç\\p{L}*",
	"px",
	"dpi",
	"ppi",
	"nits?",
	"fps",
	"mp",
	"megapixels?",
	"megapiksel\\p{L}*",
	// Frequency, compute, storage & throughput
	"hz",
	"khz",
	"mhz",
	"ghz",
	"kb",
	"mb",
	"gb",
	"tb",
	"pb",
	"kbps",
	"mbps",
	"gbps",
	"tbps",
	"bps",
	"mb\\/s",
	"gb\\/s",
	"bit",
	"baud",
	// Electrical, battery, mechanical, pressure & thermal
	"mah",
	"wh",
	"kw",
	"kwh",
	"kv",
	"mv",
	"ma",
	"kva",
	"watts?",
	"watt\\p{L}*",
	"hp",
	"bhp",
	"horsepower",
	"beygir\\p{L}*",
	"nm",
	"db",
	"rpm",
	"psi",
	"bar",
	"atm",
	"ohm",
	"°c",
	"°f",
].join("|");

/**
 * Single-letter technical units (`g` = grams, `w` = watts, `v` = volts).
 * Excludes `m` (ambiguous with `$5M` / meters in prose) and `l` (ambiguous in lists).
 */
export const TECHNICAL_SINGLE_LETTER_UNITS = "g|w|v";

/**
 * Complete technical measurement patterns ready to embed inside
 * `buildUnicodeBoundaryRegex(...)` (already anchored with Unicode word boundaries).
 */
export const TECHNICAL_MEASUREMENT_PATTERNS: readonly string[] = [
	`${NUMERIC_VALUE_PATTERN}${COMPOUND_UNIT_SEPARATOR}(?:${TECHNICAL_MULTI_LETTER_UNITS})`,
	`${NUMERIC_VALUE_PATTERN}${SPACE_UNIT_SEPARATOR}(?:${TECHNICAL_SINGLE_LETTER_UNITS})`,
	`(?:180|360)(?:[ \\t]*°|(?:[ \\t]+|-)(?:degrees?|derece\\p{L}*))`,
];
