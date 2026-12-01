import json,re,sys
from pathlib import Path
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'public'; hbui=root/'hbui'
known_stub=(hbui/'gameplay-react-1c90437179e3aa1c5973.js').is_file()
# These are representative preview parameters, not real account/realm/world IDs.
tabs={'/play':'all','/friends-drawer':'friends','/achievements':'all','/create-new-world':'general','/edit-world':'general','/edit-realm-world':'general','/oreui-settings':'general','/profile':'overview','/start-from-template':'marketplace-pass','/inbox':'invites','/realms-stories':'feed','/realms-story-entry-route':'new-story','/storage/':'world','/realms-choose-realm':'all'}
def sample(pattern):
 def repl(m):
  key,optional=m.group(1),m.group(2);prefix=pattern[:m.start()];
  if optional and key!='tab':
   if key=='realmId' and 'realms-stor' in pattern:return '/1'
   if key=='worldId' and pattern.startswith('/storage/manage/world'):return '/preview'
   return ''
  if key=='tab':v=next((v for k,v in tabs.items() if prefix.startswith(k)),'general')
  else:v={'mode':'0','difficulty':'2','type':'worlds' if pattern.startswith('/storage/list/') else 'external' if pattern.startswith(('/online-play-warning','/play/servers/')) else 'world','id':'chest' if pattern.startswith('/gameplay/block-actors') else '1' if pattern.startswith('/play/servers/') else 'preview','realmId':'1','playerId':'preview','index':'0','openKeyboard':'false','phase':'intro','modal':'invite','code':'preview','postType':'story','subscription':'preview'}.get(key,'preview')
  return '/'+v
 return re.sub(r'/:([A-Za-z0-9_]+)(\?)?',repl,pattern)
rows=[]
for f in ['routes.json','routes-react.json','routes-solid.json']:
 if not (hbui/f).exists():continue
 for group in json.loads((hbui/f).read_text(encoding='utf-8-sig'))['routes']:
  name=group['fileName'].split('/')[-1]
  for route in group['supportedRoutes']:
   p=route['route']; preview=sample(p);
   if p=='/disconnected': preview+='?titleMessage=Local%20preview&errorMessage=No%20real%20game%20connection'
   rows.append({'file':name,'route':p,'sample':preview,'entryAvailable':(hbui/name).is_file(),'sourceStub':(known_stub and name=='gameplay-react.html'),'previewNote':'原版仅有标题和空内容容器，浏览器预览跳转到原版市场列表子页' if (p=='/oreui-marketplace/search' and (hbui/'index-a453c66dda8223eb15b5.js').exists()) else None,'fallback':'gameplay-solid.html' if (known_stub and name=='gameplay-react.html' and (hbui/'gameplay-solid.html').is_file()) else None})
(root/'route-catalog.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
print('catalog',len(rows),'available',sum(x['entryAvailable'] for x in rows),'stubs',sum(x['sourceStub'] for x in rows))
