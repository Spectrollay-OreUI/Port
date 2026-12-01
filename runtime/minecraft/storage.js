/* Browser-only storage management. No filesystem/world or cloud operations. */
(()=>{
const api=window.oreui, zh=api.getFacet('core.locale').locale.startsWith('zh'), tr=(a,b)=>zh?a:b, selections=new Map(), commands=new Map();
const g='vanillaStorageManagerCommandGroup', query='vanilla.menus.storageContentQuery';
const stateId=(group,name)=>window.__commands__[group][name].id;
api.registerQuery('core.commandState',id=>commands.get(id)||{state:0,result:-1});
function state(group,name,result=0,error=null){commands.set(stateId(group,name),{state:2,result,error});api.update('core.commandState')}
api.registerCommand('coreCommandStateCommandGroup','acknowledge',id=>{commands.delete(id);api.update('core.commandState')});
const selected=type=>{if(!selections.has(type))selections.set(type,new Set());return selections.get(type)};
const gameType=w=>w.gameMode===1?tr('创造','Creative'):tr('生存','Survival');
const date=w=>new Date(w.lastSaved*1000).toLocaleDateString(zh?'zh-CN':'en-US');
const item=w=>({id:w.id,contentId:w.id,name:w.name,gameType:gameType(w),size:new TextEncoder().encode(JSON.stringify(api.localWorlds.metadata(w.id))).length+' B',imagePath:w.previewImgPath,cloudSyncState:4,contentType:0,date:date(w),hasErrors:false,isSelected:selected('worlds').has(w.id)});
const list=type=>type==='worlds'?api.localWorlds.list().map(item):[];
api.registerQuery(query,type=>{const contentItems=list(type);return {contentItems,numberOfSelectedItems:contentItems.filter(x=>x.isSelected).length}});
api.registerQuery('vanilla.menus.oldWorldsQuery',()=>({contentItems:[],numberOfSelectedItems:0}));
api.registerQuery('vanilla.menus.storageContentDependencyQuery',()=>({affectedWorlds:[]}));
api.registerQuery('vanilla.menus.worldStorageInfoQuery',(id,type)=>{const w=type==='worlds'?api.localWorlds.list().find(w=>w.id===id):null;return w?{...item(w),worldId:id,storageLocations:[tr('浏览器本地','Local browser')],lastSaveDate:date(w)}:{worldId:'',name:'',size:'0 B',gameType:'',imagePath:'',cloudSyncState:4,storageLocations:[],lastSaveDate:''}});
api.registerCommand(g,'refreshPacks',()=>api.update(query));
api.registerCommand(g,'setSelected',(type,id,on)=>{if(list(type).some(x=>x.id===id)){if(on)selected(type).add(id);else selected(type).delete(id);api.update(query)}});
api.registerCommand(g,'setAllSelected',(type,on)=>{const s=selected(type);s.clear();if(on)for(const x of list(type))s.add(x.id);api.update(query)});
api.registerCommand(g,'deleteSelectedItems',type=>{if(type==='worlds')for(const id of [...selected(type)])api.localWorlds.remove(id);selected(type).clear();api.update(query);state(g,'deleteSelectedItems')});
api.registerCommand(g,'convertWorld',()=>state(g,'convertWorld',1,0));
// Native export only reports success for a genuinely exported preview metadata file.
api.previewStorage={list,exportMetadata(id){const metadata=api.localWorlds.metadata(id);if(!metadata)return null;return {format:'oreui-browser-preview-world',version:1,metadata}}};
})();
