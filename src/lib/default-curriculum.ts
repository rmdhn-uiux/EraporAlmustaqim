export interface DefaultSubject {
  orderIndex: number;
  nameArabic: string;
  nameLatin: string;
}

export interface DefaultOralComponent {
  groupNameArabic: string;
  groupOrder: number;
  nameArabic: string;
  orderIndex: number;
}

/**
 * Preset 29 mata pelajaran Ujian Tulis (مواد الإمتحان التحريري) dari Rapot D2.docx
 */
export const DEFAULT_D2_WRITTEN_SUBJECTS: DefaultSubject[] = [
  { orderIndex: 1, nameArabic: "اللغة العربية", nameLatin: "Bahasa Arab" },
  { orderIndex: 2, nameArabic: "المحفوظات", nameLatin: "Mahfudzot" },
  { orderIndex: 3, nameArabic: "المطالعة", nameLatin: "Muthala'ah" },
  { orderIndex: 4, nameArabic: "أخلاق للبنين", nameLatin: "Akhlaq lil Banin" },
  { orderIndex: 5, nameArabic: "خلاصة نور اليقين", nameLatin: "Khulashah Nurul Yaqin" },
  { orderIndex: 6, nameArabic: "الخط", nameLatin: "Khat / Kaligrafi" },
  { orderIndex: 7, nameArabic: "الإملاء", nameLatin: "Imla'" },
  { orderIndex: 8, nameArabic: "التجويد", nameLatin: "Tajwid" },
  { orderIndex: 9, nameArabic: "الآجرومية", nameLatin: "Al-Ajurumiyyah" },
  { orderIndex: 10, nameArabic: "العمريطي", nameLatin: "Imrithi" },
  { orderIndex: 11, nameArabic: "ألفية", nameLatin: "Alfiyyah" },
  { orderIndex: 12, nameArabic: "البلاغة", nameLatin: "Balaghah" },
  { orderIndex: 13, nameArabic: "التصريف", nameLatin: "Tashrif" },
  { orderIndex: 14, nameArabic: "متن البناء والأساس", nameLatin: "Matan Bina wal Asas" },
  { orderIndex: 15, nameArabic: "الكيلاني", nameLatin: "Kailani" },
  { orderIndex: 16, nameArabic: "قواعد الإعلال", nameLatin: "Qawa'idul I'lal" },
  { orderIndex: 17, nameArabic: "متن سفينة النجاة", nameLatin: "Matan Safinatun Najah" },
  { orderIndex: 18, nameArabic: "متن التقريب", nameLatin: "Matan Taqrib" },
  { orderIndex: 19, nameArabic: "فتح القريب", nameLatin: "Fathul Qarib" },
  { orderIndex: 20, nameArabic: "فتح المعين", nameLatin: "Fathul Mu'in" },
  { orderIndex: 21, nameArabic: "أصول الفقه", nameLatin: "Ushul Fiqih" },
  { orderIndex: 22, nameArabic: "رسالة المحيض", nameLatin: "Risalatul Mahidh" },
  { orderIndex: 23, nameArabic: "التفسير", nameLatin: "Tafsir" },
  { orderIndex: 24, nameArabic: "تفسير الجلالين", nameLatin: "Tafsir Jalalain" },
  { orderIndex: 25, nameArabic: "تفسير آيات الأحكام", nameLatin: "Tafsir Ayat Ahkam" },
  { orderIndex: 26, nameArabic: "علوم القرآن", nameLatin: "Ulumul Qur'an" },
  { orderIndex: 27, nameArabic: "الحديث", nameLatin: "Hadits" },
  { orderIndex: 28, nameArabic: "علوم الحديث", nameLatin: "Ulumul Hadits" },
  { orderIndex: 29, nameArabic: "رياض الصالحين", nameLatin: "Riyadhush Shalihin" },
];

/**
 * Preset 12 komponen Ujian Lisan (مواد الإمتحان الشفهي) dalam 3 kelompok dari Rapot D2.docx
 */
export const DEFAULT_D2_ORAL_COMPONENTS: DefaultOralComponent[] = [
  // Kelompok 1: Bahasa Arab (6 komponen)
  { groupNameArabic: "اللغة العربية", groupOrder: 1, nameArabic: "المحادثة", orderIndex: 1 },
  { groupNameArabic: "اللغة العربية", groupOrder: 1, nameArabic: "المفردات", orderIndex: 2 },
  { groupNameArabic: "اللغة العربية", groupOrder: 1, nameArabic: "النحو", orderIndex: 3 },
  { groupNameArabic: "اللغة العربية", groupOrder: 1, nameArabic: "الصرف", orderIndex: 4 },
  { groupNameArabic: "اللغة العربية", groupOrder: 1, nameArabic: "المحفوظات", orderIndex: 5 },
  { groupNameArabic: "اللغة العربية", groupOrder: 1, nameArabic: "الإملاء", orderIndex: 6 },
  // Kelompok 2: Fiqih (3 komponen)
  { groupNameArabic: "الفقه", groupOrder: 2, nameArabic: "إتقان المادة", orderIndex: 1 },
  { groupNameArabic: "الفقه", groupOrder: 2, nameArabic: "حفظ الأدعية", orderIndex: 2 },
  { groupNameArabic: "الفقه", groupOrder: 2, nameArabic: "التجربة", orderIndex: 3 },
  // Kelompok 3: Al-Qur'an (3 komponen)
  { groupNameArabic: "القرآن", groupOrder: 3, nameArabic: "القراءة", orderIndex: 1 },
  { groupNameArabic: "القرآن", groupOrder: 3, nameArabic: "التجويد", orderIndex: 2 },
  { groupNameArabic: "القرآن", groupOrder: 3, nameArabic: "حفظ السور", orderIndex: 3 },
];

export const PERSONALITY_OPTIONS = [
  { arabic: "ممتاز", latin: "Mumtaz (Sangat Baik)" },
  { arabic: "جيد جداً", latin: "Jayyid Jiddan (Baik Sekali)" },
  { arabic: "جيد", latin: "Jayyid (Baik)" },
  { arabic: "مقبول", latin: "Maqbul (Cukup)" },
  { arabic: "ناقص", latin: "Naqish (Kurang)" },
];
