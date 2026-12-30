// Screenshots of the public pages, new server beside the old site. Nothing is submitted and no
// tracking leaves the browser: ad hosts and the tracking/draft functions are blocked.
import { chromium } from 'playwright';
import { lookup } from 'node:dns/promises';

const domain = 'mcmartlimited.com';
const { address } = await lookup(process.env.HOST, { family: 4 });
const browser = await chromium.launch({ args: [`--host-resolver-rules=MAP ${domain} ${address}`] });
const blocked = /facebook|fbcdn|tiktok|googletagmanager|google-analytics|clarity\.ms|meta-capi|meta-purchase|visitor-attribution|abandoned|mc-tiktok|mc-ga4|tiktok-events|ga4|courier-check|ad_attribution|call_click/i;
const pages = ['/', '/p/prosta-genix-plus', '/p/prosta-genix-plus-offer', '/track-order'];
for (const [name, origin] of [['new', `https://${domain}`], ['old', 'https://mcmart.lovable.app']]) {
  for (const [size, viewport] of [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 900 }]]) {
    const context = await browser.newContext({ viewport, ignoreHTTPSErrors: false });
    await context.route(blocked, (route) => route.abort());
    for (const path of name === 'new' ? [...pages, '/admin'] : pages) {
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (e) => problems.push('page error: ' + e.message.slice(0, 160)));
      page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${new URL(r.url()).pathname}`));
      await page.goto(origin + path, { waitUntil: 'networkidle', timeout: 60000 }).catch((e) => problems.push('load: ' + e.message.split('\n')[0]));
      for (let y = 0; y < 30000; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(1500);
      const info = await page.evaluate(() => ({
        height: document.body.scrollHeight,
        chars: document.body.innerText.length,
        broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.src).length,
        images: document.images.length,
        animations: [...new Set([...document.querySelectorAll('*')].map((e) => getComputedStyle(e).animationName).filter((n) => n !== 'none'))].sort().join(','),
        animated: [...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).animationName !== 'none').length,
        transitions: [...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).transitionDuration !== '0s').length,
        fonts: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))].sort().join(','),
      }));
      const file = `${name}-${size}${path.replace(/\//g, '_') || '_'}`;
      console.log(file, JSON.stringify(info), [...new Set(problems)].slice(0, 8).join(' | '));
      await page.close();
    }
    await context.close();
  }
}
await browser.close();
