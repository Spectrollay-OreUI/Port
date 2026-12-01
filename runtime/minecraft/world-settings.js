/* Shared preview world schema. Defaults are local fixtures, not a claim of exact native defaults. */
(()=>{
'use strict';
const api=window.oreui, zh=api.getFacet('core.locale').locale.startsWith('zh'), tr=(a,b)=>zh?a:b;
const clone=v=>JSON.parse(JSON.stringify(v));
const experiments=[
 ['villagerTrades',0,tr('村民交易再平衡','Villager Trade Rebalancing'),tr('测试调整后的村民交易。','Preview adjusted villager trades.')],
 ['netherSpawning',0,tr('下界生成再平衡','Nether Spawning Rebalancing'),tr('测试下界生物生成调整。','Preview Nether spawning adjustments.')],
 ['creatorCameras',2,tr('实验性创作者相机功能','Experimental Creator Camera Features'),tr('测试自定义相机功能。','Preview custom camera features.')],
 ['betaApis',2,tr('Beta API','Beta APIs'),tr('测试附加包的 Beta API。','Preview beta add-on APIs.')]
].map(([id,category,title,description])=>({id,category,title,description,isEnabled:false,isTogglePermanentlyDisabled:false}));
const defaults={
 general:{worldName:tr('我的世界','My World'),gameMode:0,difficulty:2,isHardcore:false,playerHasDied:false},
 advanced:{worldSeed:'',generatorType:1,useFlatWorld:false,flatWorldPreset:'ClassicFlat',respawnRadius:10,simulationDistance:4,showCoordinates:false,showDaysPlayed:false,startWithMap:false,bonusChest:false,recipesUnlock:true,immediateRespawn:false,sleepSkipNight:true,sleepSkipNightPercent:100,mobLoot:true,naturalRegeneration:true,tileDrops:true,invisibleArmor:false,firesSpreads:true,tntExplodes:true,respawnBlocksExplode:true},
 cheats:{cheatsEnabled:false,tickSpeed:1,daylightCycle:0,keepInventory:false,mobSpawning:true,mobGriefing:true,entitiesDropLoot:true,weather:true,commandBlocks:true,educationEdition:false},
 multiplayer:{multiplayerGame:false,playerPermissions:1,playerAccess:2,platformPlayerAccess:2,platformPlayerAccessEnabled:false,visibleToLanPlayers:true,friendlyFire:true,playerWaypointsMode:1},
 resourcePacks:{sharedPacksEnabled:false},previewPackIds:[],betaFeatures:experiments,isUsingTemplate:false,isLockedTemplate:false,achievementsDisabled:false,achievementsPermanentlyDisabled:false
};
// Merge only absent or null fields. Existing user choices, including false/0, survive upgrades.
function merge(defaults,saved){if(Array.isArray(defaults))return Array.isArray(saved)?clone(saved):clone(defaults);if(defaults&&typeof defaults==='object'){const out=saved&&typeof saved==='object'&&!Array.isArray(saved)?clone(saved):{};for(const [k,v] of Object.entries(defaults))out[k]=merge(v,out[k]);return out;}return saved==null?defaults:saved;}
function normalize(saved){const out=merge(defaults,saved);for(const [section,key] of [['advanced','respawnRadius'],['advanced','simulationDistance'],['advanced','sleepSkipNightPercent'],['cheats','tickSpeed']]){if(!['string','number'].includes(typeof out[section][key])||!Number.isFinite(Number(out[section][key])))out[section][key]=defaults[section][key];}if(![1,2,3].includes(out.multiplayer.playerAccess))out.multiplayer.playerAccess=2;const prior=Array.isArray(out.betaFeatures)?out.betaFeatures:[];out.betaFeatures=[...experiments.map(x=>merge(x,prior.find(y=>y?.id===x.id))),...prior.filter(x=>x&&x.id&&!experiments.some(y=>y.id===x.id))];return out;}
api.normalizeWorldSettings=normalize;
const world=api.getFacet('vanilla.createNewWorld');world.worldData=normalize({...world.worldData,general:{...world.worldData.general,worldName:defaults.general.worldName}});
api.setFacet('vanilla.simulationDistanceOptions',{simulationDistanceOptions:[4,6,8]});
const names={bedrock:tr('基岩','Bedrock'),dirt:tr('泥土','Dirt'),grass_block:tr('草方块','Grass Block'),stone:tr('石头','Stone'),deepslate:tr('深板岩','Deepslate'),water:tr('水','Water'),sand:tr('沙子','Sand'),sandstone:tr('砂岩','Sandstone'),snow_layer:tr('雪','Snow'),cobblestone:tr('圆石','Cobblestone')};
const layers=(...pairs)=>({layers:pairs.map(([material,height])=>({material:'minecraft:'+material,height}))});
api.setFacet('vanilla.flatWorldPresets',{presets:{ClassicFlat:layers(['grass_block',1],['dirt',2],['bedrock',1]),TunnelersDream:layers(['grass_block',1],['dirt',5],['stone',230],['bedrock',1]),WaterWorld:layers(['water',90],['sand',5],['dirt',5],['stone',5],['bedrock',1]),Overworld:layers(['grass_block',1],['dirt',3],['stone',59],['bedrock',1]),SnowyKingdom:layers(['snow_layer',1],['grass_block',1],['dirt',3],['stone',59],['bedrock',1]),BottomlessPit:layers(['grass_block',1],['dirt',3],['cobblestone',2]),Desert:layers(['sand',8],['sandstone',52],['stone',3],['bedrock',1]),RedstoneReady:layers(['sandstone',52],['stone',3],['bedrock',1]),TheVoid:layers()}});
api.setFacet('vanilla.blockInformation',{blockDisplayName:Object.fromEntries(Object.entries(names).map(([k,v])=>['minecraft:'+k,v]))});
api.setFacet('vanilla.marketplaceSuggestions',{getMorePacks:null});
const packs=api.getFacet('vanilla.resourcePacks');Object.assign(packs,{realmsPlusSupported:true,realmsSubscriber:false});
})();
