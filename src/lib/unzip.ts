/**
 * Reads files out of a .zip (a Minecraft .jar or a resource pack is a zip), in the browser.
 * Only what's asked for is unpacked; compressed entries are inflated with DecompressionStream.
 */

export interface ZipEntryInfo {
  name: string;
  method: number;
  compressedSize: number;
  offset: number; // of the local header
}

/** Lists the files in a zip (from its central directory). */
export function listZip(buf: ArrayBuffer): ZipEntryInfo[] {
  const dv = new DataView(buf);
  // the end-of-central-directory record is within the last 64 KB
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('This is not a .zip or .jar file.');
  let count = dv.getUint16(eocd + 10, true);
  let cd = dv.getUint32(eocd + 16, true);
  // ZIP64: the real values are in the ZIP64 end record
  if (cd === 0xffffffff || count === 0xffff) {
    const loc = eocd - 20;
    if (loc >= 0 && dv.getUint32(loc, true) === 0x07064b50) {
      const rec = Number(dv.getBigUint64(loc + 8, true));
      count = Number(dv.getBigUint64(rec + 32, true));
      cd = Number(dv.getBigUint64(rec + 48, true));
    }
  }
  const dec = new TextDecoder();
  const out: ZipEntryInfo[] = [];
  let p = cd;
  for (let n = 0; n < count && p + 46 <= buf.byteLength; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    let compressedSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    let offset = dv.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
    // ZIP64 sizes and offset live in an extra field
    if (compressedSize === 0xffffffff || offset === 0xffffffff) {
      let e = p + 46 + nameLen;
      const end = e + extraLen;
      while (e + 4 <= end) {
        const id = dv.getUint16(e, true), size = dv.getUint16(e + 2, true);
        if (id === 1) {
          let q = e + 4;
          if (dv.getUint32(p + 24, true) === 0xffffffff) q += 8; // uncompressed size
          if (compressedSize === 0xffffffff) { compressedSize = Number(dv.getBigUint64(q, true)); q += 8; }
          if (offset === 0xffffffff) offset = Number(dv.getBigUint64(q, true));
        }
        e += 4 + size;
      }
    }
    out.push({ name, method, compressedSize, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** The bytes of one file in the zip. */
export async function readZipEntry(buf: ArrayBuffer, e: ZipEntryInfo): Promise<Uint8Array> {
  const dv = new DataView(buf);
  if (dv.getUint32(e.offset, true) !== 0x04034b50) throw new Error(`Damaged zip entry: ${e.name}`);
  const start = e.offset + 30 + dv.getUint16(e.offset + 26, true) + dv.getUint16(e.offset + 28, true);
  const data = new Uint8Array(buf, start, e.compressedSize);
  if (e.method === 0) return data;
  if (e.method !== 8) throw new Error(`Unsupported compression in ${e.name}`);
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
