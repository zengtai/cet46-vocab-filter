# English Vocab Filter — Notion Design System (`DESIGN.md`)

本项目采用基于 Figma 设计稿（[English Vocab Filter — Notion Design System](https://www.figma.com/design/n93Hm94vELvrPLvyIeBXTy)）1:1 落地的 **Notion 风格设计系统**，支持 **Light / Dark 双模式**实时切换、四档字号缩放与 WCAG 2.2 AA 对比度规范，零外部图标 CDN 依赖。

---

## 1. 布局架构

- **桌面端（`>= 960px`）**：Notion 双栏工作台
  - **左栏（`300px` 通高侧边栏）**：`#F7F6F3`（Dark `#202020`）暖米灰表面、独立滚动、1px 右侧极轻分割线；内置工作区标识、词库选择、2×2 快捷方案、基础/进阶/专业折叠筛选区（词缀改为 `高频前缀 | 高频后缀 | 进阶词缀` 下划线标签页，`指法专项` 提级为平级独立模块）及底部重置按钮。
  - **右栏（文档画布）**：`#FFFFFF`（Dark `#191919`）纯白纸面 + `48px` 极简顶栏（面包屑 + 字号/深浅色/帮助/反馈胶囊）+ 3 列 KPI 卡片 + 已启用筛选条（桌面端悬停行时渐进显隐无边框红虚线 `清空全部`）+ 去盒化导出条 + `词汇详情 | 词卡浏览 | 复制预览` 三视图（`复制预览` 内置专属 `空格 | 换行` 与 `全部转小写` 格式栏，含空格短语原地提醒）。
- **移动端（`< 960px`）**：精简顶栏 + `筛选条件 / 结果预览` 双视图分段切换 + 底部 `env(safe-area-inset-bottom)` 安全区固定操作栏。

---

## 2. 核心设计 Token

| Token | Light（默认） | Dark | 用途 |
| --- | --- | --- | --- |
| `--bg` | `#FFFFFF` | `#191919` | 主文档画布 / 卡片底色 |
| `--panel-subtle` | `#F7F6F3` | `#202020` | 侧边栏 / 次级表面 / 表格悬停 |
| `--bg-hover` | `#EFECE6` | `#2C2C2C` | 按钮与下拉选项悬停态 |
| `--text` | `#37352F` | `#E6E6E4` | 主正文与词条墨色 |
| `--muted` | `#787774` | `#9B9A97` | 辅助说明与标签文案 |
| `--border` | `#E9E8E4` | `#2F2F2F` | 极轻结构分割线 |
| `--border-strong` | `#DCDAD3` | `#3E3E3E` | 输入框与次级按钮边框 |
| `--primary` | `#2383E2` | `#2383E2` | Notion 蓝主操作按钮与焦点卡片描边 |
| `--accent` | `#2383E2` | `#529CCA` | 链接、重点指标与下拉勾选 |
| `--active-pill` | `#37352F` | `#E6E6E4` | 筛选胶囊与分段控件激活态 |
| `--success-*` | `#DBEDDB` / `#1E6034` | `#1E322C` / `#6DC5B5` | 高频核心词 / 成功提示 |
| `--warn-*` | `#FDECC8` / `#8B5B00` | `#382B1B` / `#F2B463` | 特殊符号 / 短语拆词提醒 |
| `--danger-*` | `#FFE2DD` / `#9F2F28` | `#3B2220` / `#FF8F87` | 语法分化 / 危险重置操作 |
| `--purple-*` | `#E8DEEE` / `#5A3378` | `#2D2238` / `#C5A6F0` | 生僻低频词 |

---

## 3. 字体、图标与关键交互规范

- **字体栈**：
  - `--font-sans`: `"Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif`
  - `--font-mono`: `"JetBrains Mono", Consolas, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", monospace`（CJK 回退显式置于 `monospace` 前，避免 Windows 宋体回退）
- **图标体系**：全站采用内联 **Lucide（MIT 协议）** 1.9px 线宽 SVG 矢量图标，自动继承当前文字变量色。
- **自定义悬浮下拉**：所有 `<select>` 均增强为 Notion 风格悬浮菜单，支持键盘导航、视口自动翻转、选中态勾选图标与 2px 垂直树状缩进引导条。
- **防误操作**：方案管理弹窗内 `删除` 采用无边框红字图标 + 行内二次确认（`确认删除` / `取消`），不弹出打断式浏览器原生对话框。
