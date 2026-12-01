const VeraCatalog=(()=>{
let items=[],selected,type,revision=0,completion24=null;
const muscleNames22={abdominals:'Abdominales',hamstrings:'Isquiotibiales',quadriceps:'Cuádriceps',calves:'Gemelos',glutes:'Glúteos',adductors:'Aductores',abductors:'Abductores',biceps:'Bíceps',triceps:'Tríceps',forearms:'Antebrazos',chest:'Pecho',shoulders:'Hombros',lats:'Dorsales',traps:'Trapecios','middle back':'Espalda media','lower back':'Zona lumbar',neck:'Cuello'};
const exerciseAliases245={Butterfly:['apertura máquina','aperturas máquina','aperturas pecho máquina','pec deck','peckdeck'],Triceps_Pushdown:['tríceps polea barra recta','tríceps barra'],Lying_Triceps_Press:['press francés barra Z'],Decline_Barbell_Bench_Press:['press declinado barra'],Decline_Dumbbell_Bench_Press:['press declinado mancuernas']};
const spanishExercises22=exerciseRows.map(x=>({...x,name:typeof VeraExerciseNames22==='object'?(VeraExerciseNames22[x.id]||x.name):x.name,searchAliases:exerciseAliases245[x.id]||[],keywords:[x.name,x.keywords||'',...(exerciseAliases245[x.id]||[])].join(' '),primaryMuscles:x.primaryMuscles.map(m=>muscleNames22[m]||m)}));
const titles={exercise:'Buscar ejercicio',food:'Buscar alimento o plato',supplement:'Buscar producto por marca o código'};
function panel(t){type=t;revision++;completion24=null;return '<section><label>'+titles[t]+'<input id="lookup6" type="search" placeholder="'+(t==='exercise'?'Press banca, remo, sentadilla…':'Nombre, marca o EAN…')+'"></label>'+btn('Buscar','VeraCatalog.search()',true)+(t!=='exercise'?btn('Leer código en una foto',"pickPhoto248('"+(t==='supplement'?'scanSupplement250':'scanFood250')+"',false)")+barcodePreview250(t):'')+(t==='food'&&typeof foodProductForm24==='function'?btn('Añadir alimento desde su etiqueta','foodProductForm24({})'):'')+'<div id="results6" aria-live="polite"></div></section>';}
const clean=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim();
const aliases={hipertrophy:"hypertrophy",nutrtition:"nutrition",mancuernas:'dumbbell',mancuerna:'dumbbell',pecho:'bench',banca:'bench',plano:'bench',inclinado:'incline',declinado:'decline',sentadilla:'squat',sentadillas:'squat',remo:'row',barra:'barbell',polea:'cable',jalon:'pulldown',dominadas:'pullup',aperturas:'flyes',laterales:'lateral',prensa:'press',piernas:'leg',maquina:'machine',muerto:'deadlift',hombros:'shoulder',multivitamin:'multivitaminico',glutamine:'glutamina',bcaas:'bcaa',creatine:'creatina',proteina:'whey'};
function near(a,b){if(a===b)return true;if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,errors=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++errors>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}return errors+a.length-i+b.length-j<=1;}
function tokens(v){return clean(v).split(/ +/).filter(t=>!['de','con','en','el','la','peso','al'].includes(t)).map(t=>aliases[t]||aliases[Object.keys(aliases).find(a=>near(a,t))]||t);}
function rank(query,list){const q=[...new Set(tokens(query))];return list.map(x=>{const words=tokens(x.name+' '+(x.keywords||'')+' '+(x.id||''));const score=q.reduce((n,t)=>n+(words.includes(t)?3:words.some(w=>near(t,w))?2:0),0);const exact=(x.searchAliases||[]).some(alias=>tokens(alias).join(' ')===q.join(' '));return {x,score:score>=2*q.length?(exact?10:0)+score/(1+words.length*.008):0};}).filter(a=>a.score>0).sort((a,b)=>b.score-a.score).slice(0,25).map(a=>a.x);}
async function search(){const q=$('lookup6').value.trim(),target=$('results6'),ticket=++revision;if(!q)return;const category=type;
const local=rank(q,category==='exercise'?spanishExercises22:localProducts[category]);
if(category==='food'){
 const dish=dishEstimate250(q);if(dish)local.unshift(dish);
}
function paint(found,notice=''){if(ticket!==revision||!target.isConnected)return;items=found;target.innerHTML=(category==='supplement'?compare10(found):found.map((x,i)=>btn(safe(x.name),'VeraCatalog.pick('+i+')')).join(''))+'<p>'+safe(notice)+'</p>'; }
if(category==='exercise'){paint(local.map(x=>({...x,group:x.primaryMuscles.join(', '),source:'Free Exercise DB',url:'https://github.com/yuhonas/free-exercise-db'})),local.length?'':'Prueba otro nombre o un movimiento más corto.');return;}
// Account catalog first: private confirmed labels and exact official variants require no AI call.
if(['supplement','food'].includes(category)&&typeof productFromServer24==='function'){
 const owner=sessionStorage.veraUser,token=sessionStorage.veraToken,state=s;
 paint(local,'Buscando fichas confirmadas de tu cuenta…');
 try{const result=await api('products/search',{query:/^\d{8,14}$/.test(q)?'':q,kind:category,limit:25,...(/^\d{8,14}$/.test(q)?{barcode:q}:{})});
  if(!sameVeraSession(owner,token,state)||ticket!==revision||!target.isConnected)return;
  const products=(result.products||[]).map(productFromServer24);if(products.length){paint([...local.filter(x=>x.estimated),...products],'Comprueba el nombre completo, la variante y la porción de tu envase. Las fichas privadas pertenecen sólo a tu cuenta.');return;}
 }catch(error){if(!sameVeraSession(owner,token,state)||ticket!==revision||!target.isConnected)return;}
}
if(category==='supplement'&&clean(q).includes('zumub')){const official=local.filter(x=>x.brand==='Zumub'&&String(x.id).startsWith('ZUMUB-'));if(official.length){paint(official,'Etiquetas del fabricante. Comprueba el sabor y la presentación de tu envase.');return;}}
if(category==='supplement'&&!/^\d{8,14}$/.test(q)){
 paint(local,'Buscando marcas y etiquetas en internet…');
 const term=clean(q).replace(/multivitaminico[s]?/g,'multivitamin').replace(/creatina/g,'creatine').replace(/bcaas/g,'bcaa').replace(/proteina/g,'protein').replace(/glutamina/g,'glutamine');
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);
 try{const response=await fetch('https://api.ods.od.nih.gov/dsld/v9/search-filter?q='+encodeURIComponent(term)+'&size=30',{signal:c.signal});if(!response.ok)throw Error();const data=await response.json();
 const found=data.hits.map(h=>{const v=h._source;return {brand:v.brandName,pack:(v.netContents||[]).map(y=>y.display).filter(Boolean).join(', '),name:v.brandName+' · '+v.fullName,id:'DSLD-'+h._id,url:'https://dsld.od.nih.gov/label/'+h._id,n:{},source:'NIH · referencia de producto: tabla pendiente de introducir',form:v.physicalState?.langualCodeDescription};});
 paint([...found,...local.filter(x=>!found.some(y=>y.id===x.id))],found.length?'Selecciona la marca y comprueba la presentación.':'Sin coincidencias en DSLD.');if(found.length)return;
 }catch{}finally{clearTimeout(timer);}
}
paint(local,'Consultando más productos…');const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5500);
try{const code=/^\d{8,14}$/.test(q),url=code?'https://world.openfoodfacts.org/api/v2/product/'+q+'.json':'https://search.openfoodfacts.org/search?q='+encodeURIComponent(q)+'&page_size=20&fields=code,brands,product_name,quantity,nutriments';const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error();const data=await response.json();const remote=(code?[data.product]:data.hits||[]).filter(x=>x?.product_name&&!local.some(y=>y.id===x.code)).map(x=>({name:[x.brands,x.product_name,x.quantity].filter(Boolean).join(' · '),id:x.code,n:x.nutriments||{},source:'Open Food Facts',url:'https://world.openfoodfacts.org/product/'+x.code}));paint([...local,...remote],local.length||remote.length?'':'Sin coincidencias. Revisa el nombre o usa una foto de la etiqueta.');}
catch{paint(local,local.length?'Resultados del catálogo local.':'Catálogo en línea sin conexión. Prueba una foto de la etiqueta.');}finally{clearTimeout(timeout);}}
function selectForSupplement(index){
 const row=s.logs[index];if(!row||row.kind!=='Suplemento')return;
 const context={owner:sessionStorage.veraUser,token:sessionStorage.veraToken,state:s,id:row.id,row,snapshot:JSON.stringify(row)};
 go('Suplementación');completion24=context;$('lookup6').value=row.productName||row.note||'';msg('Busca y selecciona la referencia exacta de este suplemento. Se conservarán su fecha, dosis y líquido.');
}
function pick(i){revision++;selected=items[i];const x=selected;
 if(type==='supplement'){
  if(completion24){const context=completion24;if(!sameVeraSession(context.owner,context.token,context.state)){completion24=null;return msg('La cuenta ha cambiado. Vuelve a abrir el suplemento.');}
   const index=context.id?s.logs.findIndex(r=>r.id===context.id):s.logs.indexOf(context.row);if(index<0||JSON.stringify(s.logs[index])!==context.snapshot){completion24=null;return msg('El suplemento ha cambiado. Vuelve a abrirlo.');}
   completion24=null;return supplementForm(x,index,true);
  }return supplementForm(x);
 }
 if(type==='food'&&typeof foodProductForm24==='function')return foodProductForm24(x);$('results6').innerHTML='<h3>'+safe(x.name)+'</h3><p>'+safe(x.source)+' · '+safe(x.id)+'</p>'+(type==='exercise'?field('set6','Repeticiones por serie','10,10,10')+field('kg6','Carga (kg)','','number','min="0" step=".1"'):field('grams6','Cantidad consumida en gramos','','number','min=".1" step=".1"')+'<p>'+safe(x.n['energy-kcal_100g']??'Sin dato')+' kcal / 100 g</p>')+btn('Confirmar registro','VeraCatalog.record()',true);}
