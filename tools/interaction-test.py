"""Regression tests for 26.70.26. Run after import (requires playwright + Chromium)."""
import os,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
with sync_playwright() as p:
    exe=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('chromium-browser')
    browser=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1280,'height':720});errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content('<html><head></head><body><div id="root"></div></body></html>')
    page.evaluate('window.__oreuiTestConfig={path:"/hbui/index.html",search:"?route=/main-menu"}')
    for f in ['runtime.js','lang/zh_CN.js']:page.add_script_tag(content=(root/f).read_text(encoding='utf-8'))
    page.evaluate('oreui.setFacet("core.animation",{screenAnimationEnabled:false})')
    html=(root/'hbui/index.html').read_text(encoding='utf-8')
    for css in re.findall(r'href="(/hbui/[^\"]+\.css)(?:\?[^"]*)?"',html):page.add_style_tag(content=(root/css.lstrip('/')).read_text(encoding='utf-8'))
    page.add_style_tag(content=(root/'runtime.css').read_text())
    for js in re.findall(r'src="(/hbui/[^\"]+\.js)(?:\?[^"]*)?"',html):page.add_script_tag(content=(root/js.lstrip('/')).read_text(encoding='utf-8'))
    page.evaluate('oreui.emit("Ready")');page.wait_for_timeout(800)
    page.get_by_text('开始游戏 Preview',exact=True).filter(visible=True).first.click(timeout=4000)
    page.wait_for_timeout(600)
    assert page.evaluate('oreui.getRoute().pathname')=='/play/all'
    assert '创建新世界' in page.locator('#root').inner_text()
    assert 'Beta 测试版内容正在建设中' not in page.locator('#root').inner_text()
    print('PASS: original main menu click -> Play; Beta modal absent')
    page.get_by_text('创建新世界',exact=True).filter(visible=True).first.click(timeout=4000)
    page.wait_for_timeout(1600)
    assert page.evaluate('oreui.getRoute().pathname')=='/start-from-template/owned-by-me'
    print('PASS: original World Templates route')
    page.get_by_text('创建新世界',exact=True).filter(visible=True).first.click(timeout=4000)
    page.wait_for_timeout(1600)
    assert page.evaluate('oreui.getRoute().pathname').startswith('/create-new-world')
    assert '世界名称' in page.locator('#root').inner_text()
    print('PASS: original Create New World button and content')
    # Verify the world settings layout uses Gameface's box model, not the browser UA default.
    assert page.locator('[data-testid="scroll-view"]').first.evaluate("e=>getComputedStyle(e).boxSizing")=='border-box'
    assert '在 Realms 上创建' in page.locator('#root').inner_text()
    # Change difficulty by clicking the actual original control.
    page.locator('[data-testid="toggle"]').filter(has_text='困难').first.click(timeout=4000)
    page.wait_for_timeout(200)
    assert page.evaluate('oreui.getFacet("vanilla.createNewWorld").worldData.general.difficulty')==3
    print('PASS: Gameface box sizing, Realms button label, difficulty update')
    # Known original thumb class in this bundle. Test actual drag, not synthetic scroll assignment.
    bar=page.locator('[data-testid="mouse-scrollbar"]').filter(visible=True).first
    thumb=bar.locator('.c2111d6c73db18cc62d4');box=thumb.bounding_box()
    assert box and box['height']>0
    state=lambda:bar.evaluate('b=>{const s=b.parentElement.querySelector(\'[data-testid="scroll-view"]\');return {top:s.scrollTop,overflow:s.scrollHeight-s.clientHeight,scrollbar:getComputedStyle(s).scrollbarWidth}}')
    before=state();assert before['overflow']>0 and before['scrollbar']=='none'
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x,y+40,steps=8);page.mouse.up();page.wait_for_timeout(150)
    assert state()['top']>before['top']
    print('PASS: native scrollbar hidden; original thumb drag changes scrollTop',before,state())
    assert page.evaluate('oreui.getFacet("core.input").lastInputMethod')==2
    page.keyboard.press('Tab');assert page.evaluate('oreui.getFacet("core.input").lastInputMethod')==3
    print('PASS: input method switches to keyboard')
    page.evaluate('oreui.go("/oreui-settings/audio")');page.wait_for_timeout(500)
    result=page.evaluate('''()=>{const c=window.__commands__.vanilla_menus_update_settings.updateNumber;c.callable('browser.audio.music',42);return oreui.getFacet('vanilla.menus.settingsNumberQuery',['browser.audio.music']).value}''')
    assert result==42
    print('PASS: local settings update')
    page.evaluate('oreui.go("/achievements/all")');page.wait_for_timeout(700)
    assert '获得木头（预览）' in page.locator('#root').inner_text()
    page.get_by_text('获得木头（预览）',exact=True).filter(visible=True).first.click(timeout=4000)
    page.wait_for_timeout(450)
    assert page.evaluate('oreui.getRoute().pathname')=='/achievement-detail/preview-wood'
    assert '成就详情' in page.locator('#root').inner_text()
    print('PASS: original achievement list -> detail click')
    page.evaluate('oreui.go("/main-menu")');page.wait_for_timeout(650)
    page.locator('[data-testid="static-marketplace-button"]').filter(visible=True).first.click(timeout=4000)
    page.wait_for_timeout(650)
    assert page.evaluate('oreui.getRoute().pathname')=='/oreui-marketplace/search/see-more/browser-preview'
    assert '市场本地预览' in page.locator('#root').inner_text()
    print('PASS: original Marketplace button -> original local preview subpage')
    assert not errors,errors
    browser.close()
