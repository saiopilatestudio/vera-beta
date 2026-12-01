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
  const liquids=rows.flatMap(r=>{if(r.kind==='Agua')return [{row:r,ml:n(r.value),type:'water'}];if(r.kind==='Bebida')return [{row:r,ml:drinkMl249(r),type:'drink'}];if(r.kind==='Suplemento'&&['water','milk','plant'].includes(r.mixingLiquid?.type))return [{row:r,ml:n(r.mixingLiquid.ml),type:r.mixingLiquid.type,fromSupplement:true}];return [];}).filter(x=>x.ml!==null);
  const waterManual=liquids.filter(x=>!health(x.row)),waterHealth=liquids.filter(x=>health(x.row)),water={manual:sum(waterManual,x=>x.ml),health:sum(waterHealth,x=>x.ml),mixing:sum(waterManual.filter(x=>x.fromSupplement),x=>x.ml),milk:sum(waterManual.filter(x=>['milk','plant'].includes(x.type)),x=>x.ml)};water.chosen=water.manual!==null?'manual':'health';
  const sleep=sleepSummary23(logs,today);
  return {today,rows,sleep,food,foodRecords:food.chosen==='manual'?foodManual:foodHealth,liquids,steps,activities,sets,strength,walkingDistance:sum(walking,r=>n(r.distanceMeters)),measuredWalks:walking.filter(r=>n(r.distanceMeters)!==null).length,walkingCount:walking.length,water,supplements,supplementNutrition:nutrition(supplements),hasAny:rows.length>0};
 }
 const esc=x=>safe(String(x??''));
 function icon(name){const paths={sleep:'M20 15a8 8 0 0 1-11-11 9 9 0 1 0 11 11Z',food:'M5 3v7m3-7v7m-6-7v7c0 2 6 2 6 0M5 12v9m12-18v18m0-18c-5 2-5 9 0 9',steps:'M8 4c-3 1-4 5-2 7l3-1c1-3 1-5-1-6Zm7 9c-2 0-3 2-3 4l4 4c3-2 2-6-1-8Z',training:'M3 8v8m4-10v12m10-12v12m4-10v8M7 12h10',water:'M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z',supp:'m7 17 10-10M6 6a6 6 0 0 1 8 0l4 4a6 6 0 0 1-8 8l-4-4a6 6 0 0 1 0-8Z'};return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';}
 function metric(label,value){return '<span><small>'+label+'</small><strong>'+value+'</strong></span>';}
 const expanded=new Set();
 function rememberCard(key,open){if(open)expanded.add(key);else expanded.delete(key);}
 function card(type,title,body,button,action,overview){return '<article class="today244-card today244-'+type+'" id="daily-'+type+'" tabindex="-1"><details class="day-overview250" data-card="'+type+'" '+(expanded.has(type)?'open':'')+' ontoggle="if(this.isConnected)VeraToday244.rememberCard(this.dataset.card,this.open)"><summary><span class="today244-icon">'+icon(type)+'</span><span><strong>'+title+'</strong><small>'+esc(overview)+'</small></span></summary>'+body+'<button onclick="'+action+'">'+button+' <span aria-hidden="true">↗</span></button></details></article>';}
 function activityName(r){if(sports[r.sport])return sports[r.sport];const text=String(r.activityName||r.title||r.exercise||'');if(text)return text;const note=String(r.note||'').split(' · ').filter(x=>x&&!/^Health Connect$|^\d+(?:[.,]\d+)? min$|^com\.|^app\./.test(x));return note.join(' · ')||'Actividad registrada';}
 function activityInfo(r){const duration=n(r.durationSeconds)??(n(r.minutes??r.value)!==null?n(r.minutes??r.value)*60:null),distance=n(r.distanceMeters),start=n(r.todayStart??r.start),date=start===null?null:new Date(start),hour=date&&Number.isFinite(+date)?String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')+' · ':'';const interval=r.todayClipped?'Continuación de ayer · inicio real '+new Date(r.start).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' · tramo de hoy desde ':'';return interval+hour+(duration!==null?Math.floor(Math.round(duration)/60)+' min'+(Math.round(duration)%60?' '+Math.round(duration)%60+' s':''):'Tiempo sin dato')+(distance!==null?' · '+fmt(distance/1000,'km',2):sports[r.sport]?' · Distancia sin dato':'')+' · '+origin(r)+(r.todayClipped?' · Intervalo de hoy; pausas, distancia y energía no separables':'');}

 function recordName(r,fallback){return String(r.productName||r.name||r.note||r.product?.name||(typeof r.product==='string'?r.product:'')||fallback).slice(0,240);}
 function recordsList(items){if(!items.length)return '';const list='<ul class="today244-activities">'+items.map(x=>'<li><strong>'+esc(x.name)+'</strong><small>'+esc(x.detail)+'</small></li>').join('')+'</ul>';return items.length>3?'<details><summary>Ver '+items.length+' registros de hoy</summary>'+list+'</details>':list;}
 function restDuration(minutes){const total=Math.round(minutes);return [total>=60?Math.floor(total/60)+' h':'',total%60||total<60?total%60+' min':''].filter(Boolean).join(' ');}
 function body(){const data=summary(s.logs),f=data.food.total,water=data.water[data.water.chosen],name=s.profile?.name?.trim();
  const foodList=recordsList(data.foodRecords.map(r=>({name:recordName(r,'Comida registrada'),detail:fmt(nutritionValue21(r,'kcal'),'kcal')+' · '+origin(r)})));
  const waterList=recordsList(data.rows.filter(r=>['Agua','Bebida'].includes(r.kind)||r.kind==='Suplemento'&&r.mixingLiquid).map(r=>{const mix=r.kind==='Suplemento',ml=mix?n(r.mixingLiquid.ml):r.kind==='Agua'?n(r.value):n(r.ml??r.volumeMl??(['kcal','cal'].includes(String(r.valueUnit||r.unit||'').toLowerCase())?null:r.value)),kcal=r.kind==='Bebida'?(n(r.kcal)??(['kcal','cal'].includes(String(r.valueUnit||r.unit||'').toLowerCase())?n(r.value):null)):null;return {name:mix?'Mezcla de '+recordName(r,'suplemento'):recordName(r,r.kind==='Agua'?'Agua':'Bebida'),detail:(ml===null?'Volumen sin dato':fmt(ml,'ml'))+(kcal!==null?' · '+fmt(kcal,'kcal'):'')+' · '+origin(r)};}));
  const hasFood=!!(data.food.manualCount||data.food.healthCount||data.supplements.length);
  const foodBody=!hasFood?'<p>Aún no hay comidas registradas hoy.</p><button data-health-action244="refresh">Revisar conexión con Salud</button>':'<p class="today244-big">'+fmt(f.kcal,'kcal')+'</p><p>'+ (data.food.manualCount||data.food.healthCount?fmt(data.food[data.food.chosen+'Count'])+(data.food[data.food.chosen+'Count']===1?' registro de ':' registros de ')+(data.food.chosen==='manual'?'Vera':'Health Connect'):data.supplements.length?'Aporte de tus suplementos de hoy.':'Todavía no hay comida registrada hoy.')+'</p><div class="today244-macros">'+metric('Proteína',fmt(f.protein,'g',1))+metric('Hidratos',fmt(f.carbs,'g',1))+metric('Grasas',fmt(f.fat,'g',1))+'</div>'+foodList+(data.food.manualCount&&data.food.healthCount?'<details><summary>Otra fuente disponible</summary><p>Health Connect: '+fmt(data.food.health.kcal,'kcal')+'. Se promedian los totales disponibles de ambas fuentes por nutriente. Los suplementos se añaden una vez.</p></details>':'')+'<details class="today244-method"><summary>Qué incluye</summary><p>Incluye las comidas y las tomas de suplementos de hoy, con los nutrientes registrados del líquido de mezcla. Los campos sin dato no son cero.</p></details>';
  const stepsBody='<p class="today244-big">'+fmt(data.steps.value,'pasos')+'</p><p>'+ (data.steps.value===null?'Aún no hay pasos de hoy.':esc(data.steps.source))+'</p>'+deviceSteps250(data.today,data.steps.health)+'<div class="today244-macros">'+metric('Caminatas',String(data.walkingCount))+metric(data.measuredWalks<data.walkingCount?'Distancia parcial ('+data.measuredWalks+' de '+data.walkingCount+' caminatas)':'Distancia registrada',fmt(data.walkingDistance===null?null:data.walkingDistance/1000,'km',2))+'</div><details class="today244-method"><summary>Origen de la distancia</summary><p>Viene de caminatas registradas; no se estima a partir de pasos.</p></details>'+(data.steps.health!==null&&data.steps.manual!==null?'<details><summary>Registro de Vera</summary><p>'+fmt(data.steps.manual,'pasos')+' en Vera. No se añaden al total diario de Health Connect.</p></details>':'');
  const strengthGroups=new Map();for(const r of data.strength){const name=String(r.exercise||r.note||'Entrenamiento de fuerza').slice(0,180),g=strengthGroups.get(name)||{name,rows:0,sets:0};g.rows++;g.sets+=Array.isArray(r.reps)?r.reps.filter(x=>n(x)>0).length:0;strengthGroups.set(name,g);}
  const latest=data.activities.slice().sort((a,b)=>(n(b.todayStart??b.start)??0)-(n(a.todayStart??a.start)??0))[0];
  const featured=latest?'<div class="today245-feature"><small>Actividad más reciente</small><strong>'+esc(activityName(latest))+'</strong><p>'+esc(activityInfo(latest))+'</p></div>':'';
  const trainingBody=featured+'<div class="today244-macros">'+metric('Actividades de hoy',String(data.activities.length))+metric('Series de fuerza',data.strength.length&&data.sets===0?'Sin dato':String(data.sets))+metric('Registros de fuerza',String(data.strength.length))+'</div>'+(data.activities.length>1?'<ul class="today244-activities">'+data.activities.filter(r=>r!==latest).map(r=>'<li><strong>'+esc(activityName(r))+'</strong><small>'+esc(activityInfo(r))+'</small></li>').join('')+'</ul>':data.activities.length||data.strength.length?'':'<p>No hay sesiones de cardio o Health Connect registradas hoy.</p>')+(strengthGroups.size?'<ul class="today244-activities">'+[...strengthGroups.values()].map(g=>'<li><strong>Fuerza · '+esc(g.name)+'</strong><small>'+g.rows+(g.rows===1?' registro de Vera · ':' registros de Vera · ')+(g.sets?g.sets+' series con repeticiones':'repeticiones sin dato')+'</small></li>').join('')+'</ul>':'')+'<details class="today244-method"><summary>Fuentes y recuento</summary><p>Incluye actividades de Fit, Health Connect y Vera de hoy. Sesiones con el mismo intervalo y deporte cuentan una vez. Los registros de fuerza sin repeticiones se muestran por nombre.</p>'+(data.activities.some(r=>sports[r.sport]&&n(r.distanceMeters)===null)?'<p>Distancia sin dato: no hay una distancia atribuible a esa sesión y al tramo de hoy. No equivale a cero kilómetros y no se estima a partir del tiempo.</p>':'')+'</details>';
  const waterBody='<p class="today244-big">'+fmt(water===null?null:water/1000,'L',2)+'</p><p>'+ (water===null?'Todavía no hay líquidos registrados hoy.':data.water.chosen==='manual'?'Líquidos registrados en Vera':'Líquidos de Health Connect')+'</p>'+(data.water.mixing!==null?'<p>'+fmt(data.water.mixing,'ml')+' proceden de la mezcla de suplementos'+(data.water.milk!==null?' · '+fmt(data.water.milk,'ml')+' de leche o bebida vegetal':'')+'. Incluidos una sola vez.</p>':'')+(data.water.manual!==null&&data.water.health!==null?'<details><summary>Otra fuente disponible</summary><p>Health Connect: '+fmt(data.water.health,'ml')+'. Se muestran separados para evitar duplicar bebidas.</p></details>':'')+waterList+'<details class="today244-method"><summary>Qué incluye</summary><p>Volumen de bebidas y mezcla de suplementos, una sola vez. No equivale a una estimación de agua pura.</p></details>';
  const suppBody='<p class="today244-big">'+data.supplements.length+' <span>'+(data.supplements.length===1?'toma':'tomas')+'</span></p>'+(data.supplements.length?'<ul class="today244-activities">'+data.supplements.slice().reverse().map(r=>'<li><strong>'+esc(recordName(r,'Suplemento registrado'))+'</strong><small>'+esc(origin(r))+'</small></li>').join(''):'<p>No has registrado suplementos hoy.</p>')+'<div class="today244-macros">'+metric('Energía',fmt(data.supplementNutrition.kcal,'kcal'))+metric('Proteína',fmt(data.supplementNutrition.protein,'g',1))+'</div><details class="today244-method"><summary>Qué incluye</summary><p>Nutrientes conocidos del suplemento y su mezcla. El volumen de la mezcla ya aparece en Agua y bebidas.</p></details>';
  const sleep=data.sleep,goal=n(s.need),sleepGoal=goal!==null&&goal>=4&&goal<=14?goal:8;
  const sleepBody='<p class="today244-big">'+(sleep.hasData?restDuration(sleep.hours*60):'Sin registro')+'</p><p>Descanso atribuido a hoy al despertar, incluidas las siestas.</p><div class="today244-macros">'+metric('Noche · Vera',sleep.night>0?restDuration(sleep.night):'Sin desglose')+metric('Siestas · Vera',sleep.nap>0?restDuration(sleep.nap):'Sin registro')+metric('Objetivo personal',restDuration(sleepGoal*60))+'</div>'+(sleep.imported>0?'<p>Health Connect: '+restDuration(sleep.imported)+' adicionales, sin clasificar como noche o siesta.</p>':'')+(sleep.uncertain?'<p role="status">Hay solapamientos o registros antiguos sin horario. Revisa el detalle: el total puede ser parcial.</p>':'')+'<details class="today244-method"><summary>Cómo se cuenta</summary><p>Se descuentan los minutos despierto y se suman las siestas. Los intervalos manuales corrigen el mismo tramo de Health Connect sin sumarlo dos veces. Sin registro no significa cero horas.</p></details>';
  const cards=[card('food','Comida',foodBody,'Registrar comida',"go('Alimentación')",fmt(f.kcal,'kcal')),card('steps','Pasos y caminatas',stepsBody,'Ver actividad',"go('Cardio')",fmt(data.steps.value,'pasos')),card('training','Entrenamientos',trainingBody,'Entrenar',"go('Entrenamiento')",data.activities.length+' actividades · '+data.sets+' series'),card('sleep','Sueño',sleepBody,'Ver o registrar descanso',"go('Descanso')",sleep.hasData?restDuration(sleep.hours*60):'Sin registro'),card('water','Agua y bebidas',waterBody,'Registrar agua',"kind='Agua';go('Registro')",fmt(water===null?null:water/1000,'L',2)),card('supp','Suplementos',suppBody,'Registrar toma',"go('Suplementación')",data.supplements.length+' tomas')];if(data.activities.length||data.strength.length)cards.unshift(cards.splice(2,1)[0]);
  const planned=typeof workoutPlan24==='undefined'?null:workoutPlan24?.days?.find(d=>d.date===data.today);
  const action=planned?.type==='training'?'<section class="next248"><small>Sesión propuesta para hoy</small><h3>'+esc(planned.title)+'</h3><p>'+planned.exercises.length+' ejercicios</p>'+btn('Ver sesión de hoy',"go('Entrenamiento')",true)+'</section>':planned?.type==='rest'?'<section class="next248"><h3>Hoy toca recuperación</h3>'+btn('Ver mi semana',"go('Entrenamiento')")+'</section>':'<section class="next248"><h3>Tu próximo registro</h3>'+btn('Registrar mi actividad',"go('Registro')",true)+'</section>';
  return '<div class="today244-heading"><div><h2>'+esc(name?'Tu día, '+name:'Tu día de un vistazo')+'</h2><p>'+esc(new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))+'</p></div></div>'+action+'<div class="today245-shortcuts" role="navigation" aria-label="Ir a una tarjeta de hoy"><a href="#daily-training" onclick="event.preventDefault();document.getElementById(\'daily-training\').querySelector(&quot;details&quot;).open=true;document.getElementById(\'daily-training\').scrollIntoView()">Entreno</a><a href="#daily-food" onclick="event.preventDefault();document.getElementById(\'daily-food\').querySelector(&quot;details&quot;).open=true;document.getElementById(\'daily-food\').scrollIntoView()">Comida</a><a href="#daily-steps" onclick="event.preventDefault();document.getElementById(\'daily-steps\').querySelector(&quot;details&quot;).open=true;document.getElementById(\'daily-steps\').scrollIntoView()">Pasos</a><a href="#daily-sleep" onclick="event.preventDefault();document.getElementById(\'daily-sleep\').querySelector(&quot;details&quot;).open=true;document.getElementById(\'daily-sleep\').scrollIntoView()">Sueño</a><a href="#daily-water" onclick="event.preventDefault();document.getElementById(\'daily-water\').querySelector(&quot;details&quot;).open=true;document.getElementById(\'daily-water\').scrollIntoView()">Agua</a><a href="#daily-supp" onclick="event.preventDefault();document.getElementById(\'daily-supp\').querySelector(&quot;details&quot;).open=true;document.getElementById(\'daily-supp\').scrollIntoView()">Tomas</a></div><div class="today244-grid">'+cards.join('')+'</div>'+(typeof healthTodayPanel244==='function'?healthTodayPanel244():'')+'<div class="today244-links">'+btn('Hablar con Vera',"go('Chat')")+btn('Sueño',"go('Sueño')")+btn('Mi asesor',"go('Equipo')")+'</div>';
 }
 let lastDay='',signature='',owner='';
 function page(){owner=sessionStorage.veraUser;lastDay=metricDay21(new Date());signature='';return '<div id="todayDashboard244" class="today244">'+body()+quickTaskPanel249()+'</div>'+VeraJournal.status();}
 function refresh(){if(tab!=='Hoy'||!validSession||!$('todayDashboard244'))return;const html=body()+quickTaskPanel249();if(html===signature)return;const target=$('todayDashboard244'),active=document.activeElement,focused=active&&target.contains?.(active),focusKey=focused?{id:active.id,tag:active.tagName,action:active.getAttribute?.('onclick'),text:active.textContent}:null,opened=[...target.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent);signature=html;owner=sessionStorage.veraUser;lastDay=metricDay21(new Date());target.innerHTML=html;for(const detail of target.querySelectorAll('details'))if(opened.includes(detail.querySelector('summary')?.textContent))detail.open=true;if(focusKey){const next=focusKey.id?$(focusKey.id):[...target.querySelectorAll('button,summary,a')].find(e=>e.tagName===focusKey.tag&&e.getAttribute('onclick')===focusKey.action&&e.textContent===focusKey.text);next?.focus?.({preventScroll:true});}}

 function midnight(){if(tab==='Hoy'&&lastDay!==metricDay21(new Date()))refresh();}
 function mealTotals(){const f=summary(s.logs).food.total;return '<section><h3>Comidas y suplementos de hoy</h3><div class="today244-macros">'+metric('Energía',fmt(f.kcal,'kcal'))+metric('Proteína',fmt(f.protein,'g',1))+metric('Hidratos',fmt(f.carbs,'g',1))+metric('Grasas',fmt(f.fat,'g',1))+'</div><p>'+((s.foodCoverage248||[]).includes(day())?'Diario completo según tu confirmación.':s.foodCoverageNote249?.[day()]==='missing'?'Falta al menos una comida por registrar.':'Diario abierto · el total puede ser parcial.')+'</p>'+btn((s.foodCoverage248||[]).includes(day())?'Reabrir diario de hoy':'Confirmar que he registrado todo hoy','toggleFoodCoverage248()')+btn('Falta una comida',"setCoverageNote249('missing')")+btn('No lo sé',"setCoverageNote249('unknown')")+nutritionSourcesPanel249()+habitsPanel249()+repeatMealPanel248()+recipePanel248()+'</section>';}
 return {rememberCard,summary,selected,page,refresh,midnight,mealTotals};
})();
home=()=>VeraToday244.page();window.todayRefresh244=()=>VeraToday244.refresh();
const todaySaveBefore244=save;save=function(){const result=todaySaveBefore244.apply(this,arguments);VeraToday244.refresh();return result;};
window.addEventListener?.('vera:data-updated',()=>VeraToday244.refresh());document.addEventListener('visibilitychange',()=>{if(!document.hidden)VeraToday244.refresh();});setInterval(()=>VeraToday244.midnight(),15000);

