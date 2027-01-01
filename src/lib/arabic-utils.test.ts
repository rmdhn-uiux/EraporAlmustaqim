import { describe, expect, it } from "vitest";
import {
  calculateGradeSummary,
  formatArabicClassLabel,
  formatDigits,
  numberToArabicWords,
} from "./arabic-utils";

describe("arabic-utils", () => {
  it("converts integers 0-100 to Arabic words accurately", () => {
    expect(numberToArabicWords(0)).toBe("صفر");
    expect(numberToArabicWords(5)).toBe("خمسة");
    expect(numberToArabicWords(10)).toBe("عشرة");
    expect(numberToArabicWords(11)).toBe("أحد عشر");
    expect(numberToArabicWords(19)).toBe("تسعة عشر");
    expect(numberToArabicWords(20)).toBe("عشرون");
    expect(numberToArabicWords(85)).toBe("خمسة وثمانون");
    expect(numberToArabicWords(90)).toBe("تسعون");
    expect(numberToArabicWords(100)).toBe("مائة");
  });

  it("converts thousands and decimals to Arabic words", () => {
    expect(numberToArabicWords(2540)).toBe("ألفان وخمسمائة وأربعون");
    expect(numberToArabicWords(10000)).toBe("عشرة آلاف");
    expect(numberToArabicWords(84.5)).toBe("أربعة وثمانون فاصلة خمسة");
    expect(numberToArabicWords(84.25)).toBe("أربعة وثمانون فاصلة خمسة وعشرون");
    expect(numberToArabicWords(84.05)).toBe("أربعة وثمانون فاصلة صفر خمسة");
  });

  it("formats Latin and Eastern Arabic digits including decimal separator", () => {
    expect(formatDigits(85, "LATIN")).toBe("85");
    expect(formatDigits(85, "ARABIC_EASTERN")).toBe("٨٥");
    expect(formatDigits(88.5, "ARABIC_EASTERN")).toBe("٨٨٫٥");
    expect(formatDigits("2026 - 2027 م", "ARABIC_EASTERN")).toBe("٢٠٢٦ - ٢٠٢٧ م");
  });

  it("calculates written-only, combined, and 0-10 scale grade summaries from taken subjects only", () => {
    const writtenOnly = calculateGradeSummary([90, 80, null, 0], ["70"], "WRITTEN_ONLY");
    expect(writtenOnly.count).toBe(2);
    expect(writtenOnly.total).toBe(170);
    expect(writtenOnly.average).toBe(85);
    expect(writtenOnly.predicateArabic).toBe("جيد جداً");

    const includeOral = calculateGradeSummary([90, 80], ["70", "ممتاز"], "INCLUDE_ORAL");
    expect(includeOral.total).toBe(240);
    expect(includeOral.average).toBe(80);
    expect(includeOral.predicateArabic).toBe("جيد جداً");

    // Skala 0-10: hanya hitung 9 mapel yang ada nilainya (abaikan null)
    const scale10 = calculateGradeSummary(
      [10, 6, 5, 6, 10, 10, 9, 10, 5, null, null],
      [],
      "WRITTEN_ONLY"
    );
    expect(scale10.count).toBe(9);
    expect(scale10.total).toBe(71);
    expect(scale10.average).toBe(7.9);
    expect(scale10.predicateArabic).toBe("جيد");

    // Verifikasi seluruh 6 tingkat predikat (1-2 Rasib, 3-4 Dha'if, 5-6 Maqbul, 7 Jayyid, 8 Jayyid Jiddan, 9+ Mumtaz)
    expect(calculateGradeSummary([2, 2], []).predicateArabic).toBe("راسب");
    expect(calculateGradeSummary([3, 4], []).predicateArabic).toBe("ضعيف");
    expect(calculateGradeSummary([5, 6], []).predicateArabic).toBe("مقبول");
    expect(calculateGradeSummary([7, 7], []).predicateArabic).toBe("جيد");
    expect(calculateGradeSummary([8, 8], []).predicateArabic).toBe("جيد جداً");
    expect(calculateGradeSummary([9, 10], []).predicateArabic).toBe("ممتاز");
  });

  it("formats class identity label with Arabic ordinal spelling", () => {
    expect(formatArabicClassLabel("١", "ARABIC_EASTERN")).toBe("١ (الأوّل)");
    expect(formatArabicClassLabel("٢", "ARABIC_EASTERN")).toBe("٢ (الثاني)");
    expect(formatArabicClassLabel("٣", "ARABIC_EASTERN")).toBe("٣ (الثالث)");
    expect(formatArabicClassLabel("٤", "ARABIC_EASTERN")).toBe("٤ (الرابع)");
    expect(formatArabicClassLabel("٥", "ARABIC_EASTERN")).toBe("٥ (الخامس)");
    expect(formatArabicClassLabel("٦", "ARABIC_EASTERN")).toBe("٦ (السادس)");
    expect(formatArabicClassLabel("1", "LATIN")).toBe("1 (الأوّل)");
    expect(formatArabicClassLabel("Kelas 3", "ARABIC_EASTERN")).toBe("٣ (الثالث)");
  });
});
