/* Known offline states. These are intentionally local preview fixtures, not real service responses. */
(()=>{
const api=window.oreui;
const offline=(name)=>(...args)=>{api.reportMissing('offline:'+name);return undefined};
const task={state:0,result:null,progress:0};
api.setFacet('vanilla.worldStartup',{startLocalWorldTaskState:0,startLocalWorldResult:null,missingPacksToStart:[],brokenPacksToStart:[],missingTemplateToStart:'',backupThenStartLocalWorld:{...task,run:offline('backupThenStartLocalWorld'),clear(){}},clearStartLocalWorldResult(){},startLocalWorld:offline('startLocalWorld'),hasConfirmedPlatformLockedContentForWorld:()=>true,setConfirmedPlatformLockedContentForWorld(){}});
api.setFacet('vanilla.connectionErrorInfoFacet',{getConnectionErrorInfo:()=>({hasLearnMoreLink:false,showReconnectButton:false}),tryReconnect(){api.back()},openLearnMoreLink(){}});
api.setFacet('vanilla.worldCloudSyncFacet',{syncWorldTaskState:0,syncWorldResult:null,syncWorld:offline('syncWorld'),clearSyncWorldTaskState(){}});
api.setFacet('vanilla.networkWorldJoiner',{joinFriendServerState:0,joinFriendServerResult:null,joinRealmTaskState:0,joinRealmResult:null,joinExternalServerTaskState:0,joinThirdPartyServerTaskState:0,abortPendingGameJoin(){},clearJoinRealmTaskState(){},clearJoinFriendServerTaskState(){}});
api.setFacet('vanilla.worldPackages',{packDownloadTaskState:0,packDownloadStatus:0,packDownloadError:null,lastConsultedPackSizesError:null,packDownloadErrorData:{storageSpaceNeeded:0,packTitles:[]},isReadyForDownload:false,isInitialized:false});
api.setFacet('vanilla.marketplacePassWorldTemplateList',{marketplacePassWorldTemplates:[],refreshTaskState:0,refreshOffers(){},clearRefreshTaskState(){}});
api.setFacet('vanilla.featuredWorldTemplateList',{featuredWorldTemplates:[],seeMoreFeaturedRouteData:[],refreshTaskState:0,refreshOffers(){},clearRefreshTaskState(){}});
api.setFacet('vanilla.ownedWorldTemplateList',{ownedTemplateWorldList:[]});
api.setFacet('vanilla.seedTemplates',{templates:[],failedToFetch:true});
api.setFacet('vanilla.profanityFilter',{isProfanityInString:()=>false});
api.setFacet('vanilla.webBrowserFacet',{openLink:offline('openLink')});
api.setFacet('vanilla.screenshotGallery',{screenshots:[],count:0,isLoadGalleryInProgress:false,isLoadingFeaturedScreenshot:false,featuredScreenshot:'',loadGalleryError:null,clearLoadGalleryError(){},retryLoadGallery(){}});
api.setFacet('vanilla.playerStatistics',{data:[],status:1,load:offline('loadPlayerStatistics')});
api.setFacet('vanilla.playerAchievements',{status:1,data:{achievements:[],currentGamerScore:0,maxGamerScore:0},load:offline('loadPlayerAchievements')});
api.setFacet('vanilla.playerShowcasedGallery',{screenshots:[],count:0,isLoadingCount:false,isLoadingFeaturedScreenshot:false,featuredScreenshot:'',loadGallery:offline('loadShowcase'),loadCount:offline('loadShowcaseCount'),loadFeaturedScreenshot:offline('loadFeaturedScreenshot')});
api.registerQuery('vanilla.menus.layoutQuery',id=>{const market=api.getRoute().pathname.startsWith('/oreui-marketplace/');return market?{fabIds:['browser-market-preview',...(['wishlist','browser-product'].includes(id)?[]:['browser-market-tiles'])],fetchStatus:2}:{fabIds:[],fetchStatus:3}});
api.registerCommand('vanilla_inboxCommandGroup','refreshInbox',()=>{});
// Route aliases are handled by the original router; services remain explicitly offline.
})();

/* Local preview data, using the original native Facet shapes. No account or
   network service is used. Data is deliberately labelled as preview content. */