function toggleFoodCoverage248(){
 const date=day(),dates=new Set(s.foodCoverage248||[]);
 if(dates.has(date))dates.delete(date);else dates.add(date);
 s.foodCoverage248=[...dates].sort().slice(-366);save();render();
}

let mealCopy249=null;
function repeatMealPanel248(){
 const state=mealCopy249?.state===s?mealCopy249:null,meals=[...s.logs].reverse().filter(row=>row.kind==='Comida'&&row.source!=='health'&&row.source!=='Health Connect'&&/^[-a-zA-Z0-9_]{3,100}$/.test(row.id));
 if(!meals.length)return '';
 const recent=[],names=new Set(),favorites=new Set(s.favoriteMeals249||[]);
 for(const row of meals.sort((a,b)=>Number(favorites.has(b.id))-Number(favorites.has(a.id)))){
  const name=row.productName||row.note||'Comida';if(names.has(name))continue;names.add(name);
  if(recent.length<15||favorites.has(row.id))recent.push(btn((favorites.has(row.id)?'★ ':'')+safe(name),"repeatMeal248('"+row.id+"')"));
 }
 const form=state?'<fieldset><legend>Revisar '+state.rows.length+' registro(s)</legend>'+state.rows.map(r=>'<p>'+safe(r.productName||r.note||r.kind)+' · '+safe(r.amount!=null?r.amount+' '+(r.unit||''):'1 ración registrada')+'</p>').join('')+field('copyMealDate249','Fecha de la nueva toma',day(),'date','max="'+day()+'"')+field('copyMealQuantity249','Multiplicar las cantidades por',1,'number','min="0.01" max="100" step="any"')+(state.rows.length===1?btn(favorites.has(state.rows[0].id)?'Quitar de favoritos':'Añadir a favoritos','favoriteMeal249()'):'')+btn('Confirmar copia','confirmMealCopy249()',true)+btn('Cancelar','cancelMealCopy249()')+'</fieldset>':'';
 return '<details '+(state?'open':'')+'><summary>Repetir una comida reciente o un día</summary>'+recent.join('')+field('sourceDay249','Día que quieres copiar',day(),'date','max="'+day()+'"')+btn('Revisar comidas de ese día','repeatMeal248()')+form+'</details>';
}
function repeatMeal248(id){
 const date=id?null:$('sourceDay249')?.value;
 const rows=s.logs.filter(r=>r.kind==='Comida'&&r.source!=='health'&&r.source!=='Health Connect'&&(id?r.id===id:r.date===date));
 if(!rows.length)return msg('Ese día no tiene comidas de tu diario para copiar.');
 mealCopy249={state:s,rows:structuredClone(rows)};render();
}
function cancelMealCopy249(){mealCopy249=null;render();}
function favoriteMeal249(){const id=mealCopy249?.state===s?mealCopy249.rows[0]?.id:null;if(!id)return;const favorites=s.favoriteMeals249||[];s.favoriteMeals249=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];persistVeraState();render();}
function confirmMealCopy249(){
 const draft=mealCopy249,date=$('copyMealDate249')?.value,qty=Number($('copyMealQuantity249')?.value);
 if(draft?.state!==s)return;
 if(!validMetricDate21(date)||date>day()||!Number.isFinite(qty)||qty<=0||qty>100)return msg('Revisa la fecha y la cantidad.');
 const next=draft.rows.map(row=>{
  const result={kind:'Comida',id:uid(),date};
  for(const k of ['productName','note','unit','label','catalogId','reference','source','estimated','recipeVersion'])if(row[k]!=null)result[k]=structuredClone(row[k]);
  for(const k of ['amount','value','kcal','protein','carbs','fat','grams'])if(numberMetric21(row[k])!==null)result[k]=Number(row[k])*qty;
  if(row.nutrients)result.nutrients=Object.fromEntries(Object.entries(row.nutrients).filter(([,v])=>numberMetric21(v)!==null).map(([k,v])=>[k,Number(v)*qty]));
  return result;
 });
 mealCopy249=null;s.logs.push(...next);save();render();msg('Comidas copiadas al diario.');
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
 const recipe={id:old?.id||'recipe_'+crypto.randomUUID(),version:(old?.version||0)+1,name,servings,ingredients};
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
 s.logs.push({id:uid(),kind:'Comida',date:day(),productName:recipe.name,note:recipe.name+' · '+amount+' raciones',amount,unit:'raciones',source:'Receta personal',recipeVersion:recipe.version||1,reference:recipe.name+' · versión '+(recipe.version||1),value:kcal??null,kcal:kcal??null,protein:protein??null,carbs:carbs??null,fat:fat??null,nutrients});
 save();render();msg('Ración de la receta añadida al diario.');
}
function removeRecipe248(id){
 if(!confirm('¿Quitar esta receta de tus favoritos?'))return;
 s.recipes248=(s.recipes248||[]).filter(r=>r.id!==id);save();render();
}

