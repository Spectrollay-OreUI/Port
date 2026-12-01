"""Original new-player path: direct routes, actual clicks, videos and saved metadata."""
import os, shutil, runpy, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
def route(q,expected):
    q.wait_for_function('(path)=>oreui.getRoute().pathname===path',arg=expected,timeout=5000)
    q.wait_for_timeout(650)
def click_text(q,text):
    q.get_by_text(text,exact=True).filter(visible=True).first.click(timeout=5000)
def click_id(q,id):
    q.locator(f'[data-testid="{id}"]').filter(visible=True).first.click(timeout=5000)
def clean(q,s):
    assert not s['errors'] and not s['consoleErrors'] and not s['missing'],{k:v for k,v in s.items() if k!='served'}
    assert not q.evaluate('oreui.log.some(e=>e.event==="core:exception")')
    assert not q.evaluate('[...oreui.missing]'),q.evaluate('[...oreui.missing]')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    q,s=open_page(b,'index.html','/new-player-path',storage={})
    route(q,'/new-player-path/mode')
    q.evaluate('window.transitions=[];document.addEventListener("animationstart",e=>transitions.push(e.animationName),true)')
    click_text(q,'生存');route(q,'/new-player-path/survival/difficulty')
    click_text(q,'困难');route(q,'/new-player-path/character-selector/0/3')
    assert q.locator('[data-testid^="character-thumbnail-"]').filter(visible=True).count()==9
    q.locator('[data-testid^="character-thumbnail-"]').filter(visible=True).first.click();q.wait_for_timeout(200)
    chosen=q.evaluate('oreui.getFacet("vanilla.newPlayerChoices").selectedCharacterId')
    assert chosen.startswith('b789')
    click_id(q,'character-selector-next');route(q,'/new-player-path/summary/0/3')
    assert '困难' in q.locator('#root').inner_text()
    assert q.locator('[data-testid="character-doll-'+chosen+'"]').filter(visible=True).count()==1
    click_id(q,'navigation-bar-layout-back-button');route(q,'/new-player-path/character-selector/0/3')
    assert q.evaluate('oreui.getFacet("vanilla.newPlayerChoices").selectedCharacterId')==chosen
    click_id(q,'character-selector-next');route(q,'/new-player-path/summary/0/3')
    click_id(q,'play-minecraft');route(q,'/play/all')
    assert q.evaluate('oreui.localWorlds.list().length')==1
    assert q.evaluate('oreui.localWorlds.list()[0].difficulty')==3
    assert q.evaluate('oreui.optionStore.get("browser.onboarding.appliedCharacter")')==chosen
    assert q.evaluate('transitions.length')>0
    clean(q,s);print('PASS survival, character selection/back, summary, world save, default animations',flush=True)
    q.evaluate('oreui.go("/new-player-path/mode")');route(q,'/new-player-path/mode');click_text(q,'创造');route(q,'/new-player-path/character-selector/1/2');click_id(q,'character-selector-next');route(q,'/new-player-path/summary/1/2');click_id(q,'play-minecraft');route(q,'/play/all');assert q.evaluate('oreui.localWorlds.list().length===2 && oreui.localWorlds.list()[0].gameMode===1');clean(q,s);q.close();print('PASS creative, repeat creation',flush=True)
    q,s=open_page(b,'index.html','/new-player-path/mode',storage={});click_text(q,'教程');route(q,'/new-player-path/tutorial');click_text(q,'游玩生存模式');route(q,'/new-player-path/survival/difficulty');clean(q,s);q.close();print('PASS tutorial continuation',flush=True)
    for button in ['以后再说','立即登录']:
        q,s=open_page(b,'index.html','/new-player-path/sign-in/0/1',storage={});click_text(q,button);route(q,'/new-player-path/character-selector/0/1');clean(q,s);q.close();print('PASS local sign-in branch',button,flush=True)
    q,s=open_page(b,'index.html','/new-player-path/0/2/touch-control-selection',storage={});q.wait_for_function('Array.from(document.querySelectorAll("video")).some(v=>v.clientWidth&&v.readyState>=2&&!v.paused&&v.currentTime>0)',timeout=5000)
    click_text(q,'通过摇杆与瞄准十字线');q.wait_for_timeout(500)
    q.wait_for_function('Array.from(document.querySelectorAll("video")).some(v=>v.src.includes("video_crosshair")&&v.clientWidth&&v.readyState>=2&&!v.paused&&v.currentTime>0)',timeout=5000)
    click_id(q,'select-touch-control-button');route(q,'/new-player-path/summary/0/2');assert q.evaluate('oreui.optionStore.get("browser.onboarding.touchControlScheme")')==1;clean(q,s);q.close();print('PASS original touch video selection and persistence',flush=True)
    b.close()
