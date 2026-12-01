/* Private local exports include only the fields selected in the report. */
const VeraSports249 = (() => {
  function download(name, mime, data) {
    if (window.VeraNative?.exportDocument249) return window.VeraNative.exportDocument249(name, data);
    const url = URL.createObjectURL(new Blob([data], {type: mime}));
    const link = document.createElement('a');
    link.download = name; link.href = url; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function reportPanel() {
    return '<details><summary>Informe para mi entrenador</summary>' +
      field('reportFrom249','Desde',monday21(),'date') + field('reportTo249','Hasta',day(),'date') +
      '<label>Incluir<select id="reportKind249"><option>Fuerza y cardio</option><option>Fuerza</option><option>Cardio</option></select></label>'+
      '<label><input id="reportNotes249" type="checkbox"> Incluir mis notas de entrenamiento</label>'+
      '<button onclick="VeraSports249.report(false)">Vista previa</button><button onclick="VeraSports249.report(true)">Exportar CSV</button><button onclick="VeraSports249.report(\'txt\')">Guardar informe de texto</button><pre style="white-space:pre-wrap" id="reportPreview249"></pre></details>';
  }
  function report(csv) {
    const from = $('reportFrom249').value, to = $('reportTo249').value, kind = $('reportKind249').value;
    if (!from || !to || from > to) return msg('Revisa el intervalo de fechas.');
    const rows = s.logs.filter(r => ['Entrenamiento','Cardio'].includes(r.kind) && r.date >= from && r.date <= to &&
      (kind === 'Fuerza y cardio' || (kind === 'Fuerza' ? r.kind === 'Entrenamiento' : r.kind === 'Cardio')));
    const notes = $('reportNotes249').checked, columns = ['Fecha','Actividad','Ejercicio o deporte','Origen','Tipo de serie','Repeticiones','Carga (kg)','Modo de carga','Duración (s)','Distancia (m)'];
    if (notes) columns.push('Notas');
    const table = [columns, ...rows.map(r => {
      const load = trainingLoad14(r);
      const line = [r.date,r.kind,r.exercise || r.sport,r.healthOrigin || r.source || 'Diario',r.setType,r.reps?.join(' / '),Number.isFinite(load.kg) ? load.kg : null,r.kind === 'Entrenamiento' ? load.mode : null,r.durationSeconds ?? (r.kind === 'Cardio' && r.value != null ? Number(r.value)*60 : null),r.distanceMeters];
      if(notes) line.push(r.trainingNote || r.note);
      return line.map(v => v == null || v === '' ? 'Sin dato' : String(v));
    })];
    $('reportPreview249').textContent = rows.length ? table.slice(1).map(line=>line.map((v,i)=>columns[i]+' · '+v).join('\n')).join('\n\n') : 'Sin registros en el periodo.';
    if(csv==='txt'&&rows.length)return download('vera-informe.txt','text/plain;charset=utf-8',$('reportPreview249').textContent);
    if(csv && rows.length) download('vera-informe.csv','text/csv;charset=utf-8','\uFEFF'+table.map(line=>line.map(v=>'"'+String(v).replace(/^[\s]*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"').join(';')).join('\r\n'));
  }
  function tcx(row) {
    if(!row || !row.start || !(row.durationSeconds > 0) || !(row.distanceMeters >= 0) || row.distanceMeters == null) throw Error('Faltan la hora, el tiempo o la distancia para exportar.');
    const kind = {cycling:'Biking',running:'Running'}[row.sport] || 'Other';
    const iso = new Date(row.start).toISOString();
    let start = row.start;
    const laps = (row.laps || []).map(l=>({durationSeconds:l.durationSeconds,distanceMeters:l.distanceMeters}));
    const remaining = {durationSeconds:row.durationSeconds-laps.reduce((n,l)=>n+l.durationSeconds,0),distanceMeters:row.distanceMeters-laps.reduce((n,l)=>n+l.distanceMeters,0)};
    if(remaining.durationSeconds>0 && remaining.distanceMeters>=0) laps.push(remaining);
    if(laps.reduce((sum,l)=>sum+l.distanceMeters,0)!==row.distanceMeters) laps.splice(0,laps.length,{durationSeconds:row.durationSeconds,distanceMeters:row.distanceMeters});
    const energy=row.energyKcal,eachEnergy=(row.laps||[]).every(l=>Number.isInteger(l.energyKcal)&&l.energyKcal>=0&&l.energyKcal<=65535);
    if(!Number.isFinite(energy)||energy<0||Math.round(energy)>65535)throw Error('El formato TCX exige calorías. Para sesiones sin energía medida, utiliza el informe CSV.');
    if(!eachEnergy||laps.length!==(row.laps||[]).length)laps.splice(0,laps.length,{durationSeconds:row.durationSeconds,distanceMeters:row.distanceMeters,energyKcal:Math.round(energy)});
    else laps.forEach((l,i)=>{l.energyKcal=row.laps[i].energyKcal;});
    const chunks=laps.map(l=>{
      const stamp=new Date(start).toISOString();start += l.durationSeconds*1000;
      return '<Lap StartTime="'+stamp+'"><TotalTimeSeconds>'+l.durationSeconds+'</TotalTimeSeconds><DistanceMeters>'+l.distanceMeters+'</DistanceMeters><Calories>'+l.energyKcal+'</Calories><Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod></Lap>';
    });
    return '<?xml version="1.0" encoding="UTF-8"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="'+kind+'"><Id>'+iso+'</Id>'+chunks.join('')+'<Notes>VERA '+safe(row.sport)+'</Notes></Activity></Activities></TrainingCenterDatabase>';
  }
  function exportTcx(id) {try {download('vera-actividad.tcx','application/xml',tcx(s.logs.find(r=>r.id===id)));} catch(e){msg(e.message);}}
  async function importTcx(file) {
    const user=sessionStorage.veraUser,token=sessionStorage.veraToken,st=s;
    try {
      if(!file || file.size>4000000) throw Error('Elige un TCX de hasta 4 MB.');
      const raw=await file.text();
      if(/<!DOCTYPE|<!ENTITY/i.test(raw)) throw Error('El archivo contiene definiciones XML externas.');
      const xml=new DOMParser().parseFromString(raw,'application/xml');
      const activities=xml.getElementsByTagNameNS('*','Activity');
      if(xml.querySelector('parsererror') || activities.length!==1) throw Error('Elige un TCX válido de una única actividad.');
      const a=activities[0], sportTag=a.getAttribute('Sport'), mode=$('tcxKind249').value;
      const sport=({Biking:'cycling',Running:'running'})[sportTag] || mode;
      const nodes=Array.from(a.children).filter(n=>n.localName==='Lap');
      if(!nodes.length || nodes.length>200) throw Error('El TCX necesita entre 1 y 200 parciales.');
      const laps=nodes.map(n=>{
        const field=k=>{const v=Array.from(n.children).find(c=>c.localName===k)?.textContent?.trim();return v ? Number(v) : NaN;};
        const energyKcal=field('Calories');return {durationSeconds:field('TotalTimeSeconds'),distanceMeters:field('DistanceMeters'),...(Number.isInteger(energyKcal)&&energyKcal>=0?{energyKcal}:{})};
      });
      const start=Date.parse(nodes[0].getAttribute('StartTime')),durationSeconds=laps.reduce((n,l)=>n+l.durationSeconds,0),distanceMeters=laps.reduce((n,l)=>n+l.distanceMeters,0);
      const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([sport,start,durationSeconds,distanceMeters].join('|')));
      const id='tcx-'+Array.from(new Uint8Array(key).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
      if(!sameVeraSession(user,token,st))return;
      if(s.logs.some(r=>r.id===id || (r.sport===sport && r.start===start && r.durationSeconds===durationSeconds && r.distanceMeters===distanceMeters)))return msg('La actividad ya está en tu diario.');
      const row=VeraSport24.validate({id,start,end:Math.max(start+durationSeconds*1000,...nodes.map((n,i)=>Date.parse(n.getAttribute('StartTime'))+laps[i].durationSeconds*1000)),sport,durationSeconds,distanceMeters,laps,...(laps.every(l=>Number.isInteger(l.energyKcal))?{energyKcal:laps.reduce((sum,l)=>sum+l.energyKcal,0)}:{}),source:'tcx',...(sport==='swimming'?{swimmingMode:'pool'}:{}),note:'Importación TCX'});
      if(confirm('¿Importar '+new Date(start).toLocaleString('es-ES')+' · '+Math.round(distanceMeters)+' m · '+Math.round(durationSeconds/60)+' min?')) await VeraSport24.persist(row);
    } catch(e) {if(sameVeraSession(user,token,st))msg(e.message);}
  }
  function exchangePanel() {
    const rows=s.logs.filter(r=>r.kind==='Cardio' && r.start && r.durationSeconds && r.distanceMeters!=null);
    return '<details><summary>Importar o exportar actividad TCX</summary><label>Para archivos de tipo «Otro»<select id="tcxKind249"><option value="walking">Caminar</option><option value="swimming">Natación en piscina</option></select></label><label>Importar actividad<input type="file" accept=".tcx,application/xml,text/xml" onchange="VeraSports249.importTcx(this.files[0])"></label>'+
      (rows.length?'<label>Exportar sesión<select id="tcxSession249">'+rows.map(r=>'<option value="'+safe(r.id)+'">'+safe(r.date+' · '+r.sport+' · '+r.distanceMeters+' m')+'</option>').join('')+'</select></label><button onclick="VeraSports249.exportTcx(document.getElementById(\'tcxSession249\').value)">Guardar TCX</button>':'')+'</details>';
  }
  return {reportPanel,report,tcx,exportTcx,importTcx,exchangePanel,download};
})();

const VeraIntervals249=(()=>{
  const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  function laps(){
    const raw=$('sportLaps24').value.trim();
    if(!raw)return [];
    return raw.split('\n').filter(Boolean).map(line=>{const [m,t]=line.split('|');const meters=Number(m),seconds=VeraSport24.parseTime(t?.trim()||'');if(!m.trim()||!Number.isFinite(meters)||meters<0||!seconds)throw Error('Revisa metros y tiempo de cada parcial.');return {meters,seconds};});
  }
  function draw(){
    const host=$('lapsGrid249');if(!host)return;
    try {
      host.innerHTML=laps().map((r,i)=>'<div class="sport24-grid"><label>'+ (r.meters?'Tramo ':'Descanso ')+(i+1)+' · m<input inputmode="decimal" type="number" step="any" value="'+r.meters+'" onchange="VeraIntervals249.edit('+i+',0,this.value)"></label><label>Tiempo<input value="'+fmt(r.seconds)+'" onchange="VeraIntervals249.edit('+i+',1,this.value)"></label><button type="button" onclick="VeraIntervals249.remove('+i+')">Quitar tramo '+(i+1)+'</button></div>').join('');
    }catch(e){host.textContent=e.message;}
  }
  function write(rows){
    $('sportLaps24').value=rows.map(r=>r.meters+' | '+fmt(r.seconds)).join('\n');
    if(rows.length)VeraSport24.sumLaps();else{$('sportDistance24').value='';$('sportDuration24').value='';}
    draw();
  }
  function edit(i,col,value){try{const arr=laps();if(!arr[i])return;const n=col?VeraSport24.parseTime(value):Number(value);if(!value.trim()||!Number.isFinite(n)||n<0||col&&n===0)throw Error('Revisa el valor de ese parcial.');arr[i][col?'seconds':'meters']=n;write(arr);}catch(e){msg(e.message);draw();}}
  function remove(i){const rows=laps();rows.splice(i,1);write(rows);}
  function panel(){
    return '<details ontoggle="if(this.open)VeraIntervals249.draw()"><summary>Editar parciales y ejecutar intervalos</summary><div id="lapsGrid249"></div><button type="button" onclick="VeraIntervals249.begin()">Empezar estos intervalos</button></details>';
  }
  function begin(){try{if(s.intervalGuide249)throw Error('Ya hay una sesión de intervalos abierta.');const rows=laps();if(!rows.length)throw Error('Añade primero un bloque de intervalos.');s.intervalGuide249={rows,marks:[],elapsed:0,since:Date.now()};persistVeraState();render();}catch(e){msg(e.message);}}
  function elapsed(g){return g.elapsed+(g.since?Math.max(0,Date.now()-g.since):0);}
  function action(act){
    const g=s.intervalGuide249;if(!g)return;
    if(act==='end'){if(!confirm('¿Cerrar la guía de intervalos?'))return;delete s.intervalGuide249;}
    else if(g.marks.length<g.rows.length){
      if(act==='pause'&&g.since){g.elapsed=elapsed(g);g.since=0;}
      if(act==='resume'&&!g.since)g.since=Date.now();
      if(act==='mark'&&g.since){const duration=Math.round(elapsed(g)/1000);if(duration<1)return;const input=$('guideMeters249');if(input?.value && (!Number.isFinite(Number(input.value))||Number(input.value)<0))return msg('Revisa los metros realizados.');g.actualMeters??=[];g.actualMeters.push(input?.value?Number(input.value):null);g.marks.push(duration);g.elapsed=0;g.since=g.marks.length<g.rows.length?Date.now():0;}
    }
    persistVeraState();render();
  }
  function guide(){
    const g=s.intervalGuide249;if(!g)return '';
    const i=g.marks.length,r=g.rows[i];
    return '<section class="sport24"><h3>'+ (r?'Tramo '+(i+1)+' de '+g.rows.length:'Intervalos terminados')+'</h3>'+
      (r?'<p>'+r.meters+' m · objetivo '+fmt(r.seconds)+' · <output id="intervalClock249">'+fmt(Math.floor(elapsed(g)/1000))+'</output></p>'+
      field('guideMeters249','Metros realizados (si se conocen)','','number','min="0" step="any"')+(g.since?'<button onclick="VeraIntervals249.action(\'pause\')">Pausar</button><button onclick="VeraIntervals249.action(\'mark\')">Terminar tramo</button>':'<button onclick="VeraIntervals249.action(\'resume\')">Continuar</button>'):'')+
      g.marks.map((t,j)=>'<p>Tramo '+(j+1)+' · objetivo '+fmt(g.rows[j].seconds)+' · realizado '+fmt(t)+' · '+(g.actualMeters?.[j]??'Sin dato de')+' m de '+g.rows[j].meters+' m previstos</p>').join('')+
      '<button onclick="VeraIntervals249.action(\'end\')">Cerrar guía</button></section>';
  }
  setInterval(()=>{const el=$('intervalClock249'),g=s.intervalGuide249;if(!el||!g)return;
    const clock=Math.floor(elapsed(g)/1000),i=g.marks.length;el.textContent=fmt(clock);
    if(g.since && g.rows[i] && clock>=g.rows[i].seconds && g.warned!==i){g.warned=i;persistVeraState();navigator.vibrate?.(120);}
  },1000);
  return {guide,panel,action,draw,begin,edit,remove};
})();

const sportWorkspaceArea249=areaPage;
areaPage=function(){
  const content=sportWorkspaceArea249();
  if(tab==='Cardio')return VeraIntervals249.guide()+content+VeraSensors249.panel()+'<details class="sport-tools251"><summary>Mapas, archivos e informes</summary>'+VeraRoutes249.panel()+VeraSports249.exchangePanel()+VeraSports249.reportPanel()+'</details>';
  if(tab==='Entrenamiento')return (s.activeSession249?VeraTrainingDesk249.panel()+content:content+VeraTrainingDesk249.panel())+'<details class="sport-tools251"><summary>Historial e informes</summary>'+VeraPlanHistory249.panel()+VeraSports249.reportPanel()+'</details>';
  return content;
};


const VeraTrainingDesk249=(()=>{
  function movements(raw){
    if(!Array.isArray(raw)||!raw.length||raw.length>40)throw Error('Una sesión debe contener entre 1 y 40 ejercicios.');
    return raw.map(e=>{
      const name=String(e.name||'').trim(),sets=Number(e.sets),reps=Number(Array.isArray(e.reps)?e.reps[0]:e.reps),rest=Number(e.restSeconds??90);
      if(!name||name.length>100||!Number.isInteger(sets)||sets<1||sets>50||!Number.isInteger(reps)||reps<1||reps>300||!Number.isInteger(rest)||rest<5||rest>1800)throw Error('Revisa el ejercicio, las series, las repeticiones y el descanso.');
      const setReps=e.setReps;
      if(setReps&&(!Array.isArray(setReps)||setReps.length!==sets||setReps.some(n=>!Number.isInteger(n)||n<1||n>300)))throw Error('Revisa las repeticiones de cada serie.');
      return {name,sets,reps,...(setReps?{setReps}:{}),restSeconds:rest,equipment:String(e.equipment||'').slice(0,80),group:String(e.group||'').trim().slice(0,20),muscle:String(e.muscle||'').trim().slice(0,50),space:String(e.space||'').trim().slice(0,50)};
    });
  }
  function lines(list){return list.map(e=>[e.name,e.sets,e.setReps?.join('/')??e.reps,e.restSeconds,e.group,e.equipment,e.muscle,e.space].join(' | ')).join('\n');}
  function parse(raw){return movements(raw.trim().split('\n').filter(Boolean).map(line=>{const [name,sets,reps,restSeconds,group,equipment,muscle,space]=line.split('|').map(v=>v.trim());const sequence=reps?.includes('/')?reps.split('/').map(Number):null;return {name,sets,reps:sequence?.[0]??reps,setReps:sequence,restSeconds,group,equipment,muscle,space};}));}
  function sequence(items){
    const order=[],groups=new Set();
    for(const [i,e] of items.entries()){
      if(!e.group){for(let round=1;round<=e.sets;round++)order.push({i,round});continue;}
      if(groups.has(e.group))continue;groups.add(e.group);
      const grouped=items.map((x,i)=>({x,i})).filter(v=>v.x.group===e.group);
      for(let round=1;round<=Math.max(...grouped.map(v=>v.x.sets));round++)for(const v of grouped)if(round<=v.x.sets)order.push({i:v.i,round});
    }
    return order;
  }
  function templateBook(){return s.templates249||[];}
  function stage(items){$('sessionLines249').value=lines(items);$('sessionComparison249').textContent=items.map(e=>e.name+' · '+e.sets+' × '+(e.setReps?.join('/')??e.reps)).join('\n');}
  function sourceDay(){return workoutPlan24?.days.find(d=>d.date===$('sessionDay249').value);}
  function fromPlan(){
    try{const day=sourceDay();stage(movements(day?.exercises.map(e=>({...e,muscle:e.group,group:''}))));$('sessionTitle249').value=day.title;}catch(e){msg(e.message);}
  }
  function loadTemplate(){const id=$('tplSelect249').value, t=templateBook().find(t=>t.id===id);if(t){stage(t.items);$('sessionTitle249').value=t.name;}}
  function template(saveFile=false){
    try{
      const items=parse($('sessionLines249').value),name=$('sessionTitle249').value.trim();if(!name)throw Error('Indica el nombre de la sesión.');
      if(saveFile)return VeraSports249.download('vera-rutina.json','application/json',JSON.stringify({format:'vera-rutina',version:1,name,items},null,2));
      const book=templateBook(),last=book.filter(t=>t.name===name).at(-1);
      if(last&&JSON.stringify(last.items)===JSON.stringify(items))return msg('La misma versión ya está guardada.');
      if(book.length>=150)throw Error('Has alcanzado 150 versiones de plantillas en este dispositivo.');
      s.templates249=[...book,{id:uid(),name,items,version:(last?.version||0)+1}];persistVeraState();render();msg('Plantilla guardada en este dispositivo.');
    }catch(e){msg(e.message);}
  }
  async function readTemplate(file){
    const st=s,owner=sessionStorage.veraUser,token=sessionStorage.veraToken;
    try{if(!file||file.size>131072)throw Error('Selecciona una plantilla JSON de hasta 128 KB.');
      const payload=JSON.parse(await file.text());if(!sameVeraSession(owner,token,st))return;
      if(payload.format!=='vera-rutina'||payload.version!==1||typeof payload.name!=='string')throw Error('Formato de plantilla incompatible.');
      const items=movements(payload.items),before=$('sessionLines249').value;stage(items);$('sessionTitle249').value=payload.name.slice(0,100);
      $('sessionComparison249').textContent=(before?'Antes\n'+before+'\n\n':'')+'Importación para revisar\n'+lines(items);
    }catch(e){if(s===st)msg(e.message);}
  }
  function adapt(){
    try{
      const before=parse($('sessionLines249').value),mins=Number($('limitMinutes249').value),equipment=$('limitEquipment249').value.trim().toLowerCase(),intensity=$('limitIntensity249').value;
      if(!Number.isInteger(mins)||mins<5||mins>240)throw Error('Elige entre 5 y 240 minutos.');
      const items=[],space=$('limitSpace249')?.value?.trim().toLowerCase();let remaining=mins*60;
      for(const e of before){
        if(space&&e.space&&e.space.toLowerCase()!==space)continue;
        if(equipment&&e.equipment&&!equipment.split(',').some(t=>e.equipment.toLowerCase().includes(t.trim())))continue;
        const cost=45+e.restSeconds,sets=Math.min(e.sets,intensity==='Ligera'?2:e.sets,Math.floor(remaining/cost));
        if(sets>0){items.push({...e,sets,setReps:e.setReps?.slice(0,sets)});remaining-=sets*cost;}
      }
      if(!items.length)throw Error('Con esas condiciones no cabe una serie. Revisa tiempo y material.');
      stage(items);$('sessionComparison249').textContent='Propuesta local para esta sesión · '+mins+' minutos\n'+before.map(e=>e.name+' · '+e.sets+' → '+(items.find(v=>v.name===e.name)?.sets||0)+' series').join('\n');
    }catch(e){msg(e.message);}
  }
  function openSession(title,items){
    if(s.activeSession249)throw Error('Ya tienes una sesión abierta.');
    s.activeSession249={id:uid(),date:day(),title,items,order:sequence(items),cursor:0};
    persistVeraState();render();
  }
  function begin(){
    try{openSession($('sessionTitle249').value||'Sesión de fuerza',parse($('sessionLines249').value));}catch(e){msg(e.message);}
  }
  function beginPlan(date){
    const session=workoutPlan24?.days.find(d=>d.date===date&&d.type==='training');
    if(!session||date!==day())return msg('Abre la sesión de hoy.');
    try{
      const items=movements(session.exercises.map(e=>({...e,muscle:e.group,group:''})));
      openSession(session.title,items);
      if(tab!=='Entrenamiento')go('Entrenamiento');
      document.getElementById('activeReps249')?.closest('section')?.scrollIntoView({block:'start'});
    }catch(e){msg(e.message);}
  }
  function saveSet(){
    const a=s.activeSession249,item=a?.order[a.cursor],e=a?.items[item?.i];if(!e)return;
    try{
      const id=a.id+'-'+a.cursor;
      if(s.logs.some(r=>r.id===id))throw Error('Ya está guardada esta serie.');
      const row=validateTraining14({date:a.date,exercise:e.name,enteredKg:$('activeKg249').value,reps:$('activeReps249').value,rir:$('activeRir249').value,mode:$('activeMode249').value});
      const record={...row,id,kind:'Entrenamiento',setType:'Trabajo',group:e.muscle,plannedRestSeconds:e.restSeconds,...(e.group?{groupCode:e.group,round:item.round}:{}),sessionId:a.id};
      s.logs.push(record);a.cursor++;s.restSeconds13=e.restSeconds;
      if(typeof VeraRest249!=='undefined')VeraRest249.begin(record.id,e.restSeconds);
      save();render();return confirmTrainingWrite247(record,'Serie');
    }catch(err){msg(err.message);}
  }
  function active(a){
    const current=a.order[a.cursor],item=current&&a.items[current.i],previous=item&&s.logs.filter(r=>r.kind==='Entrenamiento'&&r.exercise===item.name&&!r.machine&&(r.setType||'Trabajo')==='Trabajo').at(-1);
    return '<section class="training23"><h3>'+safe(a.title)+'</h3><p>'+a.cursor+' / '+a.order.length+' series · '+safe(a.date)+'</p>'+
      (item?'<h4>'+safe(item.name)+(item.group?' · '+safe(item.group)+' · ronda '+current.round:'')+'</h4>'+
      field('activeKg249','Carga (kg)',previous?trainingLoad14(previous).enteredKg??'':'','number','min="0" max="2000" step="any"')+
      selectField('activeMode249','Modo de carga',['total','side','assistance'],previous?trainingLoad14(previous).mode:'total')+
      field('activeReps249','Repeticiones',item.setReps?.[current.round-1]??item.reps,'number','min="1" max="300"')+
      field('activeRir249','RIR opcional','','number','min="0" max="10"')+
      '<button class="primary" onclick="VeraTrainingDesk249.saveSet()">Confirmar serie y avanzar</button>':'<p>Secuencia completada.</p>')+
      '<button onclick="VeraTrainingDesk249.finish()">Cerrar sesión</button></section>';
  }
  function finish(){if(confirm('¿Cerrar la sesión y conservar las series realizadas?')){delete s.activeSession249;persistVeraState();render();}}
  function panel(){
    const days=workoutPlan24?.days.filter(d=>d.exercises.length)||[];
    return (s.activeSession249?active(s.activeSession249):'')+'<details><summary>Preparar sesión, circuitos y plantillas</summary>'+
      (days.length?'<label>Día del plan<select id="sessionDay249">'+days.map(d=>'<option value="'+safe(d.date)+'" '+(d.date===day()?'selected':'')+'>'+safe(d.date+' · '+d.title)+'</option>').join('')+'</select></label><button onclick="VeraTrainingDesk249.fromPlan()">Copiar sesión del plan</button>':'')+
      (templateBook().length?'<label>Plantillas guardadas<select id="tplSelect249">'+templateBook().map(t=>'<option value="'+safe(t.id)+'">'+safe(t.name)+' · v'+t.version+'</option>').join('')+'</select></label><button onclick="VeraTrainingDesk249.loadTemplate()">Usar plantilla</button>':'')+
      field('sessionTitle249','Nombre','Sesión de fuerza','text','maxlength="100"')+
      '<label>Una línea por ejercicio · ejercicio | series | repeticiones | descanso (s) | bloque | material | músculo | espacio<textarea id="sessionLines249" rows="5" placeholder="Remo | 3 | 10 | 90 | A | Mancuernas"></textarea></label>'+
      '<p>Usa la misma letra para alternar ejercicios por rondas.</p><details><summary>Hoy tengo…</summary>'+
      field('limitMinutes249','Minutos disponibles',30,'number','min="5" max="240"')+field('limitEquipment249','Material disponible (separado por comas)','','text')+field('limitSpace249','Espacio disponible (opcional)','','text')+
      selectField('limitIntensity249','Intensidad',['Habitual','Ligera'],'Habitual')+'<button onclick="VeraTrainingDesk249.adapt()">Previsualizar ajuste para esta sesión</button></details>'+
      '<pre style="white-space:pre-wrap" id="sessionComparison249"></pre><button class="primary" onclick="VeraTrainingDesk249.begin()">Iniciar sesión con estos ejercicios</button>'+
      '<button onclick="VeraTrainingDesk249.template()">Guardar versión de plantilla</button><button onclick="VeraTrainingDesk249.template(true)">Exportar plantilla</button>'+
      '<label>Importar plantilla para revisar<input type="file" accept=".json" onchange="VeraTrainingDesk249.readTemplate(this.files[0])"></label></details>'+VeraCycle249.panel();
  }
  return {panel,begin,beginPlan,finish,saveSet,fromPlan,readTemplate,adapt,template,loadTemplate,parse,sequence};
})();


const VeraRest249=(()=>{
  function end(){
    const r=s.restClock249;if(!r)return;
    const row=s.logs.find(v=>v.id===r.id);
    if(row)row.actualRestSeconds=Math.min(86400,Math.round((r.elapsed+(r.start?Math.max(0,Date.now()-r.start):0))/1000));
    delete s.restClock249;s.restEnds13=0;
  }
  function begin(id,seconds){
    end();s.restClock249={id,seconds,elapsed:0,start:Date.now()};s.restEnds13=Date.now()+seconds*1000;
  }
  function toggle(){
    const r=s.restClock249;if(!r)return;
    if(r.start){r.elapsed+=Math.max(0,Date.now()-r.start);r.start=0;s.restEnds13=0;}
    else{r.start=Date.now();s.restEnds13=r.start+Math.max(0,r.seconds*1000-r.elapsed);}
    persistVeraState();render();
  }
  function stop(){end();save();render();}
  function panel(){const r=s.restClock249;return r?'<p>'+ (r.start?'En descanso':'Descanso en pausa')+' · objetivo '+r.seconds+' s</p>'+
    '<button type="button" onclick="VeraRest249.toggle()">'+(r.start?'Pausar descanso':'Reanudar descanso')+'</button><button type="button" onclick="VeraRest249.stop()">Terminar y guardar tiempo real</button>':'';}
  setInterval(()=>{const r=s.restClock249;if(r?.start&&!r.warned&&r.elapsed+Date.now()-r.start>=r.seconds*1000){r.warned=true;persistVeraState();navigator.vibrate?.(120);}},1000);
  return {end,begin,toggle,stop,panel};
})();
const VeraCycle249=(()=>{
  function cycle(){return s.trainingCycles249?.at(-1);}
  function weekDate(start,offset){const d=new Date(start+'T12:00:00');d.setDate(d.getDate()+offset*7);return day(d);}
  function create(){
    const goal=$('cycleGoal249').value.trim(), start=$('cycleDate249').value, count=Number($('cycleWeeks249').value);
    if(!goal||!start||new Date(start+'T12:00:00').getDay()!==1||!Number.isInteger(count)||count<2||count>16)return msg('Introduce un objetivo, un lunes de inicio y entre 2 y 16 semanas.');
    const phases=Array.from({length:count},(_,i)=>({week:weekDate(start,i),phase:i===count-1?'Descarga':i===0?'Preparación':'Desarrollo'}));
    const old=s.trainingCycles249||[];s.trainingCycles249=[...old.slice(-39),{start,goal,phases,created:new Date().toISOString(),rev:(old.at(-1)?.rev||0)+1}];persistVeraState();render();
  }
  function prepare(){
    const c=cycle(),phase=c?.phases.find(p=>p.week===workoutWeek24());
    if(!phase)return msg('Selecciona en el plan una semana del ciclo.');
    const request='Objetivo del ciclo: '+c.goal+'. Fase de esta semana: '+phase.phase+'. Revisa las sesiones realizadas y ajusta las pendientes a esa fase.';
    workoutDraftInput24(request);workoutChangeOptions24('editDate','');render();msg('La petición del ciclo está lista en Adaptar mi tabla. Revísala antes de generar.');
  }
  function schedule(){
    const date=$('rideDate249').value,role=$('ridePurpose249').value,minutes=Number($('rideMins249').value);
    if(!date||date<day()||!Number.isInteger(minutes)||minutes<1||minutes>1440)return msg('Revisa fecha y minutos de la salida.');
    s.plannedRides249??=[];if(!s.plannedRides249.some(r=>r.date===date&&r.role===role&&r.minutes===minutes))s.plannedRides249.push({id:uid(),date,role,minutes});persistVeraState();render();
  }
  function reschedule(id){
    const ride=s.plannedRides249?.find(r=>r.id===id);if(!ride)return;
    const plan=workoutPlan24?.days.find(d=>d.date===ride.date);if(!plan)return msg('Selecciona primero la semana de esa salida.');
    const request='El '+ride.date+' hay una salida de bicicleta prevista de '+ride.minutes+' minutos ('+ride.role+'). Reorganiza las sesiones pendientes para poder combinarla con '+plan.title+'.';
    workoutDraftInput24(request);workoutChangeOptions24('editDate',ride.date);render();msg('Petición preparada. Revisa el cambio y confirma en Adaptar mi tabla.');
  }
  function remove(id){s.plannedRides249=(s.plannedRides249||[]).filter(r=>r.id!==id);persistVeraState();render();}
  function panel(){
    const c=cycle(),days=workoutPlan24?.days||[],rides=s.plannedRides249||[];
    return '<details><summary>Ciclo de entrenamiento y calendario</summary>'+
      (c?'<h3>'+safe(c.goal)+'</h3>'+c.phases.map(p=>'<p>'+safe(p.week+' · '+p.phase)+'</p>').join('')+'<button onclick="VeraCycle249.prepare()">Preparar la semana seleccionada con esta fase</button>':'')+
      '<details><summary>Crear o revisar ciclo</summary>'+field('cycleGoal249','Objetivo',c?.goal||'','text','maxlength="160"')+field('cycleDate249','Lunes de inicio',monday21(),'date')+
      field('cycleWeeks249','Semanas',c?.phases.length||4,'number','min="2" max="16"')+'<button onclick="VeraCycle249.create()">Guardar versión del ciclo</button>'+
      (s.trainingCycles249||[]).map(x=>'<p>v'+x.rev+' · '+safe(x.goal)+' · '+safe(x.start)+' · '+x.phases.length+' semanas</p>').join('')+'</details>'+
      '<h3>Fuerza y bicicleta</h3>'+days.map(d=>'<p>'+safe(d.date+' · '+d.title)+'</p>').join('')+
      rides.filter(r=>r.date>=day()&&/^[A-Za-z0-9_-]{1,120}$/.test(r.id)).map(r=>{const clash=days.find(d=>d.date===r.date&&d.exercises.length);return '<p>'+safe(r.date+' · '+r.role+' · '+r.minutes+' min')+(clash?'<br>Coincide con '+safe(clash.title)+' <button onclick="VeraCycle249.reschedule(\''+safe(r.id)+'\')">Preparar reajuste</button>':'')+' <button onclick="VeraCycle249.remove(\''+safe(r.id)+'\')">Quitar previsión</button></p>';}).join('')+
      field('rideDate249','Día de la salida',day(),'date','min="'+day()+'"')+selectField('ridePurpose249','Prioridad',['Salida clave','Desplazamiento','Recuperación'],'Desplazamiento')+
      field('rideMins249','Duración prevista (min)',30,'number','min="1" max="1440"')+'<button onclick="VeraCycle249.schedule()">Añadir previsión de bicicleta</button></details>';
  }
  return {panel,create,schedule,prepare,reschedule,remove};
})();


const VeraSensors249=(()=>{
  const units={watts:'W',bpm:'lat/min',rpm:'rev/min'};
  function select(){
    if(!window.VeraNative?.chooseSensor249)return msg('El sensor requiere la aplicación Android.');
    VeraNative.chooseSensor249(sessionStorage.veraUser);
  }
  function disconnect(){window.VeraNative?.closeSensor249?.();if($('sensorRead249'))$('sensorRead249').textContent='Sin conectar';}
  function update(){
    if(document.hidden||!validSession||!sessionStorage.veraUser||!window.VeraNative?.sensorSnapshot249)return;
    const out=$('sensorRead249'),active=s.indoorRide249;if(!out&&!active)return;
    let snap={};try{snap=JSON.parse(VeraNative.sensorSnapshot249(sessionStorage.veraUser));}catch{return;}
    const current=Object.entries(snap.samples||{}).filter(([k,v])=>units[k]&&Number.isFinite(v.value)&&Date.now()-v.at<12000);
    if(out)out.textContent=[snap.device,snap.status||'Sin sensor',...current.map(([k,v])=>v.value+' '+units[k]),current.length?'':'Sin mediciones recientes'].filter(Boolean).join(' · ');
    if(!active||active.end)return;
    let changed=false;
    for(const [metric,sample] of current){
      if(sample.at<active.start || active.last[metric]===sample.at || active.samples.length>=5000)continue;
      active.samples.push({metric,unit:units[metric],device:snap.device,at:sample.at,value:sample.value});active.last[metric]=sample.at;changed=true;
    }
    if(changed)persistVeraState();
  }
  function begin(){if(s.indoorRide249)return;s.indoorRide249={id:uid(),start:Date.now(),samples:[],last:{}};persistVeraState();render();}
  async function finish(){
    const ride=s.indoorRide249;if(!ride)return;
    const end=ride.end??Date.now(),durationSeconds=Math.round((end-ride.start)/1000);
    if(durationSeconds<1||durationSeconds>86400)return msg('La sesión debe durar entre un segundo y 24 horas.');
    if(!ride.end){ride.end=end;persistVeraState();}
    const record={id:ride.id,date:day(new Date(ride.start)),kind:'Cardio',source:'manual',sport:'cycling',indoor:true,start:ride.start,end,durationSeconds,value:durationSeconds/60,note:'Ciclismo interior'};
    // Preserve actual samples locally. Only compact per-device metrics are sent with the diary.
    record.sensorMetrics=Object.keys(units).flatMap(metric=>{
      const readings=ride.samples.filter(s=>s.metric===metric);
      return [...new Set(readings.map(s=>s.device))].map(device=>{const vals=readings.filter(s=>s.device===device);return {metric,device,unit:units[metric],count:vals.length,mean:Math.round(vals.reduce((n,r)=>n+r.value,0)/vals.length),firstAt:vals[0].at,lastAt:vals.at(-1).at};});
    });
    await VeraSport24.persist(record);if(s.indoorRide249!==ride)return;
    const ack=s.diaryRevisions?.[ride.id];if(ack?.raw===JSON.stringify(s.logs.find(r=>r.id===ride.id))){s.sensorHistory249??={};s.sensorHistory249[ride.id]=ride.samples;delete s.indoorRide249;persistVeraState();render();}
  }
  function panel(){const ride=s.indoorRide249;
    return '<details><summary>Ciclismo interior y sensor Bluetooth</summary><p id="sensorRead249">Buscando estado del sensor…</p>'+
      '<button onclick="VeraSensors249.select()">Elegir sensor emparejado</button><button onclick="VeraSensors249.disconnect()">Desconectar</button>'+
      '<p>Con VERA abierta se registran muestras de pulso, potencia o cadencia. Los intervalos sin señal quedan sin dato.</p>'+
      (ride?'<button onclick="VeraSensors249.finish()">Guardar ciclismo interior</button>':'<button onclick="VeraSensors249.begin()">Iniciar ciclismo interior</button>')+'</details>';
  }
  setInterval(update,2500);return {select,disconnect,begin,finish,panel};
})();


const VeraRoutes249=(()=>{
  let paintId=0;
  function snapshot(){try{return JSON.parse(window.VeraNative?.routeSnapshot249?.(sessionStorage.veraUser)||'{}');}catch{return {};}}
  function start(){if(!window.VeraNative?.routeStart249)return msg('El recorrido necesita la APK Android.');
    const days=Number($('keepRoute249').value);
    if(confirm('¿Guardar en este móvil las coordenadas de esta actividad durante '+days+' día(s)? Podrás borrarlas desde aquí.'))VeraNative.routeStart249(sessionStorage.veraUser,$('sportKind24').value,days);}
  function erase(map){if(confirm(map?'¿Eliminar la copia local del mapa?':'¿Eliminar las coordenadas guardadas en este móvil?')){VeraNative.eraseRoute249(sessionStorage.veraUser,map);draw();}}
  function coords(v){const y=Math.max(-85,Math.min(85,v[2]))*Math.PI/180;return [(v[3]+180)/360,(1-Math.log(Math.tan(y)+1/Math.cos(y))/Math.PI)/2];}
  function readPoints(){
    const data=snapshot(),points=data.points||[],sessions=[...new Set(points.map(p=>p[0]))],choice=$('routeSession249');
    if(choice && sessions.length && !sessions.includes(choice.value))choice.innerHTML=sessions.reverse().map(id=>'<option value="'+safe(id)+'">'+safe(new Date(points.find(p=>p[0]===id)[1]).toLocaleString('es-ES'))+'</option>').join('');
    return {points:points.filter(p=>p[0]===choice?.value),map:data.map};
  }
  async function draw(){
    const canvas=$('routeMap249');if(!canvas)return;const generation=++paintId;
    const data=readPoints(),ctx=canvas.getContext('2d'),route=data.points.map(coords),status=$('routeMessage249');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!route.length){status.textContent='Aún no hay posiciones GPS para mostrar.';return;}
    let x0=1,y0=1,x1=0,y1=0;for(const [x,y] of route){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const z=Math.max(0,Math.min(18,Math.floor(Math.log2(Math.min((canvas.width-30)/Math.max(.0000001,x1-x0),(canvas.height-30)/Math.max(.0000001,y1-y0))/256))));
    const world=256*2**z,ox=(x0+x1)*world/2-canvas.width/2,oy=(y0+y1)*world/2-canvas.height/2;
    function path(){
      ctx.beginPath();route.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x*world-ox,y*world-oy));ctx.strokeStyle='#166d52';ctx.lineWidth=4;ctx.stroke();
      const [x,y]=route.at(-1);ctx.fillStyle='#173b4d';ctx.beginPath();ctx.arc(x*world-ox,y*world-oy,5,0,Math.PI*2);ctx.fill();
    }
    path();status.textContent='Recorrido GPS local · '+route.length+' posiciones.';
    if(!data.map)return;
    const loads=[];for(let x=Math.floor(ox/256);x<=Math.floor((ox+canvas.width)/256);x++)for(let y=Math.floor(oy/256);y<=Math.floor((oy+canvas.height)/256);y++){
      if(x<0||y<0||x>=2**z||y>=2**z)continue;
      loads.push(new Promise(resolve=>{const image=new Image();image.onload=()=>resolve([image,x*256-ox,y*256-oy]);image.onerror=()=>resolve(null);image.src='/map249/'+z+'/'+x+'/'+y;}));
    }
    const tiles=await Promise.all(loads);if(generation!==paintId||!canvas.isConnected)return;
    for(const tile of tiles)if(tile)ctx.drawImage(...tile,256,256);
    path();status.textContent+=tiles.some(Boolean)?' Mapa sin conexión.':' El mapa instalado no cubre esta zona o nivel.';
  }
  function gpx(){const p=readPoints().points;if(!p.length)return msg('Selecciona un recorrido con posiciones reales.');
    const xml=p.map(v=>'<trkpt lat="'+Number(v[2])+'" lon="'+Number(v[3])+'"><time>'+new Date(v[1]).toISOString()+'</time></trkpt>').join('');
    if(confirm('¿Exportar las coordenadas y horas de esta actividad?'))VeraSports249.download('vera-recorrido.gpx','application/gpx+xml','<?xml version="1.0" encoding="UTF-8"?><gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="VERA"><trk><name>Recorrido</name><trkseg>'+xml+'</trkseg></trk></gpx>');}
  function panel(){return '<details ontoggle="if(this.open)VeraRoutes249.draw()"><summary>Recorrido privado y mapa sin conexión</summary>'+
    '<p>El inicio GPS habitual guarda distancia y tiempo. Para ver el trazado puedes guardar también las coordenadas de esta actividad en el móvil. Al caducar se eliminan en la próxima lectura.</p>'+
    '<label>Conservar coordenadas<select id="keepRoute249"><option value="1">Un día</option><option value="7">Siete días</option></select></label><button onclick="VeraRoutes249.start()">Iniciar GPS guardando este recorrido</button>'+
    '<p>Para añadir calles sin conexión, importa tu mapa MBTiles ráster con licencia para uso local (PNG/JPEG, hasta 128 MB). El mapa muestra el trazado y la última posición. La navegación giro a giro requiere otro servicio.</p>'+
    '<button onclick="window.VeraNative?.importMap249(sessionStorage.veraUser)">Importar mapa descargado</button><label>Actividad<select id="routeSession249" onchange="VeraRoutes249.draw()"></select></label>'+
    '<canvas id="routeMap249" width="480" height="280" style="width:100%;height:auto" aria-label="Trazado GPS guardado"></canvas><p id="routeMessage249"></p>'+
    '<button onclick="VeraRoutes249.draw()">Actualizar trazado</button><button onclick="VeraRoutes249.gpx()">Exportar recorrido GPX</button><button onclick="VeraRoutes249.erase(false)">Eliminar coordenadas</button><button onclick="VeraRoutes249.erase(true)">Eliminar mapa</button></details>';}
  return {draw,erase,start,gpx,panel};
})();


const VeraExternal249=(()=>{
  function prepare(){
    draftSet13();const d=s.setDraft||{},owner=sessionStorage.veraUser;
    if(!window.VeraNative?.prepareExternalSet249)return msg('Los controles de bloqueo están disponibles en la aplicación Android.');
    if(d.date!==day())return msg('Prepara una serie del día actual para confirmarla desde la notificación.');
    try{
      const row=validateTraining14({exercise:d.exercise,date:d.date,enteredKg:d.kg,mode:d.mode,reps:d.reps,rir:d.rir,note:d.note});
      row.id='external-'+crypto.randomUUID();row.kind='Entrenamiento';row.setType=d.setType||'Trabajo';
      if(d.machine){row.machine=d.machine;row.gym=s.gym||'';}if(d.rom)row.rom=d.rom;
      if(d.groupCode){if(!Number.isInteger(Number(d.round))||Number(d.round)<1||Number(d.round)>99)throw Error('Revisa la ronda de la superserie.');row.groupCode=d.groupCode;row.round=Number(d.round);}
      row.plannedRestSeconds=Math.min(1800,Math.max(5,Number($('restSeconds13')?.value)||90));
      msg(VeraNative.prepareExternalSet249(owner,JSON.stringify(row))?'Serie preparada. Confírmala en la notificación cuando la hayas realizado.':'Revisa los permisos de notificación o la serie que ya está pendiente.');
    }catch(e){msg(e.message);}
  }
  function settle(){
    if(document.hidden||!validSession||!sessionStorage.veraUser||!window.VeraNative?.externalSet249)return;
    const owner=sessionStorage.veraUser;
    let p;try{p=JSON.parse(VeraNative.externalSet249(owner));}catch{return;}
    if(!p.done||p.row?.id!==p.id)return;
    if(!s.logs.some(r=>r.id===p.id)){s.logs.push(p.row);s.restEnds13=p.done+p.row.plannedRestSeconds*1000;save();}
    if(!stateWriteError){VeraNative.clearExternalSet249(owner,p.id);render();}
  }
  function cancel(){const owner=sessionStorage.veraUser;if(!window.VeraNative?.externalSet249)return;const p=JSON.parse(VeraNative.externalSet249(owner));if(p.done)return settle();if(p.id){VeraNative.clearExternalSet249(owner,p.id);msg('Se ha retirado la serie preparada.');}}
  setInterval(settle,5000);document.addEventListener('visibilitychange',settle);
  return {prepare,cancel,settle};
})();


const VeraStrength249=(()=>{
  function series(key){
    return s.logs.filter(r=>r.kind==='Entrenamiento'&&r.exercise&&trainingKey23(r.exercise)===trainingKey23(key.exercise)&&
      trainingKey23(r.machine)===trainingKey23(key.machine)&&(!r.machine||trainingKey23(r.gym)===trainingKey23(key.gym))&&
      trainingKey23(r.rom)===trainingKey23(key.rom)&&(r.setType||'Trabajo')==='Trabajo'&&trainingLoad14(r).mode===key.mode&&Number.isFinite(trainingLoad14(r).enteredKg)&&r.reps?.length)
      .sort((a,b)=>a.date.localeCompare(b.date));
  }
  function currentKey(){const d=s.setDraft||{};return {exercise:d.exercise,machine:d.machine,gym:s.gym,rom:d.rom,mode:d.mode||'total'};}
  function progression(rows,reps,step,limit){
    if(rows.length<2)return {reason:'Hacen falta dos series de trabajo comparables con carga registrada.'};
    const [a,b]=rows.slice(-2),first=trainingLoad14(a).enteredKg,last=trainingLoad14(b).enteredKg;
    if(first!==last || [...a.reps,...b.reps].some(n=>n<reps))return {kg:last,reason:'Mantener la referencia hasta completar dos series con la misma carga y las repeticiones objetivo.'};
    const target=last+(trainingLoad14(b).mode==='assistance'?-step:step);
    if(target<0||target>limit)return {kg:last,reason:'Se mantiene la referencia dentro del límite configurado del material.'};
    return {kg:Math.round(target*100)/100,reason:'Las dos últimas series de trabajo alcanzaron el objetivo con la misma carga.'};
  }
  function propose(apply){
    draftSet13();const key=currentKey(),rows=series(key),reps=Number($('goalReps249').value),step=Number($('loadStep249').value),limit=Number($('loadCap249').value);
    if(!Number.isInteger(reps)||reps<1||reps>300||!(step>0&&step<=100)||!(limit>0&&limit<=2000))return msg('Revisa repeticiones, incremento y carga máxima.');
    const suggestion=progression(rows,reps,step,limit);$('progressionExplain249').textContent=suggestion.reason+(suggestion.kg!=null?' Propuesta: '+suggestion.kg+' kg.':'');
    if(apply && suggestion.kg!=null){s.progressionUndo249={key,before:$('setKg13').value,after:String(suggestion.kg)};$('setKg13').value=suggestion.kg;draftSet13();persistVeraState();}
  }
  function undo(){
    const undo=s.progressionUndo249;if(!undo||JSON.stringify(undo.key)!==JSON.stringify(currentKey())||$('setKg13').value!==undo.after)return msg('La carga o el ejercicio ya han cambiado.');
    $('setKg13').value=undo.before;draftSet13();delete s.progressionUndo249;persistVeraState();msg('Carga anterior recuperada en el formulario.');
  }
  function records(){
    draftSet13();const rows=series(currentKey()),text=$('strengthHistory249');
    if(!rows.length){text.textContent='Sin series de trabajo con condiciones comparables.';return;}
    const modes=trainingLoad14(rows[0]).mode,loads=rows.map(r=>trainingLoad14(r).enteredKg);
    const weeks={};for(const r of s.logs.filter(x=>x.kind==='Entrenamiento'&&(x.setType||'Trabajo')==='Trabajo'&&x.date>=monday21())){const key=r.group||'Grupo sin registrar';weeks[key]=(weeks[key]||0)+(r.reps?.length||0);}
    const breakdown=Object.entries(weeks).map(([k,n])=>k+' · '+n+' series').join('\n');
    text.textContent=(modes==='assistance'?'Menor asistencia registrada · '+Math.min(...loads):'Mayor carga registrada · '+Math.max(...loads))+' kg\n'+rows.slice(-12).map(r=>r.date+' · '+r.reps.join('/')+' rep. · '+trainingLoad14(r).enteredKg+' kg').join('\n')+'\nTrabajo de esta semana\n'+breakdown;
  }
  function plates(){
    const target=Number($('barTarget249').value),bar=Number($('bar249').value),list=$('plateStock249').value.split(',').map(v=>v.trim().split('x').map(Number));
    if(!Number.isFinite(target)||target<bar||target>2000||!(bar>0)||list.length>30||list.some(([kg,n])=>!(kg>0&&kg<=100&&Number.isInteger(n)&&n>=1&&n<=30)))return msg('Indica carga total, barra y pares disponibles (por ejemplo, 20x2, 5x1).');
    const wanted=Math.round((target-bar)*50),combinations=new Map([[0,[]]]);
    for(const [kg,count] of list.sort((a,b)=>b[0]-a[0])){
      for(let i=0;i<count;i++)for(const [weight,used] of [...combinations]){const next=weight+Math.round(kg*100);if(next<=wanted&&!combinations.has(next))combinations.set(next,[...used,kg]);}
    }
    const best=[...combinations.keys()].reduce((n,v)=>Math.max(n,v),0),selected=combinations.get(best);
    $('platesResult249').textContent='Por lado: '+(selected.length?selected.join(' + ')+' kg':'sin discos')+' · total alcanzable '+(bar+2*best/100)+' kg.';
  }
  function panel(){
    return '<details><summary>Progresión, historial comparable y discos</summary>'+
      '<button type="button" onclick="VeraStrength249.records()">Ver series del ejercicio y puesto seleccionados</button><pre id="strengthHistory249" style="white-space:pre-wrap"></pre>'+
      field('goalReps249','Repeticiones objetivo',10,'number','min="1" max="300"')+field('loadStep249','Paso de carga (kg)',2.5,'number','min=".01" step="any"')+
      field('loadCap249','Límite del material (kg)',100,'number','min=".01" max="2000" step="any"')+
      '<button type="button" onclick="VeraStrength249.propose(false)">Calcular propuesta</button><p id="progressionExplain249" role="status"></p>'+
      '<button type="button" onclick="VeraStrength249.propose(true)">Usar esta carga</button><button type="button" onclick="VeraStrength249.undo()">Deshacer cambio de carga</button>'+
      '<details><summary>Preparar discos por lado</summary>'+field('barTarget249','Carga total (kg)',60,'number')+field('bar249','Barra (kg)',20,'number')+
      field('plateStock249','Discos por lado · kg x cantidad','20x1,10x1,5x1,2.5x1','text')+'<button type="button" onclick="VeraStrength249.plates()">Calcular discos</button><output id="platesResult249"></output></details></details>';
  }
  function machine(m){
    if(!m?.id)return;const station=[m.brand,m.model,m.id].filter(Boolean).join(' · '),prev=s.logs.filter(r=>r.kind==='Entrenamiento'&&r.gym===m.gym&&r.machine===station).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
    s.gym=m.gym;s.setDraft={exercise:m.type,machine:station,kg:prev?trainingLoad14(prev).enteredKg:'',mode:prev?trainingLoad14(prev).mode:'total',reps:prev?.reps?.at(-1)||'',rom:prev?.rom||'',setType:'Trabajo',date:day(),autoRest:true};go('Entrenamiento');
    $('setName13')?.scrollIntoView({block:'center'});
  }
  return {panel,propose,undo,plates,records,machine,progression};
})();


const VeraPlanHistory249=(()=>{
  let snapshot;
  function panel(){return '<details><summary>Historial de esta tabla</summary><button onclick="VeraPlanHistory249.load()">Comparar versiones guardadas</button><div id="planHistory249"></div></details>';}
  async function load(){
    const target=$('planHistory249'),owner=sessionStorage.veraUser,token=sessionStorage.veraToken,state=s,week=workoutWeek24();
    try{
      const result=await api('workouts/weekly',{week,rulesVersion:249,history249:true,readOnly:true});
      if(!sameVeraSession(owner,token,state)||workoutWeek24()!==week||!target?.isConnected)return;
      snapshot={base:result.base,owner,token,state,week,versions:result.versions};
      target.innerHTML=result.versions.length?result.versions.map(v=>'<details><summary>'+safe(new Date(v.stamp).toLocaleString('es-ES'))+'</summary><p>'+safe(v.reason||v.summary)+'</p>'+
      v.days.map(d=>{const current=workoutPlan24?.days.find(x=>x.date===d.date);return '<p>'+safe(d.date)+'<br>Antes · '+safe(d.exercises.join(', ')||d.title)+'<br>Ahora · '+safe(current?.exercises?.map(e=>e.name).join(', ')||current?.title||'Sin dato')+'</p>';}).join('')+
      (v.restorable?'<button onclick="VeraPlanHistory249.restore('+Number(v.id)+')">Restaurar versión</button>':'<p>Solo consulta. Han cambiado los registros o las reglas.</p>')+'</details>').join(''):'<p>Aún no hay versiones anteriores de esta semana.</p>';
    }catch(e){if(sameVeraSession(owner,token,state))msg(e.message);}
  }
  async function restore(id){const view=snapshot;if(!view||!sameVeraSession(view.owner,view.token,view.state)||workoutWeek24()!==view.week||!view.versions.some(v=>v.id===id&&v.restorable))return;
    if(!confirm('¿Restaurar esta versión de la semana en tu cuenta? La tabla actual pasará al historial.'))return;
    try{await api('workouts/weekly',{week:view.week,restore249:id,base249:view.base,rulesVersion:249});if(!sameVeraSession(view.owner,view.token,view.state)||workoutWeek24()!==view.week)return;
      snapshot=null;await loadWorkouts24();msg('Versión recuperada.');}catch(e){if(sameVeraSession(view.owner,view.token,view.state))msg(e.message);}
  }
  return {panel,load,restore};
})();