let nutritionDate249='';
function nutritionSourcesPanel249(){
 const date=nutritionDate249||day(),policy=s.nutritionSources249?.[date]||{},rows=s.logs.filter(r=>r.date===date&&['Comida','Suplemento'].includes(r.kind));
 const details=rows.map(row=>{
  const id=/^[-A-Za-z0-9_]{3,100}$/.test(row.id)?row.id:'',excluded=policy.hidden?.includes(id),origin=row.healthOrigin||row.source||'Diario manual';
  const facts=nutritionLabels22.flatMap(([key,label,unit])=>{
   const value=nutritionValue21(row,key);return value===null?[]:['<tr><th scope="row">'+safe(label)+'</th><td>'+safe(metricNumber21(value,2))+' '+safe(unit)+'</td><td>'+safe(row.reference||origin)+(row.mixingLiquid&&mixingLiquidValue23(row,key)!==null?' · '+safe(metricNumber21(mixingLiquidValue23(row,key),2))+' '+safe(unit)+' de '+safe(row.mixingLiquid.name||'la mezcla')+' ('+safe(row.mixingLiquid.source||'etiqueta')+')':'')+'</td></tr>'];
  });
  return '<details><summary>'+safe(row.productName||row.note||row.kind)+(excluded?' · excluido':'')+'</summary><p>'+safe(origin)+' · '+safe(row.date)+' · '+safe(row.amount!=null?row.amount+' '+(row.unit||''):'porción registrada')+(row.estimated?' · estimación':'')+'</p><table><caption>Valores disponibles de esta porción</caption><thead><tr><th>Nutriente</th><th>Cantidad</th><th>Referencia</th></tr></thead><tbody>'+facts.join('')+'</tbody></table>'+(id&&row.kind==='Comida'?btn(excluded?'Volver a contar':'Excluir esta copia',"changeNutrition249('"+id+"')"):'')+'</details>';
 });
 return '<details id="nutritionSources249"><summary>Fuentes, cantidades y duplicados</summary><label>Fecha<input id="nutritionDate249" type="date" value="'+safe(date)+'" max="'+day()+'" onchange="selectNutritionDate249(this.value)"></label><label>Comidas que cuentan para esta fecha<select onchange="changeNutrition249(this.value)">'+[['auto','Media entre diario y Salud'],['diary','Sólo comidas del diario'],['health','Sólo comidas de Salud']].map(([k,title])=>'<option value="'+k+'"'+((policy.mode||'auto')===k?' selected':'')+'>'+title+'</option>').join('')+'</select></label><p>Los suplementos se añaden una sola vez. Puedes excluir una copia conservando el registro original.</p>'+details.join('')+'</details>';
}
function selectNutritionDate249(date){if(validMetricDate21(date)&&date<=day()){nutritionDate249=date;render();if($('nutritionSources249'))$('nutritionSources249').open=true;}}
function changeNutrition249(choice){
 const date=nutritionDate249||day(),policies={...(s.nutritionSources249||{})},policy={mode:'auto',hidden:[],...policies[date]};
 if(['auto','diary','health'].includes(choice))policy.mode=choice;
 else if(s.logs.some(r=>r.date===date&&r.kind==='Comida'&&r.id===choice))policy.hidden=policy.hidden.includes(choice)?policy.hidden.filter(id=>id!==choice):[...policy.hidden,choice];
 else return;
 if(policy.mode==='auto'&&!policy.hidden.length)delete policies[date];else policies[date]=policy;
 s.nutritionSources249=policies;save();render();if($('nutritionSources249'))$('nutritionSources249').open=true;
}

