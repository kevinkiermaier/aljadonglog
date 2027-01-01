// Every public surface, including the static route generator, uses the same selection.
// Keep historical URLs stable. A new Markdown file alone is not a release.
// 2027-01-01: reviewed releases must also be long enough to solve a reader problem and
// must not expose production logs (daily counts, scheduled runs) in the title or body.
export const MIN_RELEASE_CHARS = 2000;
const PRODUCTION_LOG = /오늘\s*\d+\s*편|매일\s*\d+\s*편|하루\s*\d+\s*편|\d+\s*차\s*\d+\s*편|예약\s*실행|정기\s*실행|AI\s*초안\s*\d+\s*편/;

export function readerTextLength(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|\-]/g, ' ')
    .replace(/\s+/g, '').length;
}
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
    if (readerTextLength(body) < MIN_RELEASE_CHARS) {
      throw new Error('Body shorter than ' + MIN_RELEASE_CHARS + ' characters outside code in ' + id);
    }
    if (PRODUCTION_LOG.test(body) || PRODUCTION_LOG.test(data.title ?? '')) {
      throw new Error('Production log wording (daily counts or scheduled runs) in ' + id);
    }
    const date = kst.format(data.pubDate);
    const count = (counts.get(date) ?? 0) + 1;
    if (count > 3) throw new Error('Too many releases on ' + date);
    counts.set(date, count);
    return true;
  });
}
