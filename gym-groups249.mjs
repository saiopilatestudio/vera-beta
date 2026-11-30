import {randomBytes} from 'node:crypto';
import {db,rows} from './storage.mjs';

const fail=(message,status=422)=>Object.assign(new Error(message),{status,code:'GROUP_ACTION'});
const id=()=>randomBytes(12).toString('hex');
const invitation=()=>randomBytes(9).toString('hex').toUpperCase();
const query=(sql,...args)=>({sql,args});
const first=async(sql,...args)=>(await rows(sql,...args))[0];
const strings=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const choices=new Set(['fuerza','cardio','descanso','pausa']);
const isoDay=(date,zone)=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
function validDate(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
await db.batch([
 'CREATE TABLE IF NOT EXISTS clubs249(id TEXT PRIMARY KEY,title TEXT NOT NULL,owner TEXT NOT NULL,invite TEXT UNIQUE NOT NULL,zone TEXT NOT NULL,first TEXT NOT NULL,last TEXT NOT NULL,mode TEXT NOT NULL,goal INTEGER NOT NULL,proposal TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS club_members249(club TEXT NOT NULL,uid TEXT NOT NULL,alias TEXT NOT NULL,tag TEXT NOT NULL UNIQUE,status TEXT NOT NULL,mute INTEGER NOT NULL DEFAULT 0,vote INTEGER,PRIMARY KEY(club,uid))',
 'CREATE TABLE IF NOT EXISTS club_entries249(club TEXT NOT NULL,uid TEXT NOT NULL,day TEXT NOT NULL,kind TEXT NOT NULL,ref TEXT,rev INTEGER NOT NULL,PRIMARY KEY(club,uid,day))',
 'CREATE TABLE IF NOT EXISTS club_history249(club TEXT NOT NULL,uid TEXT NOT NULL,day TEXT NOT NULL,rev INTEGER NOT NULL,stamp INTEGER NOT NULL,kind TEXT NOT NULL,PRIMARY KEY(club,uid,day,rev))',
 'CREATE TABLE IF NOT EXISTS club_targets249(club TEXT NOT NULL,uid TEXT NOT NULL,goal INTEGER NOT NULL,PRIMARY KEY(club,uid))',
 'CREATE TABLE IF NOT EXISTS club_events249(club TEXT NOT NULL, day TEXT NOT NULL,title TEXT NOT NULL,clock TEXT NOT NULL, PRIMARY KEY(club,day,clock))',
 'CREATE TABLE IF NOT EXISTS club_cases249(club TEXT NOT NULL,reporter TEXT NOT NULL,target TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL,stamp INTEGER NOT NULL,PRIMARY KEY(club,reporter,target))'
],'write');
async function nick(uid){return (await first('SELECT nick FROM nicknames WHERE uid=?',uid))?.nick||'Participante';}
function info(g){return {title:g.title,zone:g.zone,first:g.first,last:g.last,goal:g.goal,mode:g.mode,proposal:JSON.parse(g.proposal),rules:1};}
async function state(g,uid){
 const members=await rows("SELECT m.tag,m.uid,m.alias,m.vote,m.mute,t.goal FROM club_members249 m LEFT JOIN club_targets249 t ON m.club=t.club AND m.uid=t.uid WHERE m.club=? AND m.status='member' ORDER BY m.alias,m.tag",g.id);
 const mine=members.find(m=>m.uid===uid);if(!mine)throw fail('Acceso al grupo revocado.',403);
 const entries=await rows("SELECT e.uid,e.day,e.kind,e.ref,d.data FROM club_entries249 e JOIN club_members249 m ON m.club=e.club AND m.uid=e.uid AND m.status='member' LEFT JOIN diary_sync d ON d.uid=e.uid AND d.id=e.ref WHERE e.club=? AND e.day BETWEEN ? AND ?",g.id,g.first,g.last);
 const scores=new Map(),mineDays=[],targets=new Map(members.map(m=>[m.uid,m.goal||g.goal]));
 for(const entry of entries){
  let verified=false;
  if(entry.ref&&entry.data){let r;try{r=JSON.parse(entry.data);}catch{} verified=r?.date===entry.day&&((entry.kind==='fuerza'&&r.kind==='Entrenamiento'&&r.reps?.some?.(n=>Number.isInteger(n)&&n>0))||(entry.kind==='cardio'&&r.kind==='Cardio'&&Number(r.durationSeconds||r.minutes||r.value)>0));}
  const eligible=entry.kind==='descanso'||(entry.kind!=='pausa'&&(!entry.ref||verified));
  const points=scores.get(entry.uid)||0;if(eligible)scores.set(entry.uid,Math.min(points+1,targets.get(entry.uid)));
  if(entry.uid===uid)mineDays.push({day:entry.day,kind:entry.kind,evidence:entry.ref?(verified?'Registro confirmado':'Registro modificado o retirado'):'Declarado',eligible});
 }
 const own=g.owner===uid;
 const cases=own?await rows("SELECT m.tag,m.alias,c.reason,c.status FROM club_cases249 c JOIN club_members249 m ON m.uid=c.target AND m.club=c.club WHERE c.club=? AND c.status='open'",g.id):[];
 const revisions=await rows('SELECT day,rev,kind FROM club_history249 WHERE club=? AND uid=? ORDER BY stamp DESC,rev DESC LIMIT 12',g.id,uid);
 return {id:g.id,...info(g),ended:isoDay(new Date(),g.zone)>g.last,host:own,invite:own?g.invite:null,tag:mine.tag,muted:!!mine.mute,personal:scores.get(uid)||0,personalGoal:mine.goal||g.goal,shared:[...scores.values()].reduce((a,b)=>a+b,0),members:members.map(m=>({tag:m.tag,nick:m.alias,host:m.uid===g.owner,...(g.mode==='individual'?{points:scores.get(m.uid)||0,goal:m.goal||g.goal,percent:Math.round((scores.get(m.uid)||0)*100/(m.goal||g.goal))}:{})})),mineDays,revisions,cases,events:await rows("SELECT day,clock,title FROM club_events249 WHERE club=? ORDER BY day,clock LIMIT 64",g.id),votes:g.proposal?JSON.parse(g.proposal).map((_,i)=>members.filter(m=>m.vote===i).length):[],voted:mine.vote};
}
export async function clubAction249(uid,d){
 const op=d?.op,now=Date.now();
 if(!d||typeof d!=='object'||Array.isArray(d))throw fail('Datos del grupo no válidos.');
 if(op==='list')return {groups:await rows("SELECT g.id,g.title,m.mute AS muted FROM clubs249 g JOIN club_members249 m ON m.club=g.id WHERE m.uid=? AND m.status='member' ORDER BY g.first DESC LIMIT 20",uid)};
 if(op==='create'){
  if(!strings(d.title,70)||!Number.isInteger(d.goal)||d.goal<1||d.goal>31||!['cooperativo','individual','relevo','aventura'].includes(d.mode)||!validDate(d.first)||!validDate(d.last)||d.last<d.first||Date.parse(d.last)-Date.parse(d.first)>366*86400000||!Array.isArray(d.proposal)||d.proposal.length<1||d.proposal.length>4||!d.proposal.every(x=>strings(x,80))||d.consent!==true)throw fail('Revisa título, fechas, opciones y objetivo de 1 a 31 días.');
  try{if(!strings(d.zone,100))throw 0;isoDay(new Date(),d.zone);}catch{throw fail('Zona horaria no válida.');}
  const code=invitation(),gid=id();
  const result=await db.batch([query("INSERT INTO clubs249 SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM club_members249 WHERE uid=? AND status='member')<20",gid,d.title.trim(),uid,code,d.zone,d.first,d.last,d.mode,d.goal,JSON.stringify(d.proposal.map(x=>x.trim())),uid),query("INSERT INTO club_members249(club,uid,alias,tag,status) SELECT ?,?,?,?,'member' WHERE EXISTS(SELECT 1 FROM clubs249 WHERE id=?)",gid,uid,await nick(uid),id(),gid)],'write');
  if(!result[0].rowsAffected)throw fail('Límite de veinte grupos.',409);return {group:await state(await first('SELECT * FROM clubs249 WHERE id=?',gid),uid)};
 }
 if(op==='preview'||op==='join'){
  const code=String(d.code||'').trim().toUpperCase();
  const g=await first('SELECT * FROM clubs249 WHERE invite=?',code);
  if(!g||await first("SELECT 1 AS blocked FROM club_members249 WHERE club=? AND uid=? AND status='blocked'",g.id,uid))throw fail('Invitación no disponible.',404);
  if(op==='preview')return {preview:{...info(g),nick:await nick(uid)}};
  if(d.consent!==true)throw fail('Confirma la vista previa.');if(d.goal!=null&&(!Number.isInteger(d.goal)||d.goal<1||d.goal>g.goal))throw fail('Elige un objetivo personal entre 1 y el máximo del grupo.');
  const member=await first("SELECT 1 AS present FROM club_members249 WHERE club=? AND uid=? AND status='member'",g.id,uid);
  if(!member){const changed=await rows("INSERT INTO club_members249(club,uid,alias,tag,status) SELECT ?,?,?,?,'member' WHERE EXISTS(SELECT 1 FROM clubs249 WHERE id=? AND invite=?) AND (SELECT COUNT(*) FROM club_members249 WHERE club=? AND status='member')<20 AND (SELECT COUNT(*) FROM club_members249 WHERE uid=? AND status='member')<20 ON CONFLICT(club,uid) DO UPDATE SET status='member',alias=excluded.alias WHERE club_members249.status='left' RETURNING tag",g.id,uid,await nick(uid),id(),g.id,code,g.id,uid);if(!changed.length)throw fail('La invitación ha caducado o el grupo está lleno.',409);}if(d.goal!=null)await rows('INSERT OR IGNORE INTO club_targets249 VALUES(?,?,?)',g.id,uid,d.goal);
  return {group:await state(g,uid)};
 }
 const g=await first("SELECT g.* FROM clubs249 g JOIN club_members249 m ON m.club=g.id WHERE g.id=? AND m.uid=? AND m.status='member'",d.group||'',uid);
 if(!g)throw fail('Grupo no disponible.',404);
 if(op==='event'){
  if(g.owner!==uid)throw fail('Sólo la organización puede convocar una quedada.',403);
  if(!validDate(d.day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.clock)||!strings(d.title,80))throw fail('Revisa la fecha, hora y título.');
  const inserted=await rows("INSERT INTO club_events249 SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM club_events249 WHERE club=?)<64 OR EXISTS(SELECT 1 FROM club_events249 WHERE club=? AND day=? AND clock=?) ON CONFLICT(club,day,clock) DO UPDATE SET title=excluded.title RETURNING day",g.id,d.day,d.title.trim(),d.clock,g.id,g.id,d.day,d.clock);
  if(!inserted.length)throw fail('El calendario admite 64 citas.',409);
 }else if(op==='contribute'){
  if(!validDate(d.day)||d.day<g.first||d.day>g.last||d.day>isoDay(new Date(),g.zone)||!choices.has(d.kind)||d.ref!=null&&(!strings(d.ref,180)||!['fuerza','cardio'].includes(d.kind)))throw fail('Elige un día transcurrido dentro del reto y un tipo de aportación.');
  if(isoDay(new Date(),g.zone)>g.last&&!await first('SELECT 1 AS present FROM club_entries249 WHERE club=? AND uid=? AND day=?',g.id,uid,d.day))throw fail('El reto ha terminado. Puedes revisar una aportación existente.',409);
  if(d.ref&&!await first('SELECT 1 AS present FROM diary_sync WHERE uid=? AND id=? AND data IS NOT NULL',uid,d.ref))throw fail('El registro asociado no está confirmado en tu cuenta.');
  await db.batch([query("INSERT INTO club_entries249 VALUES(?,?,?,?,?,1) ON CONFLICT(club,uid,day) DO UPDATE SET kind=excluded.kind,ref=excluded.ref,rev=rev+1 WHERE kind<>excluded.kind OR ref IS NOT excluded.ref",g.id,uid,d.day,d.kind,d.ref??null),query('INSERT OR IGNORE INTO club_history249 SELECT club,uid,day,rev,?,kind FROM club_entries249 WHERE club=? AND uid=? AND day=?',now,g.id,uid,d.day)],'write');
 }else if(op==='vote'){
  if(!Number.isInteger(d.option)||d.option<0||d.option>=JSON.parse(g.proposal).length)throw fail('Opción no válida.');
  await rows('UPDATE club_members249 SET vote=? WHERE club=? AND uid=?',d.option,g.id,uid);
 }else if(op==='mute')await rows('UPDATE club_members249 SET mute=? WHERE club=? AND uid=?',d.muted===true?1:0,g.id,uid);
 else if(op==='report'||op==='remove'||op==='transfer'||op==='resolve'){
  const target=await first("SELECT * FROM club_members249 WHERE tag=? AND club=? AND status='member'",d.tag||'',g.id);
  if(!target)throw fail('Participante no disponible.',404);
  if(op==='report'){
   if(!strings(d.reason,180))throw fail('Describe la discrepancia o el motivo.');
   await rows("INSERT INTO club_cases249 VALUES(?,?,?,?,'open',?) ON CONFLICT(club,reporter,target) DO UPDATE SET reason=excluded.reason,status='open',stamp=excluded.stamp",g.id,uid,target.uid,d.reason.trim(),now);
  }else{
   if(g.owner!==uid)throw fail('Sólo la persona anfitriona puede moderar.',403);
   if(op==='resolve')await rows("UPDATE club_cases249 SET status='closed' WHERE club=? AND target=?",g.id,target.uid);
   else if(target.uid===uid)throw fail('Selecciona a otro participante.');
   else if(op==='remove')await db.batch([query("UPDATE club_members249 SET status='blocked' WHERE club=? AND uid=? AND EXISTS(SELECT 1 FROM clubs249 WHERE id=? AND owner=?)",g.id,target.uid,g.id,uid),query('UPDATE clubs249 SET invite=? WHERE id=? AND owner=?',invitation(),g.id,uid)],'write');
   else await rows('UPDATE clubs249 SET owner=? WHERE id=? AND owner=?',target.uid,g.id,uid);
  }
 }else if(op==='rotate'){if(g.owner!==uid)throw fail('Sólo la persona anfitriona puede renovar la invitación.',403);await rows('UPDATE clubs249 SET invite=? WHERE id=? AND owner=?',invitation(),g.id,uid);}
 else if(op==='leave'){
  if(g.owner===uid&&(await first("SELECT COUNT(*) AS n FROM club_members249 WHERE club=? AND status='member'",g.id)).n>1)throw fail('Transfiere la organización antes de salir.',409);
  const left=await db.batch([query("UPDATE club_members249 SET status='left',vote=NULL WHERE club=? AND uid=? AND status='member' AND (NOT EXISTS(SELECT 1 FROM clubs249 WHERE id=? AND owner=?) OR NOT EXISTS(SELECT 1 FROM club_members249 WHERE club=? AND uid<>? AND status='member'))",g.id,uid,g.id,uid,g.id,uid),query("DELETE FROM club_entries249 WHERE club=? AND uid=? AND EXISTS(SELECT 1 FROM club_members249 m WHERE m.club=club_entries249.club AND m.uid=club_entries249.uid AND m.status='left')",g.id,uid),query("DELETE FROM club_history249 WHERE club=? AND uid=? AND EXISTS(SELECT 1 FROM club_members249 m WHERE m.club=club_history249.club AND m.uid=club_history249.uid AND m.status='left')",g.id,uid),query("UPDATE clubs249 SET invite=? WHERE id=? AND owner=? AND NOT EXISTS(SELECT 1 FROM club_members249 WHERE club=? AND status='member')",invitation(),g.id,uid,g.id)],'write');if(!left[0].rowsAffected)throw fail('Transfiere la organización antes de salir.',409);
  return {groups:(await clubAction249(uid,{op:'list'})).groups};
 }else if(op!=='state')throw fail('Acción no disponible.',404);
 return {group:await state(await first('SELECT * FROM clubs249 WHERE id=?',g.id),uid)};
}
