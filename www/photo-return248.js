const photoRoutes248={scanSupplement250:'Suplementación',scanFood250:'Alimentación',preparePhoto:'Plato',machineFile:'Máquinas',plate12:'Máquinas'};
let picker248,recoveringPhoto248=false;
function pickPhoto248(route,camera){
 const page=photoRoutes248[route],owner=sessionStorage.veraUser,token=sessionStorage.veraToken,state=s;
 if(!page)return;
 picker248?.remove();
 const input=document.createElement('input');picker248=input;input.type='file';input.accept='image/*';input.hidden=true;
 if(camera)input.setAttribute('capture','environment');
 document.body.append(input);
 window.VeraNative?.preparePhoto248?.(owner,route);
 input.oncancel=()=>{input.remove();window.VeraNative?.clearPhoto248?.(owner);};
 input.onchange=async()=>{try{
   if(input.files.length&&sameVeraSession(owner,token,state)){if(tab!==page)go(page);await window[route](input);}
 }finally{input.remove();window.VeraNative?.clearPhoto248?.(owner);}};
 input.click();
}
async function recoverPhoto248(){
 const native=window.VeraNative,owner=sessionStorage.veraUser,token=sessionStorage.veraToken,state=s;
 if(!validSession||recoveringPhoto248||!owner||!native?.pendingPhoto248)return;
 const pending=native.pendingPhoto248(owner);if(!pending)return;
 recoveringPhoto248=true;
 try{
  const {route,uri}=JSON.parse(pending);
  if(!Object.hasOwn(photoRoutes248,route)||!uri.startsWith('https://localhost/camera-recovery248/'))return;
  const response=await fetch(uri);if(!response.ok)throw Error();
  const blob=await response.blob();if(!sameVeraSession(owner,token,state))return;
  go(photoRoutes248[route]);await window[route]({files:[blob],isConnected:true});native.clearPhoto248(owner);
 }catch{msg('No se pudo recuperar la foto. Vuelve a elegirla.');}finally{recoveringPhoto248=false;}
}
window.addEventListener('vera-photo-recovered',recoverPhoto248);
window.addEventListener('focus',recoverPhoto248);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)recoverPhoto248();});
setTimeout(recoverPhoto248,1500);
