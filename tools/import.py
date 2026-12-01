"""Import an APK/ZIP or unpacked asset tree; keep original bytes and build web resources."""
import argparse, hashlib, json, re, shutil, tempfile, zipfile, struct, io
from pathlib import Path, PurePosixPath
ROOT=Path(__file__).resolve().parents[1]

def safe_path(name):
    p=PurePosixPath(name)
    if p.is_absolute() or '..' in p.parts or '\\' in name or any(':' in x for x in p.parts):
        raise ValueError(f'Unsafe resource path: {name}')
    return Path(*p.parts)

def source_files(source):
    if source.is_dir():
        for p in source.rglob('*'):
            if p.is_file() and not p.is_symlink(): yield p.relative_to(source).as_posix(), p.read_bytes
    else:
        with zipfile.ZipFile(source) as z:
            for i in z.infolist():
                if not i.is_dir(): yield i.filename, lambda i=i: z.read(i)

# Selected vanilla textures for the local crafting/equipment preview. The archive
# layout is validated before reading; unknown layouts are not guessed.
ITEM_TEXTURES={'stick':'items/stick.png','oak_log':'blocks/log_oak.png','oak_planks':'blocks/planks_oak.png','crafting_table':'blocks/crafting_table_top.png','iron_block':'blocks/iron_block.png','iron_helmet':'items/iron_helmet.png','iron_chestplate':'items/iron_chestplate.png','iron_leggings':'items/iron_leggings.png','iron_boots':'items/iron_boots.png','wooden_sword':'items/wood_sword.png','coal':'items/coal.png','torch':'blocks/torch_on.png','shield':'items/shield.png','stone_button':'blocks/stone.png'}
def selected_textures(raw, kind, dest):
    from PIL import Image
    if len(raw)<16 or raw[:4]!=bytes.fromhex('7d2725b1'):return
    count=struct.unpack_from('<I',raw,8)[0];base=16+count*256
    if base>len(raw):return
    wanted={v.split('/',1)[1]:k for k,v in ITEM_TEXTURES.items() if v.startswith(kind+'/')}
    for i in range(count):
        pos=12+i*256;length=raw[pos+4];name=raw[pos+5:pos+5+length].decode('ascii',errors='replace')
        if name not in wanted:continue
        start=base+struct.unpack_from('<I',raw,pos+252)[0]
        end=base+struct.unpack_from('<I',raw,pos+508)[0] if i+1<count else len(raw)
        if not base<=start<end<=len(raw):continue
        data=raw[start:end]
        if not data.startswith(b'\x89PNG\r\n\x1a\n'):continue
        try:
            with Image.open(io.BytesIO(data)) as image:image.verify()
        except (OSError,ValueError):continue
        dest.mkdir(parents=True,exist_ok=True);(dest/(wanted[name]+'.png')).write_bytes(data)

def optional_bundles(original):
    """Discover local auxiliary bundles, preferring the direct original/ layout."""
    found={}
    for base in (original/'local-bundles',original):
        if base.is_dir():
            for b in sorted(base.iterdir()):
                if b.is_dir() and not b.is_symlink() and re.fullmatch(r'hbui-[a-zA-Z0-9_-]+',b.name):
                    if any(b.glob('*.html')):found[b.name]=b
    return found

def extract(source, target):
    counts={'hbui':0,'texts':0,'localBundles':0}
    for n, read in source_files(source):
        n=n.replace('\\','/')
        m=re.search(r'(?:^|/)(hbui(?:-[a-zA-Z0-9_-]+)?)/(.+)$',n) if 'subdirs' not in n.split('/') else None
        t=re.search(r'(?:^|/)oreui/texts/([^/]+\.lang)$',n)
        if not t: t=re.fullmatch(r'texts/([^/]+\.lang)',n)
        a=re.search(r'(?:^|/)resource_packs/vanilla/__brarchive/textures/(items|blocks)\.brarchive$',n)
        if a:selected_textures(read(),a[1],target/'item-textures');continue
        if re.fullmatch(r'item-textures/[a-z_]+\.png',n):
            p=target/safe_path(n);p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(read());continue
        if m:
            kind,rel=m[1],m[2]
            if kind!='hbui':
                counts['localBundles']+=1
            else:counts['hbui']+=1
        elif t: kind,rel='texts',t[1]
        else: continue
        p=target/kind/safe_path(rel); p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(read());
        if kind=='texts':counts[kind]+=1
    if not (target/'hbui/index.html').is_file() or not (target/'hbui/routes.json').is_file():
        raise ValueError('Source must contain hbui/index.html and routes.json.')
    return counts

