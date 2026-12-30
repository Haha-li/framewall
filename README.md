# 拾光墙 · FrameWall

纯静态照片拼图工具。照片仅在浏览器内处理，支持网格文字、错落叠字和 2K / 4K 导出。

## 本地使用

双击 `index.html`，或在仓库根目录运行 `python -m http.server 8765 --bind 127.0.0.1`，访问 http://127.0.0.1:8765 。

## Cloudflare 部署

Pages 连接 GitHub 仓库，生产分支选择 `main`，构建命令留空，输出目录为 `/`。使用 Workers Static Assets 时，静态资源目录指向仓库根目录 `.`，无需构建。
