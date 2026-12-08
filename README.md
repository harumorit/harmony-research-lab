# Harmony Research Lab v3 — GitHub Pages公開用

本フォルダの **中身** をGitHubリポジトリの最上位（root）に置いてください。ZIPファイル自体をアップロードしても公開されません。

## 公開手順
1. GitHubで新規 Public リポジトリ `harmony-research-lab` を作成。
2. `Add file` → `Upload files` から、このフォルダの**中身全部**（index.html, styles.css, src/, data/, legacy/, .nojekyll）をアップロードして `Commit changes`。
3. `Settings` → `Pages` → `Build and deployment` → `Deploy from a branch`、`main`、`/(root)` → `Save`。
4. Pages画面に表示される `Visit site` からアクセス。

例: https://USERNAME.github.io/harmony-research-lab/

GitHub無料プランの場合は基本的にPublicリポジトリを使います。研究データや非公開資料、APIキー、他者の楽曲データを不用意に入れないでください。公開サイトは静的サイトで、入力データは原則ユーザー各自のブラウザ（localStorage）に保存され、他人と共有されるものではありません。


## 2026-12-09 研究成果・文献リンク

- [参考にした論文と設計理由](literature.html)（公開ページ: https://harumorit.github.io/harmony-research-lab/literature.html）
- [実験結果・手順・限界・新規性](research-results.html)（公開ページ: https://harumorit.github.io/harmony-research-lab/research-results.html）
- [参照和音の実験デモ](reference-chord-demo.html)（専門家木の注釈を利用し、JHT由来データの利用条件はCC BY-NC-SA 4.0）
- [統合システム](index.html)（公開ページ: https://harumorit.github.io/harmony-research-lab/）

**主要な実測結果（森田・2026-12-08）**

- JHT 24曲620位置。和音クラス72候補のTop3を曲平均で比較。
- 前後のみ68.64%、固定距離参照70.05%、和声木の参照和音75.31%。
- 木参照は前後のみより+6.67ポイント（曲単位95%区間+2.98〜+10.44）。
- JHTの専門家注釈木を用いる比較であり、未知曲の自動構文木推定や聴感上の編曲品質改善を証明するものではない。
- JHT由来のデータを扱う場合は元データのCC BY-NC-SA 4.0等の条件を確認すること。

**実装と実験の関係**：公開サイトv3の簡易構文解析／遷移モデルと、専門家注釈付きJHTを用いた発展実験の構文情報は別物。逐次PCFG・小椋らの意外性Uを完全再実装したという主張はしない。
