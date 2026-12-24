import { readFile } from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import { NextResponse } from "next/server";
import { denyDermatRequest } from "@/lib/dermat/session";

const ROOT = path.join(process.cwd(), "private", "dermat");

function badPath(rel: string) {
  return !rel || rel.includes("..") || rel.startsWith("/") || !/^[\w./-]+$/.test(rel);
}

async function localFile(rel: string) {
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return null;
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}

const IMAGE_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function imageContentType(rel: string) {
  const lower = rel.toLowerCase();
  const ext = Object.keys(IMAGE_TYPES).find((k) => lower.endsWith(k));
  return ext ? IMAGE_TYPES[ext] : null;
}

export async function GET(request: Request) {
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const rel = url.searchParams.get("p") ?? "";
  const contentType = imageContentType(rel);
  if (badPath(rel) || !contentType) {
    return NextResponse.json({ error: "Bad path" }, { status: 400 });
  }

  const local = await localFile(rel);
  if (local) {
    return new NextResponse(local, {
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  const blob = await get(`dermat/${rel}`, { access: "private" });
  if (!blob || blob.statusCode !== 200 || !blob.stream) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(blob.stream, {
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
