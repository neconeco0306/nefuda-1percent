// Whole yen only, so there is no floating-point error. tax(100, 8, "floor") = 8
export const tax = (base, rate, how) => { const n = base * rate; return how === "ceil" ? Math.ceil(n / 100) : how === "round" ? Math.floor((n + 50) / 100) : Math.floor(n / 100); };

// The price before tax for a price that includes 8%. With one way of rounding there is one answer or none
export function fromIn8(price, how) {
  for (let b = Math.max(0, Math.floor(price / 1.08) - 2); b <= Math.ceil(price / 1.08) + 2; b++) if (b + tax(b, 8, how) === price) return { base: b, exact: true };
  return { base: Math.round(price / 1.08), exact: false };
}

// One cell that is a price and nothing else: 100, 1,280円, ¥1,280-, 100.0, 108円(税込)
export function money(cell) {
  const m = cell.trim().match(/^(税込|税抜|本体)?\s*[¥\\]?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.0+)?\s*円?\s*-?\s*(?:\(?(税込|税抜|本体)み?\)?)?$/);
  return m && { price: Number(m[2].replace(/,/g, "")), kind: kindOf(m[1] ?? m[3] ?? "") };
}
const kindOf = s => /税抜|本体|税別/.test(s) ? "base" : /税込/.test(s) ? "in8" : null;
const TOTAL = /^(合計|小計|総計|計|値引き?|割引)(\s|$|[:\d-])/;

function csv(line) {
  const out = []; let cell = "", quoted = false;
  for (let i = 0; i < line.length; i++) { const c = line[i];
    if (quoted) { if (c !== '"') cell += c; else if (line[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true; else if (c === ",") { out.push(cell); cell = ""; } else cell += c; }
  return [...out, cell].map(x => x.trim());
}

// { items, bad: [{ line, text, why }], columns: [{ index, title }] to choose from, column: the one used, kind: "base" | "in8" | null as the text itself says }
export function parse(text, wanted = null) {
  const items = [], bad = [], kinds = new Set(), lines = text.normalize("NFKC").split(/\r?\n/).map((t, i) => ({ line: i + 1, text: t.replace(/[\u3000 ]+$/, "") })).filter(l => l.text.trim());
  const add = (l, name, m) => {
    name = name.replace(/\s+/g, " ").trim(); const k = m?.kind ?? kindOf(name); name = name.replace(/\s*\(?(税込|税抜|本体|税別)(価格)?\)?\s*$/, "").trim();
    const why = TOTAL.test(name) || TOTAL.test(l.text.trim()) ? "合計や値引きの行のようです" : !name ? "商品名がありません" : !m ? "値段が読めません" : m.price < 10 ? `値段が${m.price}円になります` : m.price > 9999999 ? "値段が大きすぎます" : null;
    if (why) bad.push({ ...l, why }); else { items.push({ name, price: m.price, line: l.line }); if (k) kinds.add(k); }
  };
  const tabs = lines.some(l => l.text.includes("\t")), quotes = !tabs && lines.some(l => /^\s*"|,\s*"/.test(l.text)); let columns = [], column = null;
  if (tabs || quotes) {
    const rows = lines.map(l => ({ ...l, cells: (quotes ? csv(l.text) : l.text.split("\t").map(c => c.replace(/^"|"$/g, "").trim())) })), wide = Math.max(...rows.map(r => r.cells.length));
    const head = rows.length > 1 && rows[0].cells.filter(Boolean).length > 1 && !rows[0].cells.some(money) ? rows.shift() : null, title = i => head?.cells[i] || "";
    for (let i = 0; i < wide; i++) { const filled = rows.filter(r => r.cells[i]), n = filled.filter(r => money(r.cells[i])).length; if (n && n * 2 >= filled.length) columns.push({ index: i, title: title(i), sample: filled.find(r => money(r.cells[i])).cells[i] }); }
    const priced = columns.filter(c => /価格|値段|単価|売価|税抜|税込|本体/.test(c.title)), exact = columns.filter(c => kindOf(c.title) === "base");
    column = columns.some(c => c.index === wanted) ? wanted : columns.length === 1 ? columns[0].index : exact.length === 1 ? exact[0].index : priced.length === 1 ? priced[0].index : null;
    if (column === null && columns.length) return { items, bad, columns, column, kind: null };
    const numeric = new Set(columns.map(c => c.index)), named = head ? head.cells.findIndex(c => /品名|商品|名前|メニュー|品目/.test(c)) : -1; let name = named;
    for (let i = 0; name < 0 && i < wide; i++) if (i !== column && !numeric.has(i) && rows.some(r => r.cells[i])) name = i;
    if (kindOf(title(column))) kinds.add(kindOf(title(column)));
    for (const r of rows) add({ line: r.line, text: r.cells.join(" ").trim() }, r.cells[name] ?? "", money(r.cells[column] ?? ""));
  } else for (const [i, l] of lines.entries()) {
    const t = l.text.trim(); if (!i && lines.length > 1 && !/\d/.test(t) && /品|商品|価格|値段/.test(t)) { if (kindOf(t)) kinds.add(kindOf(t)); continue; }
    // the price needs a gap, a yen sign or 円, and what is left must not hold another price or half a number
    const m = t.match(/^(.*?)(?:([\s、:,])\s*|(?=[¥\\]))((?:税込|税抜|本体)?\s*[¥\\]?\s*[\d,]+(?:\.0+)?\s*円?\s*-?\s*(?:\(?(?:税込|税抜)み?\)?)?)$/) ?? t.match(/^(.*?[^\d,.\s])()(\d[\d,]*円(?:\(?(?:税込|税抜)み?\)?)?)$/), name = m?.[1] ?? "";
    if (m && (/[円万→~¥\\△]/.test(name) || /(^|[\s,])\d[\d,.]*$/.test(name) || /[-,]$/.test(name) || (m[2] === "," && m[3].includes(",")))) bad.push({ ...l, why: "値段が2つあるか、区切りが読めません" }); else add(l, m ? name : t, m ? money(m[3]) : null);
  }
  return { items, bad, columns, column, kind: kinds.size === 1 ? [...kinds][0] : null, mixed: kinds.size > 1 };
}

export function prices(item, kind, how) {
  const b = kind === "in8" ? fromIn8(item.price, how) : { base: item.price, exact: true };
  return { ...item, ...b, old: kind === "in8" ? item.price : b.base + tax(b.base, 8, how), now: b.base + tax(b.base, 1, how), eat: b.base + tax(b.base, 10, how) };
}
// Goods that may stay at 10%. A guess from the name, so the shop decides
export const maybe10 = n => (/ビール|発泡酒|ワイン|焼酎|吟醸|ウ[イィ]スキー|チューハイ|サワー|ハイボール|カクテル|みりん|マッコリ|ウ[ォオ]ッカ|ブランデー|リキュール|シャンパン|ドライジン|純米$|酒/.test(n) && !/甘酒|ノンアル|料理酒|みりん(風|干)|酒(粕|かす|蒸|まん|饅|種)|サワー(クリーム|ドウ|種)|ワイン(酢|ビネガー|煮)|ビール煮/.test(n))
  || /苗|切り?花|花束|生花|鉢植|種子|割り?箸|レジ袋|洗剤|ティッシュ|ペットフード|ドッグフード|キャットフード|たばこ|タバコ|新聞/.test(n);
