// Optional browser checks. Requires Playwright and Chrome on the test machine.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const { once } = require('node:events');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const create = require('../tools/preview.cjs');

async function hipCheck(page) {
    const result = await page.evaluate(async () => {
        const canvas = document.querySelector('#body');
        viewer.reset();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        function sample(arms, hips) {
            viewer.set({...s, ...baseBody, form:1, arms, hips});
            viewer.snapshot();
            // With the camera reset, sample the upper pelvis clear of both arms.
            const unit = Math.min(canvas.width / 107, canvas.height / 198);
            return canvas.getContext('2d').getImageData(
                canvas.width / 2 - 20 * unit, canvas.height / 2 - 20 * unit,
                40 * unit, 20 * unit
            ).data;
        }
        try {
            const initial = sample(0, 50), arms = sample(100, 50), hips = sample(100, 100);
            return {
                stable: initial.every((v,i) => v === arms[i]),
                resizes: hips.some((v,i) => v !== arms[i])
            };
        } finally { viewer.set(s); }
    });
    assert(result.stable, 'Changing arm size distorted the feminine hips');
    assert(result.resizes, 'Hip size should still change the feminine silhouette');
}

async function placementCheck(page, phone) {
    const area = page.locator('#area'), side = page.locator('#side');
    const canvas = page.locator('#body');
    const settle = () => page.waitForTimeout(240);
    const label = () => page.locator('#where').textContent();
    const hash = () => page.evaluate(()=>viewer.snapshot().slice(150,5000) + viewer.snapshot().length);
    for (const zone of ['front neck','nape','neck base','side neck','upper ribs','middle ribs','lower ribs','above breast','sternum','hip','buttock','upper spine','lower spine','spine']) {
        await area.selectOption(zone);
        assert.equal(await area.inputValue(),zone);
        assert.equal(await page.evaluate(()=>viewer.covered()),false);
    }
    await settle();
    assert.equal(await label(),'Mid spine');
    const box=await canvas.boundingBox();
    const origin={x:box.x+box.width/2,y:box.y+box.height/2};
    const travel=Math.min(box.width,box.height)*.23;
    async function drag(x,y,dx,dy) {
        const cdp=phone?await page.context().newCDPSession(page):null;
        const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
        if (phone) await touch('touchStart',[{x,y,id:1}]);
        else { await page.mouse.move(x,y); await page.mouse.down(); }
        for(let i=1;i<=7;i++){
            const dest={x:x+dx*i/7,y:y+dy*i/7,id:1};
            if(phone) await touch('touchMove',[dest]);
            else await page.mouse.move(dest.x,dest.y);
        }
        if(phone){await touch('touchEnd',[]);await cdp.detach()}
        else await page.mouse.up();
        await settle();
    }
    const before=await hash();
    await drag(origin.x,origin.y,-travel,0);
    assert.equal(await side.inputValue(),'l');
    assert.equal(await label(),'Left upper back');
    assert.notEqual(await hash(),before);
    await page.click('#undo');await settle();
    assert.equal(await label(),'Mid spine');
    assert.equal(await hash(),before);
    await page.click('[data-nudge="0,1"]');await settle();
    assert.notEqual(await hash(),before);
    await page.click('#undo');await settle();
    await canvas.press('Shift+ArrowUp');await settle();
    assert.notEqual(await hash(),before);
    await page.click('#undo');await settle();
    await drag(origin.x-travel,origin.y,travel*.6,0);
    assert.equal(await label(),'Mid spine');
    assert.notEqual(await hash(),before);
    await area.selectOption('buttock');
    await side.selectOption('r');
    assert.equal(await label(),'Right buttock');
    await page.click('#next');await page.click('#qform .primary');
    assert.match(await page.inputValue('#message'),/Placement: Right buttock/);
    await page.click('#enquire .close');
}

