"""Load actual generated HTML and serve every local subresource via Chromium request interception.
Useful in sandboxes where navigation to localhost is unavailable. Not an HTTP server test.
"""
import json, mimetypes, re
from pathlib import Path
from urllib.parse import urlparse, unquote, urlencode
ROOT=Path(__file__).resolve().parents[1]/'public'
ORIGIN='http://oreui-preview.local/'

def open_page(browser, entry, route, locale='zh_CN', viewport=None, animations=None, storage=None):
    page=browser.new_page(viewport=viewport or {'width':1439,'height':778})
    errors=[]; console_errors=[]; missing=[]; served=set(); external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' and not m.text.startswith('Failed to load resource') else None)
    def serve(r):
        u=urlparse(r.request.url)
        if u.netloc!='oreui-preview.local':
            external.append(r.request.url);r.abort();return
        path=(ROOT/unquote(u.path).lstrip('/')).resolve()
        if not path.is_relative_to(ROOT.resolve()) or not path.is_file():
            missing.append(u.path);r.fulfill(status=404,body='missing');return
        served.add(u.path)
        mime=mimetypes.guess_type(path)[0] or 'application/octet-stream'
        if path.suffix=='.js':mime='text/javascript'
        r.fulfill(path=path,content_type=mime,headers={'Access-Control-Allow-Origin':'*'})
    page.route('**/*',serve)
    html=(ROOT/'hbui'/entry).read_text(encoding='utf-8')
    params=urlencode({'route':route,'lang':locale,**({'animations':'1' if animations else '0'} if animations is not None else {})})
    config=json.dumps({'path':'/hbui/'+entry,'search':'?'+params})
    storage_script=''
    if storage is not None:
        storage_script='const previewStorage=new Map(Object.entries('+json.dumps(storage).replace('<','\\u003c')+'));Object.defineProperty(window,"localStorage",{value:{getItem:k=>previewStorage.get(k)??null,setItem:(k,v)=>previewStorage.set(k,String(v)),removeItem:k=>previewStorage.delete(k)}});'
    html=html.replace('<head>','<head><base href="'+ORIGIN+'"><script>'+storage_script+'window.__oreuiTestConfig='+config+';</script>',1)
    html=html.replace('<script src="/runtime.js"></script>','<script src="/runtime.js"></script><script src="/lang/'+locale+'.js"></script>',1)
    try:
        page.set_content(html,wait_until='load',timeout=15000)
    except BaseException:
        page.close()
        raise
    page.evaluate('oreui.emit("Ready")');page.wait_for_timeout(800 if animations is not False else 350)
    page.evaluate('Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))])');return page,{'errors':errors,'consoleErrors':console_errors,'missing':missing,'served':served,'external':external}
