# 幻灵宝典 — 幻灵游侠 2.5 玩家资料站

基于 VitePress 2 的非官方粉丝资料站，目标：游戏内宝典、宠物、物品资料线上化、结构化。

## 本地开发

```bash
pnpm install
pnpm dev        # http://localhost:8877
pnpm build      # 构建校验
pnpm verify     # 构建、测试并核对站内路径、锚点和图鉴编号，需要 Python 3
pnpm preview
```

首页、导航栏快捷搜索与 `/search/` 共用查找口径，覆盖宠物、NPC、地图、天关、道具与攻略正文。`/quests/fire` 可为多个角色分别保存清单，并用文本导出或导入备份。`/maps/` 区分地图坐标、历史防御参考与玩家实测。火任务的逐步摘要维护在 `docs/.vitepress/data/fire-checklist.ts`，原攻略仍由提取脚本生成。

## 数据管线

| 数据 | 事实源 | 更新方式 |
| --- | --- | --- |
| 物品条目 | 游戏客户端 `ini/ItemNote.ini`（GBK） | `pnpm extract:items` 重建 `docs/.vitepress/data/items.ts` |
| 帮助目录 | 客户端 `help/guide.js` | 手工维护 `docs/.vitepress/data/helpToc.ts` |
| 客户端装备、货架、地图与 NPC | 本地客户端公开配置及资料码表 | `python3 scripts/extract-client-catalog.py` 重建 `client-catalog.json` |
| 百层天关守关阵容 | 《幻灵玩家宝典》单人百层原稿，按 HTML 原始行读取 100 关 | 重建玩家文库时同步生成 `tower-roster.json` 和原稿对照页 |
| 历史天关 | 2016 实测工作簿的 XLSX 副本 | `python3 scripts/extract-tower-archive.py <xlsx 副本路径>` 重建 `tower-2016.json` |
| 宠物规则 | 客户端 `help/help06/10.htm` | 手工维护 `docs/.vitepress/data/pets.ts` |
| 宠物图片 | `EXCEL文件/宠物图鉴.xlsx` 内嵌 310 图 | `python3 scripts/extract-pet-images.py` 重建 `assets/hl/pets/` + `data/pet-images.json` |

## 图片 OSS 管线

游戏实体图存阿里云 OSS（bucket `cheny-chenyu` / 成都，与 jh-agileteam-doc 共用），专目录 `hl/`：

```
hl/pets/{metal,wood,water,fire,earth,shop,forge}   # 宠物图鉴（按五行等 sheet 分类）
hl/monsters  hl/items  hl/charts  hl/heroes  hl/misc
```

```bash
node scripts/upload-oss.mjs --source assets/hl/pets --target hl/pets --dry-run   # 预览
OSS_AK_ID=.. OSS_AK_SECRET=.. node scripts/upload-oss.mjs --source assets/hl/pets --target hl/pets
```

文件按内容 hash 命名（同图去重、URL 永久缓存），宠物名 → URL 在 `data/pet-images.json`；
本地 `assets/` 暂存目录不入仓库。

客户端目录 `/Users/cheny/play` 为只读参考，任何提取脚本不得写回原件。
生成的 `data/items.ts` 可重复构建，不要手工编辑。

## 内容边界

- 不放挂机脚本、辅助工具、私服相关内容（相关工程在 huanling-assistant，独立维护）
- 版权素材（宠物图、地图图）后续统一走 OSS 图床 + manifest 映射，不引用官方站热链
- 撤除政策与来源声明见 `docs/about/index.md`

## 目录结构

- `docs/quests/` 和 `docs/advanced/` 放任务及养成指南，历史攻略保留独立入口。
- `docs/pets/`、`docs/items/`、`docs/maps/`、`docs/monsters/` 放图鉴和查表工具。
- `docs/guide/`、`docs/resources/`、`docs/museum/` 放客户端帮助、玩家原文和史料。
- `docs/community/` 和 `docs/market/` 放留言、作者档案及寄售。
- `docs/.vitepress/data/site-catalog.ts` 维护全站栏目入口。生成数据、结构化索引及手工数据均在 `docs/.vitepress/data/`，模板和样式在 `docs/.vitepress/theme/`。

页面与源资料核对见[页面清单](PAGE-INVENTORY.md)。生产评论、QQ 通知和图床配置见[部署说明](DEPLOY.md)。
