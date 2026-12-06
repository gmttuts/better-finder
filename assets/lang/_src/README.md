# Website languages

`content.js` holds English and Vietnamese. The other languages (zh, ja, ko, es, fr, de, pt) are loaded on demand from
`assets/lang/<code>.js` when a visitor picks one in the language menu (main.js `LANGS`, `useLang`). Anything a language
file lacks falls back to English, so the page never breaks when content.js gains new text.

Update after content.js changes:

```bash
cd ~/Documents/Claude/better-finder/website
node assets/lang/_src/extract.cjs "$PWD/content.js" > assets/lang/_src/en.json     # every English string, by path
# translate the new / changed keys into assets/lang/_src/<code>.json (same keys, same shapes)
node assets/lang/_src/mklang.cjs assets/lang/_src/en.json assets/lang/_src/ja.json assets/lang/ja.js ja   # checks, then writes
```

mklang checks: same keys and shapes, same {placeholders} and HTML tags, no em dashes.
Translated 21 Nov 2026 from content.js at that date (423 strings). App UI names stay in English, as the app shows them.
