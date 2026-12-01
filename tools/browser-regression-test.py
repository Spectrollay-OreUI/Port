"""Regression for normal (no override) animation, legacy preferences, Shadow DOM scrolling, and editing local worlds."""
import json, os, runpy, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
key='browser.general.animations';schema=key+'.schema'
def storage(entries):return {'oreui-options':json.dumps(entries)}
def assert_clean(page,stats):
    assert not stats['errors'] and not stats['consoleErrors'] and not stats['missing'],stats
    assert not page.evaluate('oreui.log.some(e=>e.event==="core:exception")')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for label,entries in [('fresh',[]),('legacy disabled',[[key,False],['browser.audio.music',42]])]:
        q,stats=open_page(b,'index.html','/main-menu',storage=storage(entries))
        assert q.evaluate('!new URLSearchParams(__oreuiTestConfig.search).has("animations") && oreui.getFacet("core.animation").screenAnimationEnabled')
        if entries: assert q.evaluate('oreui.getFacet("vanilla.menus.settingsNumberQuery",["browser.audio.music"]).value')==42
        q.evaluate('window.transitions=[];document.addEventListener("animationstart",e=>transitions.push(e.animationName),true)')
        q.get_by_text('开始游戏 Preview',exact=True).filter(visible=True).first.click();q.wait_for_timeout(1000)
        assert q.evaluate('oreui.getRoute().pathname')=='/play/all' and q.evaluate('transitions.length')>0
        assert_clean(q,stats);print('PASS original animations without parameter:',label,q.evaluate('transitions'));q.close()
    q,stats=open_page(b,'index.html','/main-menu',storage=storage([[key,False],[schema,2]]))
    assert not q.evaluate('oreui.getFacet("core.animation").screenAnimationEnabled');q.close()
    q,stats=open_page(b,'index.html','/main-menu',animations=True,storage=storage([[key,False],[schema,2]]))
    assert q.evaluate('oreui.getFacet("core.animation").screenAnimationEnabled');q.close()
    print('PASS explicit current setting and diagnostic override')
    for route in ['/gameplay/inventory','/gameplay/block-actors/chest']:
        q,stats=open_page(b,'gameplay-solid.html',route)
        grids=q.evaluate('''()=>{const a=[];function walk(r){for(const e of r.querySelectorAll('*')){if(e.shadowRoot)walk(e.shadowRoot);if(e.matches('.scrollView,.view')&&getComputedStyle(e).overflowY==='scroll'&&e.getBoundingClientRect().width>0)a.push({scrollbar:getComputedStyle(e).scrollbarWidth,offset:e.offsetWidth,client:e.clientWidth})}}walk(document);return a}''')
        assert grids and all(x['scrollbar']=='none' and x['offset']==x['client'] for x in grids),grids
        assert_clean(q,stats);print('PASS no native scrollbar in',route,grids);q.close()
    q,stats=open_page(b,'index.html','/create-new-world/general',storage={})
    q.get_by_text('创造',exact=True).first.click();q.wait_for_timeout(1000)
    assert q.evaluate('oreui.localWorlds.list().length')==1
    q.evaluate('oreui.go("/edit-world/"+oreui.localWorlds.list()[0].id+"/general")');q.wait_for_timeout(1000)
    assert '编辑世界' in q.locator('#root').inner_text()
    q.get_by_text('困难',exact=True).filter(visible=True).first.click();q.wait_for_timeout(200)
    q.locator('input:visible').first.fill('Test World');q.wait_for_timeout(200)
    assert q.evaluate('oreui.getFacet("vanilla.worldEditor").worldData.general.worldName')=='Test World'
    q.locator('[data-testid="navigation-bar-layout-back-button"]').filter(visible=True).last.click();q.wait_for_timeout(300)
    q.get_by_text('保存更改',exact=True).filter(visible=True).last.click();q.wait_for_timeout(1100)
    world=q.evaluate('oreui.localWorlds.list()[0]');assert world['name']=='Test World' and world['difficulty']==3,world
    assert q.evaluate('oreui.getRoute().pathname')=='/play/all';assert 'Test World' in q.locator('#root').inner_text();assert_clean(q,stats)
    print('PASS original world edit, text input, difficulty, save confirmation, world list');q.close();b.close()
