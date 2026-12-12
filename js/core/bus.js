// Global event bus. Event names are listed in CONTRACTS.md.
const handlers = new Map();
export const bus = {
  on(evt, fn) { if (!handlers.has(evt)) handlers.set(evt, new Set()); handlers.get(evt).add(fn); return () => handlers.get(evt).delete(fn); },
  once(evt, fn) { const off = bus.on(evt, (...a) => { off(); fn(...a); }); return off; },
  emit(evt, data) {
    const hs = handlers.get(evt); if (!hs) return;
    for (const fn of [...hs]) { try { fn(data); } catch (e) { console.error(`[bus] handler for ${evt} failed`, e); } }
  },
};
