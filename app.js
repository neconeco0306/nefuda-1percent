import { parse, prices, maybe10 } from "./calc.js";
const $ = id => document.getElementById(id), val = n => document.querySelector(`input[name=${n}]:checked`)?.value ?? null, yen = n => n.toLocaleString("ja-JP"), KEY = "nefuda-1percent-2";
const SAMPLE = "コロッケ\t100\nひじき煮\t280\n鮭弁当\t550\nたまごサンド\t320\n牛乳 1L\t238\nりんご\t198\n食パン 6枚\t178\nおにぎり 梅\t130", FIELDS = ["kind", "round", "when", "rest", "early", "eat", "size"];
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const set = (name, v) => { for (const r of document.querySelectorAll(`input[name=${name}]`)) r.checked = r.value === v; };
let column = null, food = new Set(), chosen = false;                        // chosen: the shop itself said whether the prices include tax

function card(p, eat, before) {
  const n = el("div", "name", p.name), y = el("div", "price", el("b", "", yen(p.now)), el("span", "", "円")), len = yen(p.now).length, long = p.name.length > 14; if (long) n.classList.add("long");
  y.style.setProperty("--k", (len > 7 ? .62 : len > 5 ? .78 : 1) * (long || (before && eat) ? .84 : 1));
  return el("div", "card", n, y, el("div", "sub", el("span", "", `税込(1%) 本体${yen(p.base)}円`), el("span", "", [before && "4月1日から", eat && `店内飲食 ${yen(p.eat)}円`].filter(Boolean).join("／"))));
}
const poster = (big, small, where) => el("div", "poster", el("p", "pb", big), el("p", "ps", small), el("span", "where", where));
const POSTERS = {
  mixed: ["税率1%での税込価格が表示されている値札は、「(1%)」と書いてあります。", "その他の値札では、税率8%での税込価格が表示されている場合がありますが、レジでは税率1%で精算いたします。", "4月1日〜5月31日 1%と8%の値札が混ざる棚に"],
  shelf: ["この棚の商品は、税率8%に基づく税込価格で表示しています。", "レジでは税率1%で精算いたします。", "4月1日〜5月31日 8%の値札だけの棚に"],
  early: ["この棚の商品は、税率1%に基づく税込価格で表示しています。", "3月31日までは、レジでは税率8%で精算いたします。", "2月1日〜3月31日 1%の値札だけの棚に"],
  earlyMixed: ["「(1%)」と書いてある値札は、税率1%での税込価格です。", "その他の値札は、税率8%での税込価格です。3月31日までは、レジではどちらも税率8%で精算いたします。", "2月1日〜3月31日 1%と8%の値札が混ざる棚に"],
  inside: ["店内で飲食される場合、税率が異なりますので、別価格となります。", "店内で召し上がる方は、お会計の時にお申し出ください。", "持ち帰りの値段だけを書いた店に"],
};

