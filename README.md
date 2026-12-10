# 創作日報の使い方

## 1. 公開する（最初の1回）
1. GitHubにログインし、右上の「+」→「New repository」。名前は `ユーザー名.github.io`、Publicを選んで作成。
2. 作成後のページで「uploading an existing file」を押し、このフォルダの中身（index.html, write.html, app.js, write.js, style.css, data, images）をすべてドラッグして「Commit changes」。
   ※空フォルダはアップされないので、data/reports など中の .gitkeep ごとアップしてください。
3. Settings → Pages → Branch を `main` / `/ (root)` にして Save。数分後 `https://ユーザー名.github.io/` で公開されます。

## 2. 入力フォーム用のトークンを作る（最初の1回）
1. GitHub右上のアイコン → Settings → 左下の Developer settings → Personal access tokens → Fine-grained tokens → Generate new token。
2. Repository access は「Only select repositories」で、上で作ったリポジトリだけを選ぶ。
3. Permissions → Repository permissions → **Contents** を「Read and write」にする。
4. 生成された文字列をコピーし、`https://ユーザー名.github.io/write.html` の「保存先の設定」に貼り付ける（リポジトリ名は `ユーザー名/ユーザー名.github.io`）。
- トークンはこのブラウザにだけ保存されます。他人に教えない、ファイルに書かないでください。
- 日報ページは誰でも見えますが、トークンがない人は保存できません。

## 3. 毎日の使い方
`write.html` を開き、日付・開始/終了時刻・プロジェクト・内容・画像を入力して「保存して公開する」。1〜2分で公開ページに反映され、累計時間も自動で増えます。

## 4. 週報・月報
Claudeに「data フォルダを添付します。今週の週報を作って」と頼むと、`data/summaries/` に入れるファイルと、`data/index.json` の更新内容を作ってくれます。GitHubの画面でアップロードすれば、公開ページの「週報・月報」に出ます。

## 注意
- 日報も画像も全世界に公開されます。個人情報や顔・住所が写る画像に注意してください。
- ローカル確認は `python -m http.server` を実行して http://localhost:8000 を開く。
