import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const setting = await prisma.schoolSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  return NextResponse.json({ setting });
}

export async function PUT(req: Request) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const setting = await prisma.schoolSetting.upsert({
      where: { id: 1 },
      update: {
        nameArabicLine1: body.nameArabicLine1,
        nameArabicLine2: body.nameArabicLine2,
        nameLatin: body.nameLatin,
        reportTitleArabic: body.reportTitleArabic,
        cityArabic: body.cityArabic,
        mudirLabelArabic: body.mudirLabelArabic,
        mudirName: body.mudirName,
        waliLabelArabic: body.waliLabelArabic,
        digitStyle: body.digitStyle,
        calculationMode: body.calculationMode,
        predicatesJson:
          typeof body.predicatesJson === "string"
            ? body.predicatesJson
            : JSON.stringify(body.predicates),
      },
      create: {
        id: 1,
        nameArabicLine1: body.nameArabicLine1 ?? "معهد التربية الإسلامية",
        nameArabicLine2: body.nameArabicLine2 ?? "المستقيم",
      },
    });
    return NextResponse.json({ setting });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan" },
      { status: 500 }
    );
  }
}
