"""Test optional local bundle import and discovery with synthetic assets only."""
import json, os, shutil, socket, subprocess, sys, tempfile, time, urllib.request, urllib.error, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
HTML=b'<!doctype html><html><head><title>Fixture</title></head><body><div id="root"></div></body></html>'
CSS=b'.fixture {background-image:url(ui://hbui-example/image.png)}'

def run(root,*args):
    subprocess.run([sys.executable,str(root/'tools/import.py'),*map(str,args)],cwd=root,check=True,capture_output=True)

def make_bundle(root,name):
    dest=root/name;dest.mkdir(parents=True);(dest/'index.html').write_bytes(HTML);(dest/'fixture.css').write_bytes(CSS)
    (dest/'routes.json').write_text('{"routes":[]}',encoding='utf-8')
    return dest

def request(base,path,expected=200,headers=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(base+path,headers=headers or {}),timeout=2) as r:
            assert r.status==expected,(path,r.status,expected);return r.read()
    except urllib.error.HTTPError as e:
        assert e.code==expected,(path,e.code,expected);return b''

def serve(root,check):
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    env={**os.environ,'PORT':str(port)};base=f'http://127.0.0.1:{port}'
    proc=subprocess.Popen(['node','server.mjs'],cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(200):
            try:request(base,'/local-catalog.json');break
            except (OSError,TimeoutError):
                if proc.poll() is not None:raise AssertionError('Server exited early')
                time.sleep(.05)
        else:raise AssertionError('Server did not start')
        check(base)
    finally:
        proc.terminate();proc.wait(timeout=10)

with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)/'project';root.mkdir()
    for name in ('tools','runtime'):shutil.copytree(ROOT/name,root/name,ignore=shutil.ignore_patterns('__pycache__'))
    (root/'public').mkdir()
    for f in ('index.html','launcher.js','launcher.css'):shutil.copyfile(ROOT/'public'/f,root/'public'/f)
    shutil.copyfile(ROOT/'server.mjs',root/'server.mjs')
    source=Path(tmp)/'source';make_bundle(source,'hbui');make_bundle(source,'hbui-example')
    package=Path(tmp)/'fixture.zip'
    with zipfile.ZipFile(package,'w') as z:
        for f in source.rglob('*'):
            if f.is_file():z.write(f,'wrapped/'+f.relative_to(source).as_posix())
    run(root,package)
    assert (root/'original/hbui-example/index.html').read_bytes()==HTML
    assert (root/'original/hbui-example/fixture.css').read_bytes()==CSS
    assert b'/hbui-example/image.png' in (root/'.local-bundles/hbui-example/fixture.css').read_bytes()
    def check_initial(base):
        assert json.loads(request(base,'/local-catalog.json'))==[{'path':'/hbui-example/index.html','route':''}]
        assert b'/runtime.js' in request(base,'/hbui-example/index.html')
        request(base,'/hbui-example/index.html',404,{'Sec-Fetch-Site':'cross-site'})
        request(base,'/local-catalog.json',404,{'Sec-Fetch-Site':'cross-site'})
        request(base,'/original/hbui-example/index.html',404)
    serve(root,check_initial)
    # A normal game update retains independently supplied auxiliary files.
    ordinary=Path(tmp)/'ordinary';make_bundle(ordinary,'hbui');run(root,ordinary)
    assert (root/'original/hbui-example/index.html').read_bytes()==HTML
    # Existing nested imports are migrated when rebuilding.
    (root/'original/local-bundles').mkdir();(root/'original/hbui-example').rename(root/'original/local-bundles/hbui-example');run(root)
    assert (root/'original/hbui-example/index.html').read_bytes()==HTML
    # No explicit local flag or import command is needed after copying a bundle.
    make_bundle(root/'original','hbui-other');shutil.rmtree(root/'.local-bundles')
    def check_manual(base):
        assert len(json.loads(request(base,'/local-catalog.json')))==2
        assert b'/runtime.js' in request(base,'/hbui-other/index.html')
        shutil.rmtree(root/'original/hbui-other')
        assert len(json.loads(request(base,'/local-catalog.json')))==1
        request(base,'/hbui-other/index.html',404)
    serve(root,check_manual)
    shutil.rmtree(root/'original/hbui-example')
    def check_empty(base):
        assert json.loads(request(base,'/local-catalog.json'))==[]
        request(base,'/hbui-example/index.html',404)
    serve(root,check_empty)
print('PASS automatic import, original bytes, legacy migration, ordinary update, manual directory startup, removal, loopback restrictions')
