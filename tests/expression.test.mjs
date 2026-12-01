import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({window:{}});vm.runInContext(readFileSync(new URL('../runtime/gameface/expression.js',import.meta.url),'utf8'),ctx);
const e=ctx.window.OreExpression;const data={model:{x:3,list:[{name:'A'},{name:'B'}]},index:1};const resolve=p=>p.split('.').reduce((a,k)=>a?.[k],data)??e.unknown;
for(const [source,expected] of [['{{model.x}} * 2 + 1',7],['({{model.x}} + 2) * 3',15],['{{model.x}}>2 ? "yes" : "no"','yes'],['Math.pow({{model.x}},2)',9],['{{model.x}}.toFixed(2)','3.00'],['{{model.list}}[{{index}}].name','B'],['false && {{missing}}',false],['true || {{missing}}',true],['!({{model.x}} < 3)',true],["'a'+'b'",'ab']])test(source,()=>assert.equal(e.compile(source)(resolve),expected));
test('ambient globals and constructor access blocked',()=>{for(const s of ['window.location','{{model}}.constructor','Math.constructor','{{model.x}}.constructor()','fetch("https://example.com")'])assert.equal(e.compile(s)(resolve),e.unknown)});
