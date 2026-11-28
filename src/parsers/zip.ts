/** Just enough of ZIP to open a zipped project: stored and deflated entries, no ZIP64, no encryption. */

export interface Limits {
  files: number;
  bytes: number;
  total: number;
}

/** Inflates, giving up as soon as the output passes `max`: the sizes an archive declares can lie. */
async function inflate(data: Blob, max: number): Promise<Blob | undefined> {
  const chunks: BlobPart[] = [];
  let size = 0;
  const reader = data.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(chunks);
    if ((size += value.length) > max) {
      await reader.cancel();
      return;
    }
    chunks.push(value as BlobPart);
  }
}

export async function unzip(zip: Blob, keep: (path: string) => boolean, limits: Limits): Promise<{ path: string; file: Blob }[]> {
  const view = async (start: number, end: number) => new DataView(await zip.slice(start, end).arrayBuffer());
  const damaged = () => new Error("This ZIP archive is damaged or is not a ZIP.");
  // The end record sits last, before a comment of at most 64 KB.
  const tailStart = Math.max(0, zip.size - 65557);
  const tail = await view(tailStart, zip.size);
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw damaged();
  const count = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const offset = tail.getUint32(end + 16, true);
  if (count === 0xffff || offset === 0xffffffff) throw new Error("ZIP64 archives are not supported; zip fewer files.");
  const directory = await view(offset, offset + size);

  const out: { path: string; file: Blob }[] = [];
  let total = 0;
  for (let i = 0, at = 0; i < count; i++) {
    if (at + 46 > directory.byteLength || directory.getUint32(at, true) !== 0x02014b50) throw damaged();
    const flags = directory.getUint16(at + 8, true);
    const method = directory.getUint16(at + 10, true);
    const packed = directory.getUint32(at + 20, true);
    const nameLength = directory.getUint16(at + 28, true);
    const local = directory.getUint32(at + 42, true);
    const path = new TextDecoder().decode(new Uint8Array(directory.buffer, at + 46, nameLength));
    at += 46 + nameLength + directory.getUint16(at + 30, true) + directory.getUint16(at + 32, true);
    if (path.endsWith("/") || path.startsWith("__MACOSX/") || !keep(path)) continue;
    if (flags & 1) throw new Error("This ZIP is encrypted.");
    if (method !== 0 && method !== 8) throw new Error(`${path} uses a ZIP compression that is not supported.`);
    if (out.length >= limits.files) throw new Error(`This ZIP holds more than ${limits.files} files to read.`);
    const header = await view(local, local + 30);
    if (header.byteLength < 30 || header.getUint32(0, true) !== 0x04034b50) throw damaged();
    const start = local + 30 + header.getUint16(26, true) + header.getUint16(28, true);
    const data = zip.slice(start, start + packed);
    const max = Math.min(limits.bytes, limits.total - total);
    const file = method === 8 ? await inflate(data, max).catch(() => Promise.reject(damaged())) : data.size <= max ? data : undefined;
    if (!file) {
      if (max === limits.bytes) continue; // one oversized file is left out, as in a folder
      throw new Error("This ZIP is too large to unpack.");
    }
    total += file.size;
    out.push({ path, file });
  }
  return out;
}