def lang_data(path):
    out={}
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        if not line or line.lstrip().startswith('#') or '=' not in line: continue
        k,v=line.split('=',1); out[k.strip()]=v.split('\t#',1)[0]
    return out

def expand_atlas(bundle):
    from PIL import Image
    count=0
    def relative(name):
        rel=safe_path(name.lstrip('/'))
        if rel.parts and rel.parts[0] in ('hbui',bundle.name):rel=Path(*rel.parts[1:])
        if not rel.parts:raise ValueError('Empty atlas path')
        return rel
    if (bundle/'atlas.json').is_file():
        for atlas in json.loads((bundle/'atlas.json').read_text(encoding='utf-8-sig')):
            with Image.open(bundle/relative(atlas['name'])) as img:
                for name,c in atlas['coordinates'].items():
                    x,y,w,h=(int(c[k]) for k in ('x','y','width','height'))
                    if min(x,y)<0 or min(w,h)<=0 or x+w>img.width or y+h>img.height:raise ValueError('Invalid atlas rectangle')
                    out=bundle/relative(name);out.parent.mkdir(parents=True,exist_ok=True)
                    if not out.exists():img.crop((x,y,x+w,y+h)).save(out);count+=1
    return count

def prepare_bundle(bundle, target, defaults=None):
    # Only generated copies are changed. Preserve original bundle contents.
    defaults=defaults or {}
    for f in bundle.rglob('*.css'):
        raw=f.read_bytes();new=re.sub(rb'ui://(hbui(?:-[a-zA-Z0-9_-]+)?)/',rb'/\1/',raw)
        if raw!=new:f.write_bytes(new)
    for f in bundle.glob('*.html'):
        raw=f.read_bytes()
        default=defaults.get(f.name)
        prefix=b'<script src="/resource-config.js"></script>'
        if default:
            prefix+=b'<script>window.__oreuiEntryDefault='+json.dumps(default,ensure_ascii=True).replace('<','\\u003c').encode()+b';</script>'
        prefix+=b'<script src="/runtime.js"></script>'
        new=re.sub(rb'<head(?:\s[^>]*)?>',lambda m:m[0]+prefix,raw,count=1,flags=re.I)
        new=re.sub(rb'</head\s*>',b'<link rel="stylesheet" href="/runtime.css"></head>',new,count=1,flags=re.I)
        if raw==new:raise ValueError('Cannot inject compatibility layer')
        def bust(m):
            url=m[2]; asset=target/safe_path(url.decode().lstrip('/'))
            return m[1]+url+b'?v='+hashlib.sha256(asset.read_bytes()).hexdigest()[:16].encode()+b'"' if asset.is_file() else m[0]
        new=re.sub(rb'((?:src|href)=")(\/[^"?]+\.(?:js|css))"',bust,new)
        f.write_bytes(new)

def bundle_defaults(bundle):
    result={}
    for f in bundle.glob('routes*.json'):
        for group in json.loads(f.read_text(encoding='utf-8-sig')).get('routes',[]):
            if isinstance(group.get('defaultRoute'),str):result[Path(group['fileName']).name]=group['defaultRoute']
    return result

def build_local(original, target):
    target.mkdir()
    entries=[]
    for name,b in optional_bundles(original).items():
        dest=target/name;shutil.copytree(b,dest);expand_atlas(dest)
        defaults=bundle_defaults(dest);prepare_bundle(dest,target,defaults)
        for f in sorted(dest.glob('*.html')):
            entries.append({'path':'/'+name+'/'+f.name,'route':defaults.get(f.name,'')})
    (target/'catalog.json').write_text(json.dumps(entries,ensure_ascii=True),encoding='utf-8')
    return len(entries)

