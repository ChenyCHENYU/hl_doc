---
title: 地图与 NPC 档案
description: 按地图名称、区域、编号或 NPC 名称，查幻灵游侠旧资料的地图与人物关联。
aside: false
---

<script setup>
import MapAtlas from '../.vitepress/theme/components/MapAtlas.vue'
</script>

# 地图与 NPC 档案

查旧地图编号、区域和 NPC 或怪物的关联记录。同名角色可能在多张地图出现，表中会分别列出。要找已经核对的练级坐标和防御参考，可查看 [地图与练级](/maps/) 和 [天关防御表](/monsters/defence)。

<MapAtlas />

## 资料来源

- 地图名、地图编号和区域来自历史地图码表 `MAPCODE.ini`，收录实际可读的地图记录。
- NPC 名称、角色编号和关联地图来自历史 `NpcCode.txt`。码表没有 NPC 坐标、怪物等级与掉落，记录以资料对应版本为准。
