"""Fresh-page audit with actual local images, scripts, styles and fonts. Output is diagnostic, not a pixel-reference comparison."""
import argparse, json, os, runpy, shutil, re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('prefix',nargs='*');parser.add_argument('--lang',default='zh_CN');parser.add_argument('--width',type=int,default=1439);parser.add_argument('--height',type=int,default=778);parser.add_argument('--screenshots',type=Path);parser.add_argument('--output',type=Path,default=root/'visual-audit-results.json');parser.add_argument('--fast',action='store_true',help='Disable animation only in this diagnostic run');parser.add_argument('--shard', default='0/1', help='zero-based shard index/count');args=parser.parse_args(); shard,shards=map(int,args.shard.split('/')); assert 0<=shard<shards
rows=json.loads((root/'public/route-catalog.json').read_text(encoding='utf-8'));rows=[r for r in rows if r['entryAvailable'] and (not args.prefix or any(r['sample'].startswith(p) for p in args.prefix))]
rows=rows[shard::shards]
open_page=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page'];results=[]
if args.screenshots:args.screenshots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for i,r in enumerate(rows):
  page=None
  try:
   page,s=open_page(b,r['file'],r['sample'],args.lang,{'width':args.width,'height':args.height},animations=False if args.fast else None)
   state=page.evaluate('''()=>{const root=document.querySelector('#root');let visible=0,broken=[];const check=r=>{for(const e of r.querySelectorAll('*')){const rect=e.getBoundingClientRect(),style=getComputedStyle(e);if(rect.width>0&&rect.height>0&&style.visibility!=='hidden'&&style.display!=='none')visible++;if(e instanceof HTMLImageElement&&e.complete&&!e.naturalWidth&&e.getAttribute('src')&&rect.width>0&&rect.height>0)broken.push(e.getAttribute('src'));if(e.shadowRoot)check(e.shadowRoot)}};check(root);return {text:root.innerText.trim().slice(0,350),visible,broken,committed:oreui.log.filter(e=>e.event==='core:routing:committed').map(e=>e.args[0]),missingInterfaces:[...oreui.missing],coreExceptions:oreui.log.filter(e=>e.event==='core:exception').length,fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)}}''')
   # Non-textual UI can be valid; blank is an inspection flag rather than a pass/fail result.
   result={**r,**state,'missingAssets':s['missing'],'externalRequests':s['external'],'errors':s['errors'],'consoleErrors':s['consoleErrors'],'servedAssets':len(s['served'])};result['classification']='source-stub' if r.get('sourceStub') else 'runtime-error' if (result['errors'] or result['consoleErrors'] or result['coreExceptions']) else 'missing-data' if result['missingInterfaces'] else 'blank-or-transient' if not result['text'] else 'rendered-unverified';result['needsReview']=bool(result['errors'] or result['consoleErrors'] or result['coreExceptions'] or result['missingAssets'] or result['missingInterfaces'] or result['broken'] or not result['text'] or not result['committed'])
   if args.screenshots:page.screenshot(path=args.screenshots/f'{i:03d}-{r["file"].split(".")[0]}-{re.sub(r"[^\w-]","-",r["sample"])[:90]}.png',animations='allow')
  except Exception as exc:result={**r,'errors':[str(exc)],'needsReview':True}
  finally:
   if page:page.close()
  results.append(result);args.output.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(r['file'],r['sample'],'review' if result['needsReview'] else 'rendered','assets',result.get('servedAssets',0),'errors',len(result['errors']),flush=True)
 b.close()
args.output.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(f'{len(results)} pages; {sum(r["needsReview"] for r in results)} flagged. {args.output}')
