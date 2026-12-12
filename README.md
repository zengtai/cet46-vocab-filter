# CET46 Vocab Filter · 大学英语四六级词汇筛选器

基于《全国大学英语四、六级考试大纲（2016年修订版）》词汇表提取的 **8,006 词**结构化词库与纯静态多维筛选工具，零后端依赖、首屏秒开，支持一键导出 **Monkeytype** 等打字网站的自定义盲打练习文本。

- **在线使用（GitHub Pages）**：https://zengtai.github.io/cet46-vocab-filter/
- **项目仓库**：https://github.com/zengtai/cet46-vocab-filter
- **词条纠错 / 问题反馈**：[提交 GitHub Issue](https://github.com/zengtai/cet46-vocab-filter/issues/new)

---

## 核心功能

- **精准分级与主词头切换**：`CET-4`（6,290 词）、`CET-6 增量`（1,716 词，已按四级优先去重）及全量 **8,006 词**，支持一键切换「仅主词头」。
- **英美拼写与语法四层筛选（329 词）**：
  - 支持一键切换 **偏好美式** / **偏好英式**（避免双拼混练）；
  - 严格区分 **纯拼写变体（269）**、**风格习惯（42）**、**语义语境分化（14，如 `check/cheque`、`story/storey`）** 与 **词性语法区分（4，如 `practice/practise`、`license/licence`）**，卡片直出语法与义项提示。
- **特殊符号与重音词处理（25 词）**：支持保留原词 / 仅显示含符号词 / 过滤含符号词 / 剥离符号转纯字母（含空格短语全库仅 `coup d'état` 1 词）。
- **多维交叉检索**：首字母 `A–Z`、词长范围、WordNet 词性与主题域（选项动态计数）、常用前后缀与指法专项快捷正则。
- **盲打与背词体验**：按组分页复习（如每组 100 词）、随机定量抽样、全部转小写（免按 Shift）、深浅色主题、4 档全局字号缩放（适配 2K/4K 屏）、4 页可视化数据概览，以及一键复制/下载 `.txt`。

---

## 导入 Monkeytype 盲打教程

1. 打开页面，按需筛选目标词库（推荐配合 **「偏好美式/英式」** + **「按组分页复习（每组 100 词）」** 或 **「随机抽取定量词」**）。
2. 如只想练纯字母高速盲打，可将「特殊符号词条」设为 **过滤** 或 **剥离符号**，并勾选 **全部转小写**。
3. 点击 **「📋 复制 Monkeytype 文本」**。
4. 打开 [Monkeytype](https://monkeytype.com/) → 顶部模式选择 **`custom`** → 点击 `change` → 粘贴文本保存即可开始练习。

---

## 目录结构

```text
cet46-vocab-filter/
├── index.html                  # 纯静态多维筛选与导出网页（含 SEO/GEO 结构化数据）
├── cet46_enriched.json         # 前端加载的增强词库（8,006 词）
├── build_cet46_pipeline.py     # PDF 提取、纠偏与 WordNet 语义增强管线
├── data/                       # 管线生成的辅助产物（full json / csv / txt）
├── robots.txt                  # 搜索引擎抓取规则
├── sitemap.xml                 # 站点地图
├── llms.txt                    # 面向 AI 检索与大模型的站点摘要（GEO）
├── requirements.txt            # Python 依赖（pymupdf<2, nltk）
├── README.md                   # 项目说明与快速上手
└── PROJECT_DOCS.md             # 完整工程架构、ADR 与审计记录
```

> 注：原始 PDF 文件已在 `.gitignore` 中排除，不会上传至公开仓库。

---

## 本地运行与构建

### 1. 本地预览网页

```bash
python3 -m http.server 8000
```

浏览器打开 `http://localhost:8000/` 即可自动加载同目录的 `cet46_enriched.json`。

### 2. 重新构建词库（如需调整提取或标注规则）

将解锁版源 PDF `vocabulary_cet46_unlocked.pdf` 放入项目根目录后执行：

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python3 build_cet46_pipeline.py
```

---

## 部署到 GitHub Pages

1. 将项目推送至 GitHub 仓库 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "feat: initial release v1.2.0 of CET46 Vocab Filter"
   git branch -M main
   git remote add origin https://github.com/zengtai/cet46-vocab-filter.git
   git push -u origin main
   ```
2. 进入 GitHub 仓库的 **Settings → Pages**，在 **Build and deployment** 下选择 **Deploy from a branch** → `main` 分支 `/ (root)` → 保存。
3. 等待约 1 分钟即可通过 `https://zengtai.github.io/cet46-vocab-filter/` 访问。

---

## 词库质量与免责声明

- **数据来源**：《全国大学英语四、六级考试大纲（2016年修订版）》词表（正文实录 5,377 行主词头，展开派生词与变体并纠偏 7 处原表印刷/机械展开错拼后总计 **8,006 词**）。
- **词性与主题**：由 NLTK WordNet 自动映射生成，部分虚词或一词多义词仅供参考。
- **纠错反馈**：如发现任何词条拼写、分级或标注问题，欢迎点击页面右上角 **「🐛 反馈/报错」** 或直接提交 [GitHub Issue](https://github.com/zengtai/cet46-vocab-filter/issues/new)。
