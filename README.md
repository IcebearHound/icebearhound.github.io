# IcebearHound · 白熊苍狗

[中文主页](https://icebearhound.github.io/) · [English](https://icebearhound.github.io/?lang=en)

原生 HTML、CSS 和 JavaScript，由 GitHub Actions 生成启动器下载链接后发布到 GitHub Pages，无前端框架依赖。插画、图标和字体都在 `assets/`。首页字体许可：[Plus Jakarta Sans](assets/jakarta-LICENSE.txt)、[Noto Sans SC](assets/sky/notosanssc-LICENSE.txt)、[Noto Serif SC](assets/sky/notoserifsc-LICENSE.txt)。

## 本地预览

双击 `index.html` 即可预览日食云海与四景变化。要看到完整的字体和雪地反光效果，在仓库根目录运行：

```sh
python -m http.server 8000 --bind 127.0.0.1
```

打开 [localhost:8000](http://localhost:8000/)。单击首屏空白处、向下滚动滚轮或用手指向下轻扫，依次看「白云苍狗」「极光冰原」「星河之夜」「山间晨曦」。左右轻扫或使用画面下方的箭头可以往返，过渡中也可以换方向。小北极熊和小黑犬始终静止，换景时雪和绒毛上的反光随天色变化。游戏展厅和模组手记会保留同一标签页选中的天色。右上角的声波按钮控制环境音，默认静音。系统的「减少动态效果」或页脚开关可停用装饰动画。

点击左下角带书页图标的景名，在简介的位置读诗和题记。用左右箭头切景，诗句和题记随之更新。再点景名、按 Esc 或点「回到简介」即可收起。四景从「天上浮云」写到「不畏浮云」，依次取句于杜甫[《可叹》](https://zh.wikisource.org/wiki/補註杜詩_(四庫全書本)/卷13)、李白[《梦游天姥吟留别》](https://zh.wikisource.org/wiki/夢遊天姥吟留別)、张九龄[《望月怀远》](https://zh.wikisource.org/wiki/望月懷遠)和王安石[《登飞来峰》](https://www.ecnu.edu.cn/info/1095/5555.htm)。英文版配有诗句意译。

## 维护

- `index.html`：中文内容、英文 `data-en` 和 `data-en-aria-label`、项目链接及歌曲列表。保留各板块的锚点；分享英文链接时可加 `?lang=en`。
- `styles.css`：响应式布局、插画裁切、过渡和滚动动效。
- `language.js`：主页、游戏展厅、白熊启动器和模组手记共用的中英文切换，`data-local-page` 链接保留语言。标题用 `data-en`，页面描述用 `data-english`。
- `site.js`：导航、动态效果偏好和合成波形区间尺。波形仅为交互示意。
- [WR 项目卡](https://icebearhound.github.io/#waveformreviewer)：点击跳动的心脏、片名或播放按钮都能观看《一拍之间》。封面由 `wr-field.svg`、`wr-heart.svg`、内联 SVG 和懒加载的剧照 `one-beat.webp` 组成。展开「波形尺与研究工作流」后，拖动 A、B 标记或用方向键调整，心形下方的光轨同步显示选中的 0–1000 毫秒区间。标题旁的 `wr-logo.svg` 来自 [WR 的品牌图标](https://icebearhound.github.io/WaveformReviewer/brand.svg)。
- WR 播放器和两档 MP4 由同一域名下的 `/WaveformReviewer/film/` 提供。点击后才请求视频，打开时通过 `wr-film-open` 停止站内音频。播放器脚本不可用时，链接直接打开 1080p60 短片。
- [TabletopSceneGen](https://icebearhound.github.io/#tabletopscenegen) 位于「课程实践」。点击红苹果封面播放 60 秒技术短片《一张桌面，两套网格》。封面 `assets/tabletop-apple.webp` 来自[项目原图](https://github.com/DarkStars1922/TabletopSceneGen/blob/main/site/media/apple.webp)，1080p60 MP4 由[项目站点](https://darkstars1922.github.io/TabletopSceneGen/?film=1)按需提供。换片时同步核对 `index.html` 中的章节起点（按钮 `value` 为秒数）、[实测数据与音频署名](https://github.com/DarkStars1922/TabletopSceneGen/blob/main/site/media/README.md)。
- [SeekDB 横幅](https://icebearhound.github.io/#seekdb)的标题、图文检索插画（`assets/seekdb.svg`）和主按钮打开[决赛答辩 PPT](https://icebearhound.github.io/seekdb/talk/)。插画与 CampusLink 等项目共用 `.art` 的点阵背景和指针倾斜效果。[交互指南](https://icebearhound.github.io/seekdb/)和[四路检索实验](https://icebearhound.github.io/seekdb/#rrf)保留独立入口。展开「赛题基线、团队改动与验证」可查看「决赛原有」「我们新增」「我们改进」，分类依据为[决赛改动对照表](https://icebearhound.github.io/seekdb/#scopeLab)及基线 `d2742de1` 与提交 `6ca1f14e` 的差异。
- `landscape.js`：管理手势、读诗和选景记忆。四景的诗句和题记在 `index.html` 的 `#colophon` 中。诗句使用按需加载的 Noto Serif SC 字体子集（字重 500），换诗时同步更新 `assets/sky/poem.woff`。四景共用一张画布和一条时间轴，切景保留混合比例与速度。离开首屏或切到后台时暂停，减少动态效果模式直接绘制目标静帧。
- `skies.js`：以 `assets/sky/tempest.webp` 为固定远景，画布按 1672 × 941 等比裁切，绘制日月、云海、流星和云犬 `phantom.webp`。
- `assets/sky/cubs.webp`：两只幼崽、围巾、耳机和雪崖合在同一张 1536 × 1024 透明前景上，独立于动画画布。`styles.css` 的 `.summit` 控制构图，同一张图也用作反光遮罩。替换时同步更新分享图与子页共用的首景静帧 `summit.webp`。
- `music.js`：Web Audio 环境音、网易云播放器及星间回响。歌曲 ID 来自列表链接，仅展开时加载一个播放器。游戏支持触屏、鼠标和 1–5 键，Esc 退出。
- `jopixel.js`、`jopixel.css`：游戏页签、维度插画、合成手册和成就图鉴。[游戏区](https://icebearhound.github.io/#games)默认展示精选游戏，保留 [JoPixelEX](https://icebearhound.github.io/#jopixelex)、[合成手册](https://icebearhound.github.io/#recipes) 和 [星间回响](https://icebearhound.github.io/#star-echo) 的直达链接。

### [游戏展厅](games.html)

在 [零点留声](games.html#dead-air) 接听红电话、调频、倒带，决定零点要播出什么。在 [本层须知](games.html#floor-protocol) 值守七楼，对照短信、电梯回放和敲门节奏，处理三通来电。两段互动序章专为展厅编写，无需登录，静音也能通关。[小游戏](games.html#mini-games)海报打开各自的公开试玩页：[RestaurantSim](https://icebearhound.github.io/RestaurantSim/)、[CardCET-6](https://icebearhound.github.io/CardCET-6/)、[雾线之上](https://icebearhound.github.io/above-the-fog/)。

首页「游戏」页签旁的白熊图标、两张 PC 海报下方的启动器介绍区和展厅的「启动器介绍」都打开[白熊启动器](launcher.html)独立页。首页、展厅和独立页的五个下载入口直接下载最新版 Windows x64 安装程序，文件由[山大网盘](https://icloud.sdu.edu.cn/link/AA6F3E4C6614EF4C87A4ACEC84C7422B38)提供。源文件中的链接保留公开文件夹地址，方便本地预览和直链失效时手动下载。

[Pages 工作流](.github/workflows/pages.yml)在推送到 `main` 时构建并发布网站。每小时第 13 和 43 分钟检查[启动器最新正式版](https://github.com/IcebearHound/icebear-launcher/releases/latest)。版本未变且下载地址剩余有效期超过 12 小时时，定时检查跳过发布。需要立即更新时，在 Actions 中手动运行该工作流。若仓库连续 60 天无活动，GitHub 可能会[停用定时任务](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)，需在 Actions 中重新启用。

[构建脚本](.github/launcher.py)按正式版文件名和大小在公开目录中匹配唯一的安装程序，匿名下载并比对 SHA-256，校验通过后仅在发布产物里生成附件链接和 `launcher-download.json`。`launcher-download.js` 在页面停留超过 10 分钟或链接即将过期时刷新下载地址。请勿将临时链接、会话凭据或安装包提交到仓库。新版发布后将原名安装程序上传到同一目录即可。若[启动器渠道配置](https://github.com/IcebearHound/icebear-launcher/blob/main/sdu-links.json)中的 `channels.launcher.share` 更换，需同步修改 `index.html`、`games.html` 和 `launcher.html`。

本站不托管安装包，WR 的下载仍需使用有仓库访问权限的 GitHub 账号。

[游戏库预览](launcher.html#library)用单选按钮切换《跨年失败 · 末班渡》和《本层须知》，支持方向键。`assets/launcher/` 的白熊图标、极光插画、游戏卡面、场景与题字来自[白熊启动器 1.2.2](https://github.com/IcebearHound/icebear-launcher/releases/tag/launcher-1.2.2)，转为 WebP 后在 `launcher.css` 中排版。更新时同步检查[安装与导入](launcher.html#install)和[常见问题](launcher.html#help)中的菜单名称。

- `gallery.css` 和 `gallery.js` 控制宽幅场景、左右滑动、方向键和按需开启的合成音效。主页与展厅共用 `games.css` 和 `game-art.js`。更换插画时同时检查两个页面的裁切、图片宽高和动画坐标。
- `prologue.js` 和 `prologue.css` 控制两个序章的场景、线索与分支。进入后才加载对应的四格场景图（`assets/games/midnight.webp` 或 `seventh.webp`）。替换时保留从左上至右下的镜头顺序和调音台热区。
- `assets/games/` 下的 PC 海报和六级词牌是为展厅新绘的概念图；灯火小馆和雾线之上分别沿用游戏的[大厅](https://icebearhound.github.io/RestaurantSim/assets/scene.jpg)和[雾港](https://icebearhound.github.io/above-the-fog/web/dawn.jpg)插画。标题使用 Noto Serif SC 和 Noto Sans SC 的四字子集，见 [SIL OFL 1.1](assets/games/noto-LICENSE.txt)。

### JoPixelEX 素材与内容

当前展示以 JoPixelEx X 10.0（inside0）为准。[10.0 更新手记](jopixel-x.html)依据该包与 [Gitee 存档](https://gitee.com/IcebearHound/JPE)中 V8.0 的静态对照补写；早期版本介绍参考 [MCBBS 发布帖](https://archives.mcbbs.co/read.php?tid=1110765)。比较两版时需统一 `jpe8` 和 `jpex` 命名空间及配方分组。116 张普通合成配方中，87 张沿用，29 张新增；另有 14 张旧配方移除。

合成手册选录 `assets/jpex/recipes` 中的 31 张配方，另将 `ProcedureHLWKBGUIP` 的 4 × 4 布局标为实验示意。材料从左到右、从上到下排列，`-` 表示空位。7 项成就来自 `assets/jpex/advancements` 和 `lang`。更新手记的试衣间由 `jopixel-x.js` 和 `jopixel-x.css` 绘制，用 `assets/jopixel/armor/` 中的两层 64 × 32 原贴图拼合各部位。

`assets/jopixel/items/` 保留模组物品贴图；`ingredients.svg` 是为原版材料另绘的示意图。三幅场景为本页创作的概念插画，不是游戏截图。页面不依赖外站脚本，也不托管旧模组包或音乐扩展的音频。

## 发布检查

1. 检查手机与桌面的中英文版、菜单和减少动态效果。停留 17 秒看一轮云犬聚散，移动指针、开关环境音和换景时，确认两只幼崽、围巾和耳机都不动。点击景名或聚焦后按 Enter 读诗，按 Esc 收起并确认焦点回到景名。从 04 切回 01、连续切换和中途反向时，检查题记是否随景更新、山脊是否重影。旋转屏幕时确认日环避开导航和按钮、两只幼崽都在画面内。
2. 点击 WR 心脏播放宣传片，关闭后展开「波形尺与研究工作流」，拖动 A、B 标记，检查插画光点、区间高亮和毫秒差值同步变化。点击 TabletopSceneGen 封面，检查站内音频停止、章节跳转、Esc 关闭和重新播放。打开项目演示、仓库与下载链接。
3. 切换音乐播放器并收起，确认没有叠播；在星间回响内测试重试、退出和切换页签。检查合成手册中 4 × 4 实验布局 → 太空服四件 → 月球、火锅 → 炼狱传送器 → 炼狱的联动，以及成就切换。打开更新手记，检查三套护甲切换、拖动与方向键旋转、中英文往返。
4. 从首页两张 PC 海报进入展厅，试用滑动和方向键切换。检查 99.9 MHz 锁频、磁带倒回第 3 秒、三个报时结局；核对独乘与双人回放、敲门停顿、三通来电的开门判断。试用静音、重试和 Esc 退出。逐一打开三款小游戏，确认与海报对应。
5. Pages 的发布来源选用 GitHub Actions，保留 `.nojekyll`。推送后确认部署成功，复查首页、展厅和启动器页的下载入口，核对下载文件与最新正式版一致。
