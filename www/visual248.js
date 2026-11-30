/* Device display preferences; independent of account, network and journal. */
const VeraAppearance248=(()=>{
 const key='vera.appearance.248';
 const system=window.matchMedia('(prefers-color-scheme: dark)');
 let theme='light',compact=false;
 try {
  const value=JSON.parse(localStorage.getItem(key)||'{}');
  if(['light','system','dark'].includes(value.theme))theme=value.theme;
  compact=value.compact===true;
 }catch{}
 function apply(){
  document.documentElement.classList.toggle('dark248',theme==='dark'||(theme==='system'&&system.matches));
  document.documentElement.classList.toggle('compact248',compact);
 }
 function change(selected,density){
  if(['light','system','dark'].includes(selected))theme=selected;
  if(typeof density==='boolean')compact=density;
  apply();
  try{localStorage.setItem(key,JSON.stringify({theme,compact}));}catch{}
 }
 function panel(){
  const options=[['light','Claro'],['system','Según Android'],['dark','Oscuro']];
  return '<details><summary>Apariencia</summary><label>Tema en este dispositivo<select onchange="VeraAppearance248.change(this.value)">'+
   options.map(([id,label])=>'<option value="'+id+'" '+(id===theme?'selected':'')+'>'+label+'</option>').join('')+
   '</select></label><label class="check"><input type="checkbox" '+(compact?'checked':'')+' onchange="VeraAppearance248.change(null,this.checked)">Vista compacta</label></details>';
 }
 apply();system.addEventListener?.('change',apply);
 if(window.visualViewport){const resize=()=>document.documentElement.classList.toggle('keyboard249',window.innerHeight-window.visualViewport.height>140&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName));window.visualViewport.addEventListener('resize',resize);document.addEventListener('focusout',resize);}
 return {panel,change};
})();
