# Bingo’s Blog

YG.Bingo 的技术博客，使用 Astro 和 TypeScript 生成静态网站。

## 本地开发

使用 Node.js 24。在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

发布前可以构建并验证旧链接，再用本地服务器预览静态产物。

```sh
npm run check
npm run build
npm run verify:routes
npm run preview
```

## 写文章

在 `content/post/` 新建 Markdown 文件，填写 `title`、`date` 和 `tags`。可通过 `draft: true` 隐藏草稿。新文章默认使用文件名生成链接，也可通过 `slug` 指定。旧文章的链接和标题锚点由 `src/data/legacy-articles.json` 保持兼容。两篇仅有历史发布版本的正文位于 `src/data/archived/`。

## 预览和发布

`redesign/astro-typescript` 和指向 `main` 的 PR 运行构建验证，并在 GitHub Actions 中保存 `astro-preview` 产物。将下载的产物解压后，通过静态 HTTP 服务器访问根目录即可预览。

`main` 的工作流将 `dist/` 发布到 GitHub Pages。主站构建通过 `BLOG_ANALYTICS=1` 启用 Cloudflare Web Analytics。本地和分支预览默认关闭统计。
