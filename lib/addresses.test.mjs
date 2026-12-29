// Run with: node --test lib/addresses.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { fileText, findEmails, isEmail } from "./addresses.ts";

const buf = (b) => { const u = Uint8Array.from(b); return u.buffer; };
const read = async (name, data) => findEmails(await fileText(name, buf(data))).good;

function zip(files, method = 8) {
  const parts = [], dir = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), data = method ? deflateRawSync(Buffer.from(text)) : Buffer.from(text);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(method, 8); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(method, 10); c.writeUInt32LE(data.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    parts.push(l, n, data); dir.push(c, n); offset += 30 + n.length + data.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, d, e]);
}

test("accepts normal addresses", () => {
  for (const a of ["a@b.gr", "first.last+x@shop-one.co.uk", "INFO@Shop.com", "o'neil@b.com"]) assert.ok(isEmail(a), a);
});
test("refuses broken addresses", () => {
  for (const a of ["a@b", "@b.com", "a@.com", "a b@c.com", "a@b..com", ".a@b.com", "a.@b.com", "a@-b.com", "$(x)@b.com", "ά@b.com", "a@@b.com", ""]) assert.ok(!isEmail(a), a);
});
test("splits every common way of writing a list", () => {
  assert.deepEqual(findEmails('a@x.com, b@x.com;c@x.com\nBob <d@x.com>\te@x.com "f@x.com" (g@x.com) mailto:h@x.com i@x.com.').good,
    ["a@x.com", "b@x.com", "c@x.com", "d@x.com", "e@x.com", "f@x.com", "g@x.com", "h@x.com", "i@x.com"]);
});
test("removes repeats, whatever the capitals", () => assert.deepEqual(findEmails("A@x.com a@X.com").good, ["a@x.com"]));
test("reports mistakes and ignores plain words", () => assert.deepEqual(findEmails("Shop Anna anna@shop maria@b.gr"), { good: ["maria@b.gr"], wrong: ["anna@shop"] }));
test("empty text gives nothing", () => assert.deepEqual(findEmails(""), { good: [], wrong: [] }));

test("reads CSV with a header, quotes and BOM", async () =>
  assert.deepEqual(await read("a.csv", Buffer.from('\ufeffName,Email\r\n"Shop, Anna","a@x.com"\r\nΜαρία,b@x.gr\r\n')), ["a@x.com", "b@x.gr"]));
test("reads semicolon CSV", async () => assert.deepEqual(await read("a.CSV", Buffer.from("Email;Name\na@x.com;A")), ["a@x.com"]));
test("reads UTF-16 text saved by Excel", async () => assert.deepEqual(await read("a.txt", Buffer.from("\ufeffEmail\tName\na@x.com\tΆ", "utf16le")), ["a@x.com"]));

const book = {
  "[Content_Types].xml": "<x>no@no.com</x>",
  "docProps/core.xml": "<x>author@no.com</x>",
  "xl/sharedStrings.xml": "<sst><si><t>Email</t></si><si><t>a@x.com</t></si><si><r><t>b@</t></r><r><t>x.com</t></r></si><si><t>Tom &amp; Co &lt;c@x.com&gt;</t></si></sst>",
  "xl/worksheets/sheet1.xml": '<worksheet><c r="A1" t="s"><v>1</v></c><c r="A2" t="inlineStr"><is><t>d@x.com</t></is></c><c t="str"><f>LOWER("Z@Z.com")</f><v>e@x.com</v></c><c><v>5</v></c></worksheet>',
};
const want = ["a@x.com", "b@x.com", "c@x.com", "d@x.com", "e@x.com"];
test("reads Excel cells and nothing else in the file", async () => assert.deepEqual(await read("a.xlsx", zip(book)), want));
test("reads Excel files stored without compression", async () => assert.deepEqual(await read("a.xlsx", zip(book, 0)), want));
test("refuses files it cannot read", async () => {
  await assert.rejects(read("old.xls", Buffer.from([0xd0, 0xcf, 0x11, 0xe0])));
  await assert.rejects(read("a.pdf", Buffer.from("%PDF a@x.com")));
  await assert.rejects(read("broken.xlsx", Buffer.from("PK broken")));
});
