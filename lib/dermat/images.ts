import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { z } from "zod";
import { DermatError } from "./errors";

// Vercel rejects request bodies over 4.5 MB, and base64 adds a third.
const MAX_INLINE_BYTES = 3 * 1024 * 1024;
const MAX_REMOTE_BYTES = 8 * 1024 * 1024;

export type ImagePayload = { bytes: Buffer; mime: string; ext: string };

export const imageFields = {
  imageBase64: z.string().trim().min(1).optional().describe("Photo as base64 or a data URL. JPEG, PNG or WebP, up to 3 MB."),
  imageUrl: z.string().trim().url().optional().describe("Public https link to a JPEG, PNG or WebP. It is copied into private storage."),
};

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}

function isPublicAddress(address: string) {
  if (isIP(address) === 4) return !blocked.check(address, "ipv4");
  // Global unicast IPv6 only, which excludes loopback, private, link-local and IPv4-mapped ranges.
  return /^[23]/.test(address) && !/^2002:/i.test(address);
}

/** The file's own bytes decide the type, not the name or header it arrived with. */
export function toImage(bytes: Buffer, max = MAX_INLINE_BYTES): ImagePayload {
  if (!bytes.length) throw new DermatError("The image is empty.");
  if (bytes.length > max) throw new DermatError(`The image is over ${max / 1024 / 1024} MB.`);
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { bytes, mime: "image/jpeg", ext: ".jpg" };
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return { bytes, mime: "image/png", ext: ".png" };
  if (bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP") {
    return { bytes, mime: "image/webp", ext: ".webp" };
  }
  throw new DermatError("The image must be a JPEG, PNG or WebP.");
}

async function fetchImage(raw: string) {
  let url = new URL(raw);
  for (let hop = 0; hop < 4; hop += 1) {
    if (url.protocol !== "https:") throw new DermatError("imageUrl must start with https.");
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = await lookup(host, { all: true }).catch(() => []);
    if (!addresses.length || addresses.some((item) => !isPublicAddress(item.address))) {
      throw new DermatError("imageUrl must point to a public website.");
    }
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000), cache: "no-store" });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    if (!res.ok || !res.body) throw new DermatError(`Could not download imageUrl (${res.status}).`);
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_REMOTE_BYTES) {
        await reader.cancel();
        throw new DermatError("The image is over 8 MB.");
      }
      chunks.push(value);
    }
    return toImage(Buffer.concat(chunks), MAX_REMOTE_BYTES);
  }
  throw new DermatError("imageUrl redirects too many times.");
}

export async function readImage(input: { imageBase64?: string; imageUrl?: string }) {
  if (input.imageBase64) return toImage(Buffer.from(input.imageBase64.replace(/^data:[^,]*,/, ""), "base64"));
  if (input.imageUrl) return fetchImage(input.imageUrl);
  return null;
}