def build(original, target):
    from PIL import Image
    hbui=target/'hbui'; shutil.copytree(original/'hbui',hbui)
    n=expand_atlas(hbui)
    # Version-specific, narrowly scoped preview of the original achievements UI.
    # The APK is a Beta build and its achievements route hard-codes a Beta gate.
    # Original/ remains byte-identical; do not silently patch an unknown build.
    patches=[]
    f=hbui/'index-a453c66dda8223eb15b5.js'
    if f.is_file():
        old=b'p?"not-available":e&&!n?"loading-failed"'
        new=b'(p&&!window.oreui?.previewAchievements)?"not-available":e&&!n?"loading-failed"'
        raw=f.read_bytes()
        rules=[(old,new,'local achievements preview Beta guard'),
               (b'return T(t=>FO(t)||e,[e],[t])}function rDe', b'return T(t=>FO(t)||(e&&!window.oreui?.previewAchievements),[e],[t])}function rDe','profile achievements list preview guard'),
               (b'l&&t.createElement(Tw,{title:N,text:r(".achievementsInPreviewDesc")',b'l&&!window.oreui?.previewAchievements&&t.createElement(Tw,{title:N,text:r(".achievementsInPreviewDesc")','profile achievements warning guard')]
        modified=raw
        for before,after,reason in rules:
            if raw.count(before)==1:
                modified=modified.replace(before,after,1);patches.append({'file':f.name,'reason':reason,'originalSha256':hashlib.sha256(raw).hexdigest()})
            else: print(reason+' not matched; original behavior preserved.')
        f.write_bytes(modified)
    prepare_bundle(hbui,target,bundle_defaults(hbui))
    lang=target/'lang';lang.mkdir();langs=[]
    for f in sorted((original/'texts').glob('*.lang')):
        if not re.fullmatch(r'[A-Za-z]{2,3}_[A-Za-z]{2,4}',f.stem):continue
        shutil.copyfile(f,lang/f.name);langs.append(f.stem)
        (lang/(f.stem+'.js')).write_text('window.oreuiSetTranslations('+json.dumps(lang_data(f),ensure_ascii=True,separators=(',',':'))+');\n',encoding='utf-8')
    if not langs:
        langs=['en_US'];(lang/'en_US.js').write_text('window.oreuiSetTranslations({});\n',encoding='utf-8')
        print('No locale files: using untranslated keys. Supply --texts-from for translations.')
    files={p.relative_to(original).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(original.rglob('*')) if p.is_file() and p.relative_to(original).parts[0] in ('hbui','texts','item-textures')}
    doll=next(iter(sorted((hbui/'assets').glob('steve-doll-*.png'))),None)
    world_thumb=next(iter(sorted((hbui/'assets').glob('world-preview-default-*.jpeg'))),None)
    avatar=next(iter(sorted((hbui/'assets').glob('steve-thumb-*.png'))),None)
    preview_assets={p.stem.rsplit('-',1)[0]:'/hbui/assets/'+p.name for p in sorted((hbui/'assets').glob('preset-*.jpeg'))}
    pack_icon=next(iter(sorted((hbui/'assets').glob('minecraft-texture-pack-*.png'))),None)
    item_icons={key:'/hbui/assets/'+matches[0].name for key in ('stone','cobblestone','iron_ingot','golden_apple') if (matches:=sorted((hbui/'assets').glob(key+'-*.png')))}
    if (original/'item-textures').is_dir():
        texture_dir=hbui/'preview-items';texture_dir.mkdir(exist_ok=True)
        for f in (original/'item-textures').glob('*.png'):
            shutil.copyfile(f,texture_dir/f.name);item_icons[f.stem]='/hbui/preview-items/'+f.name
    cfg={'previewItemIcons':item_icons,'seedPreviewImages':preview_assets,'previewPackIcon':('/hbui/assets/'+pack_icon.name) if pack_icon else None,'previewAvatar':('/hbui/assets/'+avatar.name) if avatar else None,'worldThumbnail':('/hbui/assets/'+world_thumb.name) if world_thumb else None,'previewDoll':('/hbui/assets/'+doll.name) if doll else None,'marketplacePreviewAlias':(hbui/'index-a453c66dda8223eb15b5.js').is_file(),'locales':langs,'defaultLocale':'zh_CN' if 'zh_CN' in langs else 'en_US' if 'en_US' in langs else langs[0],'sourceFingerprint':hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()}
    (target/'resource-config.js').write_text('window.__oreuiResources='+json.dumps(cfg)+';\n',encoding='utf-8')
    (target/'resource-manifest.json').write_text(json.dumps({'config':cfg,'originalSha256':files,'atlasImagesGenerated':n,'generatedPatches':patches},indent=2),encoding='utf-8')
    # Catalog generation shares the same builder as manual refresh.
    import runpy,sys
    old=sys.argv;sys.argv=['build-catalog.py',str(target)]
    try:runpy.run_path(str(ROOT/'tools/build-catalog.py'),run_name='__main__')
    finally:sys.argv=old
    return n,len(langs)

