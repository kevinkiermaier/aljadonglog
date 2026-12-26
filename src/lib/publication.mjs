// Every public surface, including the static route generator, uses the same selection.
// Keep historical URLs stable. A new Markdown file alone is not a release.
export function selectPublished(posts, existingIds, reviews) {
  const existing = new Set(existingIds);
  const counts = new Map();
  const kst = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul'});
  return posts.filter(({id, data, body}) => {
    if (data.draft) return false;
    if (existing.has(id)) return true;
    if (!Object.hasOwn(reviews, id)) return false;
    const entry = reviews[id];
    for (const key of ['result', 'source', 'visual', 'material']) {
      const value = entry?.[key];
      if (typeof value !== 'string' || !value.trim() || !body?.includes(value)) {
        throw new Error('Missing published evidence in ' + id + ' (' + key + ')');
      }
    }
    if (!/^https:\/\/[^/]+\//.test(entry.source) ||
        !/^\/(?!\/)/.test(entry.visual) || !/^\/(?!\/)/.test(entry.material) ||
        entry.visual === entry.material || !body.includes('](' + entry.material + ')')) {
      throw new Error('Check the reference, visual and practice file for ' + id);
    }
    const date = kst.format(data.pubDate);
    const count = (counts.get(date) ?? 0) + 1;
    if (count > 3) throw new Error('Too many releases on ' + date);
    counts.set(date, count);
    return true;
  });
}
