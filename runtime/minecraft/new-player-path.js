/* Native new-player flow fixtures. The original routes own navigation, layout,
 * transitions and selection. Playing creates metadata only, never a game session. */
(()=>{
'use strict';
const api=window.oreui,params=new URLSearchParams(window.__oreuiTestConfig?.search||location.search);
const chars=[['Alex','b789cb38-5f14-4dc9-be15-e10dc52ba91b'],['Ari','2e662265-1aab-40ce-80c2-934a0a20d41a'],['Efe','399bae94-f074-4d64-af8a-b4634ef0fc15'],['Kai','a40ade20-c28a-4d34-973b-233ec1284d5a'],['Makena','fd5c1e0a-5ba3-4467-951b-17103e740a94'],['Noor','f15a3e5c-26ce-48fc-a2b1-080d18d2acfa'],['Steve','6c8f57cb-fb91-42d2-b621-cd806784cdab'],['Sunny','a3dd013e-2f63-4379-b17e-3c35450305ca'],['Zuri','820a57a6-6eb4-4c1a-9a8d-328c107b477d']].map(([name,id])=>({name,id}));
const key='browser.onboarding.character',appliedKey='browser.onboarding.appliedCharacter',touchKey='browser.onboarding.touchControlScheme';
let selected=chars.some(c=>c.id===api.optionStore.get(key))?api.optionStore.get(key):chars[6].id;
let creative=false;
function publish(){api.setFacet('vanilla.newPlayerChoices',{selectableCharacters:chars,selectedCharacterId:selected,isCreative:creative,setSelectedCharacter(id){if(chars.some(c=>c.id===id)){selected=id;api.optionStore.set(key,id);api.persistOptions();publish()}},setIsCreative(v){creative=!!v;publish()},applySelectedCharacterSkin(){api.optionStore.set(appliedKey,selected);api.persistOptions()}})}
publish();
const opt={...api.getFacet('vanilla.options')};
let touch=Number(api.optionStore.get(touchKey)??2);if(![0,1,2].includes(touch))touch=2;
Object.defineProperty(opt,'touchControlScheme',{enumerable:true,get:()=>touch,set(value){if(![0,1,2].includes(value))return;touch=value;api.optionStore.set(touchKey,value);api.persistOptions();api.update('vanilla.options')}});
opt.playVideoInTouchControlSelectionScreen=true;
api.setFacet('vanilla.options',opt);
if(params.get('original')==='1')return;
// A/B variants are mutually exclusive. C is the original all-screens flow;
// an already signed-in account and mouse input still skip irrelevant steps.
api.setFeature('vanilla.ab.newPlayerPathV3.C.allScreens',true);
api.setFeature('vanilla.newPlayerPath.tutorialMode',true);
// For these three packaged demonstrations only, comply with web autoplay rules.
const play=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(...args){if(this instanceof HTMLVideoElement&&/\/video_(?:classic|crosshair|touch)-[^/]+\.webm(?:\?|$)/.test(this.currentSrc||this.src)){this.muted=true;this.playsInline=true;}return play.apply(this,args)};
// Keep the actual game-start call local. The original coroutine first adds and
// saves a world through vanilla.worldEditor; this handler is its final step.
const startup=api.getFacet('vanilla.worldStartup');
const oldStart=startup.startLocalWorld;
function publishStartup(){api.setFacet('vanilla.worldStartup',{...startup})}
startup.startLocalWorld=function(id){
 if(!api.getRoute().pathname.startsWith('/new-player-path/'))return oldStart.call(this,id);
 const saved=api.localWorlds.metadata(id);
 if(!saved){startup.startLocalWorldTaskState=4;startup.startLocalWorldResult=13;publishStartup();return;}
 startup.startLocalWorldTaskState=2;startup.startLocalWorldResult=0;publishStartup();
 api.getFacet('vanilla.worldEditor').clearSaveLocalWorldTaskState();
 queueMicrotask(()=>{if(api.getRoute().pathname.startsWith('/new-player-path/'))api.go('/play/all',true)});
};
startup.clearStartLocalWorldResult=()=>{startup.startLocalWorldTaskState=0;startup.startLocalWorldResult=null;publishStartup()};
publishStartup();
// Derive mode from valid parameterized routes as well as mode card selection.
function routeState(){const path=api.getRoute().pathname;const m=path.match(/^\/new-player-path\/(?:character-selector\/|sign-in\/|summary\/)?([01])\/[0-3](?:\/touch-control-selection)?$/);if(m&&creative!==(m[1]==='1')){creative=m[1]==='1';publish()}}
api.engine.on('core:router:changed',routeState);routeState();
})();
