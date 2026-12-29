import assert from "node:assert/strict"; import { tax, fromIn8, parse, prices, maybe10 } from "./calc.js";
// examples of the National Tax Agency and the Ministry of Finance
assert.equal(172 - 157 >= 0 && 157 + tax(157, 10, "floor"), 172); assert.equal(tax(88, 1, "floor"), 0); assert.equal(150 + tax(150, 8, "floor"), 162); assert.equal(150 + tax(150, 10, "floor"), 165);
// against exact fractions, every price up to 30,000 yen, and back from the price with 8%
for (const how of ["floor", "round", "ceil"]) { const seen = new Set();
  for (let b = 1; b <= 30000; b++) { for (const r of [1, 8, 10]) { const n = BigInt(b * r), q = n / 100n, m = n % 100n; assert.equal(BigInt(tax(b, r, how)), how === "floor" ? q : how === "ceil" ? q + (m ? 1n : 0n) : q + (m >= 50n ? 1n : 0n)); }
    const p = b + tax(b, 8, how); seen.add(p); assert.deepEqual(fromIn8(p, how), { base: b, exact: true }); }
  for (let p = 1; p <= 30000; p++) if (!seen.has(p)) assert.equal(fromIn8(p, how).exact, false); }
const got = (t, c) => { const r = parse(t, c); return [r.items.map(i => `${i.name}=${i.price}`).join("|"), r.bad.length, r.kind]; }, is = (t, items, bad = 0, kind = null, c) => assert.deepEqual(got(t, c), [items, bad, kind], t);
is("品名\t価格\nコロッケ\t100\n牛乳 1L\t238", "コロッケ=100|牛乳 1L=238"); is("鮭弁当\t1,280円\n\"パン\"\t178", "鮭弁当=1280|パン=178");
is("特上 ¥2,500\nりんご 198\nコロッケ　１００円\n豚こま 100g 298円\nパン¥120\nあんぱん120円", "特上=2500|りんご=198|コロッケ=100|豚こま 100g=298|パン=120|あんぱん=120");
is('"コロッケ","100"\n"鮭弁当","1,280"', "コロッケ=100|鮭弁当=1280"); is("a ¥1,280-\nb 100.0\nc 100円(税込)", "a=1280|b=100|c=100", 0, "in8");
is("品名\t価格\t在庫\nコロッケ\t100\t30\n鮭弁当\t550\t12", "コロッケ=100|鮭弁当=550"); is("商品名\t税抜\t税込\nコロッケ\t100\t108", "コロッケ=100", 0, "base"); is("商品名\t税抜\t税込\nコロッケ\t100\t108", "コロッケ=108", 0, "in8", 2);
is("コロッケ\t100\t30\n鮭弁当\t550\t12", ""); assert.equal(parse("コロッケ\t100\t30").columns.length, 2); is("コロッケ\t100\t30", "コロッケ=30", 0, null, 2);
is("100\tコロッケ 2\n178\t食パン6", "コロッケ 2=100|食パン6=178"); is("品名\t税込価格\nコロッケ\t108", "コロッケ=108", 0, "in8"); is("コロッケ 税込108円", "コロッケ=108", 0, "in8");
is("001\tコロッケ\t100", ""); is("弁当A 2\t\nパン\t100", "パン=100", 1);
for (const x of ["おにぎりセット3", "おにぎり 3", "特上寿司 1 280", "特上 12,80", "寿司 1万2000円", "コロッケ100円 3個で280円", "合計 650", "値引き -50", "水 98.5", "なし", "コロッケ 100 108", "コロッケ,100,108", "100 コロッケ", "298円/100g", "650"]) is(x, "", 1);
is("コロッケ,100", "コロッケ=100");
assert.equal(prices({ name: "", price: 108 }, "in8", "floor").now, 101);
for (const x of ["缶ビール", "地酒 300ml", "酒 720ml", "レモンサワー", "みりん", "マッコリ", "トマト苗", "切り花", "割り箸"]) assert.ok(maybe10(x), x); for (const x of ["甘酒", "純米酢", "純米せんべい", "料理酒", "鮭弁当", "みりん風調味料", "ジンジャーエール", "コロッケ"]) assert.ok(!maybe10(x), x);
console.log("ok");
