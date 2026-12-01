"""Gameface contract regression and real-resource visual smoke tests."""
import os, runpy, shutil, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
open_page=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    q=b.new_page();q.set_content('<!doctype html><div id="root"></div>');q.evaluate('window.__oreuiTestConfig={path:"/hbui/gameplay-solid.html",search:"?lang=en_US"}')
    q.add_script_tag(content=(root/'public/runtime.js').read_text());assert q.evaluate('oreui.getFacet("core.animation").screenAnimationEnabled')
    q.evaluate('''()=>{window.readyCount=0;engine.whenReady.then(()=>readyCount++);engine.on('Ready',()=>readyCount++);engine.emit;engine.mockCall('double',x=>x*2);engine.mockEvent('ping',x=>window.ping=x);engine.trigger('ping',7)}''');assert q.evaluate('readyCount')==0
    q.evaluate('oreui.emit("Ready")');assert q.evaluate('readyCount')==2;assert q.evaluate('engine.call("double",21)')==42;assert q.evaluate('ping')==7
    q.evaluate('''()=>{window.calls=[];engine.registerBindingAttribute('test',class{init(e,v){calls.push(['init',v])}update(e,v){calls.push(['update',v])}deinit(e){calls.push(['deinit'])}});engine.createJSModel('testModel',{show:true,number:3,list:Array.from({length:600},(_,i)=>({i}))});engine.createOrMergeModel('testModel',{number:99,added:8});document.getElementById('root').innerHTML='<div data-bind-if="{{testModel.show}}"><span data-bind-test="{{testModel.number}}" data-bind-value="Math.pow({{testModel.number}}, 2)"></span></div><div id="list"><div data-bind-for="i, item:{{testModel.list}}" data-bind-value="{{item.i}}"></div></div>';engine.synchronizeModels()}''');q.wait_for_timeout(200)
    assert q.evaluate('testModel.number===3&&testModel.added===8');assert q.locator('#list > div:not([data-bind-for])').count()==600
    assert q.locator('#root span:visible').inner_text()=='9';assert q.evaluate('calls')==[['init',3],['update',3]]
    q.evaluate('testModel.show=false;engine.updateWholeModel(testModel);engine.synchronizeModels()');q.wait_for_timeout(100);assert q.locator('#root span:visible').count()==0;assert ['deinit'] in q.evaluate('calls')
    q.evaluate('testModel.show=true;testModel.number=4;engine.updateWholeModel(testModel);engine.synchronizeModels()');q.wait_for_timeout(100);assert q.locator('#root span:visible').inner_text()=='16';assert ['init',4] in q.evaluate('calls')
    q.evaluate('''()=>{const v=engine.createVirtualList(testModel.list);v.startIndex=500;v.pageSize=20;oreui.setModel('virtual',v);document.getElementById('list').innerHTML='<div data-bind-for="item:{{virtual}}" data-bind-value="{{item.i}}"></div>';engine.synchronizeModels()}''');q.wait_for_timeout(100);assert q.locator('#list > div:not([data-bind-for])').count()==20;assert q.locator('#list > div:not([data-bind-for])').first.inner_text()=='500';q.close();print('PASS engine Ready, mocked calls/events, model merge, lifecycle, 600 entries, virtual window',flush=True)
    q,stats=open_page(b,'index.html','/create-new-world/general');assert not stats['errors'] and not stats['missing'],stats;assert q.evaluate('oreui.getFacet("core.animation").screenAnimationEnabled')
    fonts=q.evaluate('''()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)''');assert any('Minecraft' in x for x in fonts),fonts;print('PASS actual local resources, fonts:',fonts,'requests:',len(stats['served']),flush=True)
    q.get_by_text('创造',exact=True).first.click();q.wait_for_timeout(1000);assert q.evaluate('oreui.getRoute().pathname')=='/play/all';assert q.evaluate('oreui.localWorlds.list().length')==1;assert '我的世界' in q.locator('#root').inner_text();assert not stats['errors'],stats;print('PASS create world via original button -> original world list',flush=True);q.close()
    b.close()
