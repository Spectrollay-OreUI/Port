/* Local social-service preview. Connectivity and identities are simulated;
   never authenticate, send requests, or use an actual Xbox account. */
(()=>{
 const api=window.oreui, params=new URLSearchParams(window.__oreuiTestConfig?.search||location.search);
 const zh=api.getFacet('core.locale').locale.startsWith('zh'), tr=(a,b)=>zh?a:b;
 // Original startup controller waits for these independent facets.
 api.setFacet('vanilla.menus.preStartFlow',{phase:'complete',isPrimaryUserReady:true,shouldShowAccessibilitySettings:false,shouldShowSafeAreaWarning:false,shouldShowAutoSaveWarning:false,shouldShowPlatformSignInScreen:false,shouldShowXblFirstLaunchScreen:false,shouldShowBrandMoment:false,shouldShowNewPlayerPathLanding:false});
 api.setFacet('vanilla.menus.cloudSyncFlow',{status:3,isBlocking:false,showCancelButton:false});
 api.registerCommand('vanillaCloudSyncFlowCommandGroup','acknowledge',()=>{});
 api.setFacet('vanilla.menus.xalEnvironment',{isRetailSandbox:true,currentSandbox:'',targetSandbox:''});
 api.setFacet('vanilla.menus.accessibilityScreen',{isCurrentLanguageSupported:true});
 if(params.get('original')==='1'||params.get('offline')==='1')return;
 const self='preview', friend='preview-friend', avatar=window.__oreuiResources?.previewAvatar||'';
 const identity=(id,name,relation)=>({xuid:id,platformId:'',xblName:name,platformName:'',offlineName:name,realName:'',qrCode:'/preview-profile-qr.svg',url:'',xblProfilePic:avatar,platformProfilePic:'',relation,avatarState:2,avatar:'',presence:relation===0?1:3,presenceMessage:'',titleName:'Minecraft',favoriteStatus:2,partyPresence:0,titleHistory:2});
 const profiles=[identity(self,tr('本地预览玩家','Local preview player'),0),identity(friend,tr('示例好友','Sample friend'),1)];
 const rows=profiles.slice(1).map(p=>({...p,id:p.xuid,gamerTag:p.xblName,gamertag:p.xblName,gamerIcon:p.xblProfilePic,isFriend:true,isFollowedByMe:true,isFollowingMe:true}));
 api.setFacet('core.device.network',{...api.getFacet('core.device.network'),isOnline:true,isConnected:true,isLANAllowed:true,supportsManualAddedServers:true});
 api.setFacet('vanilla.userAccount',{...api.getFacet('vanilla.userAccount'),isLoggedInWithMicrosoftAccount:true,isSignedInPlatformNetwork:true,hasPremiumNetworkAccess:true,currentXuid:self,currentPlatformId:'',isBanned:false,load(){},userPermissions:{multiplayer:{allowed:true,denyReasons:[]},addFriends:{allowed:true,denyReasons:[]}}});
 // Keep native account and identity facets consistent.
 api.setFacet('vanilla.menus.account',{...api.getFacet('vanilla.menus.account'),isSignedIn:true});
 const profileFacet=()=>({playerProfiles:profiles.map(data=>({state:{xblState:1,platformState:3,xblError:0},data})),subscribeToProfile(){},subscribeToOrRefetchProfile(){},refetchProfile(){}});
 api.setFacet('vanilla.playerProfile',profileFacet());
 api.setFacet('vanilla.social.friendsList',{xblFriends:rows,platformFriends:[],friendsOfFriends:[],xblLoadingState:2,platformLoadingState:2});
 for(const name of ['vanilla.social.followersList','vanilla.receivedFriendRequests','vanilla.social.recommendedFriendsList','vanilla.recentlyPlayedWithList.query'])api.setFacet(name,{playerList:[],recentlyPlayedWith:[],isLoading:false});
 api.registerQuery('vanilla.playerFriendList',id=>({playerList:id===self?rows:[],isLoading:false}));
 api.setFacet('vanilla.playerPrivacy',{loaded:true,data:{viewTargetProfile:true},load(){}});
 api.setFacet('vanilla.playerStatistics',{loaded:true,status:1,data:[{name:'MinutesPlayed',label:tr('游玩时间','Time played'),icon:'',valueRaw:120,currentUserValueRaw:120,valueDisplay:tr('2小时','2 hours'),valueNarration:tr('2小时','2 hours')}],load(){}});
 api.setFacet('vanilla.playerShowcasedGallery',{screenshots:[],count:0,isLoadingCount:false,isLoadingFeaturedScreenshot:false,featuredScreenshot:'',loadGallery(){},loadCount(){},loadFeaturedScreenshot(){}});
 api.registerQuery('vanilla.menus.xblPlayerProfile',()=>({name:profiles[0].xblName,gamerscore:10,xboxAvatarUrl:avatar}));
 function search(query=''){const q=String(query).trim().toLowerCase();api.setFacet('vanilla.gamertagSearch',{searchResults:q.length>=3?rows.filter(r=>r.gamertag.toLowerCase().includes(q)):[],isLoading:false,xboxAPICallResult:0,searchResultsOverride:false,search,clear(){search('')}})}search();
 api.setFacet('vanilla.giftingFriends.membersQuery',{members:rows.map(r=>({friendId:r.xuid,gamerTag:r.gamerTag,gamerIcon:r.gamerIcon,favoriteStatus:r.favoriteStatus,presence:r.presence}))});
 // Local gift confirmation. Never calls a payment service or claims a real gift.
 const giftGroup='vanilla_giftingFriendsSystemCommandGroup',giftQuery='vanilla.giftingFriends.purchaseConfirmationQuery';
 let gift={offerTitle:tr('示例商品（本地预览）','Sample item (local preview)'),offerImagePath:window.__oreuiResources?.worldThumbnail||'',isPersona:false,gamerTag:rows[0]?.gamerTag||'',gamerIcon:rows[0]?.gamerIcon||'',minecoinPrice:0,cashPrice:tr('仅预览','Preview only'),currencyDisclaimer:tr('本地模拟，不会付款或发送真实礼物。','Local simulation. No payment or real gift.'),purchaseInProgress:false};
 const publishGift=()=>api.setFacet(giftQuery,{...gift});publishGift();
 api.registerCommand(giftGroup,'selectGiftRecipient',(id,name,icon)=>{if(!rows.some(r=>r.xuid===id))return;gift={...gift,gamerTag:name,gamerIcon:icon};publishGift();api.go('/gifting-purchase-confirm')});
 api.registerCommand(giftGroup,'returnToGiftRecipientSelection',()=>{});
 api.registerCommand(giftGroup,'clearGiftRecipientError',()=>api.setFacet('vanilla.giftingFriends.recipientErrorQuery',{errorState:0,message:''}));
 api.registerCommand(giftGroup,'exitGiftFlow',()=>{});
 for(const cmd of ['purchaseWithVirtualCurrency','purchaseWithCash'])api.registerCommand(giftGroup,cmd,()=>api.go('/gifting-purchase-complete'));
 api.setFacet('vanilla.worldPlayersListQuery',{players:[],playersInMyWorld:[],localPlayerID:'',isInRealm:false,isLocalPlayerHosting:false});
 api.setFacet('vanilla.playerPermissions',{playerPermissionList:[],canEditPermissions:false,loadPlayerPermissions(){}});
 api.setFacet('vanilla.share',{isShareSupported:false});
 api.setFacet('vanilla.clipboard',{isClipboardCopySupported:!!navigator.clipboard,copyToClipboard(text){navigator.clipboard?.writeText(String(text)).catch(()=>api.reportMissing('clipboard:permission'))}});
 api.setFacet('vanilla.screenshotGallery',{...api.getFacet('vanilla.screenshotGallery'),maxScreenshots:100,isLoadingCount:false});
 api.setFacet('vanilla.playerShowcasedGallery',{...api.getFacet('vanilla.playerShowcasedGallery'),maxScreenshots:100});
 const socialAction=(name)=>()=>api.reportMissing('local-social:'+name);
 function favorite(id,value){const p=profiles.find(p=>p.xuid===id);if(!p)return;p.favoriteStatus=value;const row=rows.find(r=>r.xuid===id);if(row)row.favoriteStatus=value;api.setFacet('vanilla.playerProfile',profileFacet());api.setFacet('vanilla.social.friendsList',{...api.getFacet('vanilla.social.friendsList'),xblFriends:rows.map(r=>({...r}))})}
 api.setFacet('vanilla.playerSocialManager',{favorite:id=>favorite(id,1),unfavorite:id=>favorite(id,2),addFriend:socialAction('addFriend'),removeFriend:socialAction('removeFriend'),block:socialAction('block'),unblock:socialAction('unblock'),mute:socialAction('mute'),unmute:socialAction('unmute')});
 api.setFacet('vanilla.partyChat.enabledQuery',{enabled:false});
 for(const cmd of ['reportIsDrawerVisible','setPollingForReceivedRequests'])api.registerCommand('vanilla_socialSystemCommandGroup',cmd,()=>{});
 api.registerCommand('vanilla_friendsListCommandGroup','userControlledUpdateGameList',()=>{});
})();
