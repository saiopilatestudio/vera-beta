import {createHash} from 'node:crypto';

const keyFor=row=>createHash('sha256').update(row.signature+'\n'+row.plan).digest('hex');

export async function installWorkoutHistory249(db){
  await db.execute('CREATE TABLE IF NOT EXISTS workout_history249(id INTEGER PRIMARY KEY AUTOINCREMENT,uid TEXT NOT NULL,week TEXT NOT NULL,stamp TEXT NOT NULL,signature TEXT NOT NULL,request TEXT NOT NULL,plan TEXT NOT NULL)');
  await db.execute('CREATE INDEX IF NOT EXISTS workout_history249_lookup ON workout_history249(uid,week,id)');
  await db.execute(`CREATE TRIGGER IF NOT EXISTS workout_history249_previous BEFORE UPDATE OF plan ON workout_weeks24
    WHEN OLD.plan<>NEW.plan BEGIN
    INSERT INTO workout_history249(uid,week,stamp,signature,request,plan) VALUES(OLD.uid,OLD.week,strftime('%Y-%m-%dT%H:%M:%fZ','now'),OLD.signature,OLD.request,OLD.plan);
    DELETE FROM workout_history249 WHERE uid=OLD.uid AND week=OLD.week AND id NOT IN
     (SELECT id FROM workout_history249 WHERE uid=OLD.uid AND week=OLD.week ORDER BY id DESC LIMIT 16);
    END`);
}

export async function workoutHistory249({db,uid,week,input,current,contextDigest,fail}) {
  const q=async(sql,...args)=>(await db.execute({sql,args})).rows;
  if(input.history249===true){
    const rows=await q('SELECT id,stamp,plan FROM workout_history249 WHERE uid=? AND week=? ORDER BY id DESC LIMIT 16',uid,week);
    return {base:current?keyFor(current):null,versions:rows.map(r=>{
      const p=JSON.parse(r.plan);
      return {id:Number(r.id),stamp:r.stamp,summary:p.summary,reason:p.adaptation,restorable:p.contextDigest===contextDigest&&p.rulesVersion===249,
        days:p.days.map(d=>({date:d.date,title:d.title,exercises:d.exercises.map(e=>e.name)}))};
    })};
  }
  if(!Number.isSafeInteger(input.restore249)||input.restore249<1||!current||input.base249!==keyFor(current))throw fail('La tabla cambió. Vuelve a comparar las versiones.',409,'WORKOUT_STALE');
  const [version]=await q('SELECT signature,request,plan FROM workout_history249 WHERE uid=? AND week=? AND id=?',uid,week,input.restore249);
  if(!version)throw fail('No se encuentra esta versión.',404,'WORKOUT_VERSION');
  const candidate=JSON.parse(version.plan), now=JSON.parse(current.plan);
  if(candidate.rulesVersion!==249||candidate.contextDigest!==contextDigest)throw fail('Los registros, el perfil o las reglas han cambiado. Genera una tabla con los datos actuales.',409,'WORKOUT_STALE');
  for(const date of now.completedDates||[]){
    if(JSON.stringify(candidate.days.find(d=>d.date===date))!==JSON.stringify(now.days.find(d=>d.date===date)))throw fail('Una sesión ya realizada difiere. Conservamos la tabla actual.',409,'WORKOUT_STALE');
  }
  const saved=await db.execute({sql:'UPDATE workout_weeks24 SET signature=?,request=?,plan=? WHERE uid=? AND week=? AND signature=? AND plan=?',args:[version.signature,version.request,version.plan,uid,week,current.signature,current.plan]});
  if(saved.rowsAffected!==1)throw fail('Otro dispositivo ha actualizado la tabla. Revisa las versiones.',409,'WORKOUT_STALE');
  return {plan:candidate,request:version.request,cached:true,stale:false,inputSignature:version.signature};
}

