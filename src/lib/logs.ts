import { prisma } from "./prisma";

export type LogLevel = "INFO" | "WARN" | "ERROR";

const MAX_MESSAGE_LENGTH = 2000;

export async function writeLog(level: LogLevel, message: string): Promise<void> {
  try {
    await prisma.log.create({ data: { level, message: message.slice(0, MAX_MESSAGE_LENGTH) } });
  } catch {
    // ثبت لاگ نباید جریان اصلی را متوقف کند.
  }
}
