# IcebearHound · 白熊苍狗

[中文主页](https://icebearhound.github.io/) · [English](https://icebearhound.github.io/?lang=en)

原生 HTML、CSS 和 JavaScript，直接由 GitHub Pages 发布，无构建步骤或运行时依赖。插画、图标和字体都在 `assets/`。Plus Jakarta Sans 使用 [SIL OFL 1.1](assets/jakarta-LICENSE.txt)。

## 本地预览

双击 `index.html` 可浏览主页；本地文件模式使用静态插画和星空动效。要预览 WebGL 极光、湖面和围巾，在仓库根目录运行：

```sh
python -m http.server 8000 --bind 127.0.0.1
```

打开 [localhost:8000](http://localhost:8000/)。右下角切换风景，手机可以左右轻扫。右上角声波按钮控制环境音，默认静音。系统的「减少动态效果」或页脚开关可停用装饰动画。

## 维护

- `index.html`：中文内容、英文 `data-en` 和 `data-en-aria-label`、项目链接及歌曲列表。保留各板块的锚点；分享英文链接时可加 `?lang=en`。
- `styles.css`：响应式布局、插画裁切、过渡和滚动动效。
- `site.js`：语言、导航、动态效果偏好和合成波形区间尺。波形仅为交互示意。
- `landscape.js`：三幅风景、切换手势、粒子和着色器。动效区域按 1672 × 941 原图的归一化坐标定位，更换构图时需同步调整。无 WebGL 时保留插画切换。
- `music.js`：Web Audio 环境音、网易云播放器及星间回响。歌曲 ID 来自列表链接，仅展开时加载一个播放器。游戏支持触屏、鼠标和 1–5 键，Esc 退出。

## 发布检查

1. 检查手机与桌面的中英文版、三幅风景、菜单和减少动态效果。
2. 拖动 A、B 标记并检查毫秒差值；打开项目演示、仓库与下载链接。
3. 切换音乐播放器并收起，确认没有叠播；在小游戏内测试重试和退出。
4. 发布源为 `main` 分支根目录，保留 `.nojekyll`。推送后确认 Pages 部署成功并复查公开主页。
