/* Local server address book. The preview never pings or joins a server. */
(()=>{
 const api=window.oreui,key='oreui-preview-servers-v1',zh=api.getFacet('core.locale').locale.startsWith('zh');
 const example={id:'1',name:zh?'示例服务器':'Sample server',address:'example.invalid',port:19132};
 let servers=[example];try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(saved))servers=saved.filter(s=>s&&/^\d+$/.test(s.id)&&typeof s.name==='string'&&typeof s.address==='string'&&Number.isInteger(s.port))}catch{}
 let selected='',addedServerId=null,pending={name:'',address:'',port:''};
 const detail=(s)=>({id:'',name:'',address:'',port:19132,type:1,description:'',msgOfTheDay:'',playerCount:0,capacity:0,pingStatus:0,isSupportedForPartyTravel:false,...s});
 function load(id){const s=servers.find(s=>s.id===String(id))||(String(id)==='preview'?example:undefined);const next=s?.id||'';if(selected===next&&api.getFacet('vanilla.networkWorldDetails')?.hasLoadedDetails)return;selected=next;publishDetails(s)}
 function publishDetails(s){api.setFacet('vanilla.networkWorldDetails',{hasLoadedDetails:true,networkDetails:detail(s),loadNetworkWorldDetails:load})}
 function persist(){try{localStorage.setItem(key,JSON.stringify(servers))}catch{}publishList()}
 function validate(name,address,port,id){if(!String(name).trim())return 0;if(!String(address).trim())return 1;if(/\s|[/?#]/.test(address))return 2;if(!Number.isInteger(port)||port<1||port>65535)return 3;if(servers.some(s=>s.id!==id&&s.address.toLowerCase()===address.toLowerCase()&&s.port===port))return 6;return null}
 const list={addExternalServerWorld(name,address,port){let error=validate(name,address,port);if(error!==null)return error;addedServerId=String(Math.max(0,...servers.map(s=>Number(s.id)))+1);const s={id:addedServerId,name:name.trim(),address:address.trim(),port};servers.push(s);list.addedServerId=addedServerId;selected=s.id;publishDetails(s);persist();return null},editExternalServerWorld(id,name,address,port){id=String(id);const s=servers.find(s=>s.id===id);if(!s)return 5;const error=validate(name,address,port,id);if(error!==null)return error;Object.assign(s,{name:name.trim(),address:address.trim(),port});publishDetails(s);persist();return null},removeExternalServerWorld(id){id=String(id);if(!servers.some(s=>s.id===id))return 5;servers=servers.filter(s=>s.id!==id);selected='';publishDetails();persist();return null}};
 function publishList(){list.externalServerWorlds=servers.map(s=>({...s,msgOfTheDay:zh?'本地示例 · 未连接':'Local preview · not connected'}));list.addedServerId=addedServerId;api.setFacet('vanilla.externalServerWorldList',{...list})}
 api.setFacet('vanilla.menus.externalServerForm',pending);
 api.registerCommand('vanillaMenusExternalServerFormCommandGroup','setPendingServer',(name,address,port)=>{pending={name,address,port};/* Native form already owns the live input state; avoid echoing old values over it. */ api.setFacet('vanilla.menus.externalServerForm',pending)});
 api.setFacet('vanilla.menus.playerCountsQuery',{playerCounts:[]});
 publishList();const initial=/^\/play\/servers\/([^/]+)\/[^/]+\/edit$/.exec(api.getRoute().pathname);if(initial)load(initial[1]);else publishDetails();
 const join=api.getFacet('vanilla.networkWorldJoiner');const fail=()=>api.setFacet('vanilla.networkWorldJoiner',{...join,joinExternalServerTaskState:4,joinExternalServerResult:3,joinExternalServer:fail,clearJoinExternalServerTaskState:clear});function clear(){api.setFacet('vanilla.networkWorldJoiner',{...join,joinExternalServerTaskState:0,joinExternalServerResult:null,joinExternalServer:fail,clearJoinExternalServerTaskState:clear})}clear();
 api.localServers={list:()=>servers.map(s=>({...s}))};
})();
