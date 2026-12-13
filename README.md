# 赛博方舟 Cyber Ark

人类顶级文明数字载体：一个纯静态、数据驱动的文明资产典藏站。

## 数据规模（由 `build.py` 校验）

| 项目 | 数量 |
|---|---|
| 分类 | 14 |
| 榜单 | 189 |
| 实体条目 | 12,191 |
| Markdown 正文 | 12,468 |
| 搜索索引 | 11,530（按名称去重） |

准确数字以每次构建生成的 `build-report.json` 为准。

## 目录结构

```
index.html              首页（分类卡片、精选、统计）
rankings.html           分类 → 榜单列表
entity-list.html        榜单 → 实体列表（分页 / 本榜单搜索 / 子榜单）
entity.html             实体详情（Markdown / media.json 富媒体）
404.html                404 页面
data/taxonomy.json      分类与榜单中文名、图标、颜色、顺序（唯一展示名来源）
data/entities/**.json   榜单成员及排名顺序（人工维护，build 会规范化）
data/md/**.md           正文与图片资源
data/featured.json      首页精选（人工维护）
data/nav-tree.json      构建产物：导航树
data/search-index.json  构建产物：搜索索引
build.py                构建 + 校验脚本（仅 Python 标准库）
vendor/marked.min.js    本地 Markdown 渲染器（不依赖 CDN）
sitemap.xml / robots.txt 构建产物 / 静态文件
```

## 本地预览

```bash
python -m http.server 8000
# 打开 http://localhost:8000/
```

直接双击 HTML 无法加载 `fetch` 数据，必须通过 HTTP 访问。

## 构建与校验

```bash
python build.py          # 规范化数据并重新生成 nav-tree / search-index / sitemap
python build.py --check  # 只校验：数据一致、生成物为最新；不通过则退出码 1
```

`build.py` 会：

1. 按 `data/taxonomy.json` 校验目录结构（多余/缺失分类、榜单都报错）；
2. 逐条解析每个榜单的 md 路径，路径错误尝试按文件名修复，修不了直接报错；
3. 剔除索引页（`INDEX.md` / `00-index.md` / `总览` 标题）与榜单内重复项；
4. 用 md 的 H1 生成展示名（去掉 `1.` 编号前缀与 Markdown 标记）；
5. 重新计算每个分类/榜单的数量、`hasSubDirs`、子榜单结构；
6. 生成搜索索引，按名称去重并标注 `alts`（同一实体被几个榜单收录）；
7. 校验 `data/featured.json` 的每条精选都能找到 md；
8. 输出 `build-report.json`（统计、错误、警告、被剔除条目）。

CI 会在部署前执行 `python build.py --check`，生成物过期或数据不一致时部署失败。

## 新增一个榜单

1. 把 Markdown 放进 `data/md/<分类>/<榜单>/`；
2. 在 `data/entities/<分类>/<榜单>.json` 里按排名顺序登记，条目只需 `{"file": "001_xxx.md"}`（`name` 会由构建结果覆盖）；
3. 如果这是新榜单，在 `data/taxonomy.json` 对应分类下补充 `{ "slug": "...", "name": "..." }`；
4. 运行 `python build.py`，提交生成物。

子榜单使用一层嵌套目录：`data/entities/<分类>/<父榜单>/<子榜单>.json`，md 同理；父榜单自身的条目放在 `data/entities/<分类>/<父榜单>.json`。

## 约定

- **展示名**：优先取 md 的 `# H1`；H1 为索引/总览标题、含 `TopN`、超过 80 字或与榜单同名时，退回文件名。
- **去重**：同一榜单内，同名**且身份字段（作者/年份等）一致或内容完全相同**的条目只保留第一条；同名不同作品（如不同画家的《自画像》）保留；跨榜单重复的实体保留（不同榜单排名不同）。
- **路径**：`pathUtils.js` 的 `buildMdPath` 与 `build.py` 的 `_md_path` 必须保持同一规则。
- **图片**：正文图片使用 WebP；`resources/resources.json` 列出画廊图片。

## 部署

推送到 `main` 即触发 GitHub Pages 部署。工作流先跑数据校验，再上传整个目录。

站点地址：https://qiyu8.github.io/cyberark/

## 已知限制

- 实体详情页仍为客户端渲染（`entity.html?cat=...`），搜索引擎收录有限；如需更好 SEO，下一步可做静态预渲染。
- 搜索索引约 2 MB，已改为首次聚焦搜索框时才加载；实体列表页仍会为当前页卡片读取 md 以获取封面。
- 约 277 个 md 未被任何榜单引用（索引页、素材页、被去重的重复条目），保留备用，不计入实体。