async function scenario(browser, url, phone) {
    const page = await browser.newPage({
        viewport: phone ? {width:390,height:844} : {width:1366,height:800},
        reducedMotion: 'reduce', isMobile:phone, hasTouch:phone, acceptDownloads:true
    });
    page.setDefaultTimeout(6500);
    const errors=[], hit=[], remote=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>{
        if(req.url().endsWith('assets/body.js'))hit.push(req.url());
        if(/^https?:/.test(req.url()) && !req.url().startsWith(url))remote.push(req.url());
    });
    const go = selector=>page.locator(selector).click();
    const value = selector=>page.locator(selector).inputValue();
    const text = selector=>page.locator(selector).textContent();
    const fits = async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const shown=sel=>page.waitForSelector(sel,{state:'visible'});
    const awaitImage=async selector=>{
        let [file]=await Promise.all([page.waitForEvent('download'),go(selector)]);
        const path=await file.path();
        assert(fs.statSync(path).size>100);
        return path;
    };
    await page.goto(url);
    await fits();
    await page.locator('#visit').scrollIntoViewIfNeeded();
    await page.locator('#visit .joburg').evaluate(img=>img.decode());
    assert.equal(await page.locator('#visit .footerNav a').count(),5);
    assert.match(await page.getAttribute('#visit .footerActions a','href'),/google\.com\/maps/);
    assert.match(await page.getAttribute('#visit .footerSocial','href'),/instagram\.com\/tattoohubbraam/);
    await go('#visit .footerActions button');
    await shown('#enquire [name=visitDate]');
    await go('#enquire .close');
    await go('#visit .returnTop');
    await page.waitForFunction(()=>window.scrollY<5);
    assert.equal(hit.length,0);
    await go('#morePhotos');
    assert.equal(await page.locator('.tile').count(),10);
    await go('[data-tile="6"]');
    await go('#galleryQuote');
    assert.match(await value('[name=idea]'), /sketch to skin/);
    await go('#enquire .close');
    await go('.earMap [data-spot=Helix]');
    await go('#planPierce');
    assert.equal(await value('[name=area]'),'Helix');
    await page.selectOption('[name=jewel]','Ring');
    await go('#booking summary');
    const visitDate=await page.evaluate(()=>new Date(Date.now()+30*86400000).toISOString().slice(0,10));
    await page.fill('[name=visitDate]','2001-02-01');
    await go('#qform .primary');
    assert(await page.isVisible('#compose'));
    await page.fill('[name=visitDate]',visitDate);
    await page.selectOption('[name=period]','Afternoon');
    await go('#qform .primary');
    let draft=await value('#message');
    assert(draft.includes('Ring')&&draft.includes('Helix')&&draft.includes('Afternoon')&&!draft.includes('Ink:'));
    await page.fill('#message',draft+'\n<custom text>');
    await go('#sendDemo');
    await shown('#desk');
    assert.match(await text('#ticket'),/<custom text>/);
    await page.selectOption('#ticket select','Quoted');
    await go('#desk .close');
    await go('#enquire .close');
    await go('#samples a:nth-child(5)');
    await shown('#flash');
    assert(!await page.isVisible('#visit'));
    if(url.startsWith('http'))assert.equal(hit.length,1);
    assert.match(await text('#flash .on'),/Cat/);
    await page.fill('#word','Braam');
    await page.selectOption('#fontStyle','serif');
    await go('#addText');
    await go('#next');
    await go('[data-surface=outer]');
    assert.equal(await text('#where'),'Left outer forearm');
    await page.selectOption('#side','r');
    assert.equal(await text('#where'),'Right outer forearm');
    await go('[data-step="0"]');
    await go('[data-body=Fuller]');
    await go('[data-form="1"]');
    await go('[data-step="2"]');
    assert.equal(await text('#where'),'Right outer forearm');
    await go('#unsure');await go('#next');await go('#qform .primary');
    draft=await value('#message');
    assert(draft.includes('Braam')&&draft.includes('classic lettering')&&draft.includes('recommend a size')&&draft.includes('Right outer forearm'));
    assert(!/Fuller|Feminine|tone|height:|frame:/.test(draft));
    assert.equal(fs.readFileSync(await awaitImage('#saveText'),'utf8').replace(/\r/g,''),draft);
    assert.equal(fs.readFileSync(await awaitImage('#download')).toString('ascii',1,4),'PNG');
    await go('#sendDemo');await shown('#ticket img');
    assert.equal(await page.locator('#deskList button').count(),2);
    await go('#deskList button:nth-child(2)');
    assert.equal(await value('#ticket select'),'Quoted');
    await go('#ticket button');assert.equal(await page.locator('#deskList button').count(),1);
    await go('#desk .close');await go('#enquire .close');
    await go('[data-step="1"]');
    await page.setInputFiles('#upload',join(__dirname,'../assets/work/lotus.png'));
    await shown('#remove');await go('#remove');
    await go('#next');
    await page.selectOption('#area','wrist');
    assert.equal(await text('#where'),'Right wrist');
    const centre = page.locator('#side option[value="c"]');
    assert(await centre.isDisabled());
    await page.selectOption('#area','back');
    assert(await centre.isEnabled());
    await page.selectOption('#side',{label:'Centre'});
    assert.equal(await text('#where'),'Centre upper back');
    await page.selectOption('#area','lower back');
    assert.equal(await text('#where'),'Centre lower back');
    await go('#undo');
    assert.equal(await value('#side'),'c');
    assert.equal(await value('#area'),'back');
    await go('[data-step="0"]');
    await go('[data-form="0"]');
    await go('[data-step="2"]');
    await page.selectOption('#side','l');
    assert.equal(await text('#where'),'Left upper back');
    await page.selectOption('#side','c');
    await go('[data-step="0"]');
    await go('[data-form="1"]');
    await go('[data-step="2"]');
    assert.equal(await text('#where'),'Centre upper back');
    await go('#next');
    assert.match(await text('#summary'),/Centre upper back/);
    await go('#qform .primary');
    assert.match(await value('#message'),/Placement: Centre upper back/);
    await go('#enquire .close');
    await page.selectOption('#area','forearm');
    assert(await centre.isDisabled());
    assert.equal(await value('#side'),'l');
    await placementCheck(page,phone);
    await hipCheck(page);
    await go('#exit');await go('#openDesk');await shown('#desk');await fits();
    await page.reload();await go('#openDesk');assert.match(await text('#deskList'),/No requests/);
    assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);
    console.log('Passed '+(phone?'phone':'desktop')+' on '+url.split(':')[0]+' — gallery, piercings, date validation, lettering, 3D placement, exports, desk, privacy');
    await page.close();
}
async function main(){
    const server = create().listen(0,'127.0.0.1');
    await once(server,'listening');
    let browser;
    try {
        browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
        const local='http://127.0.0.1:'+server.address().port+'/';
        const offline=pathToFileURL(join(__dirname,'../dist/Tattoo-Hub.html')).href;
        for (const url of [local,offline])for(const phone of [false,true])await scenario(browser,url,phone);
        const p=await browser.newPage();
        p.setDefaultTimeout(5000);
        await p.route('**/assets/body.js',r=>r.abort());
        await p.goto(local+'#designer');
        await p.click('#loading .primary');
        await p.fill('[name=area]','Left wrist');
        await p.click('#qform .primary');
        assert.match(await p.inputValue('#message'),/Left wrist/);
        console.log('Passed text-only quote when the model cannot load');
    } finally {
        if(browser) await browser.close();
        server.close();server.closeAllConnections();
    }
}
main().catch(e=>{console.error(e);process.exitCode=1});
