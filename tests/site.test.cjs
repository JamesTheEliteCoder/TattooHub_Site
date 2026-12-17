const {test} = require('node:test');
const assert = require('node:assert/strict');
const create = require('../tools/preview.cjs');
const build = require('../tools/export.cjs');
test('the offline edition embeds local assets and works without a server',()=>{
    const html=build();
    assert(!/<script src=|<link rel="stylesheet"|(?:src|href)="assets\//.test(html));
    assert.match(html,/window\.TATTOO_MESH\s*=\s*['"][A-Za-z0-9+/]{1000}/);
    assert.match(html,/data:font\/ttf;base64,/);
    assert.equal(html.match(/data:image\/png;base64,/g).length,10);
    assert.match(html,/data:image\/jpeg;base64,/);
});
test('local preview serves the site, not project files or form posts',async t=>{
    const srv=create();
    await new Promise(resolve=>srv.listen(0,"127.0.0.1",resolve));
    t.after(()=>{srv.close();srv.closeAllConnections()});
    const home='http://127.0.0.1:'+srv.address().port+'/';
    const index=await fetch(home);
    assert.equal(index.status,200);
    const doc=await index.text();
    const files=[...doc.matchAll(/(?:src|href)="((?:js|css|assets)\/[^"]+)"/g)].map(m=>m[1]);
    assert(files.length>=9);
    for(const url of [...files,'assets/body.js','assets/hero.jpg','assets/anton.ttf']){
        assert.equal((await fetch(home+url,{method:'HEAD'})).status,200,url);
    }
    for(const url of ['package.json','tools/preview.cjs','assets/random.js','.vscode/launch.json']){
        assert.equal((await fetch(home+url)).status,404,url);
    }
    assert.equal((await fetch(home,{method:'POST'})).status,405);
});
