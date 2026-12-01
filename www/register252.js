/* Each shortcut leads to the same forms and confirmation flow as its section. */
function openCardioCapture252(){
 go('Cardio');
 const panel=document.getElementById('consoleImport252');
 if(tab!=='Cardio'||!panel)return;
 panel.open=true;
 panel.querySelector('summary').focus();
 panel.scrollIntoView({block:'start'});
}
function registerPage252(){
 const paths={
  camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  barcode:'M3 4v16 M6 4v16 M10 4v16 M12 4v16 M16 4v16 M21 4v16',
  strength:'M3 9v6 M6 6v12 M6 12h12 M18 6v12 M21 9v6',
  location:'m20 3-6 18-3-8-8-3z',water:'M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z',
  moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',diary:'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5',
  jam:'M9 17V5l11-2v12 M9 17c0 3-6 4-6 1s6-4 6-1 M20 15c0 3-6 4-6 1s6-4 6-1'
 };
 const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
 const photo=(label,action,image)=>'<button type="button" class="capture252" onclick="'+action+'"><img alt="" src="media/'+image+'252.webp"><span>'+icon('camera')+label+'</span></button>';
 const shortcut=(label,key,action)=>'<button type="button" class="entryrow252" onclick="'+action+'"><i>'+icon(key)+'</i><span>'+label+'</span><b aria-hidden="true">›</b></button>';
 return '<div class="register252"><h1>¿Qué registramos?</h1><div class="photos252">'+
  photo('Plato',"go('Plato')",'meal')+photo('Pantalla de cardio','openCardioCapture252()','console')+'</div><div class="entries252">'+
  shortcut('Suplemento o código de barras','barcode',"go('Suplementación')")+
  shortcut('Máquina de fuerza','strength',"go('Máquinas')")+
  shortcut('Actividad con GPS','location',"go('Cardio')")+
  shortcut('Agua','water',"kind='Agua';go('Registro')")+
  shortcut('Sueño y siestas','moon',"go('Descanso')")+
  shortcut('Añadir otro registro','diary',"go('Registro')")+
  '</div><button type="button" class="join252" onclick="go(\'Juntos\')">'+icon('jam')+'<span><strong>GymJam</strong><small>Entrenar con amigos</small></span><b aria-hidden="true">↗</b></button></div>';
}
