/* Local, explicitly illustrative trade model for the original React gameplay route.
   This is not the game's villager trade table. */
(()=>{
 const api=window.oreui, entry=window.__oreuiTestConfig?.path||location.pathname;
 if(!/\/gameplay\.html$/.test(entry))return;
 const zh=api.getFacet('core.locale').locale.startsWith('zh'),tr=(a,b)=>zh?a:b;
 const icons=window.__oreuiResources?.previewItemIcons||{};
 const names={stone:tr('石头','Stone'),iron_ingot:tr('铁锭','Iron ingot')};
 const empty=()=>({id:'',amount:0,name:'',details:'',containerItemType:0,isSelectedRecipeSlot:false,statusType:0,statusValue:0,statusMax:0,bundleID:null,bundleColor:0});
 const item=(id,amount)=>({...empty(),id,amount,name:names[id]||id});
 const slots=new Map([[29,Array.from({length:27},empty)],[28,Array.from({length:9},empty)],[47,[empty()]],[48,[empty()]],[49,[empty()]],[59,[empty()]]]);
 slots.get(29)[0]=item('stone',32);let selected=false,experience=0;
 const qSize='vanillaGameplayContainerSizeQuery',qItem='vanillaGameplayContainerItemQuery',qOverview='vanillaGameplayTradeOverviewQuery',qTier='vanillaGameplayTradeTierQuery',qOffer='vanillaGameplayTradeOfferQuery';
 const cost=4;const enough=()=>slots.get(47)[0].id==='stone'&&slots.get(47)[0].amount>=cost;
 const get=(c,i)=>slots.get(Number(c))?.[Number(i)]||empty();
 function put(c,i,v){const arr=slots.get(Number(c));if(arr&&Number.isInteger(i)&&i>=0&&i<arr.length)arr[i]=v.amount?{...v}:empty()}
 function refresh(){put(49,0,selected&&enough()?item('iron_ingot',1):empty());for(const q of [qSize,qItem,qOverview,qTier,qOffer])api.update(q)}
 api.registerQuery(qSize,c=>({size:slots.get(Number(c))?.length||0}));api.registerQuery(qItem,(c,i)=>({...get(c,i)}));
 api.registerQuery('vanillaGameplayContainerInteractionStateQuery',()=>({splitAmount:0,splitMax:0,splitIsActive:false,touchSelectionContainer:-1,touchSelectionSlot:-1}));
 api.registerQuery('vanillaGameplaySelectedBundleItemQuery',empty);
 api.registerQuery(qOverview,()=>({traderName:tr('示例村民（预览）','Sample villager (preview)'),tradeTiers:1,isExperienceBarVisible:true,experienceProgress:experience/10,experiencePossibleProgress:Math.min(1,(experience+1)/10)}));
 api.registerQuery(qTier,()=>({tierName:tr('示例交易','Sample trades'),tradeOffers:1,isTierVisible:true,isTierUnlocked:true}));
 api.registerQuery(qOffer,()=>({buyAItemId:'stone',buyAItemName:names.stone,buyAItemAmount:cost,hasSecondaryBuyItem:false,buyBItemAmount:0,buyBItemId:'',buyBItemName:'',sellItemId:'iron_ingot',sellItemName:names.iron_ingot,sellItemAmount:1,isOutOfUses:false,playerHasItemsForTrade:enough()||slots.get(29).some(s=>s.id==='stone'&&s.amount>=cost),isSelectedTrade:selected}));
 const group='vanillaGameplayContainerAPICommands';const cmd=(n,f)=>api.registerCommand(group,n,f);
 cmd('selectTrade',()=>{selected=true;refresh()});
 cmd('pullInIngredientsForSelectedTrade',()=>{if(!selected||get(47,0).amount)return;const i=slots.get(29).findIndex(s=>s.id==='stone'&&s.amount>=cost);if(i>=0){const s=get(29,i);put(29,i,{...s,amount:s.amount-cost});put(47,0,item('stone',cost));refresh()}});
 function take(){const held=get(59,0);if(!selected||!enough()||(held.amount&&(held.id!=='iron_ingot'||held.amount>=64)))return;put(59,0,item('iron_ingot',held.amount+1));put(47,0,{...get(47,0),amount:get(47,0).amount-cost});experience=Math.min(10,experience+1);refresh()}
 cmd('handleSlotMousePress',()=>{});cmd('handleSlotMouseRelease',(button,c,i)=>{c=Number(c);i=Number(i);if(c===49){take();return}if(!slots.has(c)||c===59)return;const a=get(c,i),b=get(59,0);if(c===47&&b.amount&&b.id!=='stone')return;if(button===0){if(a.amount&&b.amount&&a.id===b.id){const n=Math.min(64-a.amount,b.amount);put(c,i,{...a,amount:a.amount+n});put(59,0,{...b,amount:b.amount-n})}else{put(c,i,b);put(59,0,a)}}else if(button===2){if(!b.amount&&a.amount){const n=Math.ceil(a.amount/2);put(59,0,{...a,amount:n});put(c,i,{...a,amount:a.amount-n})}else if(b.amount&&(!a.amount||a.id===b.id)&&a.amount<64){put(c,i,{...b,amount:a.amount+1});put(59,0,{...b,amount:b.amount-1})}}refresh()});
 cmd('handlePanelMouseRelease',()=>{});cmd('handleBackgroundMouseRelease',()=>{});cmd('closeContainer',()=>api.back());
 api.resources.registerProvider('geo-item',url=>{const id=url.slice('geo-item://'.length).split('?')[0];if(!id)return 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';return icons[id]});
 api.previewTrade={get,refresh};
})();
