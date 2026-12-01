/* Map engine resource URLs to local preview resources. Do not contact game services. */
(()=>{
'use strict';
const api=window.oreui, overrides=new Map(), providers=new Map();
function resolve(value){if(typeof value!=='string')return value;if(overrides.has(value))return overrides.get(value);if(/^ui:\/\/hbui(?:-[a-zA-Z0-9_-]+)?\//.test(value))return '/'+value.slice(5);const match=/^([a-z][\w-]*):\/\//i.exec(value);if(!match||['http','https'].includes(match[1]))return value;const fn=providers.get(match[1]);if(fn){const result=fn(value);if(result)return result}if(['paperdoll','geo-item','pack','id','qr','ui'].includes(match[1]))api.reportMissing('resource:'+value);return value}
providers.set('paperdoll',()=>window.__oreuiResources?.previewDoll);const paperDollBounds=new Map();api.registerCommand('corePaperDollCommandGroup','setScreenBounds',(id,...bounds)=>paperDollBounds.set(id,bounds));
api.resources={resolve,paperDollBounds,register(url,target){overrides.set(url,target);api.refreshBindings?.()},registerProvider(scheme,fn){providers.set(scheme,fn)}};
// Only intercept engine-specific image schemes; normal browser URLs are untouched.
const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');if(src?.set&&src.configurable)Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(v){src.set.call(this,resolve(v))}});
const set=Element.prototype.setAttribute;Element.prototype.setAttribute=function(name,value){return set.call(this,name,this instanceof HTMLImageElement&&String(name).toLowerCase()==='src'?resolve(String(value)):value)};
})();
