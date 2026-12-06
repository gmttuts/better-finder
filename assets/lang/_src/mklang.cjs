// node mklang.cjs <en.json> <xx.json> <out.js> <code>: checks keys and shapes against English, then writes the language file.
const fs = require('fs')
const [enP, xxP, outP, code] = process.argv.slice(2)
const en = JSON.parse(fs.readFileSync(enP, 'utf8')), xx = JSON.parse(fs.readFileSync(xxP, 'utf8'))
const shape = (v) => Array.isArray(v) ? '[' + v.map(shape).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map((k) => k + ':' + (k === 'text' || k === 'fix' ? shape(v[k]) : typeof v[k])).join(',') + '}' : typeof v
const bad = [], dash = []
for (const k of Object.keys(en)) {
  if (!(k in xx)) bad.push('missing ' + k)
  else if (shape(en[k]) !== shape(xx[k])) bad.push('shape ' + k)
  if (k in xx && JSON.stringify(xx[k]).includes('—')) dash.push(k)
  const ph = (s) => (JSON.stringify(s).match(/\{[a-z]+\}/g) || []).sort().join()
  if (k in xx && ph(en[k]) !== ph(xx[k])) bad.push('placeholders ' + k)
  const tags = (s) => (JSON.stringify(s).match(/<\/?[a-z]+/g) || []).sort().join()
  if (k in xx && tags(en[k]) !== tags(xx[k])) bad.push('tags ' + k)
}
for (const k of Object.keys(xx)) if (!(k in en)) bad.push('extra ' + k)
console.log(code, Object.keys(xx).length, 'keys;', bad.length, 'problems', bad.slice(0, 8).join(' | '), dash.length ? 'EM DASH: ' + dash.join(',') : '')
fs.writeFileSync(outP, `// Better Explora website: ${code} strings (generated from content.js English; edit through scripts, not by hand)\nwindow.SITE_LANG = window.SITE_LANG || {};\nwindow.SITE_LANG[${JSON.stringify(code)}] = ${JSON.stringify(xx)};\n`)
