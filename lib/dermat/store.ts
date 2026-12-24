import { mkdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, list, put } from "@vercel/blob";

export const LOCAL_ROOT = path.join(process.cwd(), "private", "dermat");

export async function localStoreReady() {
  try {
    await readFile(path.join(LOCAL_ROOT, "patients.json"), "utf8");
    return true;
  } catch {
    return false;
  }
}

export async function saveFile(rel: string, bytes: Buffer, contentType: string) {
  if (await localStoreReady()) {
    const target = path.join(LOCAL_ROOT, rel);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
    return;
  }
  await put(`dermat/${rel}`, bytes, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
    cacheControlMaxAge: 3600,
  });
}

export async function deleteFile(rel: string) {
  if (await localStoreReady()) {
    await unlink(path.join(LOCAL_ROOT, rel)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
    return;
  }
  await del(`dermat/${rel}`);
}

/** Deletes everything inside a folder. `rel` must be a fixed folder plus a validated patient ID. */
export async function deleteFolder(rel: string) {
  if (await localStoreReady()) {
    await rm(path.join(LOCAL_ROOT, rel), { recursive: true, force: true });
    return;
  }
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `dermat/${rel}/`, cursor });
    if (page.blobs.length) await del(page.blobs.map((blob) => blob.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}

/** True the first time a key is claimed. Any failure counts as already claimed. */
export async function claimOnce(key: string) {
  try {
    if (await localStoreReady()) {
      const dir = path.join(LOCAL_ROOT, "oauth");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, key), "used", { flag: "wx" });
      return true;
    }
    await put(`dermat/oauth/${key}`, "used", { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "text/plain" });
    return true;
  } catch {
    return false;
  }
}
