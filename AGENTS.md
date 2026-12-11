# 幻灵宝典开发约定

本项目是独立的游戏资料文档站（VitePress），不适用工作区 PC Kit / wl-skills 路由。

- 改动后运行 `pnpm build` 确认通过；纯文档改动可用 `pnpm dev` 自查
- `/Users/cheny/play` 客户端目录只读，提取脚本只写本项目 `docs/.vitepress/data/` 与 `assets/`
- `data/items.ts`、`data/pet-images.json` 为生成物，分别通过 `pnpm extract:items`、`python3 scripts/extract-pet-images.py` 重建，禁止手工编辑
- 不收录挂机、辅助、私服内容；**唯一例外：`/museum/` 历史陈列馆**——仅以史料视角介绍 32 位时代工具生态（宠爱精灵/欢乐幻灵/A+/小精灵等），不提供下载、不含操作指引；其中涉及的账号信息等隐私文件任何情况下不得读取或入库
- 版权素材走本地归档 + OSS，不热链官方站

## 图片资产与 OSS

- 站点 UI 图放 `docs/public/`；游戏实体图一律走 OSS（bucket `cheny-chenyu` / 成都区域，与 jh-agileteam-doc 同一 bucket）
- OSS 专目录 `hl/`：`pets/{metal,wood,water,fire,earth,shop,forge}`、`monsters/`、`items/`、`charts/`、`gallery/`、`heroes/`、`misc/`
- 文件按内容 hash 命名（去重、可永久缓存），实体名 → URL 关系记录在 `data/*.json` 映射表
- 本地暂存 `assets/`（已 gitignore，不入仓库）；上传命令：
  `OSS_AK_ID=xx OSS_AK_SECRET=xx node scripts/upload-oss.mjs --source assets/hl/pets --target hl/pets`
  先 `--dry-run` 预览；上传是写操作，执行前与用户确认
- OSS 图片 URL 引用失败时站点自动降级为占位提示，不留死图

## 生成物清单（禁止手工编辑，脚本重建）

| 数据/页面 | 脚本 |
| --- | --- |
| `data/items.ts` | `pnpm extract:items` |
| `data/client-catalog.json` | `python3 scripts/extract-client-catalog.py`（可用 `--play` 指定资料根目录） |
| `data/pet-images.json` + `assets/hl/pets/` | `python3 scripts/extract-pet-images.py`（GIF 自动转首帧 PNG） |
| `data/pet-codex.json`、`data/pet-prices.json` | `python3 scripts/extract-pet-codex.py`；`--check` 只核对。已发布的宠物编号由 `data/pet-id-registry.json` 固定，新身份先明确分配未用过的编号 |
| `data/pet-images-2026.json` + codex 补图/立绘字段 | `python3 scripts/extract-docx-pet-images.py`（须在 extract-pet-codex.py 之后） |
| `data/pet-cutouts.json` + `assets/hl/pets/cutouts/` | `python3 scripts/extract-pet-cutouts.py`（需 Pillow，沿用本地归档原图） |
| `docs/guide/topics/`、`cards/`、`data/help-*.json` | `python3 scripts/extract-help.py` |
| `docs/guide/library/`、`data/library*.json` | `python3 scripts/extract-baodian-exe.py` |
| `docs/advanced/*` | `python3 scripts/extract-advanced-docs.py` |
| `data/chart-sizes.json` | `python3 scripts/extract-chart-sizes.py`（需 Pillow，读取归档图表的原尺寸） |
| `docs/quests/*` | `python3 scripts/extract-quest-guides.py` |
| `data/tower-defense.json`、`data/pet-stats-2026.json`、`data/pet-stats-2026-audit.json` | `python3 scripts/extract-optimize-res.py`；五系属性按原表保留出处和解析状态 |
| `data/tower-2016.json` | 将《2016最新天关怪物攻击数据.xls》另存为 XLSX 副本，再运行 `python3 scripts/extract-tower-archive.py <副本路径>` |
| `docs/guide/library/bd-*.md` + library.json 合并 | `python3 scripts/extract-mission-baodian.py`（须在 extract-baodian-exe.py 之后运行） |
| `assets/hl/{charts,gallery}/`、`data/{gallery,resource-catalog}.json` | `python3 scripts/extract-resource-gallery.py` |

## 评论区（CommentBox）

- 文章末尾和全站留言板复用 `CommentBox.vue`。Twikoo 以页面路径区分讨论串，页面迁移时保留旧串的路径。
- 未配置 Twikoo 时使用浏览器本地预览，留言不会上传。共享评论、管理和 QQ 群提醒的接入文件与检查项见 [DEPLOY.md](DEPLOY.md)。
