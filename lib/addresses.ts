// Reads email addresses from typed text, CSV and Excel (.xlsx) files. Runs in the browser; files are never uploaded.

const EMAIL = /^[a-z0-9_%+'-]+(\.[a-z0-9_%+'-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/i;
export const isEmail = (s: string) => s.length <= 254 && EMAIL.test(s);

/** Accepts lines, commas, semicolons, tabs, quotes and "Name <a@b.com>". Repeats are removed. */
export function findEmails(text: string): { good: string[]; wrong: string[] } {
  const good = new Set<string>();
  const wrong = new Set<string>();
  for (const part of text.split(/[\s,;|<>"()[\]\u200b\ufeff]+/)) {
    if (!part.includes("@")) continue;
    const word = part.replace(/^(e-?mail:|mailto:|')+/i, "").replace(/[.:!?']+$/, "");
    if (isEmail(word)) good.add(word.toLowerCase());
    else wrong.add(word || part);
  }
  return { good: [...good], wrong: [...wrong] };
}

function decode(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  return new TextDecoder().decode(bytes);
}

const unescape = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** An .xlsx file is a zip of XML files: read the ones that hold cell text. */
async function xlsxText(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip file");

  const out: string[] = [];
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    const local = view.getUint32(at + 42, true);
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (!/^xl\/(sharedStrings|worksheets\/[^/]+)\.xml$/i.test(name)) continue;

    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const raw = bytes.slice(start, start + size);
    const xml = method === 0
      ? new TextDecoder().decode(raw)
      : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    // One cell per line. Text inside a cell can be split over several tags, so other tags are simply dropped.
    out.push(unescape(xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").replace(/<f[ >][\s\S]*?<\/f>/g, "").replace(/<\/(si|c)>/g, "\n").replace(/<[^>]*>/g, "")));
  }
  return out.join("\n");
}

/** Text of a .csv, .txt or .xlsx file. Throws when the file cannot be read. */
export async function fileText(name: string, data: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(data);
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (isZip) return xlsxText(bytes);
  if (/\.(csv|txt|tsv)$/i.test(name)) return decode(bytes);
  throw new Error("unsupported file");
}
