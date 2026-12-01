"""Run original bundles in an isolated Chromium DOM. No HTTP navigation required.
Requires Python playwright and Chromium. Test route commitment and DOM, not pixel fidelity.
"""
from playwright.sync_api import sync_playwright
import pathlib,json,re,sys,os,shutil
root=pathlib.Path(__file__).resolve().parents[1]/'public'
rows=json.loads((root/'route-catalog.json').read_text(encoding='utf-8'))
reuse='--reuse' in sys.argv[1:];requested=[arg for arg in sys.argv[1:] if arg!='--reuse']; rows=[x for x in rows if x['entryAvailable'] and (not requested or any(x['sample'].startswith(r) for r in requested))]
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('chromium-browser'),args=['--no-sandbox','--disable-dev-shm-usage'],headless=True)
 def open_page(file,route):
  page=browser.new_page(viewport={'width':1280,'height':720}); errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' and not m.text.startswith('Failed to load resource') else None)
  h=(root/'hbui'/file).read_text(encoding='utf-8');page.set_content('<html><head></head><body><div id="root"></div></body></html>');page.evaluate('(c)=>window.__oreuiTestConfig=c',{'path':'/hbui/'+file,'search':'?route='+route});page.add_script_tag(content=(root/'resource-config.js').read_text(encoding='utf-8'));page.add_script_tag(content=(root/'runtime.js').read_text(encoding='utf-8'));page.add_script_tag(content=(root/'lang/zh_CN.js').read_text(encoding='utf-8'));page.evaluate('oreui.setFacet("core.animation",{screenAnimationEnabled:false})')
  for css in re.findall(r'href="(/hbui/[^\"]+\.css)(?:\?[^"]*)?"',h):page.add_style_tag(content=(root/css.lstrip('/')).read_text(encoding='utf-8'))
  page.add_style_tag(content=(root/'runtime.css').read_text(encoding='utf-8'))
  for js in re.findall(r'src="(/hbui/[^\"]+\.js)(?:\?[^"]*)?"',h):page.add_script_tag(content=(root/js.lstrip('/')).read_text(encoding='utf-8'))
  page.evaluate('oreui.emit("Ready")');return page,errors
 for file in dict.fromkeys(x['file'] for x in rows):
  current=[r for r in rows if r['file']==file];page,errors=open_page(file,current[0]['sample']); restart=False
  for i,row in enumerate(current):
   if restart or (i and not reuse):
    page.close();page,errors=open_page(file,row['sample'])
   elif i: 
    errors.clear();page.evaluate('(r)=>{oreui.log.length=0;oreui.missing.clear();oreui.go(r,true)}',row['sample'])
   page.wait_for_timeout(550 if restart or not i or not reuse else 150)
   state=page.evaluate('''()=>({text:document.querySelector('#root').innerText.trim().slice(0,300),nodes:document.querySelectorAll('#root *').length,committed:oreui.log.filter(x=>x.event==='core:routing:committed').map(x=>x.args[0]),notFound:oreui.log.some(x=>x.event==='core:routing:not-found'),missing:[...oreui.missing]})''')
   result={**row,**state,'errors':errors[:5]};results.append(result);restart=bool(errors) or (file!='gameplay-solid.html' and not state['committed']);print(file,row['sample'],'nodes',state['nodes'],'text',len(state['text']),'commit',state['committed'],'err',len(errors),flush=True)
  page.close()
 browser.close()
(root.parent/'route-smoke-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
