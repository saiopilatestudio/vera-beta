// Actual server routes + profile/journal persistence; only upstream Groq is mocked.
import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
const dir=await mkdtemp(join(tmpdir(),'vera-workouts-http24-'));Object.assign(process.env,{VERA_WORKOUT_DAILY_LIMIT:'20',HOST:'127.0.0.1',PORT:'0',VERA_DB:join(dir,'db.sqlite'),TURSO_DATABASE_URL:'',TURSO_AUTH_TOKEN:'',RENDER:'',GROQ_API_KEY:'test-groq',GEMINI_API_KEY:'test-gemini',GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'test-secret',GOOGLE_REDIRECT_URI:'https://vera-beta.onrender.com/auth/google/callback'});
const realFetch=globalThis.fetch,contexts=[];let calls=0,invalid=false,delay=0,started=null;
globalThis.fetch=async(url,options)=>{assert.match(String(url),/^https:\/\/api.groq.com\/openai\/v1\/chat\/completions$/);const payload=JSON.parse(options.body),input=JSON.parse(payload.messages.at(-1).content);assert.equal(payload.response_format.type,'json_schema');assert.equal(payload.response_format.json_schema.strict,true);contexts.push(input);calls++;started?.();if(delay)await new Promise(r=>setTimeout(r,delay));const value={status:'ready',summary:'Tres sesiones para tu material y disponibilidad.',adaptation:'Inicio conservador; propuestas separadas de los registros realizados.',days:input.dates.map((date,index)=>({date,type:[0,2,4].includes(index)?'training':'rest',title:[0,2,4].includes(index)?'Fuerza general':'Recuperación',reason:'Distribución adaptada al perfil.',exercises:[0,2,4].includes(index)?[{id:input.catalog[0].id,sets:2,reps:[8,12],rir:3,restSeconds:90,cue:'Movimiento controlado.',progression:'Primero mejora técnica y repeticiones.',...(invalid?{kg:90}:{})}]:[]}))};return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]});};
const {server}=await import('../server.mjs'),{db,rows}=await import('../storage.mjs');if(!server.listening)await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port,week='2026-11-23';
async function post(path,body,token){const response=await realFetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});return {status:response.status,retryAfter:response.headers.get('retry-after'),data:await response.json()};}
const quota=async uid=>(await rows('SELECT n FROM workout_quota24 WHERE uid=?',uid))[0]?.n||0;
try{
 const alice=(await post('/register',{email:'workout-a@example.invalid',password:'test-only-password24',adult:true,notice:'beta-3'})).data,bob=(await post('/register',{email:'workout-b@example.invalid',password:'test-only-password24',adult:true,notice:'beta-3'})).data;
 assert.equal((await post('/workouts/weekly',{week})).status,401);assert.equal((await post('/workouts/weekly',{week},alice.token)).status,403);
 for(const user of [alice,bob])await rows('INSERT INTO google_links23 VALUES(?,?,?,?)',user.id,user.id,'test@example.invalid',Date.now());
 assert.equal((await post('/workouts/weekly',{week},alice.token)).status,422);assert.equal(calls,0);assert.equal(await quota(alice.id),0);
 const profile={introduced:true,goal:'Ganar masa muscular',level:'Principiante',days:3,time:'Tarde',eq:['Mancuernas']};const saved=await post('/profile-sync',{updates:Object.entries(profile).map(([key,value])=>({field:'profile.'+key,rev:0,value}))},alice.token);assert.equal(saved.status,200);assert.equal(saved.data.accepted.length,6);
 await rows('INSERT INTO quota(uid,day,n) VALUES(?,?,?)',alice.id,new Date().toISOString().slice(0,10),100000);
 const first=await post('/workouts/weekly',{week},alice.token);assert.equal(first.status,200);assert.equal(first.data.cached,false);assert.equal(first.data.plan.days.length,7);assert.equal(first.data.plan.days.filter(d=>d.type==='training').length,3);assert.equal(first.data.plan.days[0].exercises[0].previous,null);assert.equal(await quota(alice.id),1);assert.equal(calls,1);assert.equal((await rows('SELECT count(*) AS n FROM diary_sync WHERE uid=?',alice.id))[0].n,0);
 assert.equal((await post('/workouts/weekly',{week},alice.token)).data.cached,true);assert.equal((await post('/workouts/weekly',{week,readOnly:true},alice.token)).data.cached,true);assert.equal(calls,1);assert.equal(await quota(alice.id),1);
 const other=await post('/workouts/weekly',{week,readOnly:true},bob.token);assert.equal(other.status,200);assert.equal(other.data.plan,null);assert.equal(await quota(bob.id),0);
 const exercise=first.data.plan.days[0].exercises[0],record={id:'actual-a',kind:'Entrenamiento',date:'2026-11-20',exercise:exercise.name,kg:20,reps:[8,9],rir:3};assert.equal((await post('/diario',{updates:[{id:record.id,rev:0,record}]},alice.token)).status,200);
 await post('/diario',{updates:[{id:'bob-only',rev:0,record:{...record,id:'bob-only',note:'bob-only-secret',kg:999}}]},bob.token);
 assert.equal((await post('/workouts/weekly',{week,readOnly:true},alice.token)).data.stale,true);assert.equal(calls,1);
 const updated=await post('/workouts/weekly',{week},alice.token);assert.equal(updated.status,200);assert.ok(JSON.stringify(contexts.at(-1)).includes('actual-a'));assert.ok(!JSON.stringify(contexts.at(-1)).includes('bob-only'));assert.equal(updated.data.plan.days[0].exercises[0].previous.kg,20);assert.equal((await rows('SELECT count(*) AS n FROM diary_sync WHERE uid=?',alice.id))[0].n,1,'Plan generation never writes performed workouts');
 // 2.4.9 PDA: a repeated upstream proposal must still produce a real prescribed difference.
 const generate249=async extra=>{
  const answer=await post('/workouts/weekly',{week,rulesVersion:249,...extra},alice.token);
  assert.equal(answer.status,200,JSON.stringify(answer.data));return answer.data.plan;
 };
 const first249=await generate249({});
 assert.equal(first249.days[0].title,'Pecho y Tríceps');
 const catalog=JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../www/exercises.json',import.meta.url),'utf8'));
 const primary=id=>catalog.find(x=>x.id===id)?.primaryMuscles[0];
 const split=first249.days[0].exercises.map(e=>primary(e.id));
 assert.deepEqual(split,['chest','chest','chest','chest','triceps','triceps','triceps','triceps']);
 const edited=await generate249({request:'Aumenta la carga de ejercicios el lunes',editDate:'',editBase:first249.generatedAt});
 const sets=p=>p.days[0].exercises.reduce((n,e)=>n+e.sets,0);
 assert.ok(sets(edited)>sets(first249));assert.match(edited.adaptation,/→/);
 assert.deepEqual((await generate249({readOnly:true})).days,edited.days);
 const second=await generate249({request:'Aumenta la carga de ejercicios el lunes',editDate:'',editBase:edited.generatedAt});
 assert.ok(sets(second)>sets(edited));
 for(const d of first249.days)for(const e of d.exercises){assert.ok(e.sets>=3&&e.sets<=4);assert.equal(e.setReps.length,e.sets);}
 assert.ok(first249.days[0].exercises.some(e=>e.setReps.join('/')==='10/10/10'));
 assert.ok(second.days[0].exercises.some(e=>e.setReps.join('/')==='12/12/10/8'));
 const chosen=second.days[0].exercises[0];
 const weighted=await generate249({request:'Sube '+chosen.name+' a 24 kg el lunes',editDate:week,editBase:second.generatedAt});
 assert.equal(weighted.days[0].exercises.find(e=>e.id===chosen.id).requestedKg,24);
 assert.equal((await generate249({readOnly:true})).days[0].exercises.find(e=>e.id===chosen.id).requestedKg,24);
 const pyramid=await generate249({request:'El lunes haz 4 x 12 12 10 8',editDate:week,editBase:weighted.generatedAt});
 for(const e of pyramid.days[0].exercises)assert.deepEqual(e.setReps,[12,12,10,8]);
 const fixed=await generate249({request:'El lunes haz 3x10',editDate:week,editBase:pyramid.generatedAt});
 for(const e of fixed.days[0].exercises)assert.deepEqual(e.setReps,[10,10,10]);
 assert.deepEqual((await generate249({readOnly:true})).days,fixed.days);
 const next=fixed.days.find(d=>d.type==='training'&&d.date!==week);
 const selected=[fixed.days[0].exercises[1].id,fixed.days[0].exercises[0].id];
 const custom={name:'Mi ejercicio por repeticiones',measurement:'repetitions',equipment:'dumbbell'};
 const manual=await generate249({replaceDay:true,exerciseIds:selected,customExercises:[custom],editDate:next.date,editBase:fixed.generatedAt,request:'Sustituir la sesión por mi selección'});
 const swapped=manual.days.find(d=>d.date===next.date);
 assert.deepEqual(swapped.exercises.slice(0,2).map(e=>e.id),selected);
 assert.equal(swapped.exercises[2].name,custom.name);assert.equal(swapped.exercises.length,3);
 assert.deepEqual((await generate249({readOnly:true})).days,manual.days);
 assert.ok(manual.days.filter(d=>d.date>next.date&&d.type==='training').every(d=>!d.title.includes('Pecho')));
 console.log('PASS four unique chest and triceps movements, Monday, real edit, repeat and read-back');
}finally{globalThis.fetch=realFetch;await new Promise(r=>server.close(r));db.close();await rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:100});}
