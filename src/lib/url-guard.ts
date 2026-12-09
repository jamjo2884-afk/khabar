import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** نشانی به شبکه داخلی یا نشانی نامعتبر اشاره می‌کند. */
export class BlockedUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BlockedUrlError";
  }
}

function isPrivateIPv4(ip: string): boolean {
  // ورودی همیشه یک IPv4 معتبر است؛ isIP آن را بررسی کرده.
  const [first = 0, second = 0] = ip.split(".").map((part) => Number(part));

  if (first === 0 || first === 10 || first === 127) return true;
  if (first === 169 && second === 254) return true;
  if (first === 172 && second >= 16 && second <= 31) return true;
  if (first === 192 && second === 168) return true;
  if (first === 100 && second >= 64 && second <= 127) return true;
  if (first >= 224) return true;
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const address = ip.toLowerCase();
  if (address === "::" || address === "::1") return true;
  if (address.startsWith("fe80")) return true;
  if (address.startsWith("fc") || address.startsWith("fd")) return true;

  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(address);
  if (mapped?.[1]) return isPrivateIPv4(mapped[1]);

  return false;
}

function isPrivateAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * فقط نشانی عمومی http/https را می‌پذیرد.
 * نشانی‌های داخلی در درخواست به سرور (SSRF) خطر دارند.
 */
export async function assertPublicUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new BlockedUrlError("نشانی وارد‌شده معتبر نیست.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new BlockedUrlError("فقط نشانی‌های http و https پشتیبانی می‌شوند.");
  }

  if (process.env.ALLOW_PRIVATE_URLS === "1") return url;

  const hostname = url.hostname.replace(/^\[|\]$/g, "");

  if (isIP(hostname)) {
    if (isPrivateAddress(hostname)) {
      throw new BlockedUrlError("این نشانی به شبکه داخلی اشاره می‌کند و مجاز نیست.");
    }
    return url;
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(hostname, { all: true });
  } catch {
    throw new BlockedUrlError("نام میزبان پیدا نشد.");
  }

  if (addresses.length === 0 || addresses.some((item) => isPrivateAddress(item.address))) {
    throw new BlockedUrlError("این نشانی به شبکه داخلی اشاره می‌کند و مجاز نیست.");
  }

  return url;
}
