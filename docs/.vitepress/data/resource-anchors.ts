function anchorPart(value: string) {
  return value.normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase();
}

export function resourceAnchor(name: string) {
  // Keep published links to the furnace entry working after correcting the source extension.
  const stableName = name === "乾坤五行炉.png / 八卦炉.jpg" ? "乾坤五行炉.jpg / 八卦炉.jpg" : name;
  return `catalog-${anchorPart(stableName)}`;
}

export function galleryAnchor(file: string) {
  return `gallery-${anchorPart(file.split("/").pop()?.replace(/\.[^.]+$/, "") ?? file)}`;
}
