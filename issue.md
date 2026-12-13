# 修复记录

原 issue.md 中的问题已全部处理，本次修复以 `build.py` 为中心，保证数据只有一条可信链路。

## 原清单状态

| 优先级 | 问题 | 状态 | 说明 |
|---|---|---|---|
| 🔴 高 | 修复构建脚本 | ✅ | 原 `build.py` / `generate_all.py` / `generate_files.py` 内容损坏，已删除；重写 `build.py`（标准库，含校验与 `--check`） |
| 🔴 高 | 实现搜索 | ✅ | `data/search-index.json` 由构建生成；按名称去重、标注收录处数；前端懒加载 |
| 🔴 高 | 分页 / 懒加载 | ✅ | `entity-list.html` 每页 24 条，骨架屏 + 按页加载封面 |
| 🟡 中 | 统一路径处理 | ✅ | `pathUtils.js` 统一 URL/路径；构建端 `build.py::_md_path` 与其保持同一规则；删除 `window._cyberArk` 传参 |
| 🟡 中 | 错误处理 | ✅ | 构建直接报错并退出；前端 nav-tree/搜索失败有兜底；未找到 md 时详情页给出提示 |
| 🟡 中 | featured 数据化 | ✅ | 移到 `data/featured.json`，构建时校验文件存在 |
| 🟢 低 | 无障碍 | ⬜ | 未系统处理（aria-label、对比度、键盘导航仍需专项） |
| 🟢 低 | CSS 变量整理 | ⬜ | `style.css` 未重构，避免与本次数据修复混在一起 |
| 🟢 低 | 移动端动画 | ⬜ | 粒子动画尚未按 `prefers-reduced-motion` 降级 |

## 本次额外修复

- 21 个数据目录 vs 14 个导航分类：删除 7 个与主分类逐字节重复的孤儿目录（architecture / business / ecology / food / healthcare / puzzle / religion-culture），1,312 条重复实体不再出现。
- 26 个指向不存在 JSON 的导航链接：16 个空榜单从 taxonomy 移除，10 个子榜单补齐嵌套 JSON/md，占位与详情页不再 404。
- `economy/entrepreneurs` 双层目录导致的 101 条断链：物理合并目录。
- 19 组 38 个完全重复的榜单 JSON：随孤儿目录删除。
- 129 条指向 `INDEX.md` 的伪实体、145 条榜单内重复文件、19 条索引/总览页、46 条同名同身份重复条目：构建时剔除并记录。
- 同名但确属不同作品的条目（如梵高/毕加索/伦勃朗的《自画像》）不再被误删。
- 搜索索引分类名错乱（art/music 被标成"娱乐"）：改为按分类+榜单生成，0 处不一致。
- `entity.html` 重复调用画廊加载、每次详情页最多 100 次 HEAD 探测：已移除。
- `entity-list.html` 隐式全局 `childDirSlug`、`window.navTree` 恒为空、妮可·基德曼硬编码分支：已修复/移除。
- `category.html`（引用不存在的全局变量，整页坏死）、根目录重复的 `wukong.html`、`nav-tree2.json`、`nav-summary.json`：已删除。
- 129 MB 图片：删除 33 张未引用的原图（保留 WebP），两张仍在用的 PNG 转 WebP，仓库体积从约 149 MB 降到约 40 MB。
- 新增 `404.html`、`robots.txt`、`sitemap.xml`、meta description/OG。
- CI 增加 `python build.py --check`，生成物与数据不一致时阻断部署。

## 仍建议后续处理

1. 实体详情页静态预渲染（SEO / 分享卡片）。
2. `style.css` 变量化与无障碍专项。
3. 把未被引用的 277 个 md 做一次人工取舍（删除或补进榜单）。
