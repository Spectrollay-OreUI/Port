/* Local preview world metadata. Never writes or launches a Minecraft world. */
(()=>{
'use strict';
const api=window.oreui, key='oreui-preview-worlds-v1';
// Both known bundles write the layout directly to the native screenSpecificOptions
// Facet. Publish a fresh snapshot so React Facet observes the write.
const layoutKey='browser.play.worldLayoutMode';
let layoutMode=api.optionStore.get(layoutKey);
if(![0,1,2].includes(layoutMode))layoutMode=0;
const screenOptions=api.getFacet('vanilla.screenSpecificOptions');
function publishLayout(){
    const snapshot=layoutMode,model={...screenOptions};
    Object.defineProperty(model,'playScreenWorldLayoutMode',{
        enumerable:true,configurable:true,get:()=>snapshot,set(value){
            if(![0,1,2].includes(value)||value===layoutMode)return;
            layoutMode=value;api.optionStore.set(layoutKey,value);api.persistOptions();
            // Avoid re-entering the original event handler while it runs.
            queueMicrotask(publishLayout);
        }
    });
    api.setFacet('vanilla.screenSpecificOptions',model);
}
publishLayout();

const clone=x=>JSON.parse(JSON.stringify(x));
let worlds=[];try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))worlds=saved.filter(w=>w&&typeof w.id==='string'&&w.settings?.general)}catch{}
worlds=worlds.map(w=>({...w,settings:api.normalizeWorldSettings(w.settings)}));
const cn=api.getFacet('core.locale').locale.startsWith('zh'),defaultData=clone(api.getFacet('vanilla.createNewWorld').worldData);
const save=()=>{try{localStorage.setItem(key,JSON.stringify(worlds.filter(w=>!w.ephemeral)))}catch{}api.update('vanilla.menus.localWorldListQuery');api.update('vanilla.menus.localWorldQuery');api.update('vanilla.menus.storageContentQuery');api.update('vanilla.menus.worldStorageInfoQuery')};
const thumb=window.__oreuiResources?.worldThumbnail||'';
function view(w){const g=w.settings.general;return {id:w.id,name:g.worldName,gameMode:g.gameMode,difficulty:g.difficulty,isHardcore:!!g.isHardcore,isExperimental:w.settings.betaFeatures?.some(x=>x.isEnabled)??false,showDaysPlayed:!!w.settings.advanced?.showDaysPlayed,daysPlayed:0,allContentOwned:true,isMultiplayerEnabled:!!w.settings.multiplayer?.multiplayerGame,previewImgPath:thumb,lastSaved:w.saved,requiresCloudSync:false,cloudSyncState:4,worldSize:0,hasMissingPacks:false,hasMissingTemplate:false}}
function create(settings){const id='preview-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);worlds.unshift({id,settings:api.normalizeWorldSettings(settings),saved:Math.floor(Date.now()/1000)});save();return id}
function remove(id){worlds=worlds.filter(w=>w.id!==id);save()}
function duplicate(id){const w=worlds.find(w=>w.id===id);if(!w)return;const data=clone(w.settings);data.general.worldName+=(cn?' - 副本':' - Copy');return create(data)}
api.registerQuery('vanilla.menus.localWorldListQuery',()=>({worlds:worlds.map(view),otherStorageTypeHasWorlds:false}));
api.registerQuery('vanilla.menus.localWorldQuery',id=>{const w=worlds.find(w=>w.id===id);return w?view(w):{...view({id,settings:defaultData,saved:0}),allContentOwned:false}});
const original=api.getFacet('vanilla.createNewWorld');original.createWorld=()=>{create(original.worldData);api.go('/play/all',true)};
const editor={worldSummary:{worldIconPath:thumb},isEditorWorld:false,worldData:clone(defaultData),currentWorldId:'uninitialized',worldIsInitialized:false,worldHasBeenModified:false,loadWorldTaskState:0,saveLocalWorldTaskState:0,loadWorldError:null,saveLocalWorldError:null,exportWorldStatus:0,exportWorldResult:null};
let scheduled=false;
function observable(obj){const cache=new WeakMap();const wrap=value=>{if(!value||typeof value!=='object')return value;if(cache.has(value))return cache.get(value);const proxy=new Proxy(value,{get:(target,key,receiver)=>wrap(Reflect.get(target,key,receiver)),set(target,key,value){if(Object.is(target[key],value))return true;const ok=Reflect.set(target,key,value);if(ok){editor.worldHasBeenModified=true;if(!scheduled){scheduled=true;queueMicrotask(()=>{scheduled=false;publish()})}}return ok}});cache.set(value,proxy);return proxy};return wrap(obj)}
// Native methods can change the current world during one JS callback. Keep these
// handles live even when an original coroutine retains an earlier Facet snapshot.
function publish(){const model={...editor},dataTarget=editor.worldData,data=observable(dataTarget);Object.defineProperty(model,'currentWorldId',{enumerable:true,get:()=>editor.currentWorldId});Object.defineProperty(model,'worldData',{enumerable:true,get:()=>editor.worldData===dataTarget?data:observable(editor.worldData)});api.setFacet('vanilla.worldEditor',model)}
function load(id){const w=worlds.find(w=>w.id===id);editor.currentWorldId=id;editor.worldData=api.normalizeWorldSettings(w?.settings||defaultData);editor.worldSummary={...view(w||{id,settings:defaultData,saved:0}),worldIconPath:thumb};editor.worldIsInitialized=!!w;editor.worldHasBeenModified=false;editor.loadWorldError=w?null:1;editor.loadWorldTaskState=w?2:4;publish();if(w)updatePacks(true)}
function exportPreview(id,flags,template=false){
 const w=worlds.find(w=>w.id===id);if(!w){ops.exportWorldResult=1;api.setFacet('vanilla.worldOperations',{...ops});return}
 const metadata=clone(w);if(flags&4)metadata.settings.general.isHardcore=true;
 const blob=new Blob([JSON.stringify({format:'oreui-browser-preview-world',version:1,template,metadata},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(w.settings.general.worldName.replace(/[\\/:*?"<>|]/g,'_')||'world')+'.preview-world.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);ops.exportWorldResult=0;ops.exportWorldStatus=0;api.setFacet('vanilla.worldOperations',{...ops});
}
Object.assign(editor,{addWorld(){if(api.getRoute().pathname.startsWith('/new-player-path/'))editor.worldData=api.normalizeWorldSettings(defaultData);editor.currentWorldId=create(editor.worldData);editor.worldIsInitialized=true;publish()},loadWorld:load,reloadWorld:load,closeWorld(id){if(editor.currentWorldId===id){editor.worldIsInitialized=false;editor.currentWorldId="uninitialized";publish()}},loadPacksData(){const packs=api.getFacet('vanilla.worldPackages');api.setFacet('vanilla.worldPackages',{...packs,isInitialized:true})},saveLocalWorld(id){const w=worlds.find(w=>w.id===id);if(w){w.settings=api.normalizeWorldSettings(editor.worldData);delete w.ephemeral;w.saved=Math.floor(Date.now()/1000);save();editor.worldHasBeenModified=false}editor.saveLocalWorldTaskState=w?2:4;editor.saveLocalWorldError=w?null:1;publish()},clearSaveLocalWorldTaskState(){editor.saveLocalWorldTaskState=0;publish()},reset(){editor.worldIsInitialized=false;editor.currentWorldId='uninitialized';publish()}});publish();
const ops={exportWorldStatus:0,exportWorldResult:null,exportWorld:(id,flags)=>exportPreview(id,flags),exportWorldAsTemplate:(id,flags)=>exportPreview(id,flags,true),clearExportWorldResult(){ops.exportWorldResult=null;api.setFacet('vanilla.worldOperations',{...ops})},duplicateWorldTaskState:0,duplicateWorldError:null,deleteWorld:remove,startDuplicateWorld(id){const created=duplicate(id);ops.duplicateWorldTaskState=created?2:4;ops.duplicateWorldError=created?null:1;api.setFacet('vanilla.worldOperations',{...ops})},clearDuplicateWorldTaskState(){ops.duplicateWorldTaskState=0;api.setFacet('vanilla.worldOperations',{...ops})}};api.setFacet('vanilla.worldOperations',{...ops});
const packages=api.getFacet('vanilla.worldPackages'), createPacks=api.getFacet('vanilla.resourcePacks');
const icon=window.__oreuiResources?.previewPackIcon||thumb;
const samples=[{id:'browser-preview-resource',type:3,name:cn?'示例资源包（预览）':'Sample resource pack (preview)'},{id:'browser-preview-behavior',type:4,name:cn?'示例行为包（预览）':'Sample behavior pack (preview)'}].map(p=>({...p,contentId:p.id,creator:'Ore UI Browser Preview',description:cn?'仅用于界面预览，不包含实际游戏内容。':'UI fixture only; no game content.',size:'0 B',image:icon,isMarketplaceItem:false,isPlatformLocked:false,hasSettings:false}));
function packData(settings){const ids=settings.previewPackIds||[],active=type=>ids.map(id=>samples.find(p=>p.id===id&&p.type===type)).filter(Boolean),available=type=>samples.filter(p=>p.type===type&&!ids.includes(p.id));return {activeTexturePacks:active(3),availableTexturePacks:available(3),activeBehaviorPacks:active(4),availableBehaviorPacks:available(4),globalTexturePacks:[],realmsTexturePacks:[],unownedTexturePacks:[],realmsPlusSupported:true,realmsSubscriber:false}}
function updatePacks(edit){const settings=edit?editor.worldData:original.worldData;if(edit){api.setFacet('vanilla.worldPackages',{...api.getFacet('vanilla.worldPackages'),worldPacksData:packData(settings),isInitialized:true});}else{Object.assign(createPacks,packData(settings));api.update('vanilla.resourcePacks')}}
function changePack(edit,id,active){if(!samples.some(p=>p.id===id))return 1;const settings=edit?editor.worldData:original.worldData;const ids=settings.previewPackIds||[];settings.previewPackIds=active?[...new Set([...ids,id])]:ids.filter(x=>x!==id);if(edit){editor.worldHasBeenModified=true;publish()}else api.update('vanilla.createNewWorld');updatePacks(edit);return null}
function reorder(edit,type,from,to){const settings=edit?editor.worldData:original.worldData,ids=[...settings.previewPackIds],matching=ids.filter(id=>samples.some(p=>p.id===id&&p.type===type));if(from<0||to<0||from>=matching.length||to>=matching.length)return;matching.splice(to,0,matching.splice(from,1)[0]);let i=0;settings.previewPackIds=ids.map(id=>matching.includes(id)?matching[i++]:id);if(edit){editor.worldHasBeenModified=true;publish()}updatePacks(edit)}
Object.assign(createPacks,{activate:id=>changePack(false,id,true),deactivate:id=>changePack(false,id,false),changePackPriority:(id,from,to)=>{const p=samples.find(x=>x.id===id);if(p)reorder(false,p.type,from,to)},clearLastActivatedPackId(){},cancelDownload(){}});updatePacks(false);
api.setFacet('vanilla.worldPackages',{...packages,worldPacksData:packData(editor.worldData),isReadyForDownload:true,loadPacksData(){updatePacks(true)},activatePack:(worldId,id,type)=>changePack(true,id,true),deactivatePack:(worldId,id,type)=>changePack(true,id,false),changePackPriority:(worldId,id,type,from,to)=>reorder(true,type,from,to),saveDirtyWorldPacks(){}});
const images=window.__oreuiResources?.seedPreviewImages||{};
const seeds=Object.entries(images).filter(([name])=>['preset-Overworld','preset-Desert','preset-SnowyKingdom'].includes(name)).map(([name,image],i)=>({title:(cn?'示例种子':'Sample seed')+' '+(i+1),seedValue:String(123456789+i),image}));
if(seeds.length)api.setFacet('vanilla.seedTemplates',{templates:seeds,failedToFetch:false});
api.setFacet('vanilla.RealmWorldUploaderFacet',{uploadWorldToRealmTaskState:0,uploadedRealmWorldId:0,uploadWorldToRealmError:null,choosePreviewRealm:false});
api.setFacet('vanilla.screenTechStack',{selectTechStackForScreen(){api.reportMissing('offline:selectTechStackForScreen')}});
api.registerCommand('vanillaWorldStorageCommandGroup','deleteWorld',remove);
// Direct entry has no outgoing view to finish the native initialization transition.
const direct=api.getRoute().pathname.match(/^\/(?:edit-world|export-world|storage\/manage\/world)\/([^/]+)(?:\/|$)/);
if(direct){let id;try{id=decodeURIComponent(direct[1])}catch{id=direct[1]}if(id==='preview'&&!worlds.some(w=>w.id===id))worlds.push({id,ephemeral:true,settings:api.normalizeWorldSettings({general:{worldName:cn?'示例世界':'Sample world'}}),saved:Math.floor(Date.now()/1000)});if(api.getRoute().pathname.startsWith('/edit-world/'))load(id)}
api.localWorlds={list:()=>worlds.map(view),metadata:id=>{const w=worlds.find(w=>w.id===id);return w?clone(w):null},create,remove,duplicate,clear(){worlds=[];save()}};
})();
