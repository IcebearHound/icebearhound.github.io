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
- `language.js`：主页和模组手记共用的中英文切换，`data-local-page` 链接保留语言。标题用 `data-en`，页面描述用 `data-english`。
- `site.js`：导航、动态效果偏好和合成波形区间尺。波形仅为交互示意。
- [WR 项目卡](https://icebearhound.github.io/#waveformreviewer)的封面 `assets/one-beat.webp` 使用原生懒加载。《一拍之间》的播放器和两档 MP4 由同一域名下的 `/WaveformReviewer/film/` 提供。点击后才请求视频，打开时通过 `wr-film-open` 停止站内音频。播放器脚本不可用时，链接直接打开1080p60 短片。
- `landscape.js`：三幅风景、切换手势、粒子和着色器。动效区域按 1672 × 941 原图的归一化坐标定位，更换构图时需同步调整。无 WebGL 时保留插画切换。
- `music.js`：Web Audio 环境音、网易云播放器及星间回响。歌曲 ID 来自列表链接，仅展开时加载一个播放器。游戏支持触屏、鼠标和 1–5 键，Esc 退出。
- `jopixel.js`、`jopixel.css`：游戏页签、维度插画、合成手册和成就图鉴。游戏区默认打开 [JoPixelEX](https://icebearhound.github.io/#jopixelex)，也可直达 [合成手册](https://icebearhound.github.io/#recipes) 或 [星间回响](https://icebearhound.github.io/#star-echo)。

### JoPixelEX 素材与内容

当前展示以 JoPixelEx X 10.0（inside0）为准。[10.0 更新手记](jopixel-x.html)依据该包与 [Gitee 存档](https://gitee.com/IcebearHound/JPE)中 V8.0 的静态对照补写；早期版本介绍参考 [MCBBS 发布帖](https://archives.mcbbs.co/read.php?tid=1110765)。比较两版时需统一 `jpe8` 和 `jpex` 命名空间及配方分组。116 张普通合成配方中，87 张沿用，29 张新增；另有 14 张旧配方移除。

合成手册选录 `assets/jpex/recipes` 中的 31 张配方，另将 `ProcedureHLWKBGUIP` 的 4 × 4 布局标为实验示意。材料从左到右、从上到下排列，`-` 表示空位。7 项成就来自 `assets/jpex/advancements` 和 `lang`。更新手记的试衣间由 `jopixel-x.js` 和 `jopixel-x.css` 绘制，用 `assets/jopixel/armor/` 中的两层 64 × 32 原贴图拼合各部位。

`assets/jopixel/items/` 保留模组物品贴图；`ingredients.svg` 是为原版材料另绘的示意图。三幅场景为本页创作的概念插画，不是游戏截图。页面不依赖外站脚本，也不托管旧模组包或音乐扩展的音频。

## 发布检查

1. 检查手机与桌面的中英文版、三幅风景、菜单和减少动态效果。
2. 拖动 A、B 标记并检查毫秒差值；打开项目演示、仓库与下载链接。
3. 切换音乐播放器并收起，确认没有叠播；在星间回响内测试重试、退出和切换页签。检查合成手册中 4 × 4 实验布局 → 太空服四件 → 月球、火锅 → 炼狱传送器 → 炼狱的联动，以及成就切换。打开更新手记，检查三套护甲切换、拖动与方向键旋转、中英文往返。
4. 发布源为 `main` 分支根目录，保留 `.nojekyll`。推送后确认 Pages 部署成功并复查公开主页。
