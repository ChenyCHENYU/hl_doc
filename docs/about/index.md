---
title: 关于本站
description: 幻灵宝典的资料来源、贡献者、版本说明与勘误渠道。
---

<script setup>
import { withBase } from "vitepress";
import { data } from "../.vitepress/theme/home/catalog.data";
</script>

# 关于本站

幻灵宝典收录《幻灵游侠》2.5 的游戏内帮助、玩家宝典、攻略原文和结构化数据。资料有版本差异时，页面会标注来源，方便按区服和版本核对。

<div class="dash-cards">
  <a v-for="stat in data.stats" :key="stat.name" :href="withBase(stat.url)" class="dash-card">
    <b>{{ stat.count }}</b><span>{{ stat.name }}</span>
  </a>
</div>

## 资料来源

| 来源 | 站内用途 |
| --- | --- |
| 2.5 客户端帮助与公开配置 | [游戏内宝典](/guide/)、[物品大全](/items/)、[地图与 NPC](/maps/atlas) |
| 《幻灵玩家宝典 V1.0》和游戏内新编宝典 | [玩家文库](/guide/library/) |
| 玩家图鉴、重塑价格表与 2026 图鉴文稿 | [宠物图鉴](/pets/)及[重塑价格](/pets/prices) |
| 玩家优化资料包、任务原文与实操文稿 | [任务攻略](/quests/)、[养成进阶](/advanced/)、[天关防御表](/monsters/defence) |
| [幻灵游侠官方指南](https://hl.99.com/guide/) | 交叉校验版本与规则 |

完整对照、历史差异及待核项目可查[资料源索引](/guide/archive-index)。

## 贡献与勘误

- 查看[作者与贡献者](/community/authors)及已收录代表作。
- 有错误可在对应文章下方留言。通用反馈、署名更正和资料补充请到[站点留言板](/community/guestbook)。
- 站内陈列馆按历史资料视角收录玩家工具文化。游戏实体图按原档归档，由本站图片存储提供。

## 版权与撤除

《幻灵游侠》名称、游戏内容和美术素材版权归网龙、天晴数码及相应权利人。需要更正来源或提出撤除请求时，可从[站点留言板](/community/guestbook)提交页面链接和需要处理的条目，并注明希望由站方联系。请勿在公开留言中提交账号、凭证或个人证件。
