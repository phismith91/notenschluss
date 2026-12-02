// Several classes in one browser: { activeId, classes: { id: classData } }.
export const STORE_KEY = 'notenschluss_classes';
const OLD_KEY = 'notenmanager_data';

// shortcut: two open tabs overwrite each other (last write wins); add a `storage` listener if teachers report it.
export const saveStore = (storage, store) => storage.setItem(STORE_KEY, JSON.stringify(store));

const nextId = (classes) => String(Math.max(0, ...Object.keys(classes).map(Number)) + 1);

export function loadStore(storage, createEmpty) {
  const stored = storage.getItem(STORE_KEY);
  if (stored) return JSON.parse(stored);
  const old = storage.getItem(OLD_KEY); // kept untouched as a fallback copy
  const store = { activeId: '1', classes: { 1: old ? JSON.parse(old) : createEmpty() } };
  saveStore(storage, store);
  return store;
}

export function addClass(store, data) {
  const id = nextId(store.classes);
  return { activeId: id, classes: { ...store.classes, [id]: data } };
}

export function removeClass(store, id, createEmpty) {
  const classes = { ...store.classes };
  delete classes[id];
  const left = Object.keys(classes);
  if (!left.length) {
    const fresh = nextId(store.classes); // new id so the app remounts instead of keeping the deleted class
    return { activeId: fresh, classes: { [fresh]: createEmpty() } };
  }
  return { activeId: id === store.activeId ? left[0] : store.activeId, classes };
}
