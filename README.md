# 4月の値札、貼りつけて印刷するだけ

**https://neconeco0306.github.io/nefuda-1percent/**

![コロッケ108円の値札が101円に変わる](og.png)

2027年4月1日から2029年3月31日まで、食品の消費税が8%から1%になります。商品名と値段を貼ると、新しい値札(名刺サイズ10枚か、大4枚)と、店の貼り紙ができます。無料、登録なし。入れた値段はこのページの外へ送りません。

- 税抜からも、今の税込(8%)からも計算できます。切り捨て・四捨五入・切り上げを選べます。
- 税込から割り出せない値段は、そう知らせます。
- 2〜3月に先に貼る店と、4月から貼る店で、貼り紙の文が変わります。

決まりは[国税庁のQ&A(令和8年12月改訂)](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/pdf/0026011-135-03.pdf)などで2026年12月29日に確かめました。国のページではなく、税の相談にも答えられません。間違いを見つけたら Issues で教えてください。

試験: `node test.mjs`(1〜30,000円の全部を、3つの端数の処理と3つの税率で確かめます)。作る時にAI(Claude)を使いました。MIT License.

*In English: paste product names and prices, print shelf labels for Japan's temporary 1% consumption tax on food (April 2027 to March 2029). Runs in the browser only.*
