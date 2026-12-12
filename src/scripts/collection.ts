// Butterfly collection, stored in the reader's browser (localStorage).
// Shape: { [seriesId]: [postId, postId, ...] }

const KEY = 'metamorphous:butterflies';
type Store = Record<string, string[]>;

function load(): Store {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getCollected(seriesId: string): string[] {
  const list = load()[seriesId];
  return Array.isArray(list) ? list : [];
}

export function isComplete(seriesId: string, slugs: string[]): boolean {
  const got = getCollected(seriesId);
  return slugs.length > 0 && slugs.every((s) => got.includes(s));
}

/** Save a collected butterfly. Returns true if it was newly collected. */
export function collect(seriesId: string, postId: string): boolean {
  const store = load();
  const list = Array.isArray(store[seriesId]) ? store[seriesId] : [];
  if (list.includes(postId)) return false;
  list.push(postId);
  store[seriesId] = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable (private mode): collection just won't persist */
  }
  document.dispatchEvent(new CustomEvent('butterflies:changed', { detail: { seriesId, postId } }));
  return true;
}

export function reset(seriesId: string) {
  const store = load();
  delete store[seriesId];
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
  document.dispatchEvent(new CustomEvent('butterflies:changed', { detail: { seriesId } }));
}

/** Update every butterfly slot / counter on the page from storage. */
export function paintAll() {
  document.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
    const got = getCollected(el.dataset.series || '');
    el.dataset.collected = got.includes(el.dataset.post || '') ? 'true' : 'false';
  });
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const slugs: string[] = JSON.parse(el.dataset.slugs || '[]');
    const got = getCollected(el.dataset.series || '');
    el.textContent = String(slugs.filter((s) => got.includes(s)).length);
  });
}

document.addEventListener('butterflies:changed', paintAll);
paintAll();