def install(staged, dest, items):
    backups=[];installed=[]
    try:
        for n in items:
            out=dest/n;src=staged/n;backup=staged/('backup-'+n)
            if out.exists():out.rename(backup);backups.append((backup,out))
            src.rename(out);installed.append(out)
    except BaseException:
        for p in reversed(installed):
            if p.is_dir():shutil.rmtree(p)
            else:p.unlink()
        for b,p in reversed(backups):b.rename(p)
        raise

def main():
    import runpy
    runpy.run_path(str(ROOT/'tools/build-runtime.py'),run_name='__main__')
    ap=argparse.ArgumentParser();ap.add_argument('source',nargs='?',type=Path,help='APK/ZIP or extracted folder; omit to rebuild original/');ap.add_argument('--texts-from',type=Path,help='Optional separate authorized source containing locale files');ap.add_argument('--local-extras',action='store_true',help=argparse.SUPPRESS);ap.add_argument('--refresh-local',action='store_true',help=argparse.SUPPRESS);args=ap.parse_args()
    with tempfile.TemporaryDirectory(prefix='.oreui-import-',dir=ROOT) as tmp:
        stage=Path(tmp); original=ROOT/'original'
        if args.refresh_local:
            if args.source:ap.error('--refresh-local cannot be used with an import source.')
            print('Local optional entries:',build_local(original,stage/'.local-bundles'))
            install(stage,ROOT,['.local-bundles']);return
        if args.source:
            original=stage/'original';print('Imported:',extract(args.source,original))
            # An ordinary game update must not discard independently supplied local bundles.
            for name,b in optional_bundles(ROOT/'original').items():
                if not (original/name).exists():shutil.copytree(b,original/name)
            if args.texts_from:
                for name,read in source_files(args.texts_from):
                    m=re.search(r'(?:^|/)oreui/texts/([^/]+\.lang)$',name) or re.fullmatch(r'(?:texts/)?([^/]+\.lang)',name)
                    if m:
                        path=original/'texts'/safe_path(m[1]);path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(read())
            elif not (original/'texts').is_dir() and (ROOT/'original/texts').is_dir():
                print('No bundled locales; retaining previously imported locale files (may differ by version).');shutil.copytree(ROOT/'original/texts',original/'texts')
        if not original.is_dir():ap.error('Import a Minecraft APK/ZIP first.')
        # Legacy imports stored bundles one directory deeper. Migrate without
        # overwriting an existing direct copy or deleting any resource bytes.
        legacy=original/'local-bundles'
        if legacy.is_dir():
            for name,b in optional_bundles(original).items():
                if b.parent==legacy and not (original/name).exists():b.rename(original/name)
            if not any(legacy.iterdir()):legacy.rmdir()
        public=stage/'web';public.mkdir();print('Generated atlas images, locales:',build(original,public))
        print('Local optional entries:',build_local(original,stage/'.local-bundles'))
        install(stage,ROOT,['.local-bundles'])
        install(public,ROOT/'public',['hbui','lang','route-catalog.json','resource-config.js','resource-manifest.json'])
        if args.source:install(stage,ROOT,['original'])
        print('Ready. npm start')
if __name__=='__main__':main()
