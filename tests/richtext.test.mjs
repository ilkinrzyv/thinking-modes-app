import { test } from "node:test";
import assert from "node:assert/strict";
import { parseInline, parseRich } from "../src/richtext.js";

const plain = (inl) => inl.map((p) => (p.bold ? `[${p.text}]` : p.text)).join("");

test("parseInline: qalın hissələr ayrılır, bağlanmamış ** qalır", () => {
  assert.deepEqual(parseInline("bir **iki** üç"), [
    { text: "bir ", bold: false },
    { text: "iki", bold: true },
    { text: " üç", bold: false },
  ]);
  assert.equal(plain(parseInline("yarım **qalın")), "yarım **qalın");
  assert.deepEqual(parseInline(""), []);
});

test("parseRich: abzaslar boş sətirlə ayrılır, sətir keçidi abzas daxilində qalır", () => {
  const b = parseRich("Birinci sətir\nikinci sətir\n\nYeni abzas");
  assert.equal(b.length, 2);
  assert.equal(b[0].type, "p");
  assert.equal(plain(b[0].inlines), "Birinci sətir\nikinci sətir");
  assert.equal(plain(b[1].inlines), "Yeni abzas");
});

test("parseRich: siyahılar (- * • və nömrəli), növ dəyişəndə yeni siyahı", () => {
  const b = parseRich("Giriş:\n- bir\n* iki\n• üç\n1. A\n2) B");
  assert.deepEqual(b.map((x) => x.type), ["p", "ul", "ol"]);
  assert.deepEqual(b[1].items.map(plain), ["bir", "iki", "üç"]);
  assert.deepEqual(b[2].items.map(plain), ["A", "B"]);
});

test("parseRich: başlıqlar (# və tək sətirlik **Başlıq**)", () => {
  const b = parseRich("## Başlanğıc\nMətn\n\n**Nə dəyişdi:**\nDaha çox mətn");
  assert.deepEqual(b.map((x) => x.type), ["h", "p", "h", "p"]);
  assert.equal(plain(b[0].inlines), "Başlanğıc");
  assert.equal(plain(b[2].inlines), "Nə dəyişdi");
});

test("parseRich: HTML mətn kimi qalır, CRLF dəstəklənir", () => {
  const b = parseRich('<img src=x onerror="alert(1)">\r\n<b>x</b>');
  assert.equal(b.length, 1);
  assert.equal(plain(b[0].inlines), '<img src=x onerror="alert(1)">\n<b>x</b>');
});

test("parseRich: siyahıdan sonra gələn sətir maddənin davamıdır; boş mətn boş massivdir", () => {
  const b = parseRich("- birinci maddə\n  davamı\n\nSon");
  assert.equal(plain(b[0].items[0]), "birinci maddə davamı");
  assert.equal(b[1].type, "p");
  assert.deepEqual(parseRich(""), []);
  assert.deepEqual(parseRich("\n\n  \n"), []);
});
