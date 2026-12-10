const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{width:1280,height:800},{width:1920,height:1080},{width:1024,height:768},{width:800,height:900}]) {
    const page = await browser.newPage({ viewport: vp });
    await page.goto('file:///home/thomas/Desktop/Hugin_OSINT/Hugin.html', { waitUntil: 'load', timeout: 30000 }).catch(e=>console.log('goto err', e.message));
    await page.waitForTimeout(1500);
    const data = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('#tab-list li')].map(li => {
        const r = li.getBoundingClientRect();
        return { key: li.getAttribute('data-key') || li.id || li.textContent.trim().slice(0,18), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) };
      });
      const ul = document.querySelector('#tab-list');
      const ur = ul ? ul.getBoundingClientRect() : null;
      const fab = document.querySelector('#od-foldall-btn');
      const fr = fab ? fab.getBoundingClientRect() : null;
      return {
        vw: window.innerWidth,
        scrollW: document.documentElement.scrollWidth,
        ul: ur ? {left:Math.round(ur.left),right:Math.round(ur.right),w:Math.round(ur.width),scrollW:ul.scrollWidth,scrollLeft:ul.scrollLeft} : null,
        fab: fr ? {left:Math.round(fr.left),right:Math.round(fr.right),top:Math.round(fr.top),bottom:Math.round(fr.bottom)} : null,
        tabs
      };
    });
    console.log(JSON.stringify({vp, ...data}, null, 1));
    await page.screenshot({ path: `/tmp/opencode/topbar_${vp.width}.png`, clip: {x:0,y:0,width:vp.width,height:220} }).catch(()=>{});
    await page.close();
  }
  await browser.close();
})();
