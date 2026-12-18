# 業務自動化・スクレイピング・Web小改修 デモポートフォリオ

クラウドソーシング（クラウドワークス・ココナラ等）向けの、ブラウザ上で実際に操作できるポートフォリオページです。

## 公開URL（GitHub Pages）
https://trokzkgnbr.github.io/web-automation-portfolio/

## 収録デモ（4点）

1. **GAS 自動集計・アラート通知ツール**
   - 売上・在庫・納期データを自動集計し、在庫不足・納期超過を検知して Slack / メール向け通知文を自動生成するインタラクティブデモ。
   - 実コードサンプル: `samples/gas_auto_report.gs`
   - スクリーンショット: `assets/screenshots/demo1-gas.png`

2. **スクレイピング＆CSV自動整形パイプライン**
   - 全角半角混在・重複行・改行崩れを含むHTMLをパース＆クレンジングし、Excel文字化け対策（UTF-8 BOM付き）CSVとして実ダウンロードできるデモ。
   - 実コードサンプル: `samples/scraper_csv_cleaner.py`
   - スクリーンショット: `assets/screenshots/demo2-scraping.png`

3. **レスポンシブLP／WordPress小改修 ビフォーアフター**
   - スマホ表示での横はみ出し・3カラム潰れ・CTA視認性低下を、WordPressの追加CSS／子テーマのみで解消するライブ比較デモ（375px / 520px / PC切替対応）。
   - 実コードサンプル: `samples/wp_responsive_fix.css`
   - スクリーンショット: `assets/screenshots/demo3-responsive.png`

4. **スマホ特化LPデモ（架空店舗：不用品回収「すっきり回収 そらまめ便」）**
   - 電話・LINEの画面下固定CTA、軽量SVG画像（計5点・約9.3KB）、最小320px幅でも崩れないモバイルファースト設計の実物LPデモ。
   - 実物デモURL: https://trokzkgnbr.github.io/web-automation-portfolio/demos/mobile-lp/
   - スクリーンショット: `assets/screenshots/demo4-mobile-lp.png`

## 注意事項
- 収録データ・店舗名・案件名・コード内のURLや宛先はすべて架空サンプルです。個人情報・認証情報・実案件情報は一切含んでいません。
