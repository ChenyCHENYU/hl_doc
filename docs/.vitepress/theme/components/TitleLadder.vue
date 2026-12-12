<script setup lang="ts">
import { withBase } from "vitepress";
import { mortalTitles, titleStages, godJobs, demonJobs } from "../../data/titles";
</script>

<template>
  <div class="title-ladder field-ui">
    <section aria-labelledby="mortal-titles">
      <h2 id="mortal-titles">凡人称号</h2>
      <p>以下区间沿用旧帮助的写法。正好到达两个区间的交界等级时，以游戏角色面板显示的称号为准。</p>
      <ol class="title-ranks">
        <li v-for="rank in mortalTitles" :key="rank.title">
          <b>{{ rank.title }}</b>
          <span>{{ rank.range }}</span>
        </li>
      </ol>
    </section>

    <section aria-labelledby="ascension-titles">
      <h2 id="ascension-titles">仙魔飞升称号</h2>
      <div class="title-path">
        <table>
          <thead><tr><th scope="col">阶段</th><th scope="col">仙道</th><th scope="col">魔道</th></tr></thead>
          <tbody>
            <tr v-for="stage in titleStages" :key="stage.key">
              <th scope="row"><a :href="withBase(stage.href)" :aria-label="`查看${stage.turn}飞升条件`">{{ stage.turn }} <span aria-hidden="true">→</span></a></th>
              <td>{{ stage.immortal }}</td>
              <td>{{ stage.demon }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>三转出征宠等级在几份旧资料中有不同记法。客户端帮助写作绿衣仙子和黄龙使均 800 级以上，具体区间可在<a :href="withBase('/quests/ascension#asc-stage-turn3')">三转条件对照</a>中查阅。</p>
    </section>

    <section aria-labelledby="fifth-turn-titles">
      <h2 id="fifth-turn-titles">五转职业称号</h2>
      <p>旧玩家攻略中，仙魔各列五种称号，修行、养宠、功德两道都有。路线条件与守护佩见<a :href="withBase('/quests/ascension#asc-stage-turn5')">五转任务</a>。</p>
      <div class="title-jobs">
        <div>
          <h3>仙道 · 天神</h3>
          <dl>
            <div v-for="job in godJobs" :key="job.name"><dt>{{ job.name }}</dt><dd>{{ job.domain }}</dd></div>
          </dl>
        </div>
        <div>
          <h3>魔道 · 魔尊</h3>
          <dl>
            <div v-for="job in demonJobs" :key="job.name"><dt>{{ job.name }}</dt><dd>{{ job.domain }}</dd></div>
          </dl>
        </div>
      </div>
    </section>

    <nav class="title-sources" aria-label="称号与飞升资料来源">
      <a href="https://hl.99.com/guide/intro/interface11.shtml">官方旧版角色面板说明</a>
      <a href="https://hl.99.com/guide/task/47.shtml">官方旧版五转任务</a>
      <a :href="withBase('/quests/ascend#sec-7')">玩家旧稿 · 五转职业</a>
      <a :href="withBase('/quests/ascend#sec-9')">玩家旧稿 · 仙魔互转</a>
    </nav>
  </div>
</template>

<style scoped>
.title-ladder { margin-block: 24px 34px; }
.title-ladder section { margin-bottom: 30px; }
.title-ladder h2 {
  margin: 0 0 10px;
  padding: 0;
  border: 0;
  font-family: var(--field-serif);
  color: var(--field-ink);
}
.title-ladder p { margin: 10px 0 14px; color: var(--field-muted); line-height: 1.8; }
.title-ranks {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr));
  gap: 8px;
  padding: 0;
  list-style: none;
}
.title-ranks li {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 12px;
  border: 1px solid var(--field-line);
  border-radius: 8px;
  background: var(--field-bg);
}
.title-ranks b { color: var(--field-ink); font-size: 15px; }
.title-ranks span { color: var(--field-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.title-path {
  overflow: hidden;
  border: 1px solid var(--field-line);
  border-radius: 8px;
  background: var(--field-bg);
}
.title-path table {
  display: table;
  width: 100%;
  margin: 0;
  table-layout: fixed;
  border-collapse: collapse;
}
.title-path :is(th, td) {
  padding: 8px clamp(8px, 2vw, 16px);
  border: 0;
  border-bottom: 1px solid var(--field-line);
  text-align: left;
  overflow-wrap: anywhere;
}
.title-path tr:last-child td, .title-path tbody tr:last-child th { border-bottom: 0; }
.title-path thead th { background: var(--field-tint); color: var(--field-ink); }
.title-path thead th:first-child { width: 29%; }
.title-path th a { display: inline-flex; align-items: center; gap: 4px; min-height: 30px; }
.title-jobs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.title-jobs > div {
  padding: 12px;
  border: 1px solid var(--field-line);
  border-radius: 8px;
  background: var(--field-bg);
}
.title-jobs h3 { margin: 0; font-size: 15px; color: var(--field-accent); }
.title-jobs dl, .title-jobs dd { margin: 0; }
.title-jobs dl > div { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 3px 8px; padding-block: 6px; border-bottom: 1px solid var(--field-line); }
.title-jobs dl > div:last-child { padding-bottom: 0; border-bottom: 0; }
.title-jobs dt { font-weight: 600; color: var(--field-ink); }
.title-jobs dd { color: var(--field-muted); font-size: 13px; }
.title-sources { display: flex; flex-wrap: wrap; gap: 5px 14px; border-top: 1px solid var(--field-line); padding-top: 10px; }
.title-sources a { min-height: 32px; }
@media (max-width: 360px) {
  .title-jobs { grid-template-columns: minmax(0, 1fr); }
}
</style>
