// Rebuild a week from its approved sessions when remote planning is unavailable.
export function backupWorkout245(error, validation, request, dates) {
  const {preservedPlan, candidates, expectedTrainingDays, editDate, completedDates = [], requestedExerciseIds = [], requiredExerciseGroups = [], context} = validation;
  const temporary = ['AI_CONFIG','AI_RATE_LIMIT','AI_TIMEOUT','AI_NETWORK','AI_BUSY','AI_INCOMPLETE','AI_FORMAT','WORKOUT_FORMAT','AI_NOT_CONFIGURED','AI_RESPONSE'];
  const text = JSON.stringify([request, context.profile.criteria, context.need, context.records.map(r=>r.trainingNote||r.note||'')]).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const automatic = validation.automaticRefresh===true && !editDate && completedDates.length>0;
  const ruled=validation.rulesVersion===249;
  if (!temporary.includes(error.code) || (!ruled && (preservedPlan?.status !== 'ready' || (!editDate && !automatic))) || preservedPlan?.status==='needs_review' || completedDates.includes(editDate) || /dolor|lesion|cirug|rehabilit|mareo|pecho oprimido|embaraz|fractura|evitar|no puedo|contraindica|prohibid/.test(text)) throw error;
  const byId = new Map(candidates.map(x=>[x.id,x]));
  const focusIds = [...new Set([...requestedExerciseIds, ...requiredExerciseGroups.map(group=>group.find(id=>byId.has(id)))])];
  if ((!ruled && !focusIds.length && !automatic && !validation.volumeFloor) || focusIds.length>8 || focusIds.some(id=>!byId.has(id))) throw error;
  const sessions = new Set(editDate?[...completedDates,editDate]:completedDates);
  const preferred = Array.from({length:expectedTrainingDays},(_,i)=>dates[Math.floor(i*7/expectedTrainingDays)]);
  for (const date of [...preferred,...dates]) if(sessions.size<expectedTrainingDays)sessions.add(date);
  if(sessions.size!==expectedTrainingDays) throw error;
  const seen = new Map(), lastDay = new Map();
  function record(id,index){seen.set(id,(seen.get(id)||0)+1);for(const m of byId.get(id)?.muscles||[])lastDay.set(m,index);}
  const target=validation.volumeFloor?context.trainingEvidence?.targetSets:null;
  const example = id=>(preservedPlan?.days||[]).flatMap(d=>d.exercises).find(e=>e.id===id);
  const exercise = id=>{const prev=example(id);return {id,sets:target?Math.min(4,Math.ceil(target/Math.ceil(target/3))):Math.min(prev?.sets||2,4),reps:prev?.reps||[8,12],rir:prev?.rir||3,restSeconds:prev?.restSeconds||90,cue:'Movimiento controlado.',progression:'Revisa la técnica y anota las repeticiones realizadas.'};};
  const days=dates.map((date,i)=>{
    if(completedDates.includes(date)){const day=context.trainingEvidence?.recentSessions.find(x=>x.date===date);for(const [name] of day?.movements||[]){const ref=context.records.find(r=>r.exercise===name);const item=byId.get(ref?.catalogId)||candidates.find(e=>e.name.toLowerCase()===name.toLowerCase());if(item)record(item.id,i);else for(const [pattern,muscle] of [[/press.*(banca|superior|declinado)|apertura/i,'chest'],[/tr[ií]ceps/i,'triceps'],[/hombro/i,'shoulders'],[/abdominal/i,'abdominals']])if(pattern.test(name))lastDay.set(muscle,i);}const kept=preservedPlan.days[i];if(!day)for(const e of kept.exercises)record(e.id,i);return kept;}
    if(!sessions.has(date))return {date,type:'rest',title:'Recuperación',reason:'Día sin sesión de fuerza programada.',exercises:[]};
    let ids=focusIds;
    if(date!==editDate||!focusIds.length){
      const score=e=>(seen.get(e.id)||0)*5+(e.muscles||[]).reduce((s,m)=>s+(lastDay.get(m)===i-1?4:0),0)+(focusIds.includes(e.id)?2:0);
      const choices=candidates.filter(e=>!e.userDefined).sort((a,b)=>score(a)-score(b));
      ids=(automatic||ruled)&&date===preferred.find(d=>sessions.has(d)&&!completedDates.includes(d))?[...focusIds]:[];const muscles=new Set(ids.map(id=>byId.get(id)?.muscles?.[0]));
      for(const e of choices){const m=e.muscles?.[0];if(muscles.has(m)||ids.includes(e.id))continue;muscles.add(m);ids.push(e.id);if(ids.length>=(target?Math.min(8,Math.ceil(target/3)):3))break;}
      // Fill a longer session even when compatible equipment provides fewer distinct muscle groups.
      const desired=target?Math.min(8,Math.ceil(target/3)):3;
      for(const e of choices){if(ids.length>=desired)break;if(!ids.includes(e.id))ids.push(e.id);}
      if(!ids.length)throw error;
    }
    for(const id of ids)record(id,i);
    return {date,type:'training',title:date===editDate?'Sesión solicitada':'Fuerza general',reason:date===editDate?'Incluye los ejercicios pedidos para este día.':'Alterna grupos musculares con las sesiones anteriores.',exercises:ids.map(exercise)};
  });
  return {status:'ready',summary:'Semana reorganizada con tu catálogo y la tabla guardada.',adaptation:'Los servicios de IA estaban ocupados. VERA ha usado sus reglas de distribución para distribuir las sesiones pendientes a partir de los registros y del material disponible. Revisa las series y repeticiones propuestas.',days};
}
