/* Adapt browser text editing to the original Ore UI native keyboard events. */
(()=>{
'use strict';
const api=window.oreui, previous=new WeakMap(), composing=new WeakSet();
function field(e){const el=e.composedPath()[0];return el instanceof HTMLTextAreaElement||el instanceof HTMLInputElement&&['text','search','password','email','url','tel','number'].includes(el.type)?el:null}
function diff(old,next){let start=0,end=0;while(start<old.length&&start<next.length&&old[start]===next[start])start++;while(end<old.length-start&&end<next.length-start&&old[old.length-1-end]===next[next.length-1-end])end++;return {addedChars:next.slice(start,next.length-end),removedChars:old.slice(start,old.length-end),invalidChars:'',index:start}}
function changed(el){const next=el.value,old=previous.get(el)??'';previous.set(el,next);if(old!==next)api.emit('core:keyboard:changed',diff(old,next))}
window.addEventListener('focusin',e=>{const el=field(e);if(el)previous.set(el,el.value)},true);
window.addEventListener('beforeinput',e=>{const el=field(e);if(el&&!composing.has(el))previous.set(el,el.value)},true);
window.addEventListener('compositionstart',e=>{const el=field(e);if(el){previous.set(el,el.value);composing.add(el)}},true);
window.addEventListener('compositionend',e=>{const el=field(e);if(el){composing.delete(el);changed(el)}},true);
window.addEventListener('input',e=>{const el=field(e);if(el&&!e.isComposing&&!composing.has(el))changed(el)},true);
window.addEventListener('keydown',e=>{const el=field(e);if(!el||e.isComposing||composing.has(el)||e.repeat)return;if(e.key==='Enter'&&el instanceof HTMLInputElement){e.preventDefault();api.emit('core:keyboard:submitted')}else if(e.key==='Escape'){api.emit('core:keyboard:dismissed')}},true);
})();
