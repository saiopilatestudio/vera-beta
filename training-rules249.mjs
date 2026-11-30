import {ServiceError} from './ai-provider.mjs';

const groups={chest:'Pecho',triceps:'Tríceps',back:'Espalda',biceps:'Bíceps',quads:'Cuádriceps',hamstrings:'Isquiotibiales',calves:'Gemelos',shoulders:'Hombros',core:'Abdomen',glutes:'Glúteos',forearms:'Antebrazos',adductors:'Aductores',abductors:'Abductores'};
const category={chest:'chest',triceps:'triceps',lats:'back','middle back':'back','lower back':'back',traps:'back',biceps:'biceps',forearms:'forearms',quadriceps:'quads',hamstrings:'hamstrings',calves:'calves',adductors:'adductors',abductors:'abductors',shoulders:'shoulders',abdominals:'core',glutes:'glutes'};
const groupOf=item=>category[(item.primaryMuscles||item.muscles||[])[0]];
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const fail=message=>{throw new ServiceError(message,422,'WORKOUT_RULE');};
const total=(day,metric)=>day.exercises.reduce((n,e)=>n+(metric==='sets'?e.sets:e.sets*e.reps[0]),0);

export function applyTrainingRules249(plan,{pool,previous,completedDates,editDate,request,required,explicit,profile,reduced,recentSessions=[]}){
 if(plan.status!=='ready')return plan;
 const items=new Map(pool.map(i=>[i.id,i]));
 const byGroup=new Map();
 for(const item of pool){const group=groupOf(item);if(!group)continue;if(!byGroup.has(group))byGroup.set(group,[]);byGroup.get(group).push(item);}
 const days=plan.days;
 const monday=days[0];
 if(monday.type==='rest'&&!completedDates.includes(monday.date)){
  const donor=days.find(d=>d.type==='training'&&!completedDates.includes(d.date)&&d.date!==editDate);
  if(!donor)fail('El lunes ya no cabe en la semana sin cambiar una sesión realizada o el día solicitado.');
  const firstDate=monday.date,otherDate=donor.date,rest={...monday};Object.assign(monday,donor,{date:firstDate});Object.assign(donor,rest,{date:otherDate});
 }
 const split=[['chest','triceps'],['back','biceps'],['quads','hamstrings'],['shoulders','core'],['glutes','calves']];
 let index=0;
 const lastWorked=new Map();
 const byName=new Map(pool.map(item=>[normalize(item.name),groupOf(item)]));
 function remember(date,names){
  for(const name of names){
   const base=normalize(name);
   const g=byName.get(base)||(/press.*(banca|superior|declinado)|apertura/.test(base)?'chest':/triceps/.test(base)?'triceps':/sentadilla|prensa de piernas/.test(base)?'quads':null);
   if(g)lastWorked.set(g,date);
  }
 }
 for(const session of [...recentSessions].sort((a,b)=>a.date.localeCompare(b.date)))if(session.date<monday.date)remember(session.date,session.movements.map(m=>m[0]));
 const floors={...previous?.volumeTargets};
 const weightTargets={...previous?.weightTargets};
 for(const day of days){
  if(day.type!=='training')continue;
  const slot=index++;
  if(completedDates.includes(day.date)){
   const actual=recentSessions.find(s=>s.date===day.date);
   remember(day.date,actual?actual.movements.map(m=>m[0]):day.exercises.map(e=>e.name));
   continue;
  }
  const latest=pair=>Math.max(...pair.map(group=>lastWorked.has(group)?Date.parse(lastWorked.get(group)):0));
  const options=[...split.slice(slot%split.length),...split.slice(0,slot%split.length)];
  const preferred=options.filter(pair=>pair.every(group=>(byGroup.get(group)||[]).length>=4)).sort((a,b)=>latest(a)-latest(b))[0]||options[0];
  const specified=day.date===editDate?Object.entries(groups).filter(([,name])=>normalize(request).includes(normalize(name))).map(([group])=>group):[];
  const original=day.exercises;
  const locked=original.filter(e=>required.includes(e.id));
  const focus=day===monday?['chest','triceps']:[...new Set([...locked.map(e=>groupOf(items.get(e.id)||{})),...specified,...preferred].filter(Boolean))].slice(0,2);
  if(specified.some(group=>!focus.includes(group)))fail('Los grupos solicitados no caben juntos con los objetivos de ese día.');
  for(const group of focus)lastWorked.set(group,day.date);
  if(locked.some(e=>!focus.includes(groupOf(items.get(e.id)||{}))))fail('Los ejercicios elegidos no caben en los dos grupos de esta sesión. Reparte la petición entre varios días.');
  const movements=[];
  for(const group of focus){
   const preferredIds=[...locked,...original].map(e=>e.id);
   const available=byGroup.get(group)||[];
   const names=new Set(),ids=[];
   for(const id of [...preferredIds,...available.map(e=>e.id)]){
    const item=items.get(id);
    if(!item||groupOf(item)!==group||names.has(normalize(item.name)))continue;
    names.add(normalize(item.name));ids.push(id);
    if(ids.length===4)break;
   }
   if(ids.length<4)fail('Faltan ejercicios distintos de '+groups[group]+' compatibles con tu material. Revisa el equipo de tu perfil.');
   for(const id of ids){
    const found=original.find(e=>e.id===id);if(found){movements.push({...found,group:groups[group]});continue;}
    const item=items.get(id);
    movements.push({id,name:item.name,group:groups[group],equipment:item.equipment||'sin material',sets:2,reps:[8,12],rir:3,restSeconds:90,cue:'Controla el recorrido y ajusta la posición inicial.',progression:'Registra tus repeticiones y esfuerzo antes de ajustar la carga.',previous:null});
   }
  }
  if(locked.some(e=>!movements.some(m=>m.id===e.id)))fail('La sesión no admite todos los ejercicios seleccionados con la distribución solicitada.');
  const baseline=!reduced&&/m[uú]scul|masa|hipertrof/i.test(profile?.goal||'')?Math.min(24,Math.floor(Number(profile.time||45)/3)):movements.length;
  const target=Math.min(24,Math.max(movements.length,baseline,total(day,'sets'),floors[day.date]?.sets||0));
  for(const e of movements)e.sets=1;
  for(let i=movements.length;i<target;i++)movements[(i-movements.length)%movements.length].sets++;
  day.exercises=movements;
  if(floors[day.date]?.reps){let i=0;while(total(day,'reps')<floors[day.date].reps){const e=movements[i++%movements.length];if(i>movements.length*30)break;if(e.reps[0]<30)e.reps=[e.reps[0]+1,Math.max(e.reps[0]+1,e.reps[1])];}}
day.title=focus.map(g=>groups[g]).join(' y ');day.reason='Cuatro ejercicios distintos por grupo principal.';
 }
 if(explicit&&editDate&&previous){
  const old=previous.days.find(d=>d.date===editDate),day=days.find(d=>d.date===editDate);
  if(!old||!day||completedDates.includes(editDate)||day.type!=='training')fail('Ese día no tiene una sesión pendiente que se pueda modificar.');
  const text=request.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/\b(?:kg|kilos?|kilogramos?)\b/.test(text)){
   const amount=text.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?|kilogramos?)/);
   const matches=day.exercises.filter(e=>text.includes(normalize(e.name)));
   if(!amount||matches.length!==1)fail('Indica el nombre del ejercicio tal como aparece y el peso objetivo, por ejemplo «Press de banca con mancuernas a 24 kg».');
   const exercise=matches[0],prior=weightTargets[editDate]?.[exercise.id]??exercise.previous?.enteredKg;
   const absolute=/\ba\s+\d/.test(text);
   if(!absolute&&!Number.isFinite(prior))fail('Indica el peso objetivo con «a … kg». Este ejercicio todavía no tiene una carga de referencia.');
   const delta=Number(amount[1].replace(',','.'));
   const reducing=/\b(?:baja|reduce|disminuye|quita|resta)\b/.test(text);
   const value=absolute?delta:prior+(reducing?-delta:delta);
   if(value<=0||value>2000||value===prior)fail('La carga debe ser válida y distinta de la anterior.');
   weightTargets[editDate]={...weightTargets[editDate],[exercise.id]:value};
   exercise.requestedKg=value;plan.adaptation=exercise.name+' · carga solicitada: '+value+' kg.';
  }else if(/(?:aument|sub[ei]|mas (?:carga|intensidad|volumen|series)|increment)/.test(text)){
   if(/\b(?:kg|kilos?|kilogramos?|peso)\b/.test(text))fail('Para cambiar kilos, indica la carga de cada ejercicio al registrar sus series. La tabla ajusta series y repeticiones.');
   const before=total(old,'sets');
   while(total(day,'sets')<=before&&total(day,'sets')<24){const e=day.exercises.reduce((a,b)=>a.sets<=b.sets?a:b);e.sets++;}
   if(total(day,'sets')<=before){
    const floor=total(old,'reps');
    while(total(day,'reps')<=floor){const e=day.exercises.find(x=>x.reps[0]<30);if(!e)fail('Esta sesión ya está en el límite de la tabla.');e.reps=[e.reps[0]+1,Math.max(e.reps[0]+1,e.reps[1])];}
    plan.adaptation=editDate+' · Repeticiones mínimas de la sesión: '+floor+' → '+total(day,'reps')+'.';
   }else plan.adaptation=editDate+' · Series propuestas: '+before+' → '+total(day,'sets')+'.';
   floors[editDate]={sets:total(day,'sets'),reps:total(day,'reps')};
  }
  const prescription=d=>JSON.stringify(d.exercises.map(e=>[e.id,e.sets,e.reps,e.rir,e.restSeconds,e.requestedKg]));
  if(prescription(old)===prescription(day))fail('La propuesta repite exactamente la sesión guardada. La tabla sigue igual.');
 }
 plan.summary='Semana organizada por grupos musculares. Los lunes empiezan con pecho y tríceps.';
 if(!explicit||!editDate)plan.adaptation='Revisa los ejercicios y las series de cada día.';
 for(const day of days)if(!completedDates.includes(day.date))for(const e of day.exercises){const kg=weightTargets[day.date]?.[e.id];if(Number.isFinite(kg))e.requestedKg=kg;}
 plan.weightTargets=weightTargets;plan.volumeTargets=floors;plan.rulesVersion=249;
 return plan;
}