function draw() {
  const text = $("list").value, r = parse(text, column), before = val("when") === "before", eat = val("eat"), out = $("sheets"), msg = $("msg"); out.replaceChildren(); msg.replaceChildren(); document.body.dataset.when = val("when");
  if (r.kind && !chosen) set("kind", r.kind);
  const kind = val("kind"), unclear = r.columns.length > 1 && r.column === null, tell = (...t) => msg.append(el("p", "", ...t));
  $("cols").hidden = r.columns.length < 2;
  $("colset").replaceChildren(...(r.columns.length < 2 ? [] : r.columns.map(c => { const i = el("input"); i.type = "radio"; i.name = "col"; i.value = c.index; i.checked = c.index === r.column; return el("label", "", i, c.title || `${c.index + 1}列目(${c.sample})`); })));
  const doubt = r.items.filter(i => maybe10(i.name)), names = [...new Set(doubt.map(i => i.name))]; $("ten").hidden = !names.length;
  $("tenset").replaceChildren(...names.map(n => { const i = el("input"); i.type = "checkbox"; i.dataset.food = n; i.checked = food.has(n); return el("label", "", i, n); }));
  const all = kind ? r.items.filter(i => !maybe10(i.name) || food.has(i.name)).map(i => prices(i, kind, val("round"))) : [], big = val("size") === "l", per = big ? 4 : 10;
  $("kinds").classList.toggle("need", !kind && r.items.length > 0);

  if (r.bad.length) { tell(`${r.bad.length}行は値札になりません。`); for (const b of r.bad.slice(0, 4)) tell(`${b.line}行目「${b.text.slice(0, 24)}」: ${b.why}`); if (r.bad.length > 4) tell(`ほか${r.bad.length - 4}行`); }
  if (r.kind && kind && r.kind !== kind) tell(`表には「${r.kind === "in8" ? "税込" : "税抜"}」と書いてあります。下の選び方を確かめてください。`);
  if (r.mixed) tell("税込と税抜の値段が混ざっています。どちらかにそろえてください。");
  const loose = all.filter(p => !p.exact); if (loose.length) tell(`「${loose[0].name}」${loose.length > 1 ? `など${loose.length}品` : ""}は、この端数の処理では本体の値段が割り出せません。近い値で出しています。本体の値段を確かめてください。`);
  const c = $("check"); c.replaceChildren(); if (all.length) c.append(`${all[0].name.slice(0, 14)}: 今${yen(all[0].old)}円 → 4月 `, el("em", "", `${yen(all[0].now)}円`));

  for (let i = 0; i < all.length; i += per) out.append(el("div", "sheet " + (big ? "l" : "s"), ...all.slice(i, i + per).map(p => card(p, eat === "both", before))));
  const notes = [before ? (val("early") === "mixed" ? "earlyMixed" : "early") : { mixed: "mixed", shelf: "shelf" }[val("rest")], eat === "note" && "inside"].filter(Boolean);
  if (all.length && notes.length) out.append(el("div", "sheet posters", ...notes.map(n => poster(...POSTERS[n]))));
  if (!all.length) out.append(el("p", "none", unclear ? "どの列が値段かを選ぶと、ここに値札が出ます。" : !kind && r.items.length ? "税抜か税込かを選ぶと、ここに値札が出ます。" : "商品名と値段を入れると、ここに値札が出ます。"));
  const left = r.bad.length + new Set(doubt.filter(i => !food.has(i.name))).size, b = $("print"); b.disabled = !all.length || r.mixed; b.textContent = !all.length ? "値札を印刷する" : `値札${all.length}枚を印刷する${left ? `(${left}行は入っていません)` : ""}`;
  try { localStorage.setItem(KEY, JSON.stringify({ list: text, column, food: [...food], chosen, ...Object.fromEntries(FIELDS.map(f => [f, val(f)])) })); } catch {}
  $("samp").hidden = text !== SAMPLE; fit();
  for (const y of out.querySelectorAll(".price")) { const [n, unit] = y.children, k = y.clientWidth / (n.offsetWidth + unit.offsetWidth * 1.3); if (k < 1) y.style.setProperty("--k", y.style.getPropertyValue("--k") * k); }
}
const fit = () => document.documentElement.style.setProperty("--z", Math.min(1, $("sheets").clientWidth / (210 * 96 / 25.4)));

let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
$("list").value = old?.list ?? SAMPLE; set("kind", "base");
if (old) { for (const f of FIELDS) if (old[f] || f === "kind") set(f, old[f]); column = old.column ?? null; food = new Set(old.food); chosen = !!old.chosen; }
let shape = $("list").value.split("\n")[0], sample = $("list").value === SAMPLE;
$("list").addEventListener("focus", e => { if (sample) e.target.select(); });
document.querySelector(".in").addEventListener("input", e => {
  const t = e.target;
  if (t.id === "list") { if (sample || !t.value.trim()) { set("kind", null); chosen = false; column = null; food.clear(); } sample = false; const first = t.value.split("\n")[0]; if (first.split("\t").length !== shape.split("\t").length) column = null; shape = first; }
  else if (t.name === "kind") chosen = true; else if (t.name === "col") { column = Number(t.value); if (!chosen) set("kind", null); }
  else if (t.dataset.food) t.checked ? food.add(t.dataset.food) : food.delete(t.dataset.food);
  const again = t.name === "col" ? `input[name=col][value="${t.value}"]` : t.dataset.food ? `input[data-food="${CSS.escape(t.dataset.food)}"]` : null; draw(); if (again) document.querySelector(again)?.focus();
});
$("list").addEventListener("paste", () => { if ($("list").selectionStart === 0 && $("list").selectionEnd === $("list").value.length) { set("kind", null); chosen = false; column = null; food.clear(); } });
addEventListener("resize", fit); $("print").addEventListener("click", () => print()); draw();
