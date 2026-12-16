(function () {
  const KINDS = new Set(['drama', 'adult18', 'comic']);
  const LIMIT = 100;

  function position(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
  }

  function normalize(entry, updatedAt) {
    if (!entry || !KINDS.has(entry.kind) || typeof entry.id !== 'string' || !entry.id.trim()) return null;
    const result = {
      kind: entry.kind,
      id: entry.id.trim().slice(0, 140),
      updatedAt: position(updatedAt)
    };
    if (entry.kind === 'comic') {
      result.chapterIndex = position(entry.chapterIndex);
      result.pageIndex = position(entry.pageIndex);
    } else {
      result.episodeIndex = position(entry.episodeIndex);
      result.timeSec = position(entry.timeSec);
    }
    return result;
  }

  function upsert(entries, entry, updatedAt = Date.now()) {
    const next = normalize(entry, updatedAt);
    if (!next) return Array.isArray(entries) ? entries : [];
    const current = Array.isArray(entries) ? entries : [];
    const previous = current.find(item => item.kind === next.kind && item.id === next.id);
    if (previous && previous.updatedAt > next.updatedAt) return current;
    return [next, ...current.filter(item => item.kind !== next.kind || item.id !== next.id)]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, LIMIT);
  }

  function sanitize(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.reduce((items, entry) => upsert(items, entry, entry?.updatedAt), []);
  }

  function merge(local, remote) {
    return sanitize([...(Array.isArray(local) ? local : []), ...(Array.isArray(remote) ? remote : [])]);
  }

  function forKind(entries, kind) {
    return (Array.isArray(entries) ? entries : []).filter(entry => entry.kind === kind);
  }

  window.AppVideoHistory = { upsert, sanitize, merge, forKind };
})();
