import assert from 'node:assert/strict'
globalThis.addEventListener=()=>{}
const {fighter,duel,throwStep}=await import('./fight.js')
function trial(action,defense='',distance=.8){
 const a=fighter(0,4,0),b=fighter(0,4+distance,Math.PI)
 for(let i=0;i<60;i++){
  duel(a,b,{dx:0,dz:0,action:i===0?action:''},1/60,()=>false)
  duel(b,a,{dx:0,dz:0,action:i===0?defense:'',block:defense==='block'},1/60,()=>false)
  throwStep(b,a)
 }
 return b
}
assert.equal(trial('punch').hp,88)
assert.equal(trial('kick').hp,79)
assert.equal(trial('kick','block').hp,98)
assert.equal(trial('punch','dodge').hp,100)
assert.equal(trial('grab','block').move,'down')
assert.equal(trial('grab').hp,76)
assert.equal(trial('punch','',1.5).hp,100)
