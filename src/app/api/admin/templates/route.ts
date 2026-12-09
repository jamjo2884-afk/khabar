import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, readJsonObject, textField } from "@/lib/api";
import { writeLog } from "@/lib/logs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const templates = await prisma.template.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ templates });
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) return jsonError("بدنه درخواست معتبر نیست.", 400);

  const name = textField(body, "name");
  const content = textField(body, "content");
  const id = textField(body, "id");

  if (!name || !content) return jsonError("نام و متن قالب لازم است.", 400);

  if (id) {
    const existing = await prisma.template.findUnique({ where: { id } });
    if (!existing) return jsonError("قالب پیدا نشد.", 404);
  }

  const template = id
    ? await prisma.template.update({ where: { id }, data: { name, content } })
    : await prisma.template.create({ data: { name, content } });

  await writeLog("INFO", `template: saved ${template.id}`);
  return NextResponse.json({ template });
}
