# Harmony Research Lab v3 — GitHub Pages公開用

本フォルダの **中身** をGitHubリポジトリの最上位（root）に置いてください。ZIPファイル自体をアップロードしても公開されません。

## 公開手順
1. GitHubで新規 Public リポジトリ `harmony-research-lab` を作成。
2. `Add file` → `Upload files` から、このフォルダの**中身全部**（index.html, styles.css, src/, data/, legacy/, .nojekyll）をアップロードして `Commit changes`。
3. `Settings` → `Pages` → `Build and deployment` → `Deploy from a branch`、`main`、`/(root)` → `Save`。
4. Pages画面に表示される `Visit site` からアクセス。

例: https://USERNAME.github.io/harmony-research-lab/

GitHub無料プランの場合は基本的にPublicリポジトリを使います。研究データや非公開資料、APIキー、他者の楽曲データを不用意に入れないでください。公開サイトは静的サイトで、入力データは原則ユーザー各自のブラウザ（localStorage）に保存され、他人と共有されるものではありません。
