import { describe, expect, it } from "vitest";
import {
  calculateGradeSummary,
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

  it("calculates written-only and combined grade summaries", () => {
    const writtenOnly = calculateGradeSummary([90, 80], ["70"], "WRITTEN_ONLY");
    expect(writtenOnly.total).toBe(170);
    expect(writtenOnly.average).toBe(85);
    expect(writtenOnly.predicateArabic).toBe("جيد جداً");

    const includeOral = calculateGradeSummary([90, 80], ["70", "ممتاز"], "INCLUDE_ORAL");
    expect(includeOral.total).toBe(240);
    expect(includeOral.average).toBe(80);
    expect(includeOral.predicateArabic).toBe("جيد جداً");
  });
});