(()=>{
 const api=window.oreui;
 const zh=(window.oreui.getFacet('core.locale').locale||'').startsWith('zh');
 const tr=(cn,en)=>zh?cn:en;
 api.previewAchievements=new URLSearchParams(window.__oreuiTestConfig?.search||location.search).get('original')!=='1';
 const achievements=[
  ['preview',tr('打开物品栏（预览）','Taking Inventory (preview)'),tr('打开你的物品栏。','Open your inventory.'),1,10,'gettingstarted'],
  ['preview-wood',tr('获得木头（预览）','Getting Wood (preview)'),tr('收集木头。','Collect wood.'),0.5,10,'gettingstarted'],
  ['preview-stone',tr('采集石头（预览）','Stone (preview)'),tr('收集石头。','Collect stone.'),0,15,'mining']
 ].map(([id,name,description,progress,gamerScore,category],i)=>({id,platformIndependentId:id,name,description,progress,progressTarget:1,gamerScore,isLocked:progress<1,dateUnlocked:progress===1?Date.UTC(2026,0,1):0,trackedByUser:0,suggestedOrder:i,hasReward:false,isRewardOwned:false,category}));
 const achievementData=()=>({achievements:achievements.map(x=>({...x})),achievementsUnlocked:achievements.filter(x=>!x.isLocked).length,maxAchievements:achievements.length,currentGamerScore:10,maxGamerScore:35});
 const achievementFacet=()=>({status:1,data:achievementData(),load(){},setTrackedStatus(id,tracked){const item=achievements.find(x=>x.id===id);if(item){item.trackedByUser=tracked?1:2;api.setFacet('vanilla.achievements',achievementFacet());api.setFacet('vanilla.playerAchievements',achievementFacet())}}});
 api.setFacet('vanilla.achievements',achievementFacet());api.setFacet('vanilla.playerAchievements',achievementFacet());
 api.setFacet('vanilla.achievementCategories',{standardCategoryData:['gettingstarted','mining'].map(id=>({id,achievements:achievements.filter(x=>x.category===id).map(x=>x.id)})),releaseCategoryData:[]});
 api.setFacet('vanilla.playerStatistics',{loaded:true,status:1,data:[{name:'MinutesPlayed',currentUserValueRaw:120}],load(){}});
 api.setFacet('vanilla.playerPrivacy',{loaded:true,data:{viewTargetProfile:true},load(){}});
 api.setFacet('vanilla.playerProfile',{playerProfiles:[{state:{xblState:3,platformState:3,xblError:5},data:{xuid:'',platformId:'',xblName:'',platformName:'',offlineName:tr('本地预览玩家','Local preview player'),relation:0}}],subscribeToProfile(){},subscribeToOrRefetchProfile(){},refetchProfile(){}});
 api.setFacet('vanilla.realmsFeatureFlags',{flags:[]});
 api.setFacet('vanilla.RealmsPDPFacet',{isRealmsTrialAvailable:false});
 api.setFacet('vanilla.offerRepository',{isFinishedQueryingProductsAndPurchases:true,isRealmsTrialOfferAvailable:false});
 api.setFacet('vanilla.menus.entitlementServicesQuery',{hasAvailableRealmsTrial:false});
 api.setFacet('vanilla.createPreviewRealmFacet',{createPreviewRealmFromSubscriptionTaskState:0});
 api.setFacet('vanilla.unpairedRealmsListFacet',{state:2,realms:[],error:0});
 // Use a native, data-driven marketplace announcement with honest offline content.
 api.registerQuery('vanilla.menus.fabQuery',id=>id==='browser-market-tiles'?{fetchStatus:2,fab:{id,type:'TileListFab',pageableTiles:{tiles:[{id:'preview-world',title:tr('世界模板（预览）','World template (preview)'),creatorName:tr('本地示例','Local sample'),imageSrc:'/hbui/assets/world-preview-default-fancy-244ff8a43e3f54c321e0.jpeg'},{id:'preview-landscape',title:tr('风景模板（预览）','Landscape template (preview)'),creatorName:tr('本地示例','Local sample'),imageSrc:'/hbui/assets/preset-Overworld-100a433571a272bb55b7.jpeg'}],continuationToken:''}}}:id==='browser-market-preview'?({fetchStatus:2,fab:{id,type:'SimpleAnnouncementFab',title:{value:tr('市场本地预览','Marketplace local preview')},description:{value:tr('此安装包没有独立的 Ore UI 市场首页。此处展示原版市场子页面，商品和账户服务未连接。','This build has no standalone Ore UI Marketplace home. This is an original marketplace subpage with no live catalog or account service.')},linkText:{value:tr('返回主菜单','Main menu')},link:{id:'/main-menu',type:'LinkType.Internal'}}}):{fetchStatus:3});
 api.registerQuery('vanilla.menus.xboxLiveUserQuery',()=>({gamertag:tr('本地预览','Local preview')}));
 api.registerQuery('vanilla.menus.prepareRedeemQuery',code=>({products:[],fetchStatus:code?3:0,error:code?{message:'Marketplace.Redeem.Error.defaultErrorMessage'}:null}));
 api.registerQuery('vanilla.menus.redeemResultQuery',()=>({redeemedItems:[],localizedMessage:''}));
 api.registerQuery('vanilla.menus.imageQuery',url=>({fetchStatus:typeof url==='string'&&url.startsWith('/hbui/')?2:3,localPath:typeof url==='string'&&url.startsWith('/hbui/')?url:''}));
 // Facet property writes in the game are observable native properties. In the
 // browser a plain object never notifies subscribers. Publish a fresh snapshot.
 const world=api.getFacet('vanilla.createNewWorld');
 if(world){
  let scheduled=false;
  function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;api.update('vanilla.createNewWorld')})}
  function snapshot(){const cache=new WeakMap();const wrap=obj=>{if(!obj||typeof obj!=='object')return obj;if(cache.has(obj))return cache.get(obj);const proxy=new Proxy(obj,{get(target,key,receiver){return wrap(Reflect.get(target,key,receiver))},set(target,key,value){if(Object.is(target[key],value))return true;const ok=Reflect.set(target,key,value);if(ok)schedule();return ok}});cache.set(obj,proxy);return proxy};return wrap(world)}
  api.registerQuery('vanilla.createNewWorld',snapshot);
 }
})();

/* Terminal local service fixtures for the original account and gifting screens. */
(()=>{
 const api=window.oreui, zh=api.getFacet('core.locale').locale.startsWith('zh');
 api.registerQuery('vanilla.menus.xblPlayerProfile',()=>({name:zh?'本地预览玩家':'Local preview player',gamerscore:10,xboxAvatarUrl:''}));
 api.setFacet('vanilla.giftingFriends.membersQuery',{members:[]});
 api.setFacet('vanilla.giftingFriends.recipientErrorQuery',{errorState:0,message:''});
})();

