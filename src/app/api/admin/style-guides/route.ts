import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, readJsonObject, textField } from "@/lib/api";
import { writeLog } from "@/lib/logs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const guides = await prisma.styleGuide.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ guides });
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const name = textField(body, "name");
  const content = textField(body, "content");
  const id = textField(body, "id");
  const activate = body.isActive === true;

  if (!name || !content) return jsonError("نام و متن راهنما لازم است.", 400);

  if (id) {
    const existing = await prisma.styleGuide.findUnique({ where: { id } });
    if (!existing) return jsonError("راهنمای سبک پیدا نشد.", 404);
  }

  const guide = await prisma.$transaction(async (tx) => {
    if (activate) {
      await tx.styleGuide.updateMany({ data: { isActive: false } });
    }
    return id
      ? tx.styleGuide.update({ where: { id }, data: { name, content, isActive: activate } })
      : tx.styleGuide.create({ data: { name, content, isActive: activate } });
  });

  await writeLog("INFO", `style guide: saved ${guide.id}${activate ? " (active)" : ""}`);
  return NextResponse.json({ guide });
}
