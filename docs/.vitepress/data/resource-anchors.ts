function anchorPart(value: string) {
  return value.normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase();
}

export function resourceAnchor(name: string) {
  return `catalog-${anchorPart(name)}`;
}

export function galleryAnchor(file: string) {
  return `gallery-${anchorPart(file.split("/").pop()?.replace(/\.[^.]+$/, "") ?? file)}`;
}
