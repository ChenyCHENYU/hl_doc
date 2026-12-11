import { readPetPrice } from "./pet-price-format.ts";

type ListedPrice = { original: string; special: string };

export function petAcquisition(pet: { source: string; price: ListedPrice | null }) {
  const original = readPetPrice(pet.price?.original);
  const special = readPetPrice(pet.price?.special);
  const prices = [
    original != null && original > 0 ? `原价 ${original} 灵石` : "",
    special != null && special > 0 ? `特惠价 ${special} 灵石` : "",
  ].filter(Boolean);
  const reshape = prices.length > 0 ? `可用灵石重塑获得。表载${prices.join("，")}。` : "";
  const archive = pet.source
    .replace(/老玩家应该有以前的存货[，,]可以在玩家手里收购[！!。]*/g, "")
    .replace(/\s*[（(]官网\s*\d+\s*元\s*[=＝]\s*\d+\s*灵石[）)]/g, "")
    .trim();
  return { reshape, archive };
}