function habitsPanel249(){
 if(!window.VeraNative?.habit249)return '';
 const prefs=s.habits249||{};
 return '<details><summary>Mis recordatorios</summary>'+[['water','Agua'],['routine','Suplementación habitual'],['journal','Registro del día']].map(([kind,label])=>'<article><label>'+label+'<input id="habit_'+kind+'" type="time" value="'+safe(prefs[kind]||'')+'"></label>'+btn('Guardar horario',"setHabit249('"+kind+"',false)")+(prefs[kind]?btn('Silenciar',"setHabit249('"+kind+"',true)"):'')+'</article>').join('')+'<p>Puedes posponer cada aviso 15 minutos desde la notificación. Android puede retrasarlo mientras el teléfono está en reposo.</p></details>';
}
function setHabit249(kind,mute){
 const time=$('habit_'+kind)?.value||'';
 if(!mute&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return msg('Elige una hora.');
 const minutes=mute?-1:Number(time.slice(0,2))*60+Number(time.slice(3));
 const result=window.VeraNative.habit249(sessionStorage.veraUser,kind,minutes);
 if(result!=='ok')return msg(result);
 s.habits249={...s.habits249,[kind]:mute?'':time};persistVeraState();render();msg(mute?'Aviso silenciado.':'Horario guardado en este móvil.');
}

function quickTaskPanel249(){
 const favorites=Array.isArray(s.quickTasks249)?s.quickTasks249:['serie','comida'];
 const tasks={serie:'Registrar serie',comida:'Registrar comida',agua:'Registrar agua',tomas:'Confirmar toma diaria'};
 const selected=favorites.filter(k=>Object.hasOwn(tasks,k));
 return '<section><h3>Mis accesos rápidos</h3>'+selected.map(k=>btn(tasks[k],"quickTask249('"+k+"')")).join('')+'<details><summary>Elegir accesos</summary>'+Object.entries(tasks).map(([k,label])=>'<label><input type="checkbox" '+(selected.includes(k)?'checked':'')+' onchange="favoriteTask249(&quot;'+k+'&quot;,this.checked)"> '+label+'</label>').join('')+'</details></section>';
}
function favoriteTask249(k,checked){const list=new Set(s.quickTasks249||['serie','comida']);if(checked)list.add(k);else list.delete(k);s.quickTasks249=[...list];persistVeraState();render();}
function quickTask249(k){
 if(k==='agua'){kind='Agua';go('Registro');return;}
 if(k==='tomas'){go('Suplementación');return;}
 if(k==='serie'){go('Entrenamiento');document.querySelector('.training-form23 input')?.focus();return;}
 if(k==='comida'){go('Plato');foodReview();$('foodItem')?.focus();}
}

function setCoverageNote249(status){
 if(!['missing','unknown'].includes(status))return;
 const date=day(),notes={...(s.foodCoverageNote249||{})};notes[date]=status;
 s.foodCoverageNote249=Object.fromEntries(Object.entries(notes).sort(([a],[b])=>a.localeCompare(b)).slice(-366));
 s.foodCoverage248=(s.foodCoverage248||[]).filter(d=>d!==date);save();render();
}

function deviceSteps250(date,health){
 if(typeof window==='undefined'||!window.VeraNative?.steps250)return '';
 const count=window.VeraNative.steps250(sessionStorage.veraUser,date);
 return '<div><span id="deviceSteps250">'+(count>=0?'Sensor del móvil · '+count+' pasos':'Sensor del móvil')+'</span> <button onclick="VeraNative.enableSteps250(sessionStorage.veraUser)">Activar contador</button></div>';
}
if(typeof window!=='undefined')window.updateDeviceSteps250=()=>{const el=document.getElementById('deviceSteps250');if(el){const n=window.VeraNative.steps250(sessionStorage.veraUser,metricDay21(new Date()));if(n>=0)el.textContent='Sensor del móvil · '+n+' pasos';}};
