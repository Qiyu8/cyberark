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
data/world-catalog.json 构建产物：文明群岛展位目录，保留全部榜单记录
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

## 文明群岛 · 3D 探索游戏

启动本地预览后，从首页进入 [文明群岛](http://localhost:8000/world.html)。游戏使用随仓库提供的 Three.js r160 和浏览器 WebGL，无需额外的运行服务或打包步骤。第三方许可见 `vendor/three.LICENSE`。

- 在雅典、吉萨、北京、罗马和巴黎之间切换。每座岛有三处精品地标和一片可步行的典藏展区。岛屿按主题布展，不代表展品的真实地理位置或比例。
- 穿过出生点南侧的桥或点击「进入展区」，走进按榜单布置的庭院。点击展台或名称即可自动走近。点击当前榜单进度可浏览同榜展品，点击「返回主岛」回到出生点。
- 按 F 或点击放大镜搜索五座岛的全部展位。可按岛屿、榜单、已收集或收藏过滤，选择条目直接前往，也可在筛选结果中随机探索。精品印记和展区印记分别计数。
- 用 WASD、方向键或触摸摇杆走动，拖动调整视角，按 Shift 奔跑。点击地面寻路，点击地标名称自动走近。靠近后可按 E 互动。
- 按 M 选择目的地，按 J 查看印记、收藏和每日寻宝记录。每座岛每天按设备本地日期刷新一颗蓝色晶石，拾取后从索引中的艺术、科学、文化和历史分类解锁一篇原文。
- 印记、收藏、上次登岛位置及寻宝记录保存在当前浏览器的 `localStorage` 中，键名为 `cyberark.world.v1`。分享使用形如 `world.html#parthenon` 的链接。对外分享需要可公开访问的站点地址。

### 维护游戏

运行 `python build.py` 会根据榜单生成 `data/world-catalog.json`。每条收录各占一个展位，使用分类、榜单和文件路径生成分享及存档标识。修改名称或排名不影响标识，移动文件或修改榜单路径会改变标识。目录保留同名记录，榜单外的素材页不会分配展位。

`world/districts.js` 定义主题分区、分配规则、步行边界与寻路算法。每个庭院最多容纳 36 个展台。站点按分类和榜单选用通用展台模型，移动时只保留周边庭院。选择题优先从原文表格提取事实，使用同一字段的其他值作干扰项。没有足够选项时根据收录榜单出题。题目沿用原始数据，尚未经逐条人工校对。

阅读弹框使用 `world/exhibits.js` 中的观察指南，配图保存在 `world/plates/`。每处地标使用两张图，文件名为 `地标键.jpg` 和 `地标键-detail.jpg`。`world/credits.js` 记录每张图片的 Wikimedia Commons 文件名、署名及许可，阅读页底部和大图模式均提供相应链接。图片按各自许可使用。每日寻宝的其他条目使用标有分类的卷首配图，保留原文中的可用插图。

`world/atlas.js` 定义岛屿、地标、知识问题和原文名称。地标键同时用于存档和分享，请保持稳定。原文名称需要与生成的 `data/search-index.json` 匹配。`world/scene.js` 负责建模、相机和寻路，`world/game.js` 处理交互与存档。新增岛屿时为主建筑、两件展品和地图图标添加对应模型及标识。

可使用 Node.js 22.7 或更新版本运行 `node --test world/atlas.test.mjs world/districts.test.mjs`，检查地标、答案、原文路径、展位唯一性以及从每座桥到全部展台的步行连通性。手动回归时可从分享链接进入，完成答题并收藏，重新加载后检查图鉴，再切换岛屿拾取晶石。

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
