/* Gameface JS mock model API. Explicit model registry, no arbitrary global evaluation. */
(()=>{
'use strict';
const api=window.oreui,engine=window.engine,models=new Map(),dirty=new Set(),virtual=new WeakMap();
const blocked=new Set(['__proto__','prototype','constructor']);
function mark(name){dirty.add(name);api.refreshBindings?.()}
function set(name,value){if(typeof name!=='string'||blocked.has(name))throw TypeError('Invalid model name');models.set(name,value);mark(name);return value}
function merge(target,source){for(const key of Object.keys(source||{})){if(blocked.has(key))continue;if(!Object.hasOwn(target,key))target[key]=source[key];else if(target[key]&&source[key]&&typeof target[key]==='object'&&typeof source[key]==='object'&&!Array.isArray(target[key]))merge(target[key],source[key]);}return target}
Object.assign(engine,{
 createJSModel(name,value){if(Object.hasOwn(window,name)&&!models.has(name))throw Error('Model global already exists: '+name);set(name,value);window[name]=value;return value},
 createOrMergeModel(name,value){if(!models.has(name))return this.createJSModel(name,value);const result=merge(models.get(name),value);mark(name);return result},
 updateWholeModel(model){for(const [n,v] of models)if(v===model||n===model)mark(n)},
 synchronizeModels(){api.refreshBindings?.()},
 synchronize(){this.synchronizeModels()},
 unregisterModel(name){if(window[name]===models.get(name))delete window[name];models.delete(name);mark(name)},
 createVirtualList(collection){let startIndex=0,pageSize=collection?.length??0;const v={get startIndex(){return startIndex},set startIndex(n){startIndex=Math.max(0,Math.floor(Number(n)||0));api.refreshBindings?.()},get pageSize(){return pageSize},set pageSize(n){pageSize=Math.max(0,Math.floor(Number(n)||0));api.refreshBindings?.()}};virtual.set(v,()=>Array.from(collection||[]).slice(startIndex,startIndex+pageSize));return v},
 enableImmediateLayout(enabled=true){this.immediateLayoutEnabled=!!enabled},isImmediateLayoutEnabled(){return !!this.immediateLayoutEnabled},executeImmediateLayoutSync(){return document.documentElement.getBoundingClientRect()}
});
api.models=models;api.setModel=set;api.getModel=n=>models.get(n);api.dirtyModels=dirty;api.virtualItems=v=>virtual.get(v)?.();
})();
