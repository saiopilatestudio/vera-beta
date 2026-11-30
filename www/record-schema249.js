/* Same record contract for the server and portable backups. */
(()=>{
const kinds = new Set(['Entrenamiento', 'Comida', 'Bebida', 'Agua', 'Suplemento',
  'Peso en ayunas', 'Otro pesaje', 'Cintura', 'Sueño', 'Pasos', 'Cardio', 'Posing', 'Sensaciones']);
const invalid = message => { throw Object.assign(new Error(message), { status: 422 }); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function numeric(value, max = Number.MAX_SAFE_INTEGER, integer = false) {
  // Older clients store HTML input values as strings. Preserve that contract.
  if (value === null || value === undefined || value === '') return true;
  if (!['number', 'string'].includes(typeof value) || (typeof value === 'string' && !value.trim())) return false;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= max && (!integer || Number.isSafeInteger(n));
}

function validateRecord(id, record) {
  if (record === null) return null;
  if (!object(record) || record.id !== id || !kinds.has(record.kind))
    invalid('Entrada no admitida.');
  if(record.source==='health'){
    const healthKinds={steps:'Pasos',sleep:'Sueño',workouts:'Entrenamiento',weight:'Otro pesaje',nutrition:'Comida',hydration:'Agua'};
    const cardio=record.healthType==='workouts'&&record.kind==='Cardio'&&['cycling','running','walking','swimming'].includes(record.sport);
    if(!Object.hasOwn(healthKinds,record.healthType)||(!cardio&&healthKinds[record.healthType]!==record.kind)||record.healthKey!==id||!id.startsWith('health_'+record.healthType+'_'))invalid('Identidad o tipo de salud no válido.');
  }
  if (typeof record.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(record.date)) invalid('Fecha no válida.');
  const date = new Date(record.date + 'T00:00:00.000Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== record.date) invalid('Fecha no válida.');
  const maxValue = record.kind === 'Sueño' ? 24 : Number.MAX_SAFE_INTEGER;
  if (!numeric(record.value, maxValue, record.kind === 'Pasos') ||
      !['kg', 'enteredKg', 'protein', 'carbs', 'fat', 'minutes'].every(key => numeric(record[key])) ||
      !numeric(record.rir, 10) || !numeric(record.rpe, 10)) invalid('Cantidad o unidad no válida.');
  if (record.kind === 'Cardio') {
    const metrics = ['durationSeconds','distanceMeters','avgSpeedKmh','energyKcal','paceSecondsPer100m','paceSecondsPerKm'];
    if (metrics.some(key => !numeric(record[key]))) invalid('Métrica deportiva no válida.');
    if (record.laps !== undefined && (!Array.isArray(record.laps) || record.laps.length > 300 ||
        record.laps.some(lap => !object(lap) || !Number.isFinite(lap.distanceMeters) || lap.distanceMeters < 0 ||
          !Number.isFinite(lap.durationSeconds) || lap.durationSeconds <= 0))) invalid('Parciales deportivos no válidos.');
  }
  if (record.reps !== undefined && (!Array.isArray(record.reps) || record.reps.length > 100 ||
      record.reps.some(n => !Number.isSafeInteger(n) || n < 1 || n > 300))) invalid('Repeticiones no válidas.');
  if(record.ingredients!=null&&(!Array.isArray(record.ingredients)||record.ingredients.length>150||record.ingredients.some(x=>!object(x)||typeof x.name!=='string'||x.name.length>500||['grams','confirmedGrams','kcal','protein','carbs','fat'].some(k=>!numeric(x[k])))))invalid('Ingredientes o cantidades no válidos.');
  if(record.nutrients!==undefined){
    const keys=new Set(['fiber_g','sugar_g','sodium_mg','potassium_mg','calcium_mg','iron_mg','magnesium_mg','vitaminC_mg','vitaminD_ug','vitaminB12_ug','vitaminA_ug','vitaminE_mg','vitaminB1_mg','vitaminB2_mg','vitaminB3_mg','vitaminB5_mg','vitaminB6_mg','biotin_ug','folate_ug','zinc_mg','manganese_mg','copper_mg','iodine_ug','chromium_ug','selenium_ug']);
    if(!object(record.nutrients)||Object.entries(record.nutrients).some(([key,value])=>!keys.has(key)||!numeric(value)))invalid('Micronutriente o cantidad no válida.');
  }
  if (record.kind === 'Sueño') {
    if(record.sleepSpans!==undefined){
      let previous=-Infinity;
      if(!Array.isArray(record.sleepSpans)||record.sleepSpans.length>1000||record.sleepSpans.some(pair=>{
        if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite)||pair[0]<0||pair[1]<=pair[0]||pair[1]-pair[0]>86400000||pair[0]<previous)return true;
        previous=pair[1];return false;
      }))invalid('Intervalos de sueño no válidos.');
      if(record.sleepSpans.reduce((sum,[a,b])=>sum+b-a,0)>86400000)invalid('Duración de sueño no válida.');
    }
    if (!numeric(record.minutes, 1440)) invalid('Duración de sueño no válida.');
    if (record.start !== undefined || record.end !== undefined) {
      if (!Number.isFinite(record.start) || !Number.isFinite(record.end) ||
          record.end <= record.start || record.end - record.start > 86400000 ||
          (record.value != null && Number(record.value) * 3600000 > record.end - record.start + 1))
        invalid('Intervalo de sueño no válido.');
    }
  }
  if(record.mixingLiquid!==undefined){
    const liquid=record.mixingLiquid;
    const fields=new Set(['kcal','protein','carbs','fat','fiber_g','sugar_g','sodium_mg','potassium_mg','calcium_mg','iron_mg','magnesium_mg','vitaminC_mg','vitaminD_ug','vitaminB12_ug','vitaminA_ug','vitaminE_mg','vitaminB1_mg','vitaminB2_mg','vitaminB3_mg','vitaminB5_mg','vitaminB6_mg','biotin_ug','folate_ug','zinc_mg','manganese_mg','copper_mg','iodine_ug','chromium_ug','selenium_ug']);
    if(record.kind!=='Suplemento'||!object(liquid)||!['water','milk','plant'].includes(liquid.type)||typeof liquid.ml!=='number'||!Number.isFinite(liquid.ml)||liquid.ml<=0||liquid.ml>10000||typeof liquid.name!=='string'||liquid.name.length>200||typeof liquid.source!=='string'||liquid.source.length>300||!object(liquid.per100ml)||Object.entries(liquid.per100ml).some(([k,v])=>!fields.has(k)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000))invalid('Líquido del suplemento no válido.');
  }
  const value = JSON.stringify(record);
  if (new TextEncoder().encode(value).length > 32000 || /data:(image|audio)\//i.test(value)) invalid('Entrada demasiado grande o con contenido multimedia.');
  return value;
}

globalThis.validateDiaryRecord249=validateRecord;
})();
