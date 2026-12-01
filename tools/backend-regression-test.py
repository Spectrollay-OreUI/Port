"""Original UI settings/storage, local inventory and Realm stories preview regression."""
import json, os, runpy, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];op=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
old={'id':'preview','settings':{'general':{'worldName':'Test World','gameMode':0,'difficulty':2}},'saved':1700000000}
storage={'oreui-preview-worlds-v1':json.dumps([old])}
def clean(q,s):
 assert not s['errors'] and not s['consoleErrors'] and not s['missing'],s
 assert not q.evaluate('oreui.log.some(e=>e.event==="core:exception")'),q.evaluate('oreui.log.slice(-10)')
def click(q,selector):
 q.locator(selector).filter(visible=True).first.click(timeout=5000);q.wait_for_timeout(600)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 q,s=op(b,'index.html','/oreui-settings/video',storage=storage)
 assert '渲染距离' in q.locator('#root').inner_text();click(q,'[data-testid="settings-switch-browser.video.hideHud"]');assert q.evaluate('oreui.previewSettings.get("browser.video.hideHud").value');clean(q,s);print('PASS video settings toggle',flush=True);q.close()
 q,s=op(b,'index.html','/oreui-settings/storage',storage=storage);click(q,'[data-testid="settings-panel-button"]');assert q.evaluate('oreui.getRoute().pathname')=='/storage/list/worlds';assert 'Test World' in q.locator('#root').inner_text();click(q,'[data-testid="select-all-button"]');assert q.evaluate('oreui.getFacet("vanilla.menus.storageContentQuery",["worlds"]).numberOfSelectedItems')==1;click(q,'[data-testid="delete-button"]');click(q,'[data-testid="delete-list-items-confirmation-modal-confirm-button"]');assert q.evaluate('oreui.localWorlds.list().length')==0;clean(q,s);print('PASS native storage select and delete',flush=True);q.close()
 q,s=op(b,'gameplay-solid.html','/gameplay/inventory',storage={});
 for index in [0,4]:click(q,f'[data-container="29"][data-index="{index}"]')
 print('slot traces',q.evaluate('oreui.log.filter(e=>e.event.includes("handleSlotMouse")).slice(-8)'),flush=True)
 assert q.evaluate('oreui.previewInventory.slot(29,4).amount')==32;assert q.evaluate('oreui.previewInventory.slot(29,0).amount')==0;clean(q,s);print('PASS original inventory mouse move',flush=True);q.close()
 q,s=op(b,'index.html','/realms-stories/feed/1',storage={});assert '这是本地 Realms 故事示例。' in q.locator('#root').inner_text();q.get_by_text('赞',exact=True).filter(visible=True).first.click(timeout=5000);q.wait_for_timeout(400);assert q.evaluate('oreui.getFacet("vanilla.realmsStories.stories").stories[0].totalLikes')==1;clean(q,s);print('PASS original Realm story like',flush=True);q.close()
 q,s=op(b,'index.html','/realms-story-comments/preview/1',storage={});assert '这是本地 Realms 故事示例。' in q.locator('#root').inner_text();q.locator('input:visible,textarea:visible').first.fill('Local comment');q.wait_for_timeout(250);q.get_by_text('发布',exact=True).filter(visible=True).first.click();q.wait_for_timeout(600);assert q.evaluate('oreui.getFacet("vanilla.realmsStories.comments").comments[0].body')=='Local comment';clean(q,s);print('PASS original comments page and posting',flush=True);q.close()
 q,s=op(b,'index.html','/realms-new-story/1',storage={});q.locator('input:visible,textarea:visible').first.fill('Local story');q.wait_for_timeout(250);q.get_by_text('发布',exact=True).filter(visible=True).first.click();q.wait_for_timeout(600);assert q.evaluate('oreui.getFacet("vanilla.realmsStories.stories").stories[0].body')=='Local story';clean(q,s);print('PASS original story publishing',flush=True);q.close()
 q,s=op(b,'index.html','/edit-world/preview/general',storage=storage);q.get_by_text('复制世界',exact=True).filter(visible=True).first.click();q.wait_for_timeout(800);assert len(q.evaluate('oreui.localWorlds.list()'))==2;clean(q,s);print('PASS original world duplication',flush=True);q.close()
 q,s=op(b,'index.html','/export-world/preview/world',storage=storage)
 with q.expect_download(timeout=5000) as info:q.get_by_text('导出',exact=True).filter(visible=True).last.click()
 d=info.value;assert d.suggested_filename.endswith('.preview-world.json');assert json.loads(Path(d.path()).read_text(encoding='utf-8'))['metadata']['settings']['general']['worldName']=='Test World';clean(q,s);print('PASS preview world metadata export',flush=True);q.close()
 b.close()
