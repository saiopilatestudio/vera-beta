import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../www/catalog6.js',import.meta.url),'utf8');
const ctx=vm.createContext({exerciseRows:[]});
vm.runInContext(source,ctx);
const recipe=ctx.dishEstimate250('mollete con jamón');
assert.equal(recipe.facts.kcal,284);
assert.equal(recipe.portion,110);
assert.equal(ctx.dishEstimate250('pan'),null);
const widths=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'];
function sample(code,parity){
 const digits=code.length===13?code.slice(1):code;
 const half=digits.length/2;
 const bars=[...'111'];
 for(let i=0;i<digits.length;i++){
  if(i===half)bars.push(...'11111');
  const group=[...widths[digits[i]]];if(parity[i]==='G')group.reverse();bars.push(...group);
 }
 bars.push(...'111');return bars.map(n=>({n:Number(n)*3}));
}
for(const [ean,parity] of [['4006381333931','LGLLGG'],['96385074','LLLL']]){
 assert.equal(ctx.decodeRuns250(sample(ean,parity),ean.length),ean);
}
console.log('PASS prepared dish portion, EAN-13, EAN-8');
