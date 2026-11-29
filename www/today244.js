/* Daily dashboard: no weekly totals, no inferred distances or cross-source sums. */
const VeraToday244=(()=>{
 const n=value=>numberMetric21(value),health=r=>r.source==='health'||r.source==='Health Connect';
 const sum=(rows,get)=>{const values=rows.map(get).filter(v=>v!==null);return values.length?values.reduce((a,b)=>a+b,0):null;};
 const fmt=(value,unit='',digits=0)=>value===null?'Sin dato':Number(value).toLocaleString('es-ES',{maximumFractionDigits:digits})+(unit?' '+unit:'');
 const origin=r=>health(r)?r.healthOrigin==='com.google.android.apps.fitness'?'Google Fit · Health Connect':'Health Connect':r.source==='gps'?'GPS de Vera':'Vera';
 const sports={cycling:'Ciclismo',running:'Carrera',walking:'Caminata',swimming:'Natación'};
 function selected(logs,now){const today=metricDay21(now),midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime(),seen=new Set(),rows=[];for(const original of Array.isArray(logs)?logs:[]){if(!original||!validMetricDate21(original.date)||original.id&&seen.has(original.id))continue;let r=original;const activity=['Cardio','Entrenamiento'].includes(r.kind),start=n(r.start),end=n(r.end);
  if(activity&&start!==null&&end!==null){if(end<=start||start>+now||end>+now||![metricDay21(new Date(start)),metricDay21(new Date(end))].includes(r.date))continue;const a=Math.max(start,midnight),b=Math.min(end,+now);if(b<=a)continue;const clipped=a!==start||b!==end;r={...r,date:today,durationSeconds:clipped?(b-a)/1000:(n(r.durationSeconds)??(n(r.minutes)!==null?n(r.minutes)*60:(b-a)/1000)),minutes:clipped?(b-a)/60000:(n(r.durationSeconds)!==null?n(r.durationSeconds)/60:(n(r.minutes)??(b-a)/60000)),...(clipped?{distanceMeters:null,energyKcal:null,avgSpeedKmh:null,todayClipped:true}:{}),todayStart:a,todayEnd:b};
  }else{if(r.date!==today)continue;if(start!==null&&(start>+now||metricDay21(new Date(start))!==today))continue;}
  if(r.id)seen.add(r.id);rows.push(r);
 }return rows;}
 function summary(logs,now=new Date()){
  const rows=selected(logs,now),today=metricDay21(now),meals=rows.filter(r=>r.kind==='Comida'),supplements=rows.filter(r=>r.kind==='Suplemento');
  const nutrition=items=>Object.fromEntries(['kcal','protein','carbs','fat'].map(k=>[k,sum(items,r=>r.kind==='Bebida'&&k==='kcal'?n(r.kcal):nutritionValue21(r,k))]));
  const foodManual=meals.filter(r=>!health(r)),foodHealth=meals.filter(health),food={manual:nutrition(foodManual),health:nutrition(foodHealth),manualCount:foodManual.length,healthCount:foodHealth.length};food.chosen=food.manualCount?'manual':'health';
  food.total=Object.fromEntries(['kcal','protein','carbs','fat'].map(k=>[k,nutrientDay248([...meals,...supplements],k)]));
  const stepRows=rows.filter(r=>r.kind==='Pasos'),stepHealth=stepRows.filter(health).map(r=>n(r.value)).filter(x=>x!==null),stepManual=sum(stepRows.filter(r=>!health(r)),r=>n(r.value));const steps={value:stepHealth.length?Math.max(...stepHealth):stepManual,source:stepHealth.length?(stepRows.filter(health).every(r=>Array.isArray(r.healthOrigins)&&r.healthOrigins.length===1&&r.healthOrigins[0]==='com.google.android.apps.fitness')?'Google Fit · Health Connect · total diario':'Health Connect · total diario'):'Vera',manual:stepManual,health:stepHealth.length?Math.max(...stepHealth):null};
  const activityRows=rows.filter(r=>r.kind==='Cardio'||r.kind==='Entrenamiento'&&health(r)),keys=new Set(),activities=[];
  // Exact intervals identify mirrored workout imports; prefer own confirmed row, then Fit.
  for(const r of activityRows.slice().sort((a,b)=>(health(a)?a.healthOrigin==='com.google.android.apps.fitness'?1:2:0)-(health(b)?b.healthOrigin==='com.google.android.apps.fitness'?1:2:0))){const key=n(r.start)!==null&&n(r.end)!==null?[r.start,r.end,r.sport||'workout'].join('|'):r.healthRecordId?[r.healthOrigin,r.healthRecordId].join('|'):r.id||r;if(keys.has(key))continue;keys.add(key);activities.push(r);}
  const strength=rows.filter(r=>r.kind==='Entrenamiento'&&!health(r)),sets=strength.reduce((v,r)=>v+(Array.isArray(r.reps)?r.reps.filter(x=>n(x)>0).length:0),0),walking=activities.filter(r=>r.sport==='walking');
  const liquids=rows.flatMap(r=>{if(r.kind==='Agua')return [{row:r,ml:n(r.value),type:'water'}];if(r.kind==='Bebida')return [{row:r,ml:n(r.ml??r.volumeMl??(['kcal','cal'].includes(String(r.valueUnit||r.unit||'').toLowerCase())?null:r.value)),type:'drink'}];if(r.kind==='Suplemento'&&['water','milk','plant'].includes(r.mixingLiquid?.type))return [{row:r,ml:n(r.mixingLiquid.ml),type:r.mixingLiquid.type,fromSupplement:true}];return [];}).filter(x=>x.ml!==null);
  const waterManual=liquids.filter(x=>!health(x.row)),waterHealth=liquids.filter(x=>health(x.row)),water={manual:sum(waterManual,x=>x.ml),health:sum(waterHealth,x=>x.ml),mixing:sum(waterManual.filter(x=>x.fromSupplement),x=>x.ml),milk:sum(waterManual.filter(x=>['milk','plant'].includes(x.type)),x=>x.ml)};water.chosen=water.manual!==null?'manual':'health';
  const sleep=sleepSummary23(logs,today);
  return {today,rows,sleep,food,foodRecords:food.chosen==='manual'?foodManual:foodHealth,liquids,steps,activities,sets,strength,walkingDistance:sum(walking,r=>n(r.distanceMeters)),walkingCount:walking.length,water,supplements,supplementNutrition:nutrition(supplements),hasAny:rows.length>0};
 }
 const esc=x=>safe(String(x??''));
 function icon(name){const paths={sleep:'M20 15a8 8 0 0 1-11-11 9 9 0 1 0 11 11Z',food:'M5 3v7m3-7v7m-6-7v7c0 2 6 2 6 0M5 12v9m12-18v18m0-18c-5 2-5 9 0 9',steps:'M8 4c-3 1-4 5-2 7l3-1c1-3 1-5-1-6Zm7 9c-2 0-3 2-3 4l4 4c3-2 2-6-1-8Z',training:'M3 8v8m4-10v12m10-12v12m4-10v8M7 12h10',water:'M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z',supp:'m7 17 10-10M6 6a6 6 0 0 1 8 0l4 4a6 6 0 0 1-8 8l-4-4a6 6 0 0 1 0-8Z'};return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';}
 function metric(label,value){return '<span><small>'+label+'</small><strong>'+value+'</strong></span>';}
 function card(type,title,body,button,action){return '<article class="today244-card today244-'+type+'" id="daily-'+type+'" tabindex="-1"><header><span class="today244-icon">'+icon(type)+'</span><h2>'+title+'</h2></header>'+body+'<button onclick="'+action+'">'+button+' <span aria-hidden="true">↗</span></button></article>';}
 function activityName(r){if(sports[r.sport])return sports[r.sport];const text=String(r.activityName||r.title||r.exercise||'');if(text)return text;const note=String(r.note||'').split(' · ').filter(x=>x&&!/^Health Connect$|^\d+(?:[.,]\d+)? min$|^com\.|^app\./.test(x));return note.join(' · ')||'Actividad registrada';}
 function activityInfo(r){const duration=n(r.durationSeconds)??(n(r.minutes??r.value)!==null?n(r.minutes??r.value)*60:null),distance=n(r.distanceMeters),start=n(r.todayStart??r.start),date=start===null?null:new Date(start),hour=date&&Number.isFinite(+date)?String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')+' · ':'';return hour+(duration!==null?Math.floor(Math.round(duration)/60)+' min'+(Math.round(duration)%60?' '+Math.round(duration)%60+' s':''):'Tiempo sin dato')+(distance!==null?' · '+fmt(distance/1000,'km',2):sports[r.sport]?' · Distancia sin dato':'')+' · '+origin(r)+(r.todayClipped?' · Intervalo de hoy; pausas, distancia y energía no separables':'');}

 function recordName(r,fallback){return String(r.productName||r.name||r.note||r.product?.name||(typeof r.product==='string'?r.product:'')||fallback).slice(0,240);}
 function recordsList(items){if(!items.length)return '';const list='<ul class="today244-activities">'+items.map(x=>'<li><strong>'+esc(x.name)+'</strong><small>'+esc(x.detail)+'</small></li>').join('')+'</ul>';return items.length>3?'<details><summary>Ver '+items.length+' registros de hoy</summary>'+list+'</details>':list;}
 function restDuration(minutes){const total=Math.round(minutes);return [total>=60?Math.floor(total/60)+' h':'',total%60||total<60?total%60+' min':''].filter(Boolean).join(' ');}
 function body(){const data=summary(s.logs),f=data.food.total,water=data.water[data.water.chosen],name=s.profile?.name?.trim();
  const foodList=recordsList(data.foodRecords.map(r=>({name:recordName(r,'Comida registrada'),detail:fmt(nutritionValue21(r,'kcal'),'kcal')+' · '+origin(r)})));
  const waterList=recordsList(data.rows.filter(r=>['Agua','Bebida'].includes(r.kind)||r.kind==='Suplemento'&&r.mixingLiquid).map(r=>{const mix=r.kind==='Suplemento',ml=mix?n(r.mixingLiquid.ml):r.kind==='Agua'?n(r.value):n(r.ml??r.volumeMl??(['kcal','cal'].includes(String(r.valueUnit||r.unit||'').toLowerCase())?null:r.value)),kcal=r.kind==='Bebida'?(n(r.kcal)??(['kcal','cal'].includes(String(r.valueUnit||r.unit||'').toLowerCase())?n(r.value):null)):null;return {name:mix?'Mezcla de '+recordName(r,'suplemento'):recordName(r,r.kind==='Agua'?'Agua':'Bebida'),detail:(ml===null?'Volumen sin dato':fmt(ml,'ml'))+(kcal!==null?' · '+fmt(kcal,'kcal'):'')+' · '+origin(r)};}));
  const foodBody='<p class="today244-big">'+fmt(f.kcal,'kcal')+'</p><p>'+ (data.food.manualCount||data.food.healthCount?fmt(data.food[data.food.chosen+'Count'])+(data.food[data.food.chosen+'Count']===1?' registro de ':' registros de ')+(data.food.chosen==='manual'?'Vera':'Health Connect'):data.supplements.length?'Aporte de tus suplementos de hoy.':'Todavía no hay comida registrada hoy.')+'</p><div class="today244-macros">'+metric('Proteína',fmt(f.protein,'g',1))+metric('Hidratos',fmt(f.carbs,'g',1))+metric('Grasas',fmt(f.fat,'g',1))+'</div>'+foodList+(data.food.manualCount&&data.food.healthCount?'<details><summary>Otra fuente disponible</summary><p>Health Connect: '+fmt(data.food.health.kcal,'kcal')+'. Se promedian los totales disponibles de ambas fuentes por nutriente. Los suplementos se añaden una vez.</p></details>':'')+'<details class="today244-method"><summary>Qué incluye</summary><p>Incluye las comidas y las tomas de suplementos de hoy, con los nutrientes registrados del líquido de mezcla. Los campos sin dato no son cero.</p></details>';
  const stepsBody='<p class="today244-big">'+fmt(data.steps.value,'pasos')+'</p><p>'+ (data.steps.value===null?'Aún no hay pasos de hoy.':esc(data.steps.source))+'</p><div class="today244-macros">'+metric('Caminatas',String(data.walkingCount))+metric('Distancia registrada',fmt(data.walkingDistance===null?null:data.walkingDistance/1000,'km',2))+'</div><details class="today244-method"><summary>Origen de la distancia</summary><p>Viene de caminatas registradas; no se estima a partir de pasos.</p></details>'+(data.steps.health!==null&&data.steps.manual!==null?'<details><summary>Registro de Vera</summary><p>'+fmt(data.steps.manual,'pasos')+' en Vera. No se añaden al total diario de Health Connect.</p></details>':'');
  const strengthGroups=new Map();for(const r of data.strength){const name=String(r.exercise||r.note||'Entrenamiento de fuerza').slice(0,180),g=strengthGroups.get(name)||{name,rows:0,sets:0};g.rows++;g.sets+=Array.isArray(r.reps)?r.reps.filter(x=>n(x)>0).length:0;strengthGroups.set(name,g);}
  const latest=data.activities.slice().sort((a,b)=>(n(b.todayStart??b.start)??0)-(n(a.todayStart??a.start)??0))[0];
  const featured=latest?'<div class="today245-feature"><small>Actividad más reciente</small><strong>'+esc(activityName(latest))+'</strong><p>'+esc(activityInfo(latest))+'</p></div>':'';
  const trainingBody=featured+'<div class="today244-macros">'+metric('Actividades de hoy',String(data.activities.length))+metric('Series de fuerza',data.strength.length&&data.sets===0?'Sin dato':String(data.sets))+metric('Registros de fuerza',String(data.strength.length))+'</div>'+(data.activities.length>1?'<ul class="today244-activities">'+data.activities.filter(r=>r!==latest).map(r=>'<li><strong>'+esc(activityName(r))+'</strong><small>'+esc(activityInfo(r))+'</small></li>').join('')+'</ul>':data.activities.length||data.strength.length?'':'<p>No hay sesiones de cardio o Health Connect registradas hoy.</p>')+(strengthGroups.size?'<ul class="today244-activities">'+[...strengthGroups.values()].map(g=>'<li><strong>Fuerza · '+esc(g.name)+'</strong><small>'+g.rows+(g.rows===1?' registro de Vera · ':' registros de Vera · ')+(g.sets?g.sets+' series con repeticiones':'repeticiones sin dato')+'</small></li>').join('')+'</ul>':'')+'<details class="today244-method"><summary>Fuentes y recuento</summary><p>Incluye actividades de Fit, Health Connect y Vera de hoy. Sesiones con el mismo intervalo y deporte cuentan una vez. Los registros de fuerza sin repeticiones se muestran por nombre.</p>'+(data.activities.some(r=>sports[r.sport]&&n(r.distanceMeters)===null)?'<p>Distancia sin dato: no hay una distancia atribuible a esa sesión y al tramo de hoy. No equivale a cero kilómetros y no se estima a partir del tiempo.</p>':'')+'</details>';
  const waterBody='<p class="today244-big">'+fmt(water===null?null:water/1000,'L',2)+'</p><p>'+ (water===null?'Todavía no hay líquidos registrados hoy.':data.water.chosen==='manual'?'Líquidos registrados en Vera':'Líquidos de Health Connect')+'</p>'+(data.water.mixing!==null?'<p>'+fmt(data.water.mixing,'ml')+' proceden de la mezcla de suplementos'+(data.water.milk!==null?' · '+fmt(data.water.milk,'ml')+' de leche o bebida vegetal':'')+'. Incluidos una sola vez.</p>':'')+(data.water.manual!==null&&data.water.health!==null?'<details><summary>Otra fuente disponible</summary><p>Health Connect: '+fmt(data.water.health,'ml')+'. Se muestran separados para evitar duplicar bebidas.</p></details>':'')+waterList+'<details class="today244-method"><summary>Qué incluye</summary><p>Volumen de bebidas y mezcla de suplementos, una sola vez. No equivale a una estimación de agua pura.</p></details>';
  const suppBody='<p class="today244-big">'+data.supplements.length+' <span>'+(data.supplements.length===1?'toma':'tomas')+'</span></p>'+(data.supplements.length?'<ul class="today244-activities">'+data.supplements.map(r=>'<li><strong>'+esc(recordName(r,'Suplemento registrado'))+'</strong><small>'+esc(origin(r))+'</small></li>').join(''):'<p>No has registrado suplementos hoy.</p>')+'<div class="today244-macros">'+metric('Energía',fmt(data.supplementNutrition.kcal,'kcal'))+metric('Proteína',fmt(data.supplementNutrition.protein,'g',1))+'</div><details class="today244-method"><summary>Qué incluye</summary><p>Nutrientes conocidos del suplemento y su mezcla. El volumen de la mezcla ya aparece en Agua y bebidas.</p></details>';
  const sleep=data.sleep,goal=n(s.need),sleepGoal=goal!==null&&goal>=4&&goal<=14?goal:8;
  const sleepBody='<p class="today244-big">'+(sleep.hasData?restDuration(sleep.hours*60):'Sin registro')+'</p><p>Descanso atribuido a hoy al despertar, incluidas las siestas.</p><div class="today244-macros">'+metric('Noche · Vera',sleep.night>0?restDuration(sleep.night):'Sin desglose')+metric('Siestas · Vera',sleep.nap>0?fmt(sleep.nap,'min'):'Sin registro')+metric('Objetivo personal',restDuration(sleepGoal*60))+'</div>'+(sleep.imported>0?'<p>Health Connect: '+restDuration(sleep.imported)+' adicionales, sin clasificar como noche o siesta.</p>':'')+(sleep.uncertain?'<p role="status">Hay solapamientos o registros antiguos sin horario. Revisa el detalle: el total puede ser parcial.</p>':'')+'<details class="today244-method"><summary>Cómo se cuenta</summary><p>Se descuentan los minutos despierto y se suman las siestas. Los intervalos manuales corrigen el mismo tramo de Health Connect sin sumarlo dos veces. Sin registro no significa cero horas.</p></details>';
  const cards=[card('food','Comida',foodBody,'Registrar comida',"go('Alimentación')"),card('steps','Pasos y caminatas',stepsBody,'Ver actividad',"go('Cardio')"),card('training','Entrenamientos',trainingBody,'Entrenar',"go('Entrenamiento')"),card('sleep','Sueño',sleepBody,'Ver o registrar descanso',"go('Descanso')"),card('water','Agua y bebidas',waterBody,'Registrar agua',"kind='Agua';go('Registro')"),card('supp','Suplementos',suppBody,'Registrar toma',"go('Suplementación')")];if(data.activities.length||data.strength.length)cards.unshift(cards.splice(2,1)[0]);
  const planned=typeof workoutPlan24==='undefined'?null:workoutPlan24?.days?.find(d=>d.date===data.today);
  const action=planned?.type==='training'?'<section class="next248"><small>Sesión propuesta para hoy</small><h3>'+esc(planned.title)+'</h3><p>'+planned.exercises.length+' ejercicios</p>'+btn('Ver sesión de hoy',"go('Entrenamiento')",true)+'</section>':'';
  return '<div class="today244-heading"><div><h2>'+esc(name?'Tu día, '+name:'Tu día de un vistazo')+'</h2><p>'+esc(new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))+'</p></div></div>'+action+'<div class="today245-shortcuts" role="navigation" aria-label="Ir a una tarjeta de hoy"><a href="#daily-training" onclick="event.preventDefault();document.getElementById(\'daily-training\').focus();document.getElementById(\'daily-training\').scrollIntoView()">Entreno</a><a href="#daily-food" onclick="event.preventDefault();document.getElementById(\'daily-food\').focus();document.getElementById(\'daily-food\').scrollIntoView()">Comida</a><a href="#daily-steps" onclick="event.preventDefault();document.getElementById(\'daily-steps\').focus();document.getElementById(\'daily-steps\').scrollIntoView()">Pasos</a><a href="#daily-sleep" onclick="event.preventDefault();document.getElementById(\'daily-sleep\').focus();document.getElementById(\'daily-sleep\').scrollIntoView()">Sueño</a><a href="#daily-water" onclick="event.preventDefault();document.getElementById(\'daily-water\').focus();document.getElementById(\'daily-water\').scrollIntoView()">Agua</a><a href="#daily-supp" onclick="event.preventDefault();document.getElementById(\'daily-supp\').focus();document.getElementById(\'daily-supp\').scrollIntoView()">Tomas</a></div><div class="today244-grid">'+cards.join('')+'</div>'+(typeof healthTodayPanel244==='function'?healthTodayPanel244():'')+'<div class="today244-links">'+btn('Hablar con Vera',"go('Chat')")+btn('Sueño',"go('Sueño')")+btn('Mi asesor',"go('Equipo')")+'</div>';
 }
 let lastDay='',signature='',owner='';
 function page(){owner=sessionStorage.veraUser;lastDay=metricDay21(new Date());signature='';return '<div id="todayDashboard244" class="today244">'+body()+'</div>'+VeraJournal.status();}
 function refresh(){if(tab!=='Hoy'||!validSession||!$('todayDashboard244'))return;const html=body();if(html===signature)return;const target=$('todayDashboard244'),active=document.activeElement,focused=active&&target.contains?.(active),focusKey=focused?{id:active.id,tag:active.tagName,action:active.getAttribute?.('onclick'),text:active.textContent}:null,opened=[...target.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent);signature=html;owner=sessionStorage.veraUser;lastDay=metricDay21(new Date());target.innerHTML=html;for(const detail of target.querySelectorAll('details'))if(opened.includes(detail.querySelector('summary')?.textContent))detail.open=true;if(focusKey){const next=focusKey.id?$(focusKey.id):[...target.querySelectorAll('button,summary,a')].find(e=>e.tagName===focusKey.tag&&e.getAttribute('onclick')===focusKey.action&&e.textContent===focusKey.text);next?.focus?.({preventScroll:true});}}

 function midnight(){if(tab==='Hoy'&&lastDay!==metricDay21(new Date()))refresh();}
 function mealTotals(){const f=summary(s.logs).food.total;return '<section><h3>Comidas y suplementos de hoy</h3><div class="today244-macros">'+metric('Energía',fmt(f.kcal,'kcal'))+metric('Proteína',fmt(f.protein,'g',1))+metric('Hidratos',fmt(f.carbs,'g',1))+metric('Grasas',fmt(f.fat,'g',1))+'</div><p>'+((s.foodCoverage248||[]).includes(day())?'Diario completo según tu confirmación.':'Diario abierto · el total puede ser parcial.')+'</p>'+btn((s.foodCoverage248||[]).includes(day())?'Reabrir diario de hoy':'Confirmar que he registrado todo hoy','toggleFoodCoverage248()')+repeatMealPanel248()+recipePanel248()+'</section>';}
 return {summary,selected,page,refresh,midnight,mealTotals};
})();
home=()=>VeraToday244.page();window.todayRefresh244=()=>VeraToday244.refresh();
const todaySaveBefore244=save;save=function(){const result=todaySaveBefore244.apply(this,arguments);VeraToday244.refresh();return result;};
window.addEventListener?.('vera:data-updated',()=>VeraToday244.refresh());document.addEventListener('visibilitychange',()=>{if(!document.hidden)VeraToday244.refresh();});setInterval(()=>VeraToday244.midnight(),15000);

function toggleFoodCoverage248(){
 const date=day(),dates=new Set(s.foodCoverage248||[]);
 if(dates.has(date))dates.delete(date);else dates.add(date);
 s.foodCoverage248=[...dates].sort().slice(-366);save();render();
}

function repeatMealPanel248(){
 const rows=[],seen=new Set();
 for(const row of [...s.logs].reverse()){
  const name=row.productName||row.note;
  if(row.kind!=='Comida'||!name||seen.has(name)||row.source==='health'||row.source==='Health Connect'||!/^[-a-zA-Z0-9_]{3,100}$/.test(row.id))continue;
  seen.add(name);rows.push(btn(safe(name),"repeatMeal248('"+row.id+"')"));if(rows.length===5)break;
 }
 return rows.length?'<details><summary>Repetir una comida reciente</summary>'+rows.join('')+'</details>':'';
}
function repeatMeal248(id){
 const row=s.logs.find(r=>r.id===id&&r.kind==='Comida');
 if(!row||!confirm('¿Registrar hoy otra ración igual de '+(row.productName||row.note)+'?'))return;
 const next={kind:'Comida',id:uid(),date:day()};
 for(const key of ['productName','note','value','kcal','protein','carbs','fat','nutrients','amount','grams','unit','label','catalogId','reference','source','estimated'])if(row[key]!==undefined)next[key]=JSON.parse(JSON.stringify(row[key]));
 s.logs.push(next);save();render();msg('Ración añadida. Comprueba la sincronización en Guardado de tu cuenta.');
}

function recipePanel248(){
 const seen=new Set(),choices=[];
 for(const row of [...s.logs].reverse()){
  const name=row.productName||row.note;
  if(row.kind!=='Comida'||!name||row.source==='health'||row.source==='Health Connect'||!/^[-a-zA-Z0-9_]{3,100}$/.test(row.id)||seen.has(name))continue;
  seen.add(name);choices.push('<label>'+safe(name)+' · '+safe(row.amount!=null?row.amount+' '+(row.unit||''):'porción registrada')+'<input type="number" data-portion248="'+row.id+'" min="0" max="1000" step="any" placeholder="N.º de porciones"></label>');if(choices.length===40)break;
 }
 const recipes=(s.recipes248||[]).filter(r=>/^recipe_[a-z0-9-]{8,45}$/i.test(r.id));
 return '<details><summary>Mis recetas</summary>'+recipes.map(r=>'<article><strong>'+safe(r.name)+'</strong><small> · '+safe(r.servings)+' raciones por receta</small><details><summary>Ingredientes</summary>'+r.ingredients.map(i=>'<p>'+safe(i.count)+' × '+safe(i.name)+'</p>').join('')+'</details>'+field('portion_'+r.id,'Raciones consumidas',1,'number','min="0.01" max="100" step="any"')+btn('Registrar ración',"logRecipe248('"+r.id+"')")+btn('Quitar receta',"removeRecipe248('"+r.id+"')")+'</article>').join('')+'<details><summary>Crear receta</summary>'+field('recipeName248','Nombre','','text','maxlength="100"')+field('recipeYield248','Raciones que rinde la receta',1,'number','min="0.01" max="1000" step="any"')+'<p>Usa las porciones de alimentos que ya has registrado. Indica cuántas entran en la receta completa.</p>'+choices.join('')+(choices.length?btn('Guardar receta','saveRecipe248()'):'<p>Registra un alimento para usar su porción como ingrediente.</p>')+'</details></details>';
}
function saveRecipe248(){
 const name=$('recipeName248').value.trim(),servings=Number($('recipeYield248').value),ingredients=[];
 if(!name||name.length>100||!Number.isFinite(servings)||servings<=0||servings>1000)return msg('Revisa el nombre y las raciones.');
 for(const el of document.querySelectorAll('[data-portion248]')){
  if(!el.value.trim())continue;
  const count=Number(el.value),row=s.logs.find(r=>r.id===el.dataset.portion248&&r.kind==='Comida');
  if(!row||!Number.isFinite(count)||count<0||count>1000)return msg('Revisa la cantidad de cada ingrediente.');
  if(!count)continue;
  const facts={};for(const [key] of nutritionLabels22){const n=nutritionValue21(row,key);if(Number.isFinite(n))facts[key]=n;}
  ingredients.push({name:String(row.productName||row.note).slice(0,160),count,facts});
 }
 if(!ingredients.length||ingredients.length>40)return msg('Selecciona entre uno y cuarenta ingredientes.');
 const recipes=s.recipes248||[],old=recipes.find(r=>r.name===name);
 if(!old&&recipes.length>=40)return msg('Puedes guardar hasta cuarenta recetas.');
 const recipe={id:old?.id||'recipe_'+crypto.randomUUID(),name,servings,ingredients};
 s.recipes248=old?recipes.map(r=>r===old?recipe:r):[...recipes,recipe];save();render();
}
function recipeFacts248(recipe,portions){
 const facts={};
 for(const [key] of nutritionLabels22){
  if(recipe.ingredients.every(i=>Number.isFinite(i.facts[key])))facts[key]=recipe.ingredients.reduce((sum,i)=>sum+i.count*i.facts[key],0)*portions/recipe.servings;
 }
 return facts;
}
function logRecipe248(id){
 const recipe=(s.recipes248||[]).find(r=>r.id===id),amount=Number($('portion_'+id)?.value);
 if(!recipe||!Number.isFinite(amount)||amount<=0||amount>100)return msg('Indica las raciones consumidas.');
 const facts=recipeFacts248(recipe,amount),{kcal,protein,carbs,fat,...nutrients}=facts;
 s.logs.push({id:uid(),kind:'Comida',date:day(),productName:recipe.name,note:recipe.name+' · '+amount+' raciones',amount,unit:'raciones',source:'Receta personal',value:kcal??null,kcal:kcal??null,protein:protein??null,carbs:carbs??null,fat:fat??null,nutrients});
 save();render();msg('Ración de la receta añadida al diario.');
}
function removeRecipe248(id){
 if(!confirm('¿Quitar esta receta de tus favoritos?'))return;
 s.recipes248=(s.recipes248||[]).filter(r=>r.id!==id);save();render();
}