function record(){const x=selected,l={date:day(),note:x.name,reference:x.url,catalogId:x.id,source:x.source};if(type==='supplement')return saveSupplement(x);if(type==='exercise'){try{Object.assign(l,{kind:'Entrenamiento',group:x.group,value:null},validateTraining14({exercise:x.name,enteredKg:$('kg6').value,reps:$('set6').value,mode:'total',rir:null}));}catch(e){return msg(e.message);}}else{const g=+$('grams6').value;if(!(Number.isFinite(g)&&g>0))return msg('Indica los gramos consumidos.');Object.assign(l,{kind:type==='food'?'Comida':'Suplemento',grams:g,note:x.name+' · '+g+' g',label:x.n});for(const [k,v] of Object.entries({value:'energy-kcal',protein:'proteins',carbs:'carbohydrates',fat:'fat'})){const n=x.n[v+'_100g'];l[k]=n==null?null:Number(n)*g/100;}}s.logs.push(l);save();render();msg('Registro guardado en este dispositivo. Pendiente de sincronizar.');}
function fromPhoto(name){go('Alimentación');$('lookup6').value=name;search();}
return {panel,search,pick,record,fromPhoto,selectForSupplement};})();

/* Reference portions for a composed dish, all nutrient amounts per 100 g of prepared ingredient. */
function dishEstimate250(query){
 const ingredients=[
  [/\b(mollete|pan|bocadillo|tostada|sandwich)\b/,80,265,9,49,3],
  [/\bjamon\b/,30,240,31,0.5,13],
  [/\bqueso\b/,25,350,24,2,27],
  [/\barroz\b/,150,130,2.7,28,0.3],
  [/\b(pasta|macarrones|espaguetis)\b/,160,155,5.5,30,1],
  [/\bpollo\b/,90,165,31,0,3.6],
  [/\b(huevo|huevos|tortilla)\b/,55,150,13,1,10],
  [/\batun\b/,65,116,26,0,1],
  [/\b(tomate|tomates)\b/,50,18,0.9,3.9,0.2],
  [/\baceite\b/,5,884,0,0,100],
  [/\b(patata|patatas)\b/,120,87,2,20,0.1],
  [/\b(lentejas|garbanzos)\b/,150,140,8,24,1.8]
 ];
 const text=query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const found=ingredients.filter(([re])=>re.test(text));if(found.length<2)return null;
 const facts={};for(const [i,key] of ['kcal','protein','carbs','fat'].entries())facts[key]=Math.round(found.reduce((v,r)=>v+r[1]*r[i+2]/100,0)*10)/10;
 const portion=found.reduce((v,r)=>v+r[1],0);
 return {estimated:true,name:query+' · estimación ('+Math.round(facts.kcal)+' kcal / '+portion+' g)',source:'Estimación de ingredientes y porciones orientativas',portion,unit:'g',facts,n:{}};
}
let barcodePhoto250=null;
function barcodePreview250(type){
 const x=barcodePhoto250;
 if(!x||x.type!==type||x.owner!==sessionStorage.veraUser||x.state!==s)return '';
 return '<figure><img style="max-width:100%;max-height:10rem" alt="Foto del código" src="'+x.url+'"><figcaption>'+safe(x.status)+'</figcaption></figure>';
}
async function scanSupplement250(input){return scanEAN249(input,'supplement');}
async function scanFood250(input){return scanEAN249(input,'food');}
async function scanEAN249(input,type){
 const file=input.files?.[0];if(!file)return;
 if(barcodePhoto250)URL.revokeObjectURL(barcodePhoto250.url);
 const photo={owner:sessionStorage.veraUser,state:s,type,url:URL.createObjectURL(file),status:'Leyendo código…'};
 barcodePhoto250=photo;render();
 const current=()=>barcodePhoto250===photo&&s===photo.state&&sessionStorage.veraUser===photo.owner&&tab===(type==='supplement'?'Suplementación':'Alimentación');
 let image;
 try{
  image=await createImageBitmap(file);
  let code;
  if(typeof BarcodeDetector!=='undefined'){
   try{code=(await new BarcodeDetector().detect(image)).find(c=>/^\d{8,14}$/.test(c.rawValue))?.rawValue;}catch{}
  }
  code=code||readBarcodePixels250(image);
  if(!current())return;
  photo.status=code?'Código leído · '+code:'No se distingue el código. Prueba otra foto o escribe sus cifras.';
  render();if(code&&$('lookup6')){$('lookup6').value=code;await VeraCatalog.search();}
 }catch{if(current()){photo.status='No se pudo leer la imagen. Puedes elegir otra foto.';render();}}
 finally{image?.close();}
}
function readBarcodePixels250(image){
 const canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(image.width,image.height));
 canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(const vertical of [false,true]){
  const length=vertical?canvas.height:canvas.width,cross=vertical?canvas.width:canvas.height;
  for(let offset=.05;offset<1;offset+=.025){
   const line=new Uint8Array(length),c=Math.floor(offset*cross);
   for(let p=0;p<length;p++){const i=4*(vertical?p*canvas.width+c:c*canvas.width+p);line[p]=(data[i]+2*data[i+1]+data[i+2])/4;}
   const threshold=(Math.min(...line)+Math.max(...line))/2;
   for(const direction of [line,line.slice().reverse()]){
    const runs=[];let last=false;
    for(const light of direction){const black=light<threshold;if(black!==last||!runs.length){runs.push({black,n:1});last=black;}else runs.at(-1).n++;}
    for(let i=0;i<runs.length-42;i++)if(runs[i].black){
     for(const digits of [8,13]){
      const size=digits===8?43:59,part=runs.slice(i,i+size);if(part.length!==size)continue;
      const module=part.reduce((v,r)=>v+r.n,0)/(digits===8?67:95);
      if(module<1||part.slice(0,3).some(r=>Math.abs(r.n/module-1)>.65))continue;
      const code=decodeRuns250(part,digits);if(code)return code;
     }
    }
   }
  }
 }
}
function decodeRuns250(part,count){
 const widths=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'];
 const patterns=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
 const half=count===8?4:6;let code='',parity='';
 for(let d=0;d<half*2;d++){
  const start=3+4*d+(d>=half?5:0),bars=part.slice(start,start+4).map(r=>r.n),unit=bars.reduce((a,b)=>a+b)/7;
  const key=bars.map(n=>Math.round(n/unit)).join('');
  let digit=widths.indexOf(key),flag='L';
  if(digit<0&&count===13&&d<half){digit=widths.indexOf([...key].reverse().join(''));flag='G';}
  if(digit<0)return null;code+=digit;if(d<half)parity+=flag;
 }
 if(count===13){const first=patterns.indexOf(parity);if(first<0)return null;code=first+code;}
 return [...code].reverse().reduce((a,b,i)=>a+Number(b)*(i%2?3:1),0)%10===0?code:null;
}
