# curl 用の動く QR（#1801）

`curl https://rebuildup.dev` を UTF-8・等幅・ANSI 対応の端末（50列×28行以上）で実行する。接続ごとに絵柄を決め、Ctrl+C まで同じ場所を毎秒10回更新する。転送がまとめて表示される環境では `curl -N https://rebuildup.dev` を使う。HTML を取得するスクリプトでは `curl -H 'Accept: text/html' https://rebuildup.dev` を使う。標準の curl GET は終了しないため死活監視には使わない。

## 配信契約

- GET / で User-Agent が curl/ と数字で始まり、Accept が */*、text/plain または未指定のときに配信する。ブラウザ、HEAD、他のパス、他の表現指定は従来の経路を通す。
- X は https://x.com/361do_sleep に、アイコン・SAMUIDO・REBUILDUP は https://rebuildup.dev に固定する。画面に出す URL と QR の内容を一致させる。入力値は一切表示しない。
- 41×41 マスの絵に4マスの余白を足し、上下2マスを端末の1行にまとめる。文字幅や縦横比が異なる端末では読みにくい場合がある。

## 素材の再生成

[QArt Codes](https://research.swtch.com/qart) の方法を応用し、バージョン6・誤り訂正L・マスク7で URL 終端後のビットを選ぶ。中央の絵柄を優先し、外周に誤り訂正用の自由度を残す。24個のグライダーが周期境界上を移動し、164世代で一周する。ジャンプする自作アイコンのドット絵と文字・Xの形は生成スクリプト内で定義した。

作業用の Python 環境に libzbar と以下のパッケージを用意し、リポジトリのルートから実行する。通常のビルドと Worker には Python は不要。

```sh
python -m pip install qrcode==8.3.1 numpy==2.3.5 pillow==13.0.0 pyzbar==0.1.9 zxing-cpp==3.2.3
python scripts/qart/generate.py
git diff -- src/http/qart
```

全フレームを白黒の画像に戻し、ZXing と ZBar の両方で URL が一致したものを出力する。出力は左上から行優先・上位ビット先頭で詰めた各211バイトの Base64。配信時は要求された1フレーム分だけ展開する。リリース候補ではキャッシュを挟んで HTML と端末表示を交互に確認し、実機で読み取りと切断を検査する。
