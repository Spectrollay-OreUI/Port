"""Targeted browser regression for locally simulated release flows."""
import os, shutil, runpy
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    q,s=open_page(b,'index.html','/oreui-settings/gamma',storage={})
    assert q.evaluate('oreui.getFacet("core.option.float",["GAMMA_STRENGTH"]).value')==0.5
    q.evaluate('oreui.previewSettings.change("browser.video.brightness",73)')
    assert q.evaluate('oreui.getFacet("core.option.float",["GAMMA_STRENGTH"]).value')==0.73
    q.evaluate('window.__commands__.coreOptionsCommandGroup.setFloatOption.callable("GAMMA_STRENGTH",0.31)')
    assert q.evaluate('oreui.previewSettings.get("browser.video.brightness").value')==31
    assert not s['errors'] and not s['consoleErrors'] and not q.evaluate('oreui.log.some(e=>e.event==="core:exception")'),s
    print('PASS bidirectional gamma and settings model',flush=True);q.close()
    q,s=open_page(b,'index.html','/gifting-friends',storage={})
    q.get_by_text('示例好友',exact=True).filter(visible=True).first.click(timeout=5000);q.wait_for_timeout(800)
    assert q.evaluate('oreui.getRoute().pathname')=='/gifting-purchase-confirm'
    assert '示例商品' in q.locator('#root').inner_text()
    assert not q.evaluate('oreui.log.some(e=>e.event==="core:exception")')
    print('PASS original gift recipient selection and confirmation (local only)',flush=True);q.close()
    q,s=open_page(b,'index.html','/realms-story-comments/preview/1',storage={})
    q.evaluate('''()=>{const a=oreui.getFacet('vanilla.realmsStories.actions'),p=oreui.getFacet('vanilla.realmsStories.persistentData');a.fetchStoryComments('preview');p.commentInProgressBody='test comment';a.postComment();a.fetchStoryComments('other')}''')
    assert q.evaluate('oreui.getFacet("vanilla.realmsStories.comments").comments.length')==0
    q.evaluate('oreui.getFacet("vanilla.realmsStories.actions").fetchStoryComments("preview")')
    assert q.evaluate('oreui.getFacet("vanilla.realmsStories.comments").comments.length')==1
    print('PASS story-specific comment filtering',flush=True);q.close()
    q,s=open_page(b,'gameplay.html','/gameplay/trade',storage={})
    assert '示例交易' in q.locator('#root').inner_text()
    q.locator('div.a3b49c773d5f4f7f1f29').filter(visible=True).first.click(timeout=5000);q.wait_for_timeout(350)
    assert q.evaluate('oreui.previewTrade.get(47,0).amount')==4
    q.evaluate('window.__commands__.vanillaGameplayContainerAPICommands.handleSlotMouseRelease.callable(0,49,0)')
    assert q.evaluate('oreui.previewTrade.get(59,0).id')=='iron_ingot'
    assert q.evaluate('oreui.previewTrade.get(47,0).amount')==0
    print('PASS original trade offer selection and local result accounting',flush=True);q.close();b.close()
