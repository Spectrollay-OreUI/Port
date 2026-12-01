"""Exercise original create/edit sidebars, old-world migration, pack states and seeds."""
import json, os, runpy, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(ROOT/'tools/browser-harness.py'))['open_page']
OLD={'id':'preview','settings':{'general':{'worldName':'Legacy World','gameMode':0,'difficulty':2,'isHardcore':False},'advanced':{'worldSeed':'123','useFlatWorld':False},'cheats':{'cheatsEnabled':False},'multiplayer':{'multiplayerGame':False,'playerPermissions':1,'playerAccess':0},'betaFeatures':[],'isUsingTemplate':False},'saved':1700000000}
STORAGE={'oreui-preview-worlds-v1':json.dumps([OLD])}
def clean(page,stats):
    assert not stats['errors'] and not stats['consoleErrors'] and not stats['missing'],stats
    assert not page.evaluate('oreui.log.some(e=>e.event==="core:exception")'),page.evaluate('oreui.log.slice(-10)')
    assert not page.evaluate('[...oreui.missing]'),page.evaluate('[...oreui.missing]')
    assert '正在返回上一个界面' not in page.locator('#root').inner_text()
def click(page,label):
    page.get_by_text(label,exact=True).filter(visible=True).first.click(timeout=5000)
    page.wait_for_timeout(650)
def body(page):return page.locator('#root').inner_text()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for route in ['/create-new-world/general','/edit-world/preview/general']:
        q,s=open_page(b,'index.html',route,storage=STORAGE);q.wait_for_timeout(350)
        for label,expected,path in [('高级','重生半径','advanced'),('多人游戏','玩家航点','multiplayer'),('无敌模式','随机刻速度','cheats'),('资源包','示例资源包（预览）','resource-packs/available'),('行为包','示例行为包（预览）','behavior-packs/available'),('实验性游戏内容','Beta API','experimental'),('通用','世界名称','general')]:
            click(q,label);assert q.evaluate('oreui.getRoute().pathname').endswith('/'+path),(route,label,q.evaluate('oreui.getRoute()'))
            assert expected in body(q),(route,label,body(q));clean(q,s);print('PASS',route,label,flush=True)
        if route.startswith('/edit-world'):
            data=q.evaluate('oreui.getFacet("vanilla.worldEditor").worldData');assert data['general']['worldName']=='Legacy World' and data['advanced']['worldSeed']=='123' and data['advanced']['respawnRadius']==10 and data['cheats']['tickSpeed']==1,data
            print('PASS legacy world migration',flush=True)
        q.close()
    # Direct resource routes also select a valid tab without needing prior navigation.
    q,s=open_page(b,'index.html','/create-new-world/resource-packs',storage={});assert q.evaluate('oreui.getRoute().pathname').endswith('/available')
    # Click original accordion if the button is not currently visible.
    q.get_by_text('已拥有',exact=False).filter(visible=True).first.click(timeout=5000);q.wait_for_timeout(700)
    click(q,'激活');assert q.evaluate('oreui.getFacet("vanilla.createNewWorld").worldData.previewPackIds.includes("browser-preview-resource")')
    click(q,'活跃');assert '示例资源包（预览）' in body(q),body(q)
    if not q.get_by_text('移除',exact=True).filter(visible=True).count():click(q,'示例资源包（预览）')
    click(q,'移除');assert not q.evaluate('oreui.getFacet("vanilla.createNewWorld").worldData.previewPackIds.length');clean(q,s);print('PASS original pack activation and removal',flush=True);q.close()
    q,s=open_page(b,'index.html','/create-new-world/general',storage={});click(q,'高级');click(q,'范本');q.wait_for_timeout(2000)
    assert '示例种子 1' in body(q),body(q);click(q,'示例种子 1');assert q.evaluate('oreui.getFacet("vanilla.createNewWorld").worldData.advanced.worldSeed')=='123456789';clean(q,s);print('PASS original seed selection',flush=True);q.close();b.close()
