/* Restricted Gameface expression interpreter. No eval, Function, or ambient globals. */
(()=>{
'use strict';
const unknown=Symbol('unresolved binding'), cache=new Map();
const forbidden=new Set(['__proto__','prototype','constructor','caller','callee','arguments']);
const prec={'??':1,'||':2,'&&':3,'==':4,'!=':4,'===':4,'!==':4,'<':5,'>':5,'<=':5,'>=':5,'+':6,'-':6,'*':7,'/':7,'%':7,'**':8};
const math=Object.freeze(Object.fromEntries(['abs','floor','ceil','round','trunc','min','max','pow','sqrt','sign'].map(k=>[k,Math[k]])));
const functions=new Map();
function parse(source){
 let pos=0, tokens=[];
 while(pos<source.length){const rest=source.slice(pos),space=/^\s+/.exec(rest);if(space){pos+=space[0].length;continue}let m;
  if((m=/^\{\{([\s\S]*?)\}\}/.exec(rest))){tokens.push({k:'model',v:m[1].trim()});pos+=m[0].length;continue}
  if((m=/^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/.exec(rest))){tokens.push({k:'literal',v:m[0].slice(1,-1).replace(/\\([nrt'"\\])/g,(_,x)=>({n:'\n',r:'\r',t:'\t'}[x]??x))});pos+=m[0].length;continue}
  if((m=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest))){tokens.push({k:'literal',v:Number(m[0])});pos+=m[0].length;continue}
  if((m=/^[A-Za-z_$][\w$]*/.exec(rest))){tokens.push({k:'id',v:m[0]});pos+=m[0].length;continue}
  if((m=/^(?:===|!==|==|!=|<=|>=|&&|\|\||\?\?|\*\*|[+\-*/%<>!?:.,()[\]])/.exec(rest))){tokens.push({k:'op',v:m[0]});pos+=m[0].length;continue}throw Error('Unsupported token');
 }
 let i=0;const peek=()=>tokens[i],take=()=>tokens[i++],match=v=>peek()?.v===v&&peek()?.k==='op'?(i++,true):false,expect=v=>{if(!match(v))throw Error('Expected '+v)};
 function primary(){const t=take();if(!t)throw Error('Missing expression');let a;
  if(t.k==='literal'||t.k==='model')a=[t.k,t.v];else if(t.k==='id')a=['id',t.v];else if(t.v==='('){a=expression(0);expect(')')}else if(['!','-','+'].includes(t.v))a=['unary',t.v,primary()];else throw Error('Unexpected token');
  while(peek()){if(match('.')){const x=take();if(x?.k!=='id')throw Error('Expected member');a=['member',a,['literal',x.v]]}else if(match('[')){const x=expression(0);expect(']');a=['member',a,x]}else if(match('(')){let args=[];if(!match(')')){do{args.push(expression(0))}while(match(','));expect(')')}a=['call',a,args]}else break}return a;
 }
 function expression(min){let a=primary();while(peek()&&prec[peek().v]>=min){const op=take().v;a=['binary',op,a,expression(prec[op]+(op==='**'?0:1))]}if(min===0&&match('?')){const yes=expression(0);expect(':');a=['ternary',a,yes,expression(0)]}return a}
 const ast=expression(0);if(i!==tokens.length)throw Error('Extra tokens');return ast;
}
function get(obj,k){if(obj===unknown||obj==null||forbidden.has(String(k)))return unknown;if((typeof obj==='object'||typeof obj==='string')&&Object.hasOwn(Object(obj),k))return obj[k];return unknown}
function evaluate(ast,resolve){const [kind,a,b,c]=ast;const ev=x=>evaluate(x,resolve);
 switch(kind){case 'literal':return a;case 'model':return resolve(a);case 'id':return a==='true'?true:a==='false'?false:a==='null'?null:a==='undefined'?undefined:a==='Math'?math:unknown;
 case 'member':return get(ev(a),ev(b));case 'unary':{const v=ev(b);return v===unknown?unknown:a==='!'?!v:a==='-'?-v:+v}
 case 'ternary':{const v=ev(a);return v===unknown?unknown:ev(v?b:c)}
 case 'binary':{const x=ev(b);if(x===unknown)return unknown;if(a==='&&')return x?ev(c):x;if(a==='||')return x?x:ev(c);if(a==='??')return x??ev(c);const y=ev(c);if(y===unknown)return unknown;switch(a){case '+':return x+y;case '-':return x-y;case '*':return x*y;case '/':return x/y;case '%':return x%y;case '**':return x**y;case '==':return x==y;case '!=':return x!=y;case '===':return x===y;case '!==':return x!==y;case '<':return x<y;case '>':return x>y;case '<=':return x<=y;case '>=':return x>=y}break}
 case 'call':{const args=b.map(ev);if(args.includes(unknown))return unknown;if(a[0]==='id'){const f=functions.get(a[1]);return f?f(...args):unknown}if(a[0]==='member'){const obj=ev(a[1]),key=ev(a[2]);if(obj===math&&Object.hasOwn(math,key))return math[key](...args);if(typeof obj==='number'&&key==='toFixed')return obj.toFixed(...args);if(typeof obj==='string'&&['toLowerCase','toUpperCase','trim','includes','startsWith','endsWith','slice'].includes(key))return String.prototype[key].apply(obj,args)}return unknown}
 }return unknown;
}
function compile(text){text=String(text).trim();if(cache.has(text))return cache.get(text);let ast;try{ast=parse(text)}catch{}const fn=resolve=>{try{return ast?evaluate(ast,resolve):text.includes('{{')?unknown:text}catch{return unknown}};if(cache.size>=8192)cache.clear();cache.set(text,fn);return fn}
window.OreExpression={unknown,compile,register(name,fn){functions.set(name,fn)}};
})();
