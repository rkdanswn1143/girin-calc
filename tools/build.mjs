/* 남에게 줄 파일 만들기: node tools/build.mjs
   index.html에 css · js · 아이콘을 모두 넣어 HTML 파일 하나로 만든다. 처음 한 번만 아이콘을 받아 js/icons.js에 저장한다. */
import { readFileSync as read, writeFileSync as write, existsSync } from 'node:fs';
import '../js/data.js'; import '../js/cook-data.js';
const root = new URL('../', import.meta.url), at = f => new URL(f, root);
if (!existsSync(at('js/icons.js'))) {
  const out = {};
  for (const [pre, list] of [['gf_elixir_', ALCH.potions], ['gf_dish_', COOK.dishes]]) for (const p of list) {
    const r = await fetch(`https://giraffemc.com/api/prices/icon/item/nexo/${pre}${p.icon}`), type = r.headers.get('content-type') || '';
    if (r.ok && /^image\/(png|webp|gif)/.test(type)) out[pre + p.icon] = `data:${type.split(';')[0]};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
    else console.log('아이콘 없음', p.name, r.status);
    await new Promise(f => setTimeout(f, 250));
  }
  write(at('js/icons.js'), `window.ICONS = ${JSON.stringify(out, null, 1)};\n`);
}
const html = read(at('index.html'), 'utf8')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${read(at(f), 'utf8')}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(at(f), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
write(at('기린월드 계산기.html'), html);
console.log('완성', Math.round(html.length / 1024) + 'KB');
