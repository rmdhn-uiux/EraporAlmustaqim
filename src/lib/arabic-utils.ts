export interface PredicateRule {
  min: number;
  labelArabic: string;
  labelLatin: string;
}

export const DEFAULT_PREDICATES: PredicateRule[] = [
  { min: 9, labelArabic: "ممتاز", labelLatin: "Mumtaz" },
  { min: 8, labelArabic: "جيد جداً", labelLatin: "Jayyid Jiddan" },
  { min: 7, labelArabic: "جيد", labelLatin: "Jayyid" },
  { min: 5, labelArabic: "مقبول", labelLatin: "Maqbul" },
  { min: 3, labelArabic: "ضعيف", labelLatin: "Dha'if" },
  { min: 0, labelArabic: "راسب", labelLatin: "Rasib" },
];

const EASTERN_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

const ARABIC_ORDINALS: Record<number, string> = {
  1: "الأوّل",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
  5: "الخامس",
  6: "السادس",
  7: "السابع",
  8: "الثامن",
  9: "التاسع",
  10: "العاشر",
  11: "الحادي عشر",
  12: "الثاني عشر",
};

/**
 * Format label kelas pada identitas rapor (الفصل) dengan ejaan bilangan bertingkat Arab (العدد الترتيبي)
 * Contoh: "١" / "1" / "Kelas 1" -> "١ (الأوّل)" atau "1 (الأوّل)"
 */
export function formatArabicClassLabel(
  rawClassName: string,
  digitStyle: string = "LATIN"
): string {
  const trimmed = rawClassName.trim();
  if (!trimmed) return "";
  // Jika sudah memiliki ejaan di dalam kurung, cukup format digitnya saja
  if (trimmed.includes("(") && trimmed.includes(")")) {
    return formatDigits(trimmed, digitStyle);
  }

  // Hilangkan awalan "Kelas " / "الفصل " jika ada agar tidak ganda dengan label "الفصل :"
  const cleaned = trimmed.replace(/^(?:kelas|class|الفصل|فصل)\s+/i, "").trim() || trimmed;

  // Konversi angka Arab-Timur ke digit Latin untuk mengekstrak nomor kelas
  const normalized = cleaned.replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );
  const match = normalized.match(/\b(\d{1,2})\b/);
  if (match) {
    const num = Number(match[1]);
    const ordinal = ARABIC_ORDINALS[num];
    if (ordinal) {
      return `${formatDigits(cleaned, digitStyle)} (${ordinal})`;
    }
  }
  return formatDigits(cleaned, digitStyle);
}

/**
 * Format angka sesuai preferensi pondok: LATIN (0-9) atau ARABIC_EASTERN (٠-٩)
 */
export function formatDigits(
  value: string | number | null | undefined,
  digitStyle: string = "LATIN"
): string {
  if (value === null || value === undefined || value === "") return "";
  const str = String(value);
  if (digitStyle !== "ARABIC_EASTERN") return str;
  return str
    .replace(/(\d)\.(\d)/g, "$1٫$2")
    .replace(/\d/g, (d) => EASTERN_DIGITS[Number(d)]);
}

const ONES = [
  "",
  "واحد",
  "اثنان",
  "ثلاثة",
  "أربعة",
  "خمسة",
  "ستة",
  "سبعة",
  "ثمانية",
  "تسعة",
];

const TEENS = [
  "عشرة",
  "أحد عشر",
  "اثنا عشر",
  "ثلاثة عشر",
  "أربعة عشر",
  "خمسة عشر",
  "ستة عشر",
  "سبعة عشر",
  "ثمانية عشر",
  "تسعة عشر",
];

const TENS = [
  "",
  "عشرة",
  "عشرون",
  "ثلاثون",
  "أربعون",
  "خمسون",
  "ستون",
  "سبعون",
  "ثمانون",
  "تسعون",
];

const HUNDREDS = [
  "",
  "مائة",
  "مائتان",
  "ثلاثمائة",
  "أربعمائة",
  "خمسمائة",
  "ستمائة",
  "سبعمائة",
  "ثمانمائة",
  "تسعمائة",
];

