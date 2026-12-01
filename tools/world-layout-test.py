"""Verify the original world list/grid button and persisted layout preference."""
import json, os, runpy, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(ROOT/'tools/browser-harness.py'))['open_page']
worlds=[{'id':f'preview-{i}','settings':{'general':{'worldName':f'Layout test world {i}','gameMode':0,'difficulty':2,'isHardcore':False}},'saved':1700000000} for i in range(1,5)]
storage={'oreui-preview-worlds-v1':json.dumps(worlds)}
def clean(page,stats):
    assert not stats['errors'] and not stats['consoleErrors'] and not stats['missing'],stats
    assert not page.evaluate('oreui.log.some(e=>e.event==="core:exception")')
def boxes(page):
    return [page.get_by_text(f'Layout test world {i}',exact=True).filter(visible=True).first.bounding_box() for i in range(1,5)]
def layout(page):
    b=boxes(page)
    assert all(b),b
    return b
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    q,stats=open_page(browser,'index.html','/play/all',storage=storage)
    button=q.get_by_test_id('all-worlds-layout-button').filter(visible=True)
    button.wait_for(timeout=5000)
    grid=layout(q);assert abs(grid[0]['y']-grid[1]['y'])<5,grid
    button.click(timeout=5000);q.wait_for_timeout(700)
    assert q.evaluate('oreui.getFacet("vanilla.screenSpecificOptions").playScreenWorldLayoutMode')==1
    rows=layout(q);assert abs(rows[0]['x']-rows[1]['x'])<5 and rows[1]['y']>rows[0]['y'],rows
    saved=q.evaluate('localStorage.getItem("oreui-options")');assert dict(json.loads(saved))['browser.play.worldLayoutMode']==1
    button.click(timeout=5000);q.wait_for_timeout(700)
    assert q.evaluate('oreui.getFacet("vanilla.screenSpecificOptions").playScreenWorldLayoutMode')==2
    grid=layout(q);assert abs(grid[0]['y']-grid[1]['y'])<5,grid
    clean(q,stats);q.close()
    q,stats=open_page(browser,'index.html','/play/all',storage={**storage,'oreui-options':saved})
    rows=layout(q);assert rows[1]['y']>rows[0]['y'],rows
    assert q.evaluate('oreui.getFacet("vanilla.screenSpecificOptions").playScreenWorldLayoutMode')==1
    clean(q,stats);q.close();browser.close()
    print('PASS original grid/list/grid clicks, card geometry, persisted preference')
