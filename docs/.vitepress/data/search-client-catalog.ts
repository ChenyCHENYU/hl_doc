import catalog from "./client-catalog.json";
import towerArchive from "./tower-2016.json";
import resources from "./resource-catalog.json";
import gallery from "./gallery.json";
import skinSamples from "./skin-samples.json";
import { galleryAnchor, resourceAnchor } from "./resource-anchors";
import type { SearchEntry } from "./search-core";

const mapById = new Map(catalog.maps.map((map) => [map.id, map]));
const equipmentById = new Map(catalog.equipment.map((item) => [item.id, item]));

export const clientCatalogSearchEntries: SearchEntry[] = [
  ...catalog.equipment.map((item): SearchEntry => ({
    group: "物品", key: `equipment-${item.id}`, title: item.name,
    url: `/items/?tab=equipment&q=${item.id}`,
    detail: [`装备编号 ${item.id}`, item.level && `需求 ${item.level} 级`, item.cost && `档案标价 ${item.cost}`].filter(Boolean).join(" · "),
    aliases: [String(item.id), `装备${item.id}`, `物品编号${item.id}`],
  })),
  ...catalog.shops.map((shop): SearchEntry => {
    const stockItems = shop.items.flatMap((id) => {
      const item = equipmentById.get(id);
      return item ? [{ id, name: item.name, level: item.level }] : [];
    });
    return {
      group: "物品", key: `shop-${shop.id}`, title: `${shop.name} · 货架 ${shop.id}`,
      url: `/items/shops?shop=${shop.id}`,
      detail: `客户端商店档案 · ${stockItems.length} 项商品`,
      aliases: [shop.name, "商店", "货单"],
      text: stockItems.map(({ name }) => name).join("、"),
      stockItems,
    };
  }),
  ...catalog.maps.map((map): SearchEntry => ({
    group: "地图", key: `map-${map.id}`, title: map.name,
    url: `/maps/atlas?tab=map&q=${map.id}`,
    detail: `${map.region} · 地图编号 ${map.id}`,
    aliases: [String(map.id)],
  })),
  ...catalog.npcs.map((npc): SearchEntry => {
    const map = mapById.get(npc.mapId);
    return {
      group: "地图", key: `npc-${npc.id}-${npc.mapId}-${npc.name}`, title: npc.name,
      url: `/maps/atlas?tab=npc&map=${npc.mapId}&npc=${npc.id}`,
      detail: ["NPC", map?.name, map?.region, `NPC 编号 ${npc.id}`].filter(Boolean).join(" · "),
      aliases: [String(npc.id)],
    };
  }),
  ...towerArchive.defence.map((row): SearchEntry => ({
    group: "天关", key: `archive-defence-${row.floor}`, title: `2016 天关 ${row.floor} · ${row.monster}`,
    url: `/monsters/archive-2016?floor=${row.floor}#历史原表`,
    detail: `2016 防御参考 · ${row.element}属性 · 人防 ${row.defHuman}`,
    aliases: [`天关${row.floor}`, `第${row.floor}关`],
    towerValues: { "人防": row.defHuman, "最大攻击": row.maxAtk,
      "金防": row.defMetal, "木防": row.defWood, "水防": row.defWater, "火防": row.defFire, "土防": row.defEarth },
    text: `最大攻击 ${row.maxAtk} · 金防 ${row.defMetal} · 木防 ${row.defWood} · 水防 ${row.defWater} · 火防 ${row.defFire} · 土防 ${row.defEarth}`,
  })),
  ...towerArchive.damage.map((row): SearchEntry => ({
    group: "天关", key: `archive-damage-${row.floor}`, title: `2016 天关 ${row.floor} · ${row.monster}伤害`,
    url: `/monsters/archive-2016?floor=${row.floor}&tab=damage#历史原表`,
    detail: `2016 实测伤害 · 普通 ${row.ordinary} · 金鳞 ${row.goldScale} · 最大 ${row.maximum}`,
    aliases: [`天关${row.floor}`, `第${row.floor}关`],
    towerValues: { "最大伤害": row.maximum },
  })),
  ...resources.filter((resource) => resource.status !== "不收录").map((resource): SearchEntry => ({
    group: "站内", title: resource.name.replace(/\/$/, ""),
    url: `/resources/#${resourceAnchor(resource.name)}`,
    detail: `资料编目 · ${resource.type} · ${resource.status}`,
    text: resource.note,
  })),
  ...gallery.map((image): SearchEntry => ({
    group: "站内", title: image.label, url: `/resources/#${galleryAnchor(image.file)}`,
    detail: "幻灵画廊 · 点图片可查看原图",
    aliases: image.label === image.title ? undefined : [image.title],
  })),
  ...skinSamples.map((skin): SearchEntry => ({
    group: "站内", title: `${skin.name} · 客户端皮肤`, url: `/resources/#skin-${skin.name}`,
    detail: "资源库 · 原始聊天按钮样本",
    aliases: [`${skin.name}皮肤`], primary: true,
  })),
];
