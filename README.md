# IcebearHound 个人主页

用浏览器打开 `index.html` 即可预览。站点使用 HTML、CSS、原生 JavaScript 和本地 SVG，不需要安装依赖或执行构建。

## 更新主页

- 页面文案和公开链接在 `index.html`。
- 布局和颜色在 `styles.css`，插图和图标在 `assets/`。
- 冰原、波形和唱片以 CSS 视差随滚动移动；减少动态效果开启时或浏览器不支持时，三处插图保持静止。
- 在 `index.html` 的「热门单曲」更新网易云歌曲链接；`music.js` 会从链接读取歌曲 ID。点击「播放器」才加载，切歌或收起时卸载。

## 首次发布到 GitHub Pages

1. 确认主页内容可以公开。在 `IcebearHound` 账号下创建公开仓库 `icebearhound.github.io`，并推送本地 `main`。
2. 到仓库的 **Settings → Pages**，选择 **Deploy from a branch**，发布源设为 `main`、`/ (root)`。仓库根目录的 `.nojekyll` 让 Pages 直接发布静态文件。
3. 部署成功后，打开 `https://icebearhound.github.io/`，检查主页、样式和公开项目链接。

参见 [GitHub Pages 发布源配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
