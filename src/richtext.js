// src/richtext.js
// Model mətnini sadə bloklara çevirir. HTML yaratmır: UI blokları textContent ilə render edir,
// ona görə mətndəki <teq>-lər adi mətn kimi görünür.
// Dəstək (yalnız): abzas, **qalın**, siyahı (-, *, •, 1. / 1)), başlıq (# ... və ya tək sətirlik **Başlıq**).
//
// Qaytarır: [{ type: "p" | "h", inlines }, { type: "ul" | "ol", items: [inlines] }]
//   inlines = [{ text, bold }]

const BOLD = /\*\*([^*\n]+?)\*\*/g;
const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/;
const BOLD_LINE = /^\*\*([^*\n]{1,80}?)\*\*:?\s*$/;
const LIST_ITEM = /^\s*(?:([-*•])|(\d{1,3})[.)])\s+(.*)$/;

/** **qalın** hissələri ayırır. Bağlanmamış ** olduğu kimi qalır (axın zamanı). */
export function parseInline(text) {
  const src = String(text ?? "");
  const out = [];
  let last = 0;
  BOLD.lastIndex = 0;
  let m;
  while ((m = BOLD.exec(src)) !== null) {
    if (m.index > last) out.push({ text: src.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = BOLD.lastIndex;
  }
  if (last < src.length) out.push({ text: src.slice(last), bold: false });
  return out.filter((p) => p.text.length > 0);
}

/** Bütöv mətni bloklara bölür. */
export function parseRich(text) {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let para = null;
  let list = null;

  const flush = () => {
    if (para) blocks.push({ type: "p", inlines: parseInline(para.join("\n")) });
    if (list) blocks.push(list);
    para = null;
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    const h = HEADING.exec(line.trim()) ?? BOLD_LINE.exec(line.trim());
    if (h) {
      flush();
      blocks.push({ type: "h", inlines: parseInline(h[1].replace(/\s*:\s*$/, "")) });
      continue;
    }
    const li = LIST_ITEM.exec(line);
    if (li) {
      const type = li[2] ? "ol" : "ul";
      if (para) flush();
      if (list && list.type !== type) flush();
      if (!list) list = { type, items: [] };
      list.items.push(parseInline(li[3]));
      continue;
    }
    if (list) {
      // Siyahıdan sonra boş sətirsiz gələn adi sətir: əvvəlki maddənin davamıdır
      const item = list.items[list.items.length - 1];
      list.items[list.items.length - 1] = parseInline(item.map((p) => (p.bold ? `**${p.text}**` : p.text)).join("") + " " + line.trim());
      continue;
    }
    (para ??= []).push(line.trim());
  }
  flush();
  return blocks;
}
