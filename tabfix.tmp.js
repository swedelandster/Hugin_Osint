const { chromium } = require('playwright');
const css = `
.topbar .main-tabs{width:auto!important;max-width:100%!important;height:auto!important;flex-wrap:wrap!important;justify-content:center!important;overflow:visible!important;margin:6px 0 8px!important;padding:4px!important;align-self:stretch!important}
.topbar .main-tabs li{flex:0 0 auto}
@media (min-width:1100px){.topbar .main-tabs li{padding:9px 12px!important;letter-spacing:.04em!important}}
@media (max-width:700px){.topbar .main-tabs{max-width:100%!important;overflow:visible!important}}
`;
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{width:1280,height:800},{width:1920,height:1080},{width:1024,height:768},{width:800,height:900},{width:390,height:844}]) {
    const page = await browser.newPage({ viewport: vp });
    await page.goto('file:///home/thomas/Desktop/Hugin_OSINT/Hugin.html', { waitUntil: 'load', timeout: 30000 }).catch(e=>console.log('goto err', e.message));
    await page.waitForTimeout(800);
    await page.addStyleTag({ content: css });
    await page.waitForTimeout(300);
    const data = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('#tab-list li')].map(li => {
        const r = li.getBoundingClientRect();
        return { key: li.getAttribute('data-key') || li.id || 'user', left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) };
      });
      const ul = document.querySelector('#tab-list');
      const ur = ul.getBoundingClientRect();
      const fab = document.querySelector('#od-foldall-btn').getBoundingClientRect();
      const header = document.querySelector('.topbar').getBoundingClientRect();
      const offscreen = tabs.filter(t => t.right > window.innerWidth + 1 || t.left < -1);
      const overlapFab = tabs.filter(t => !(t.right < fab.left || t.left > fab.right || t.bottom < fab.top || t.top > fab.bottom));
      return { vw: innerWidth, headerH: Math.round(header.height), ul: {left:Math.round(ur.left),right:Math.round(ur.right),top:Math.round(ur.top),bottom:Math.round(ur.bottom)}, fab: {left:Math.round(fab.left),right:Math.round(fab.right),top:Math.round(fab.top),bottom:Math.round(fab.bottom)}, rows: [...new Set(tabs.map(t=>t.top))].length, offscreen: offscreen.map(t=>t.key), overlapFab: overlapFab.map(t=>t.key), last: tabs[tabs.length-1] };
    });
    console.log(vp.width, JSON.stringify(data));
    await page.screenshot({ path: `/tmp/opencode/tabfix_${vp.width}.png`, clip: {x:0,y:0,width:vp.width,height:Math.min(260,vp.height)} }).catch(()=>{});
    await page.close();
  }
  await browser.close();
})();
