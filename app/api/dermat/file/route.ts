import { readFile } from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import { NextResponse } from "next/server";

const ROOT = path.join(process.cwd(), "private", "dermat");

function badPath(rel: string) {
  return !rel || rel.includes("..") || rel.startsWith("/") || !/^[\w./-]+$/.test(rel);
}

async function localFile(rel: string) {
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) return null;
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rel = url.searchParams.get("p") ?? "";
  if (badPath(rel) || !rel.endsWith(".jpg")) {
    return NextResponse.json({ error: "Bad path" }, { status: 400 });
  }

  const local = await localFile(rel);
  if (local) {
    return new NextResponse(local, {
      headers: {
        "Content-Type": rel.endsWith(".json") ? "application/json" : "image/jpeg",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const blob = await get(`dermat/${rel}`, { access: "private", useCache: false });
  if (!blob || blob.statusCode !== 200 || !blob.stream) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(blob.stream, {
    headers: {
      "Content-Type": blob.blob.contentType || "image/jpeg",
      "Cache-Control": "private, no-store",
    },
  });
}
