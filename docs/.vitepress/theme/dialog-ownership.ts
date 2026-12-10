/** Track only pet previews; closing one instance must not unlock another. */
export function createDialogOwnership() {
  const owners = new Set<symbol>();
  return {
    open(owner: symbol) { owners.add(owner); return owners.size; },
    close(owner: symbol) { owners.delete(owner); return owners.size; },
    get count() { return owners.size; },
  };
}

export const petPreviewOwnership = createDialogOwnership();

export function shouldDismissForNavigation(
  event: { defaultPrevented: boolean; button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean },
  link: { target: string; download: boolean } | null,
) {
  return !!link && !event.defaultPrevented && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    && link.target !== "_blank" && !link.download;
}
