# 页面、来源与后续维护

公开的原始资料、版本差异和待核项目见[资料源索引](docs/guide/archive-index.md)。本页是维护者的页面检查表。旧站对照基线为仓库初始导入 `cfd253d`，现站对照起点为 `5bdf9e5`。初始导入的 569 个 Markdown 路径全部保留，新增入口和数据表沿用已有 URL。

| 栏目 | 页面 | 页面检查和维护 |
| --- | --- | --- |
| 总览 | `/`、`/guide/catalog`、`/search/` | 首页、菜单和全量目录共用栏目表。搜索提供全页和快捷键面板，结果可直接打开对应条目。 |
| 任务 | `/quests/`、`/quests/fire`、`/quests/water` | 总览按目标分组。火任务提供进度清单，保留附图和旧稿。水任务按水行令查，原稿仍可访问。 |
| 飞升 | `/quests/ascension`、`/quests/ascend` | 常用路线显示阶段、NPC、物品与条件。四转只数和五转功德分支可直达。旧攻略保留原锚点、投胎、互转和兵解。 |
| 规则 | `/quests/rules2025`、`/quests/formula`、`/quests/return` | 规则、公式与回归入口各自独立。新增数据时标明来源年份和游戏版本。 |
| 养成 | `/advanced/`、`/advanced/manxing-jianyu`、`/advanced/manxing-yunhu`、`/advanced/manxing-ad` | 理论和实操分开。现有 41 张实操配图继续引用本地图床映射。原文署名与贡献致谢各自核对。 |
| 图表与技巧 | `/advanced/charts`、`/advanced/tips` | 保留五行、锻造、成长和开荒图表，补齐旧图鉴中的四张任务锻造原图。 |
| 宠物 | `/pets/`、`/pets/:id`、`/pets/evolutions`、`/pets/prices` | 列表、搜索与系谱可打开弹窗；编号链接保留独立详情。宠物图统一衬底，原始数据和来源字段保留。价格表区分灵石和历史充值折算。 |
| 物品 | `/items/`、`/items/shops` | 客户端物品说明和装备数值分开查。现录商店与历史新山宠店/客栈保留各自价格口径。 |
| 地图 | `/maps/`、`/maps/atlas` | 已整理练级坐标和档案中的地图/NPC 所在图分开。后续补刷新点或掉落先核对区服。 |
| 天关 | `/monsters/`、`/monsters/defence`、`/monsters/archive-2016` | 玩家宝典原稿记有 1–100 关守关怪物。2016 实测和攻防参数均止于第 78 关，另保留参数表 79–81 关的等级与铜人殿。 |
| 官方帮助 | `/guide/`、`/guide/titles`、`/guide/wugong`、`/guide/cards/*`、`/guide/topics/*` | 由分类入口进入具体页签或专题。原来的 52 篇长专题和 24 个帮助卡片内容继续收录。 |
| 文库 | `/guide/library/`、`/guide/library/:id` | 489 篇玩家原文及 Mission 宝典按原路径访问；支持从全局搜索直达正文标题或小节。 |
| 资源 | `/guide/archive-index`、`/resources/`、`/museum/`、`/about/` | 源索引映射原件与站内落点。画廊支持大图切换并记录图片加载失败。历史工具资料仅编目。 |
| 社区 | `/community/`、`/community/groups`、`/community/guestbook`、`/community/authors`、`/heroes/` | 按兴趣和区服筛选玩家群，展开活动与群规。作者档案关联代表作，英雄墙展示玩家故事。 |
| 寄售 | `/market/`、`/market/merchants/<id>.html`、`/market/?tab=listings` | 商人独立主页关联代表记录、玩家群和寄售。名录按区服、昵称与专长筛选，寄售按区服、类目与关键词筛选。 |

## 持续补资料

- `scripts/extract-*.py` 与 `scripts/extract-items.mjs` 从只读的公开资料重建生成物。首页、栏目目录和专题导读保留在编辑文件里。
- 原档名、来源年份、客户端版本或区服能确认的先记录。两个版本冲突时展示两套数值及来源，史料中缺失的字段以缺失表示。
- 投稿或来源勘误通过社区收集。可公开图片已归档，生产环境的 OSS 缺图需再同步。完整地图刷新点、掉落率及未结构化的 2026 宠物属性仍需对照来源。

## 作者卡与寄售录入

- 商人、寄售和群资料三项全空时，显示 `directory-samples.ts` 的虚构示例。任一项录入正式资料后，三项示例一起退出，重新构建会按商人 ID 生成独立主页。正式 ID 请用小写字母或数字开头，可含连字符和下划线，保留 `demo-` 给示例。英雄墙在 `heroes.ts` 单独切换。
- 在 `market.ts` 中用 `groupId` 关联群资料，`records` 填代表记录和站内路径，`mascot` 为稳定的宠物图鉴编号。`tier` 只控制传说、史诗、精英三档样式，不参与信誉认定。模板仅用于整理资料，未配置共享留言服务时不会收件。

- 作者信息集中在 `docs/.vitepress/data/authors.ts`。单篇攻略可用 frontmatter 的 `authors: [jianyu]` 或现有 `<AuthorCard author="jianyu" />` 署名。同一篇只用一种方式，署名与原文致谢用各自对应的记录。
- QQ、群号和邀请链接只在当事人同意后填 `contact`。入群链接采用群管理提供的公开腾讯邀请地址。联系字段不进入全站搜索索引。
- 已复核的商人和寄售维护在 `docs/.vitepress/data/market.ts`。用稳定的商人 ID 连接挂牌；挂牌的区服必须在档案列表中。宠物寄售可填图鉴 ID。状态和更新时间同时维护，复核到期时重新核对。
- 商人信誉记录需要等级、可公开的依据和日期。留言板收件后按资料公开范围整理；商家自行更新或审批后台属于后续上线工作。
- 共用留言、后台及 QQ 群通知参见[部署说明](DEPLOY.md)。启用前确认机器人权限、目标群和对外域名。
