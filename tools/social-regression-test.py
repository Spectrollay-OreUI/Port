"""Verify fresh original UI social pages and the local server address book."""
import os,runpy,shutil,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
def clean(page,stats):
    assert not stats['errors'] and not stats['consoleErrors'] and not stats['missing'],stats
    assert not page.evaluate('oreui.log.some(e=>e.event==="core:exception")')
    assert not page.evaluate('[...oreui.missing]'),page.evaluate('[...oreui.missing]')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for route,expected in [('/friends-drawer/friends','示例好友'),('/profile/overview','推荐的下一批成就'),('/profile/stats','游玩时间'),('/profile/friends-list','示例好友'),('/profile/followers-list','粉丝'),('/pre-start','开始游戏'),('/add-friend','按玩家代号查找玩家'),('/gifting-friends','示例好友'),('/play/servers/saved','示例服务器'),('/play/servers/1/external/edit','保存更改')]:
        page,s=open_page(b,'index.html',route,storage={});page.wait_for_timeout(400)
        text=page.locator('#root').inner_text();assert expected in text,(route,text)
        assert '档案无法加载' not in text and '您处于离线状态' not in text and '出错了' not in text,(route,text)
        if route=='/pre-start':assert page.evaluate('oreui.getRoute().pathname')=='/main-menu'
        clean(page,s);print('PASS',route,flush=True);page.close()
    page,s=open_page(b,'index.html','/add-friend',storage={});page.locator('input:visible').first.fill('示例好友');page.wait_for_timeout(1200)
    assert '示例好友' in page.locator('#root').inner_text(),page.locator('#root').inner_text();clean(page,s);print('PASS local gamertag search',flush=True);page.close()
    page,s=open_page(b,'index.html','/play/servers/add',storage={})
    inputs=page.locator('input:visible');assert inputs.count()>=3,inputs.count()
    inputs.nth(0).fill('Local Test');inputs.nth(1).fill('local.example.invalid');inputs.nth(2).fill('19133');page.wait_for_timeout(200)
    page.get_by_text('添加服务器',exact=True).filter(visible=True).last.click();page.wait_for_timeout(1100)
    result=page.evaluate('oreui.localServers.list()');assert any(s['name']=='Local Test' and s['address']=='local.example.invalid' and s['port']==19133 for s in result),result
    # Actual original saved-server view and edit operation on the newly stored entry.
    page.evaluate('oreui.go("/play/servers/saved",true)');page.wait_for_timeout(900)
    assert 'Local Test' in page.locator('#root').inner_text(),page.locator('#root').inner_text()
    print('PASS original add server and saved list',result,flush=True);page.close();b.close()
