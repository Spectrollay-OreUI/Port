"""Targeted regression on the original UI. Isolated DOM, not HTTP/pixel fidelity."""
import os,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('chromium-browser'),args=['--no-sandbox','--disable-dev-shm-usage'])
    def open_page(file,route):
        page=browser.new_page(viewport={'width':1439,'height':778}); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content('<!doctype html><html><head></head><body><div id="root"></div></body></html>')
        page.evaluate('(c)=>window.__oreuiTestConfig=c',{'path':'/hbui/'+file,'search':'?route='+route})
        for f in ['resource-config.js','runtime.js','lang/zh_CN.js']:page.add_script_tag(content=(root/f).read_text(encoding='utf-8'))
        html=(root/'hbui'/file).read_text(encoding='utf-8')
        for f in re.findall(r'href="(/hbui/[^"?]+\.css)(?:\?[^" ]*)?"',html):page.add_style_tag(content=(root/f.lstrip('/')).read_text(encoding='utf-8'))
        page.add_style_tag(content=(root/'runtime.css').read_text(encoding='utf-8'))
        for f in re.findall(r'src="(/hbui/[^"?]+\.js)(?:\?[^" ]*)?"',html):page.add_script_tag(content=(root/f.lstrip('/')).read_text(encoding='utf-8'))
        page.evaluate('oreui.emit("Ready")');page.wait_for_timeout(900)
        return page,errors
    def text(page):return page.locator('#root').inner_text()
    page,errors=open_page('index.html','/main-menu')
    page.evaluate('window.anims=[];document.addEventListener("animationstart",e=>anims.push(e.animationName),true)')
    page.get_by_text('开始游戏 Preview',exact=True).filter(visible=True).first.click(timeout=4000);page.wait_for_timeout(900)
    assert page.evaluate('oreui.getRoute().pathname')=='/play/all'
    assert page.evaluate('anims.length')>0 and '创建新世界' in text(page)
    assert not errors,errors;print('PASS original CSS animations on actual click',page.evaluate('anims'));page.close()
    for route,expected in [('/achievements/all','获得木头（预览）'),('/msa-profile','本地预览玩家'),('/gifting-friends','示例好友'),('/new-player-path/summary/0/2','准备游玩'),('/realms-pdp','您的专属服务器')]:
        page,errors=open_page('index.html',route);assert expected in text(page),(route,text(page));assert not errors,errors
        if route.startswith('/new-player-path'):assert '一般' in text(page) and 'hbui.NewPlayerPathRoute' not in text(page) and page.locator('[data-testid^="character-doll-"]').filter(visible=True).count()==1
        if route=='/realms-pdp':
            size=page.evaluate('''()=>{const e=[...document.querySelectorAll('#root *')].find(e=>e.children.length===0&&e.textContent.includes('您的专属服务器'));return e.parentElement.getBoundingClientRect().height}''')
            assert size>=200,size;print('Realms banner content height:',size)
        print('PASS',route);page.close()
    for route,expected in [('/gameplay/inventory',[9,27]),('/gameplay/block-actors/chest',[9,27,27])]:
        page,errors=open_page('gameplay-solid.html',route)
        sizes=page.evaluate('''()=>{const a=[];function scan(root){for(const e of root.querySelectorAll('*')){if(e.tagName==='MC-CONTAINER-SLOTS'&&e.shadowRoot){const slots=[...e.shadowRoot.querySelectorAll('.containerItem:not([data-bind-for])')].filter(x=>x.getBoundingClientRect().width>0&&x.getBoundingClientRect().height>0);if(slots.length)a.push(slots.length)}if(e.shadowRoot)scan(e.shadowRoot)}}scan(document);return a.sort((a,b)=>a-b)}''')
        assert sizes==expected,(route,sizes);assert not errors,errors;print('PASS',route,'visible slots',sizes);page.close()
    browser.close()
