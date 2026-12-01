/* Local preview settings schema. IDs used in previous releases remain stable. */
(()=>{
const api=window.oreui, zh=api.getFacet('core.locale').locale.startsWith('zh'), tr=(a,b)=>zh?a:b;
const schema=new Map(), tabs=new Map();
const add=(tab,label,rows)=>{tabs.set(tab,label);for(const [id,cn,en,type,initial,extra] of rows) schema.set(id,{id,tab,name:tr(cn,en),type,initial,...extra})};
const num=(min,max,step=1)=>({min,max,step});const opts=(labels)=>({options:labels.map(([cn,en],value)=>({value,name:tr(cn,en),label:tr(cn,en)}))});
add('general',tr('通用','General'),[['browser.general.animations','界面动画','Screen animations',1,true],['browser.general.autosave','自动保存图标','Auto-save icon',1,true],['browser.general.notifications','通知','Notifications',1,true]]);
add('video',tr('视频','Video'),[['browser.video.brightness','亮度','Brightness',0,50,num(0,100)],['browser.video.fov','视野','Field of view',0,70,num(30,110)],['browser.video.renderDistance','渲染距离','Render distance',0,12,num(4,32)],['browser.video.view','摄像机视角','Camera perspective',3,0,opts([['第一人称','First person'],['第三人称背面','Third person back'],['第三人称正面','Third person front']])],['browser.video.fancy','精美画面','Fancy graphics',1,true],['browser.video.clouds','渲染云','Render clouds',1,true],['browser.video.bob','视角摇晃','View bobbing',1,true],['browser.video.hideHud','隐藏HUD','Hide HUD',1,false],['browser.video.hideHand','隐藏手部','Hide hand',1,false]]);
add('audio',tr('音频','Audio'),[['browser.audio.music','音乐','Music',0,70,num(0,100)],['browser.audio.sound','声音','Sound',0,100,num(0,100)],...['天气|Weather','方块|Blocks','生物|Mobs','玩家|Players','环境|Ambient','唱片|Jukebox','界面|UI'].map((x,i)=>{const [a,b]=x.split('|');return ['browser.audio.channel'+i,a,b,0,100,num(0,100)]})]);
add('accessibility',tr('辅助功能','Accessibility'),[['browser.accessibility.reader','UI 文字转语音','UI text-to-speech',1,false],['browser.accessibility.chat','聊天文字转语音','Chat text-to-speech',1,false],['browser.accessibility.cameraShake','摄像机震动','Camera shake',1,true],['browser.accessibility.flash','降低闪烁','Reduce flashes',1,false]]);
add('keyboardAndMouse',tr('键盘和鼠标','Keyboard & Mouse'),[['browser.input.mouseSensitivity','灵敏度','Sensitivity',0,60,num(0,100)],['browser.input.invertMouse','反转鼠标','Invert mouse',1,false],['browser.input.autoJump','自动跳跃','Auto jump',1,false]]);
add('controller',tr('控制器','Controller'),[['browser.controller.sensitivity','灵敏度','Sensitivity',0,60,num(0,100)],['browser.controller.invert','反转Y轴','Invert Y axis',1,false],['browser.controller.vibration','振动','Vibration',1,true]]);
add('touch',tr('触摸','Touch'),[['browser.touch.sensitivity','灵敏度','Sensitivity',0,60,num(0,100)],['browser.touch.autoJump','自动跳跃','Auto jump',1,true],['browser.touch.leftHanded','左手模式','Left-handed mode',1,false]]);
add('storage',tr('存储','Storage'),['worlds','worldTemplates','resourcePacks','behaviorPacks','music','cachedData','legacyWorlds'].map((id,i)=>['browser.storage.'+id,['世界','世界模板','资源包','行为包','音乐','缓存数据','旧世界'][i],['Worlds','World templates','Resource packs','Behavior packs','Music','Cached data','Legacy worlds'][i],4,null,{route:'/storage/list/'+id}]));
// Extend the same IDs and query contract; these are preview values, not engine settings.
const extend=(tab,rows)=>add(tab,tabs.get(tab),rows);
const flags=(prefix,rows)=>rows.map(([id,cn,en,initial=true])=>[prefix+id,cn,en,1,initial]);
extend('video',[
 ['browser.video.guiScale','GUI 缩放','GUI scale',3,0,opts([['自动','Auto'],['小','Small'],['中','Medium'],['大','Large']])],
 ['browser.video.fps','最大帧率','Maximum frame rate',3,60,{options:[30,60,120,144,240].map(value=>({value,name:String(value),label:String(value)}))}],
 ['browser.video.particles','粒子效果','Particle effects',3,0,opts([['全部','All'],['减少','Decreased'],['最少','Minimal']])],
 ...flags('browser.video.',[['beautifulSkies','美丽天空','Beautiful skies'],['smoothLighting','平滑光照','Smooth lighting'],['fancyLeaves','精美树叶','Fancy leaves'],['fancyBubbles','精美气泡','Fancy bubbles'],['screenAnimations','屏幕动画效果','Screen effects'],['hidePaperDoll','隐藏纸娃娃','Hide paper doll',false],['showAutosave','显示自动保存图标','Show autosave icon'],['outline','选择轮廓','Selection outline'],['vsync','垂直同步','VSync']])]);
extend('accessibility',[
 ['browser.accessibility.textBackground','文字背景不透明度','Text background opacity',0,50,num(0,100)],['browser.accessibility.damageTilt','伤害倾斜','Damage tilt',0,100,num(0,100)],
 ...flags('browser.accessibility.',[['subtitles','字幕','Subtitles',false],['autoJump','自动跳跃','Auto jump',false],['highContrast','高对比度','High contrast',false],['glint','附魔光效','Enchantment glint'],['textToSpeech','文字转语音','Text to speech',false]])]);
extend('keyboardAndMouse',flags('browser.input.',[['fullKeyboard','完整键盘游戏','Full keyboard gameplay',false],['toggleSneak','切换潜行','Toggle sneak',false],['toggleSprint','切换疾跑','Toggle sprint',false]]));
extend('controller',[...flags('browser.controller.',[['autoJump','自动跳跃','Auto jump',false],['swapAB','交换 A/B 按钮','Swap A/B buttons',false],['swapXY','交换 X/Y 按钮','Swap X/Y buttons',false]]),['browser.controller.deadzone','摇杆死区','Stick dead zone',0,15,num(0,50)]]);
extend('touch',[['browser.touch.controlMode','控制模式','Control mode',3,0,opts([['摇杆和准星','Joystick & aim crosshair'],['摇杆和点击交互','Joystick & tap to interact'],['方向键和点击交互','D-pad & tap to interact']])],['browser.touch.buttonSize','按钮大小','Button size',0,100,num(50,200)],...flags('browser.touch.',[['splitControls','分离控制','Split controls',false],['vibration','振动','Vibration'],['toggleSneak','切换潜行','Toggle sneak',false]])]);
add('profile',tr('账户','Account'),[['browser.profile.name','本地玩家名称','Local player name',2,'Preview Player',{description:tr('仅用于本地预览设置。','Local preview setting only.')}],...flags('browser.profile.',[['multiplayer','多人游戏','Multiplayer'],['crossplay','跨平台游戏','Cross-platform play']])]);
add('language',tr('语言','Language'),[['browser.language.locale','语言','Language',3,0,{options:(window.__oreuiResources?.locales||['zh_CN','en_US']).map((locale,value)=>({value,name:locale,label:locale})),description:tr('应用后重新加载页面。','Reloads the page to apply.')}]]);
// Keep the original 0.9 storage key so prior settings remain available.
const kind=['Number','Boolean','String','Option','Action','Text']; const query=t=>'vanilla.menus.settings'+kind[t]+'Query';
const original=api.getFacet;const settings=api.optionStore;
// Original gamma screen uses normalized native option, settings slider uses percent.
const gammaKey='GAMMA_STRENGTH',brightnessKey='browser.video.brightness';
function gamma(){const n=Number(settings.get(gammaKey)??Number(settings.get(brightnessKey)??50)/100);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0.5}
function setGamma(v){if(!Number.isFinite(Number(v)))return;const value=Math.max(0,Math.min(1,Number(v)));settings.set(gammaKey,value);settings.set(brightnessKey,Math.round(value*100));api.persistOptions();api.update('core.option.float');api.update('vanilla.menus.settingsNumberQuery')}
api.registerQuery('core.option.float',id=>id===gammaKey?{value:gamma(),default:0.5,min:0,max:1}: {value:settings.get(String(id))??0,default:0,min:0,max:1});
api.registerCommand('coreOptionsCommandGroup','resetOption',id=>{if(id===gammaKey){setGamma(0.5);return}settings.delete(String(id));api.persistOptions();for(const type of ['bool','float','int','string'])api.update('core.option.'+type)});
api.registerCommand('coreOptionsCommandGroup','setFloatOption',(id,v)=>{if(id===gammaKey)setGamma(v);else{settings.set(String(id),v);api.persistOptions();api.update('core.option.float')}});

function get(id){const d=schema.get(String(id));if(!d)return {name:'',description:'',state:2,value:0,options:[],confirmationRequests:[]};const v=d.id===brightnessKey?Math.round(gamma()*100):d.id==='browser.general.animations'?api.animationEnabled():d.id==='browser.language.locale'?Math.max(0,(window.__oreuiResources?.locales||['zh_CN','en_US']).indexOf(api.getFacet('core.locale').locale.replace('-','_'))):settings.get(d.id)??d.initial;return {name:d.name,description:d.description||'',state:0,value:v,min:d.min??0,max:d.max??100,step:d.step??1,options:d.options??[],confirmationRequests:[],actionLabel:tr('管理','Manage'),actionType:1,confirmationRequest:null,asyncProgressInformation:null};}
api.registerQuery('vanilla.menus.settingsGroupQuery',id=>({settings:id==='settings-tabs-groups'?[{id:'browser-settings',type:6}]:id==='browser-settings'?[...tabs.keys()].map(id=>({id,type:6})):[...schema.values()].filter(d=>d.tab===id).map(d=>({id:d.id,type:d.type}))}));
api.registerQuery('vanilla.menus.settingsGroupInfoQuery',id=>({name:id==='browser-settings'?tr('本地预览设置','Local preview settings'):tabs.get(id)||'',description:id==='storage'?tr('管理浏览器中的本地预览数据。','Manage local browser preview data.'): '',state:0}));
for(let i=0;i<kind.length;i++)api.registerQuery(query(i),get);
function change(id,value){const d=schema.get(id);if(!d)return;if(id===brightnessKey){setGamma(Number(value)/100);return}let v=value;if(d.type===1)v=!!value;else if(d.type===0){if(!Number.isFinite(Number(v)))return;v=Math.max(d.min??0,Math.min(d.max??100,Number(v)))}else if(d.type===3){v=Number(v);if(!d.options.some(x=>x.value===v))return;}else if(d.type===2){v=String(v).slice(0,64)}else return;settings.set(id,v);api.persistOptions();if(id==='browser.general.animations')api.setFacet('core.animation',{screenAnimationEnabled:api.animationEnabled()});api.update(query(d.type));if(id==='browser.language.locale'&&!window.__oreuiTestConfig){const locale=(window.__oreuiResources?.locales||['zh_CN','en_US'])[v];if(locale){const u=new URL(location.href);u.searchParams.set('lang',locale);location.assign(u)}}}
for(const name of ['updateNumber','updateBoolean','updateOption','updateString'])api.registerCommand('vanilla_menus_update_settings',name,change);
api.registerCommand('vanilla_menus_update_settings','commitString',(id,value)=>{if(value!==undefined)change(id,value)});
api.registerCommand('vanilla_menus_invoke_action_settings','invokeAction',id=>{const d=schema.get(id);if(d?.route)api.go(d.route)});
api.registerCommand('vanilla_menus_invoke_action_settings','cancelAsyncAction',()=>{});
api.previewSettings={schema,change,get};
})();
