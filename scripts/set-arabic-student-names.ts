import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ARABIC_NAMES: Record<string, string> = {
  // Kelas 1 (22)
  "Afiqah Ayla Sunny": "أفيقة أيلا سوني",
  "Ahmad Habibie El Haqq": "أحمد حبيبي الحق",
  "Ainun Wardatin Najihah": "عين وردة النجيحة",
  "Ajeng Sukma Ayu": "أجينج سوكما أيو",
  "Anjani Putri Najwa": "أنجاني فوتري نجوى",
  "Aziyzatun Rofiyfah": "عزيزة رفيفة",
  "Chinday Mutiara Wahyu": "شينداي موتيارا وحي",
  "Dhia Syarafana Azizah": "ضياء شرفنا عزيزة",
  "Dzakira Talita Zahra": "ذاكرة تاليتا زهراء",
  "Fikri Ibrahim": "فكري إبراهيم",
  "Irgi Qais Ahmad Yusuf": "إيرجي قيس أحمد يوسف",
  "Muhamad Hafizudin": "محمد حفيظ الدين",
  "Muhammad Akmal Daffa Firdaus": "محمد أكمل دفاع فردوس",
  "Muhammad Fatih Zuhri": "محمد فاتح زهري",
  "Muhammad Luthfian Abydzarrahman": "محمد لطفيان أبي ذر الرحمن",
  "Muhammad Oziel Nugroho": "محمد أوزيل نوغروهو",
  "Muhammad Vicky Evani": "محمد فيكي إيفاني",
  "Nayla Permata Bahri": "نائلة فرماتا بحري",
  "Safa Khairun Nisa": "صفا خير النساء",
  "Satriyo Aditiya": "ساتريو أديتيا",
  "Syafira Aulia": "شفيرة أولياء",
  "Syakira Aghni Faustine": "شاكرة أغني فاوستين",

  // Kelas 2 (36)
  "Ahmad Badawi": "أحمد بدوي",
  "Ahmad Habibu Rahman": "أحمد حبيب الرحمن",
  "Ahmad Syahputra": "أحمد شاه فوترا",
  "Alif Putra Solihin": "أليف فوترا الصالحين",
  "Alim Ibrachim Maghribi": "عالم إبراهيم مغربي",
  "Alvaro Kautsar Adelio": "ألفارو كوثر أديليو",
  "Alwi Noor Rohim": "علوي نور الرحيم",
  "Artika Tuzzahra Nisa Fitriani": "أرتيكا الزهراء نساء فطرياني",
  "Athifannisa Humaidan": "عاطفة النساء حميدان",
  "Aulia Salsabila": "أولياء سلسبيلا",
  "Aura Dwi Anindya": "أورا دوي أنينديا",
  "Auxelia Kenza Ashafani": "أوكسيليا كنزا أصفهاني",
  "Bagus Maulana Muflih": "باغوس مولانا مفلح",
  "Faeyzar Bagas Pradipta": "فايزر باغاس براديبتا",
  "Farel Alfian Yudistira": "فاريل ألفيان يوديستيرا",
  "Fitria Karmila": "فطرية كرميلة",
  "Ganshar Putra Laksana": "غانشار فوترا لاكسانا",
  "Kinaya Asyila Zidna": "كناية أصيلة زدنا",
  "Mochammad Zidane Ibnu Haspra": "محمد زيدان ابن هاسبرا",
  "Muchamad Wahyu Sutiawan": "محمد وحي سوتياوان",
  "Muhammad Ainur Ridho Mirza": "محمد عين الرضا ميرزا",
  "Muhammad Ghaisan Athar": "محمد غيسان أطهر",
  "Muhammad Ihsan Nurudin": "محمد إحسان نور الدين",
  "Muhammad Nur Fatih Karim Ali": "محمد نور فاتح كريم علي",
  "Nadil Ulum Annafis": "نادي العلوم النفيس",
  "Natasya Putri Alseplin": "ناتاشا فوتري السيفلين",
  "Nazwa Yulia Zahra": "نجوى يوليا زهراء",
  "Raihana Zalfa Naqiya": "ريحانة زلفى نقية",
  "Rayi Ramadhan Alkahfi": "رايي رمضان الكهفي",
  "Salam Kahuripan Barzilin": "سلام كاهوريفان برزيلين",
  "Shefa Herfira": "شيفا هيرفيرا",
  "Siti Fatimah Arrusy": "سيتي فاطمة العرش",
  "Suja Awan Rahman": "شجاع أوان الرحمن",
  "Syarifah": "شريفة",
  "Thifatul Musyafa": "طيفة المشفّع",
  "Yaqhdan Irhab Tipan": "يقظان إرهاب تيفان",

  // Kelas 3 (20)
  "Afiqah Nurul Wafa": "أفيقة نور الوفاء",
  "Ahmad Hasby Asy'Ari": "أحمد حسبي الأشعري",
  "Gibran Fathir Ardhani": "جبران فاطر أرضاني",
  "Habibi Rafi Al Rabani": "حبيبي رافع الربّاني",
  "Ibnu Aqil Hajami": "ابن عقيل حجامي",
  "Kiano Ahmad Atta Rayhan": "كيانو أحمد عطاء ريحان",
  "Lubna Helwa Zahra": "لبنى حلوة زهراء",
  "Lucky Abi Rasya": "لوكي أبي راشا",
  "Muhammad Faiz Alfarizi": "محمد فائز الفارسي",
  "Muhammad Fauzan Al Bukhari": "محمد فوزان البخاري",
  "Muhammad Hasan Hafizh": "محمد حسن حافظ",
  "Muhammad Khoirul Azam": "محمد خير العزام",
  "Muhammad Nur Fatih": "محمد نور فاتح",
  "Nazirah Tasya Darmala": "ناظرة تاشا دارمالا",
  "Rizki Supriyadi": "رزقي سوبريادي",
  "Salsabila Avrianti": "سلسبيلا أفريانتي",
  "Sayid Muhammad Fatah": "سيد محمد فتاح",
  "Titian Hasanah Nasution": "تيتيان حسنة ناسوتيون",
  "Zahratul Muna Zein": "زهرة المنى زين",
  "Zaidan Naufal Alif Nasution": "زيدان نوفل أليف ناسوتيون",

  // Kelas 4 (17)
  "Aisyah Indah Putri": "عائشة إنداه فوتري",
  "Avila Nazhifan Fritzie": "أفيلا نظيفان فريتزي",
  "Grayne Jasmine": "غراين ياسمين",
  "Haikal Zain": "هيكل زين",
  "Keizha Amelia Sabella": "كيزا أميليا سابيلا",
  "Mohamad Zaky Mirza": "محمد زكي ميرزا",
  "Mohammad Robi Maulana": "محمد ربي مولانا",
  "Muhamad Putra Aditia": "محمد فوترا أديتيا",
  "Muhammad Althof Syamsudin": "محمد ألطاف شمس الدين",
  "Muhammad Fathan Al Zahrawi": "محمد فتحان الزهراوي",
  "Muhammad Ghifari Al Afghani": "محمد غفاري الأفغاني",
  "Muhammad Kamarul Tamam Wijayanto": "محمد قمر التمام ويجايانتو",
  "Muhammad Rizal Alfatih": "محمد ريزال الفاتح",
  "Najwa Maulidah Rabbani": "نجوى مولدة ربّاني",
  "Rifa Hikmatul Zahro": "رفعة حكمة الزهراء",
  "Salsabila Azahra": "سلسبيلا الزهراء",
  "Syahira Marwatul Ulya": "شهيرة مروة العليا",

  // Kelas 5 (27)
  "Ahlil Abdul Royan": "أهل عبد الريان",
  "Ahmad Fawwaz Makky": "أحمد فوّاز مكي",
  "Albi Murfi Januar": "ألبي مورفي جانوار",
  "Ali Albaihaqi": "علي البيهقي",
  "Annisa Khoiru Zacky": "النساء خير زكي",
  "Annisa Putri Wardah": "النساء فوتري وردة",
  "Ardo Bi Tamalanreo": "أردو بي تامالانريو",
  "Bintang Taura Rahman": "بينتانغ تاورا الرحمن",
  "Divine Mulyadi": "ديفاين موليادي",
  "Fahira Afifa": "فهيرة عفيفة",
  "Faris Al Fattah": "فارس الفتاح",
  "Favian Khalfani Irawan": "فافيان خلفاني إيراوان",
  "Ghina Luthviana": "غنى لطفيانا",
  "Ilma Musnidah": "علمة مسندة",
  "Indah Ramadhani": "إنداه رمضاني",
  "Intan Aulia": "إينتان أولياء",
  "Laskar Pratama": "لاسكار براتاما",
  "Muhamad Khaffi Mauludin": "محمد خفي مولود الدين",
  "Muhamad Nahdan Afkar": "محمد نهدان أفكار",
  "Muhammad Aldhani Hakim": "محمد الداني حكيم",
  "Muhammad Farhan Firmansyah": "محمد فرحان فيرمانشاه",
  "Muhammad Khoirul Fahmi": "محمد خير الفهمي",
  "Muhammad Khorul Sahlan Matondang": "محمد خير السهلان ماتوندانغ",
  "Nayla Ramadhani": "نائلة رمضاني",
  "Nazula Nur Hafizah": "نزولة نور حفيظة",
  "Raysa Jalaludin": "رايسا جلال الدين",
  "Zalfa Rakha Alifi": "زلفى رخاء أليفي",

  // Kelas 6 (21)
  "Adriana Kabir": "أدريانا كبير",
  "Alifa Zayda": "أليفة زايدة",
  "Ananda Syaiful Ramdhan": "أناندا سيف رمضان",
  "Arif Wicaksono": "عارف ويجاكسونو",
  "Ghaisan Muhammad Alman": "غيسان محمد ألمان",
  "Hannan Syahid Firmansyah": "حنان شهيد فيرمانشاه",
  "Indah Fitri Lestari": "إنداه فطري ليستاري",
  "Janu Alpiansyah": "جانو ألفيانشاه",
  "Khonitatur Salsabila Naqia": "قانتة سلسبيلا نقية",
  "Meisya Aulia Putri Hasanah": "ميشا أولياء فوتري حسنة",
  "Muhammad Arif Tajudin": "محمد عارف تاج الدين",
  "Muhammad Barkan": "محمد بركان",
  "Muhammad Hizam Zaky": "محمد حزام زكي",
  "Muhammad Rafli Rana Caraka": "محمد رافلي رانا تشاراكا",
  "Muhammad Raihan Ramadhan": "محمد ريحان رمضان",
  "Nadia Latifah": "نادية لطيفة",
  "Naila Farha": "نائلة فرحة",
  "Rafa Bachtiar Syaeful Juhri": "رافا بختيار سيف الزهري",
  "Syifa Hanifah": "شفاء حنيفة",
  "Thufail Farel": "طفيل فاريل",
  "Yudha Aulia Putra": "يودا أولياء فوترا",
};

async function main() {
  const students = await prisma.student.findMany({
    include: { classroom: { select: { name: true } } },
  });

  let updated = 0;
  const missing: string[] = [];

  for (const st of students) {
    const ar = ARABIC_NAMES[st.fullNameLatin];
    if (!ar) {
      missing.push(`${st.classroom.name}: ${st.fullNameLatin}`);
      continue;
    }
    await prisma.student.update({
      where: { id: st.id },
      data: { fullNameArabic: ar },
    });
    updated++;
  }

  console.log(`Berhasil memperbarui nama Arab untuk ${updated} / ${students.length} santri.`);
  if (missing.length > 0) {
    console.warn("Belum ada di mapping:", missing);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
