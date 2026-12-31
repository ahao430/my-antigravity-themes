# My Antigravity Themes · 深色二次元主题合集

[![GitHub Pages](https://img.shields.io/badge/Live_Preview-GitHub_Pages-39c5bb?style=flat-square)](https://ahao430.github.io/my-antigravity-themes/)
[![Themes](https://img.shields.io/badge/Themes-6_Dark_Anime-f497ba?style=flat-square)](#主题一览)

面向 **Antigravity** 的深色二次元主题合集（方案 A：单插件多主题架构）。

- **在线互动预览**：<https://ahao430.github.io/my-antigravity-themes/>
- **设计原则**：全套主题均为深色护眼基底，**菜单栏与对话框拥有鲜明角色主题色**，全部文字与代码高亮均通过 WCAG 2.1 AA/AAA 对比度校验；首页与聊天区采用低干扰壁纸与**仅分布在左右外缘**的动态装饰 SVG，正文与代码块始终清晰易读。

---

## 主题一览

| 预览 | 主题 | 来源 / 系列 | 主色与基底 | 特点 |
| :--- | :--- | :--- | :--- | :--- |
| <img src="assets/starlit-sakura/home-wallpaper.jpg" width="200" alt="星夜樱粉"> | **星夜樱粉**<br>`starlit-sakura` | 原创星夜系列 | 暮紫 `#1d1733` · 樱粉 `#f497ba` · 月光蓝 `#94ccff` | 弯月樱枝收束四角，边缘樱瓣微光闪烁 |
| <img src="assets/miku-39/home-wallpaper.jpg" width="200" alt="初音未来"> | **初音未来**<br>`miku-39` | VOCALOID | 深青 `#11222c` · 葱绿 `#39c5bb` · 洋红 `#ff78ad` | 全息五线谱与应援棒海，边缘均衡器刻度 |
| <img src="assets/shiina-mashiro/home-wallpaper.jpg" width="200" alt="椎名真白"> | **椎名真白**<br>`shiina-mashiro` | 樱花庄的宠物女孩 | 暖灰紫 `#221d28` · 香槟金 `#f0cd80` · 天青 `#9ec8f5` | 暮色画室油画笔触与金色星尘 |
| <img src="assets/katou-megumi/home-wallpaper.jpg" width="200" alt="加藤惠"> | **加藤惠**<br>`katou-megumi` | 路人女主的养成方法 | 暮玫可可 `#251b21` · 珊瑚粉 `#f2a7b5` · 象牙白 `#f7eff1` | 东京春暮樱坡与白贝雷帽回眸意象 |
| <img src="assets/your-lie-in-april/home-wallpaper.jpg" width="200" alt="四月是你的谎言"> | **四月是你的谎言**<br>`your-lie-in-april` | 古典音乐番剧 | 宝石蓝 `#142038` · 四月天蓝 `#7ec4ff` · 春樱 `#f7a8c4` | 星夜小提琴、三角钢琴剪影与琴键节拍条 |
| <img src="assets/nodame-cantabile/home-wallpaper.jpg" width="200" alt="交响情人梦"> | **交响情人梦**<br>`nodame-cantabile` | 古典音乐番剧 | 桃花心木 `#251a17` · 琥珀金 `#eab866` · 象牙白 `#f7f1e6` | 欧式音乐厅吊灯微光、指挥棒金芒与双音符 |

---

## 快速安装

### 方式一：直接克隆到 Antigravity 插件目录（推荐）

HTTPS：

```bash
git clone https://github.com/ahao430/my-antigravity-themes.git \
  ~/.gemini/config/plugins/my-antigravity-themes
```

SSH：

```bash
git clone git@github.com:ahao430/my-antigravity-themes.git \
  ~/.gemini/config/plugins/my-antigravity-themes
```

### 方式二：开发维护推荐（软链接）

如果你习惯把仓库放在 `~/workspace/` 下统一管理：

```bash
git clone git@github.com:ahao430/my-antigravity-themes.git ~/workspace/my-antigravity-themes
ln -s ~/workspace/my-antigravity-themes ~/.gemini/config/plugins/my-antigravity-themes
```

> **注意**：请软链接**整个插件目录**，不要单独软链接某一张壁纸到插件目录外部（安全校验会忽略越界壁纸）。

### 启用与更新

1. 打开 Antigravity 插件页 **My Antigravity Themes · 二次元深色主题合集**，在 **Themes** 列表中点击喜欢的卡片上的 **Apply**（或前往 **Settings > Appearance > Preset** 随时切换）。
2. 后续更新只需拉取最新代码，主题自动热刷新，不会覆盖你当前选中的偏好：

```bash
cd ~/.gemini/config/plugins/my-antigravity-themes
git pull
```

---

## 目录结构

```text
my-antigravity-themes/
├── plugin.json                # Antigravity 插件清单
├── catalog.json               # GitHub Pages 展示页配置文件（单一数据源）
├── index.html                 # 展示页入口（纯静态，相对路径）
├── site/
│   ├── styles.css             # 由 CSS 变量驱动的响应式样式
│   └── app.js                 # 动态加载 catalog.json + 各主题 JSON 并计算 WCAG 对比度
├── themes/                    # 主题定义文件（单插件最多支持 32 套）
│   └── <id>.json
├── assets/
│   ├── logo.svg               # 合集插件图标
│   └── <id>/
│       ├── logo.svg           # 主题专属图标
│       ├── home-wallpaper.jpg # 首页 / 聊天区壁纸（<= 4 MiB）
│       └── column-decor.svg   # 聊天区边缘装饰 SVG（<= 512 KiB）
├── .nojekyll                  # 禁用 Jekyll，直出静态文件
└── README.md
```

---

## 扩展新主题（无需改动网页代码）

展示页完全由 `catalog.json` 和 `themes/*.json` 动态驱动，后续新增一套主题只需 3 步：

1. **添加资源文件**：在 `assets/<new-id>/` 下放入 `logo.svg`、`home-wallpaper.jpg`（可选）与 `column-decor.svg`（可选）。
2. **添加主题配置**：在 `themes/<new-id>.json` 中编写 `id`、`label`、`mode`、`seeds`、`syntax` 与 `wallpapers`（路径使用 `assets/<new-id>/...`）。
3. **登记到展示列表与文档**：
   - 在 `catalog.json` 的 `themes` 数组追加一条记录（`id`、`title`、`englishTitle`、`series`、`tagline`、`description`、`tags`、`themeFile`、`logo`）。
   - 更新本 `README.md` 的主题表格，提交并 `git push`。

---

## 开启 GitHub Pages

在 GitHub 仓库页面打开 **Settings → Pages → Build and deployment**：

- **Source**：选择 `Deploy from a branch`
- **Branch**：选择 `main`，目录选择 `/ (root)`
- 点击 **Save**，稍等片刻即可访问：`https://ahao430.github.io/my-antigravity-themes/`

---

## 说明

- 本仓库主题壁纸与配色由 AI 辅助生成并经人工调色与对比度校验，仅作个人桌面美化与学习交流使用。
- 欢迎通过 Issue / PR 分享更多深色二次元配色方案。
