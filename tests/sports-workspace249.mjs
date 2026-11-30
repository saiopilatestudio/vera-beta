import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const controls={}, saved=[], messages=[];
const element=id=>controls[id]??={value:'',textContent:'',checked:false};
const ctx=vm.createContext({console,$:element,areaPage:()=>'',setInterval(){},document:{addEventListener(){}},window:{VeraNative:{exportDocument249:(n,v)=>saved.push([n,v])}},s:{logs:[]},msg:m=>messages.push(m),safe:v=>String(v??''),persistVeraState(){},save(){},render(){},day:d=>d?d.toISOString().slice(0,10):'2026-11-30',uid:()=> 'uid249',Math,Date,selectField:()=>'',field:()=>'',workoutPlan24:null,tab:'',sessionStorage:{veraUser:'a',veraToken:'t'},sameVeraSession:()=>true,monday21:()=> '2026-11-30'});
vm.runInContext(await readFile(new URL('../www/session13.js',import.meta.url),'utf8').then(s=>s.slice(0,s.indexOf('const rirHelp14'))),ctx);
vm.runInContext(await readFile(new URL('../www/sport-workspace249.js',import.meta.url),'utf8'),ctx);
const run=v=>vm.runInContext(v,ctx);
const set=(id,value)=>element(id).value=value;
const parse=v=>JSON.parse(JSON.stringify(v));
const items=run("VeraTrainingDesk249.parse('A | 3 | 10 | 60 | G | Mancuernas\\nB | 2 | 8 | 90 | G | Barra')");
ctx.items=items;
assert.deepEqual(parse(run('VeraTrainingDesk249.sequence(items)')).map(v=>[v.i,v.round]),[[0,1],[1,1],[0,2],[1,2],[0,3]]);
assert.throws(()=>run("VeraTrainingDesk249.parse('Un ejercicio | -1 | 10 | 60')"));
set('sessionLines249','A | 3 | 10 | 60 | G | Mancuernas\nB | 2 | 8 | 90 | G | Barra');set('limitMinutes249','5');set('limitEquipment249','Mancuernas');set('limitIntensity249','Habitual');run('VeraTrainingDesk249.adapt()');
assert.match(element('sessionLines249').value,/A \| 2 \| 10/);assert.doesNotMatch(element('sessionLines249').value,/Barra/);
set('sessionTitle249','Prueba');run('VeraTrainingDesk249.template()');run('VeraTrainingDesk249.template()');assert.equal(ctx.s.templates249.length,1);run('VeraTrainingDesk249.template(true)');assert.equal(JSON.parse(saved.at(-1)[1]).format,'vera-rutina');
set('cycleGoal249','Progresar');set('cycleDate249','2026-11-30');set('cycleWeeks249','4');run('VeraCycle249.create()');assert.equal(ctx.s.trainingCycles249[0].phases.at(-1).week,'2026-12-21');assert.equal(ctx.s.trainingCycles249[0].phases.at(-1).phase,'Descarga');
const base={kind:'Entrenamiento',date:'2026-11-30',exercise:'Remo',reps:[10],kg:20,loadMode:'total',loadSchema:2};
ctx.s.logs.push({...base,id:'a'},{...base,id:'b'},{...base,id:'prep',setType:'Calentamiento'});
assert.equal(run('trainingVolume14(s.logs)'),400);assert.equal(run('trainingVolume14(s.logs,true)'),600);
assert.equal(run('VeraStrength249.progression(s.logs.slice(0,2),10,2.5,60).kg'),22.5);assert.equal(run('VeraStrength249.progression([],10,2.5,60).kg'),undefined);
set('barTarget249','60');set('bar249','20');set('plateStock249','10x1,5x2');run('VeraStrength249.plates()');assert.match(element('platesResult249').textContent,/60 kg/);
set('reportFrom249','2026-11-30');set('reportTo249','2026-11-30');set('reportKind249','Fuerza');ctx.s.logs[0].note='private note';
run('VeraSports249.report(true)');assert.match(saved.at(-1)[1],/Carga \(kg\)/);assert.doesNotMatch(saved.at(-1)[1],/private note/);
const start=Date.UTC(2026,10,29,10);
ctx.ride={start,sport:'cycling',distanceMeters:2000,durationSeconds:400,energyKcal:97};
const tcx=run('VeraSports249.tcx(ride)');assert.match(tcx,/<Calories>97<\/Calories>/);assert.doesNotMatch(tcx,/<Position>/);
assert.throws(()=>run('VeraSports249.tcx({...ride,energyKcal:undefined})'),/CSV/);
run("VeraRest249.begin('a',90)");assert.ok(ctx.s.restEnds13>Date.now());run('VeraRest249.toggle()');assert.equal(ctx.s.restClock249.start,0);assert.equal(ctx.s.restEnds13,0);run('VeraRest249.toggle()');run('VeraRest249.stop()');assert.equal(ctx.s.logs[0].actualRestSeconds,0);
console.log('PASS grouped sets, local scope, template versioning, multiweek phases, progression, comparable volume, plates, CSV privacy, TCX and rest pause/resume.');


const {createClient}=await import('@libsql/client');
const {installWorkoutHistory249,workoutHistory249}=await import('../workout-history249.mjs');
const db=createClient({url:':memory:'});
try{
 await db.execute('CREATE TABLE workout_weeks24(uid TEXT,week TEXT,signature TEXT,request TEXT,plan TEXT,PRIMARY KEY(uid,week))');
 await installWorkoutHistory249(db);
 const args={week:'2026-11-30',uid:'user',db,contextDigest:'context',fail:(m,status,code)=>Object.assign(new Error(m),{status,code})};
 const old={week:args.week,rulesVersion:249,contextDigest:'context',summary:'A',adaptation:'A',days:[{date:args.week,title:'A',exercises:[]}]};
 const next={...old,summary:'B',days:[{date:args.week,title:'B',exercises:[]}]};
 const current=()=>db.execute({sql:'SELECT * FROM workout_weeks24 WHERE uid=? AND week=?',args:[args.uid,args.week]}).then(r=>r.rows[0]);
 await db.execute({sql:'INSERT INTO workout_weeks24 VALUES(?,?,?,?,?)',args:[args.uid,args.week,'sig-a','A',JSON.stringify(old)]});
 await db.execute({sql:'UPDATE workout_weeks24 SET plan=?,signature=?',args:[JSON.stringify(next),'sig-b']});
 const listing=await workoutHistory249({...args,input:{history249:true},current:await current()});assert.equal(listing.versions.length,1);
 const body={restore249:listing.versions[0].id,base249:listing.base};
 await assert.rejects(workoutHistory249({...args,contextDigest:'changed',input:body,current:await current()}),/registros/);
 const other=await workoutHistory249({...args,uid:'other',input:{history249:true},current:null});assert.equal(other.versions.length,0);
 const restored=await workoutHistory249({...args,input:body,current:await current()});assert.equal(restored.plan.summary,'A');
 await assert.rejects(workoutHistory249({...args,input:body,current:await current()}),/comparar/);
 console.log('PASS atomic version history, account isolation, CAS and stale-context protection.');
}finally{db.close();}

