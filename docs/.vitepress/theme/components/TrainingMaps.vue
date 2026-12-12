<script setup lang="ts">
import { withBase } from "vitepress";
import CopyField from "./CopyField.vue";
import { trainingAreas as areas } from "../../data/training-maps";
</script>

<template>
  <div class="field-ui field-reading map-guide">
    <p class="map-lead">查地图编号、常见练级坐标和怪物组合。不同站位遇到的怪可能不同，防御数字要连同出手顺序、宠物和阵型一起看。</p>
    <nav class="map-nav" aria-label="本页地图">
      <a v-for="area in areas" :key="area.id" :href="`#${area.id}`">新山{{ area.tier }}</a>
      <a href="#ice-crystal">玉洁桥</a>
      <a :href="withBase('/monsters/defence')">天关防御表 ↗</a>
    </nav>

    <section v-for="area in areas" :key="area.id" class="map-area">
      <div class="map-heading">
        <span>新山城 · {{ area.tier }}</span>
        <h2 :id="area.id">{{ area.name }}</h2>
        <p>地图编号 {{ area.mapId }}</p>
      </div>
      <dl class="map-fields">
        <div><dt>常见怪物</dt><dd>{{ area.mobs }}</dd></div>
        <div><dt>资料坐标</dt><dd class="map-points"><CopyField v-for="point in area.points" :key="point" :value="point" /></dd></div>
        <div><dt>防御参考</dt><dd>{{ area.evidence }}</dd></div>
      </dl>
      <p class="map-risk">{{ area.note }}</p>
    </section>

    <section class="map-area">
      <div class="map-heading"><span>雪城 · 任务地点</span><h2 id="ice-crystal">玉洁桥</h2></div>
      <dl class="map-fields">
        <div><dt>任务 NPC</dt><dd>常枫 <CopyField value="40,20" /></dd></div>
        <div><dt>出现时段</dt><dd>每天 20:00–21:00，按游戏内时间确认。</dd></div>
        <div><dt>所需材料</dt><dd>先在玉洁桥打到 6 个冰石，再找常枫换冰晶。</dd></div>
      </dl>
      <a :href="withBase('/quests/fire#fire-step-10')">返回火任务 · 第 10 步 →</a>
    </section>

    <aside class="map-source">
      <h2 id="map-sources">资料依据</h2>
      <ul>
        <li><a :href="withBase('/guide/library/lib-009')">宠物分布与怪物属性旧表</a></li>
        <li><a :href="withBase('/guide/library/bd-151')">地图名称与编号对照</a></li>
        <li><a :href="withBase('/guide/library/bd-003')">玩家练级路线及配装条件</a></li>
      </ul>
      <p>参考防御为旧资料及本地玩家记录对照。缺少区服或完整配装的数据用作试打线索。</p>
    </aside>
  </div>
</template>

<style scoped>
.map-lead { margin: 14px 0 21px; color: var(--field-muted); }
.map-nav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 22px; }
.map-nav a { padding: 5px 10px; border: 1px solid var(--field-line); border-radius: 8px; text-decoration: none; font-size: 14px; color: var(--field-accent); background: var(--field-paper); }
.map-nav a:hover { border-color: var(--field-accent); }
.map-area { margin: 0 0 18px; border: 1px solid var(--field-line); background: var(--field-paper); border-radius: 14px; padding: 18px 22px; }
.map-heading { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.map-heading span, .map-heading p { color: var(--field-muted); font-size: 13px; margin: 0; }
.map-heading h2 { margin: 0; padding: 0; border: 0; font-size: clamp(21px, 4vw, 27px); scroll-margin-top: 110px; }
.map-fields { margin: 12px 0; }
.map-fields > div { display: grid; grid-template-columns: 5em minmax(0, 1fr); gap: 10px; border-top: 1px solid var(--field-line); padding: 7px 0; }
.map-fields dt { color: var(--field-accent); font-weight: 700; }
.map-fields dd { margin: 0; }
.map-points { display: flex; flex-wrap: wrap; gap: 10px; }
.map-risk { padding: 9px 13px; margin: 0; background: var(--field-tint); border-radius: 8px; }
.map-source { color: var(--field-muted); font-size: 14px; }
.map-source h2 { font-size: 20px; }
@media (max-width: 550px) {
  .map-area { padding: 14px; }
  .map-fields > div { grid-template-columns: 1fr; gap: 1px; }
}
</style>
