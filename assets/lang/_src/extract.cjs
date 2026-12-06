// Collects every {en, vi} pair in window.SITE with a stable path: { "text.hero.sub": "...", "features.3": [...], ... }
global.window = {}
require(process.argv[2])
const out = {}
const walk = (o, path) => {
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, path.concat(i)))
  if (!o || typeof o !== 'object') return
  if ('en' in o && 'vi' in o) {
    const v = o.en
    const empty = v === '' || (Array.isArray(v) && v.length === 0)
    if (!empty) out[path.join('␟')] = v
    return
  }
  for (const k of Object.keys(o)) walk(o[k], path.concat(k))
}
walk(window.SITE, [])
process.stdout.write(JSON.stringify(out, null, 1))
