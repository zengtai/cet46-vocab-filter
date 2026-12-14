# English Vocab Filter — Design System (`DESIGN.md`)

本项目以 Figma 布局稿（[English Vocab Filter — Notion Design System](https://www.figma.com/design/n93Hm94vELvrPLvyIeBXTy)）为基础骨架，演进为面向长时间阅读与筛选的 **GitHub Primer Light / GitHub Dark Dimmed 默认配色 + 12 套 VS Code 热门主题体系**，支持明暗模式独立记忆、四档字号缩放与 WCAG 2.2 AA 对比度规范，零外部图标 CDN 依赖。

---

## 1. 布局架构

- **桌面端（`>= 960px`）**：双栏固定首屏工作台
  - **左栏（`316px` 通高侧边栏）**：独立滚动，采用不占内容宽度的极细 6px 覆盖式滚动条槽位（零横向收缩）；内置工作区标识、分组词库自定义下拉、2×2 快捷方案（已选方案复点静默跳过，手动修改后点击再二次确认；不规则动词专项提供独立 4 套方案）、按「基础 / 进阶 / 专业 / 打字练习专项」分层的 WAAPI 丝滑手风琴折叠筛选区（不规则动词专项精简合并为单组），以及底部重置按钮。
  - **右栏（文档画布）**：`48px` 极简顶栏（面包屑 + 字号 / 12 套主题配色面板 / 深浅色 / 帮助 / 反馈胶囊）+ 统一只读 3 列 KPI 指标条（浅底无按钮感，与可点击快捷方案明确区分）+ 固定高度已启用筛选条 + 去盒化导出条 + 首屏自适应 `词汇详情 | 词卡浏览 | 右置复制预览` 三视图 + 右下角分页与页码跳转。
- **移动端（`< 960px`）**：单行紧凑图标顶栏 + `筛选条件 / 结果预览` 双视图分段切换 + 底部 `env(safe-area-inset-bottom)` 安全区固定操作栏。

---

## 2. 默认设计 Token（GitHub Primer Light / GitHub Dark Dimmed）

| Token | Light（GitHub Light） | Dark（GitHub Dark Dimmed） | 用途 |
| --- | --- | --- | --- |
| `--bg` | `#FFFFFF` | `#22272E` | 主文档画布底色 |
| `--panel` | `#FFFFFF` | `#2D333B` | 浮层 / 卡片 / 弹窗表面 |
| `--panel-subtle` | `#F6F8FA` | `#1C2128` | 侧边栏 / 次级表面 / 表格悬停 |
| `--bg-hover` | `#EAEEF2` | `#373E47` | 按钮与下拉选项悬停态 |
| `--text` | `#1F2328` | `#CDD9E5` | 主正文与词条文字 |
| `--muted` | `#656D76` | `#8B949E` | 辅助说明与标签文案 |
| `--border` | `#D0D7DE` | `rgba(205, 217, 229, 0.12)` | 极轻结构分割线 |
| `--border-strong` | `#AFB8C1` | `rgba(205, 217, 229, 0.22)` | 输入框与次级按钮边框 |
| `--primary` | `#0969DA` | `#316DCA` | 主操作按钮与焦点描边 |
| `--accent` | `#0969DA` | `#539BF5` | 链接、重点指标与下拉勾选 |
| `--active-pill` | `#DDF4FF` / `#0969DA` | `rgba(83,155,245,0.17)` / `#6CB6FF` | 筛选胶囊与分段控件激活态 |
| `--success-*` | `#DAFBE1` / `#1A7F37` | `rgba(87,171,90,0.18)` / `#6BC46D` | 高频词 / 成功提示 |
| `--warn-*` | `#FFF8C5` / `#9A6700` | `rgba(198,144,38,0.20)` / `#E0B450` | 特殊符号 / 短语拆词提醒 |
| `--danger-*` | `#FFEBE9` / `#CF222E` | `rgba(229,83,75,0.18)` / `#F47067` | 语法分化 / 危险重置操作 |
| `--purple-*` | `#FBEFFF` / `#8250DF` | `rgba(152,110,226,0.20)` / `#B083F0` | 相对低频词 |

---

## 3. 内置 12 套 VS Code 热门主题（`js/themes.js`）

顶栏「配色」按钮打开可拖动、可最小化的悬浮切换面板，浅色与深色偏好各自独立记忆，并在 `<head>` 同步恢复缓存 CSS 变量实现首屏零闪烁：

- **浅色 6 套**：`GitHub Light`（默认）、`One Light Pro`、`Quiet Light`、`Catppuccin Latte`、`Solarized Light`、`Tokyo Night Light`
- **深色 6 套**：`GitHub Dark Dimmed`（默认）、`One Dark Pro`、`Dracula Official`、`Catppuccin Mocha`、`Tokyo Night`、`Nord 北欧冰蓝`

---

## 4. 字体、图标、微投影与关键交互规范

- **字体栈**：
  - `--font-sans`: `"Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif`
  - `--font-mono`: `"JetBrains Mono", Consolas, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", monospace`（CJK 回退显式置于 `monospace` 前，避免 Windows 宋体回退）
- **图标体系**：全站采用内联 **Lucide（MIT 协议）** 1.9px 线宽 SVG 矢量图标，自动继承当前文字变量色。
- **缓动与微投影**：定义 `--ease-out` / `--ease-snappy` 贝塞尔曲线与 `--shadow-xs` ~ `--shadow-lg` 四级微投影；按钮、卡片、悬浮菜单与配色面板具备克制的微抬升反馈，左侧 `<details>` 折叠面板通过 Web Animations API 实现丝滑展开/收起。
- **零位移筛选与防误操作**：所有胶囊网格采用固定列宽与等宽数字计数，选中前后零布局位移；自定义悬浮下拉支持分组与视口自适应高度；方案删除采用行内二次确认，不弹出浏览器原生对话框。