function integerToArabicWords(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "";
  const num = Math.floor(n);
  if (num === 0) return "صفر";

  const parts: string[] = [];

  // Ribuan (1000 - 9999)
  const thousands = Math.floor(num / 1000);
  const remAfterThousands = num % 1000;
  if (thousands > 0) {
    if (thousands === 1) parts.push("ألف");
    else if (thousands === 2) parts.push("ألفان");
    else if (thousands <= 9) parts.push(`${ONES[thousands]} آلاف`);
    else if (thousands === 10) parts.push("عشرة آلاف");
    else parts.push(`${integerToArabicWords(thousands)} ألف`);
  }

  // Ratusan (100 - 999)
  const hundreds = Math.floor(remAfterThousands / 100);
  const remAfterHundreds = remAfterThousands % 100;
  if (hundreds > 0) {
    parts.push(HUNDREDS[hundreds]);
  }

  // Puluhan & Satuan (1 - 99)
  if (remAfterHundreds > 0) {
    if (remAfterHundreds < 10) {
      parts.push(ONES[remAfterHundreds]);
    } else if (remAfterHundreds < 20) {
      parts.push(TEENS[remAfterHundreds - 10]);
    } else {
      const ones = remAfterHundreds % 10;
      const tens = Math.floor(remAfterHundreds / 10);
      if (ones > 0) {
        parts.push(`${ONES[ones]} و${TENS[tens]}`);
      } else {
        parts.push(TENS[tens]);
      }
    }
  }

  return parts.join(" و");
}

/**
 * Konversi angka (bulat atau desimal, mis. 85, 84.5, atau 84.05) ke terbilang Bahasa Arab
 */
export function numberToArabicWords(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "";
  const rounded = Math.round(value * 100) / 100;
  const intPart = Math.floor(rounded);
  const fracStr = (rounded - intPart).toFixed(2).slice(2).replace(/0+$/, "");

  const intWords = integerToArabicWords(intPart);
  if (!fracStr) return intWords;

  if (fracStr.length === 2 && fracStr.startsWith("0")) {
    const secondDigit = Number(fracStr[1]);
    return `${intWords} فاصلة صفر ${integerToArabicWords(secondDigit)}`;
  }

  const fracNum = Number(fracStr);
  const fracWords = integerToArabicWords(fracNum);
  return `${intWords} فاصلة ${fracWords}`;
}

export function parsePredicates(json: string | null | undefined): PredicateRule[] {
  if (!json) return DEFAULT_PREDICATES;
  try {
    const parsed = JSON.parse(json) as PredicateRule[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return [...parsed].sort((a, b) => b.min - a.min);
    }
  } catch {
    // fallback
  }
  return DEFAULT_PREDICATES;
}

export function getPredicate(
  average: number | null,
  predicates: PredicateRule[] = DEFAULT_PREDICATES
): PredicateRule | null {
  if (average === null || Number.isNaN(average)) return null;
  const sorted = [...predicates].sort((a, b) => b.min - a.min);
  for (const rule of sorted) {
    if (average >= rule.min) return rule;
  }
  return sorted[sorted.length - 1] ?? null;
}

export interface GradeSummary {
  total: number | null;
  average: number | null;
  count: number;
  predicateArabic: string;
  predicateLatin: string;
}

/**
 * Hitung total, rata-rata, dan predikat berdasarkan mode perhitungan pondok
 */
export function calculateGradeSummary(
  writtenScores: Array<number | null | undefined>,
  oralValues: Array<string | null | undefined>,
  calculationMode: string = "WRITTEN_ONLY",
  predicates: PredicateRule[] = DEFAULT_PREDICATES
): GradeSummary {
  const validScores: number[] = [];

  // Hanya hitung mata pelajaran yang diikuti (yang memiliki nilai > 0)
  for (const s of writtenScores) {
    if (typeof s === "number" && !Number.isNaN(s) && s > 0) {
      validScores.push(s);
    }
  }

  if (calculationMode === "INCLUDE_ORAL") {
    for (const v of oralValues) {
      if (v !== null && v !== undefined && v.trim() !== "") {
        const parsed = Number(v.replace(",", "."));
        if (!Number.isNaN(parsed) && parsed > 0) {
          validScores.push(parsed);
        }
      }
    }
  }

  if (validScores.length === 0) {
    return {
      total: null,
      average: null,
      count: 0,
      predicateArabic: "",
      predicateLatin: "",
    };
  }

  const total = Math.round(validScores.reduce((acc, n) => acc + n, 0) * 100) / 100;
  const average = Math.round((total / validScores.length) * 10) / 10;

  // Penyesuaian skala otomatis (0-10 vs 0-100) agar standar predikat selalu akurat
  const maxScore = Math.max(...validScores);
  const maxThreshold = Math.max(...predicates.map((p) => p.min), 0);
  let scoreForPredicate = average;
  if (maxScore <= 10 && maxThreshold > 10) {
    scoreForPredicate = average * 10;
  } else if (maxScore > 10 && maxThreshold <= 10 && maxThreshold > 0) {
    scoreForPredicate = average / 10;
  }

  const pred = getPredicate(scoreForPredicate, predicates);

  return {
    total,
    average,
    count: validScores.length,
    predicateArabic: pred?.labelArabic ?? "",
    predicateLatin: pred?.labelLatin ?? "",
  };
}
