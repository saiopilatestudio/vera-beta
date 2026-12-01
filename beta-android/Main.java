package app.vera.coach.visionbeta;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.webkit.*;
import java.util.*;
import android.view.*;

public class Main extends Activity {
 private SportSensor249 sportSensor;
 PhotoReturn248 photoReturn; WebView web; String healthNavigationTarget244,healthNavigationRoute244; ValueCallback<Uri[]> picker; PermissionRequest microphone;
 static final String HOME="https://localhost/index.html";
 static boolean trustedOrigin(Uri uri){return uri!=null&&OriginPolicy.trusted(uri.toString());}
 public void onCreate(Bundle state){super.onCreate(state);sportSensor=new SportSensor249(this);photoReturn=new PhotoReturn248(getPreferences(0),getContentResolver());LoginVault.migrate(getPreferences(0));
 android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
 if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
 web=new WebView(this);frame.addView(web);setContentView(frame);web.setBackgroundColor(0xfff8fbf2);getWindow().setStatusBarColor(0xfff8fbf2);getWindow().setNavigationBarColor(0xfff8fbf2);getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
 frame.setOnApplyWindowInsetsListener((v,insets)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets b=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(b.left,b.top,b.right,b.bottom);}else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets.consumeSystemWindowInsets();});
 web.getSettings().setJavaScriptEnabled(true);web.getSettings().setMediaPlaybackRequiresUserGesture(false);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowFileAccessFromFileURLs(false);web.getSettings().setAllowUniversalAccessFromFileURLs(false);web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
 web.setWebViewClient(new WebViewClient(){
 public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
 Uri u=r.getUrl();if(r.isForMainFrame()&&"https".equals(u.getScheme())&&u.getUserInfo()==null&&u.getPort()==-1&&u.getPath()!=null&&(("www.google.com".equals(u.getHost())&&("/search".equals(u.getPath())||u.getPath().startsWith("/maps/")))||"es.wikipedia.org".equals(u.getHost())||"open.spotify.com".equals(u.getHost())||"spotify.link".equals(u.getHost())||"spotify.app.link".equals(u.getHost())))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(ActivityNotFoundException ignored){}return true;}
 public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
 Uri u=r.getUrl();if(!"https".equals(u.getScheme())||!"localhost".equals(u.getAuthority()))return null;
 if(u.getPath().startsWith("/map249/")){WebResourceResponse tile=Route249.tile(Main.this,mapViewOwner249,u.getPath());return tile!=null?tile:new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new java.io.ByteArrayInputStream(new byte[0]));}
 if(u.getPath().startsWith("/camera-recovery248/")){WebResourceResponse photo=photoReturn.open(u.getPath());if(photo!=null)return photo;}
 String name=u.getPath().substring(1);if(!name.matches("[A-Za-z0-9_./-]+")||name.contains(".."))return null;
 String mime=AssetMime.of(name);
 try{Map<String,String> headers=new HashMap<>();headers.put("X-Content-Type-Options","nosniff");if(name.endsWith(".html"))headers.put("Content-Security-Policy","frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");return new WebResourceResponse(mime,null,200,"OK",headers,getAssets().open(name));}catch(java.io.IOException e){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new java.io.ByteArrayInputStream(new byte[0]));}}});
 web.setWebChromeClient(new WebChromeClient(){
 public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){if(picker!=null)picker.onReceiveValue(null);picker=cb;if(params.isCaptureEnabled()){Uri target=Uri.parse("content://app.vera.coach.visionbeta.capture/machine.jpg");Intent c=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);c.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,target);c.setClipData(ClipData.newRawUri("Foto",target));c.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);try{new java.io.File(getCacheDir(),"vera-camera.jpg").delete();startActivityForResult(c,5);return true;}catch(ActivityNotFoundException|SecurityException ex){status("No hay cámara disponible. Puedes elegir una imagen.");}} Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);String[] accept=params.getAcceptTypes();String types=Arrays.toString(accept);i.setType(types.contains("tcx")||types.contains("gpx")||types.contains("xml")?"*/*":types.contains("json")?"application/json":"image/*");i.addCategory(Intent.CATEGORY_OPENABLE);try{startActivityForResult(i,2);}catch(ActivityNotFoundException|SecurityException ex){picker.onReceiveValue(null);picker=null;status("No se pudo abrir el selector de archivos.");}return true;}
 public void onPermissionRequest(PermissionRequest r){if(!trustedOrigin(r.getOrigin())||!Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)){r.deny();return;}if(checkSelfPermission("android.permission.RECORD_AUDIO")==0)r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});else{if(microphone!=null){r.deny();return;}microphone=r;requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},3);}}
 public void onPermissionRequestCanceled(PermissionRequest r){if(microphone==r)microphone=null;}});
 web.addJavascriptInterface(new Bridge(),"VeraNative");web.loadUrl(HOME);
 if("android.intent.action.VIEW_PERMISSION_USAGE".equals(getIntent().getAction()))new AlertDialog.Builder(this).setMessage("Vera lee y escribe pasos, sesiones, sueño, peso, nutrición e hidratación en Health Connect tras tu autorización. Sólo modifica registros propios. Actualiza el diario al abrir la app y mientras está activa. Se sincronizan con tu cuenta; al pedir análisis remoto se envían a Groq o Gemini según la función. Puedes revocar permisos en Health Connect.").setPositiveButton("Entendido",null).show();
 }
 private String backupPayload;
 private boolean requestingBio; private String healthTicket21; private long externalFlow23;
 protected void onStop(){super.onStop();HealthReadPolicy244.cancel(this);if(web!=null){web.setVisibility(View.INVISIBLE);web.evaluateJavascript("window.suspendSession24?.()",null);}}
 protected void onResume(){super.onResume();String stepOwner=getPreferences(0).getString("step250.enabled","");if(currentOwner249(stepOwner)&&(Build.VERSION.SDK_INT<29||checkSelfPermission("android.permission.ACTIVITY_RECOGNITION")==PackageManager.PERMISSION_GRANTED))startSteps(stepOwner);if(healthNavigationTarget244!=null){String target=healthNavigationTarget244,route=healthNavigationRoute244;healthNavigationTarget244=null;healthNavigationRoute244=null;navigationResult244(target,"returned",route,"Has vuelto a Vera. Se comprobarán los permisos y la lectura de Health Connect.");}if(web!=null){web.setVisibility(View.VISIBLE);externalFlow23=0;web.evaluateJavascript("window.resumeSession24?.()",null);}}
 private volatile String mapViewOwner249="";
 private String pendingMapOwner249="";
 private boolean currentOwner249(String owner){try{return owner!=null&&!owner.isEmpty()&&owner.equals(new org.json.JSONObject(SessionStore24.read(getPreferences(0))).optString("owner"));}catch(Exception e){return false;}}
 private android.hardware.SensorEventListener stepListener;
 private void startSteps(String owner){
  if(!currentOwner249(owner))return;
  android.hardware.SensorManager manager=(android.hardware.SensorManager)getSystemService(SENSOR_SERVICE);
  android.hardware.Sensor sensor=manager.getDefaultSensor(android.hardware.Sensor.TYPE_STEP_COUNTER);
  if(sensor==null){status("Este teléfono no anuncia un contador de pasos. Puedes importar pasos con Health Connect.");return;}
  if(Build.VERSION.SDK_INT>=29&&checkSelfPermission("android.permission.ACTIVITY_RECOGNITION")!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{"android.permission.ACTIVITY_RECOGNITION"},30);return;}
  if(stepListener!=null)manager.unregisterListener(stepListener);
  stepListener=new android.hardware.SensorEventListener(){
   public void onAccuracyChanged(android.hardware.Sensor sensor,int accuracy){}
   public void onSensorChanged(android.hardware.SensorEvent event){
    if(!currentOwner249(owner)){manager.unregisterListener(this);return;}
    String date=new java.text.SimpleDateFormat("yyyy-MM-dd",java.util.Locale.US).format(new java.util.Date());
    android.content.SharedPreferences prefs=getPreferences(0);String key="step250."+owner;
    int count=(int)event.values[0],last=prefs.getInt(key+".last",-1);
    boolean sameDay=date.equals(prefs.getString(key+".date",""));
    int value=sameDay?prefs.getInt(key+".count",0):0;
    if(sameDay&&last>=0&&count>=last)value+=count-last;
    prefs.edit().putString(key+".date",date).putInt(key+".count",value).putInt(key+".last",count).apply();
    if(web!=null)web.evaluateJavascript("window.updateDeviceSteps250?.()",null);
   }
  };
  if(manager.registerListener(stepListener,sensor,android.hardware.SensorManager.SENSOR_DELAY_NORMAL))getPreferences(0).edit().putString("step250.enabled",owner).apply();else status("No se pudo activar el sensor de pasos.");
 }
 public class Bridge{
 @JavascriptInterface public void enableSteps250(String owner){runOnUiThread(()->startSteps(owner));}
 @JavascriptInterface public int steps250(String owner,String date){
  if(!currentOwner249(owner))return -1;String key="step250."+owner;
  return date.equals(getPreferences(0).getString(key+".date",""))?getPreferences(0).getInt(key+".count",0):-1;
 }
 @JavascriptInterface public String habit249(String owner,String kind,int minute){
  try{
   if(!new org.json.JSONObject(restoreSession24()).optString("owner").equals(owner))return "Inicia sesión con tu cuenta guardada para programar recordatorios.";
   if(minute>=0&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED){
    runOnUiThread(()->requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},249));return "Concede avisos en Android y vuelve a guardar el horario.";
   }
   return HabitReminder249.configure(Main.this,kind,minute)?"ok":"Revisa el horario.";
  }catch(Exception e){return "Abre tu cuenta antes de programar el aviso.";}
 }

 @JavascriptInterface public void preparePhoto248(String owner,String route){photoReturn.prepare(owner,route);}
 @JavascriptInterface public String pendingPhoto248(String owner){return photoReturn.get(owner);}
 @JavascriptInterface public void clearPhoto248(String owner){photoReturn.clear(owner);}
 @JavascriptInterface public boolean prepareExternalSet249(String owner,String row){
  if(!currentOwner249(owner))return false;
  if(checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED){runOnUiThread(()->requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},249));return false;}
  return StrengthRemote249.arm(Main.this,owner,row);
 }
 @JavascriptInterface public String externalSet249(String owner){return currentOwner249(owner)?StrengthRemote249.read(Main.this,owner):"{}";}
 @JavascriptInterface public void clearExternalSet249(String owner,String id){if(currentOwner249(owner))StrengthRemote249.acknowledge(Main.this,owner,id);}
 @JavascriptInterface public String routeSnapshot249(String owner){if(!currentOwner249(owner))return "{}";mapViewOwner249=owner;return Route249.read(Main.this,owner);}
 @JavascriptInterface public void eraseRoute249(String owner,boolean map){if(currentOwner249(owner)){if(map)Route249.removeMap(Main.this,owner);else Route249.erase(Main.this,owner);}}
 @JavascriptInterface public void importMap249(String owner){if(!currentOwner249(owner))return;runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);try{pendingMapOwner249=owner;startActivityForResult(i,31);}catch(Exception e){pendingMapOwner249="";status("No se pudo abrir el selector de mapas.");}});}
 @JavascriptInterface public void routeStart249(String owner,String sport,int days){
  if(!currentOwner249(owner)||(days!=1&&days!=7))return;
  runOnUiThread(()->{if(checkSelfPermission("android.permission.ACCESS_FINE_LOCATION")!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION"},24);return;}
   if(!SportTracker24.snapshot(Main.this,owner).equals("{}")){status("Termina la actividad abierta antes de iniciar una ruta.");return;}
   Route249.enable(Main.this,owner,days);SportTracker24.launch(Main.this,owner,"startRoute",sport);});
 }
 @JavascriptInterface public String sportSnapshot24(String owner){return SportTracker24.snapshot(Main.this,owner);}
 @JavascriptInterface public void sportDiscard24(String owner,String id){runOnUiThread(()->SportTracker24.discard(Main.this,owner,id));}
 @JavascriptInterface public void sportCommand24(String owner,String action,String sport){runOnUiThread(()->{if(!Arrays.asList("start","resume","pause","finish","lap").contains(action))return;if(("start".equals(action)||"resume".equals(action))&&checkSelfPermission("android.permission.ACCESS_FINE_LOCATION")!=PackageManager.PERMISSION_GRANTED){requestPermissions(Build.VERSION.SDK_INT>=33?new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION","android.permission.POST_NOTIFICATIONS"}:new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION"},24);return;}try{org.json.JSONObject snapshot=new org.json.JSONObject(SportTracker24.snapshot(Main.this,owner));if(snapshot.optBoolean("otherAccount")){status("Hay una sesión deportiva pendiente de otra cuenta. Vuelve a esa cuenta para finalizarla.");return;}SportTracker24.launch(Main.this,owner,action,sport);}catch(Exception e){status("No se pudo iniciar el seguimiento. Abre Vera y revisa el permiso de ubicación precisa.");}});}
 @JavascriptInterface public String healthPermissions23(){return HealthWriter23.status(Main.this);}
 @JavascriptInterface public void deleteHealth23(String ticket,String json){runOnUiThread(()->{if(Build.VERSION.SDK_INT>=34)HealthWriter23.delete(Main.this,ticket,json);});}
 @JavascriptInterface public void writeHealth23(String ticket,String json){runOnUiThread(()->{if(Build.VERSION.SDK_INT>=34)HealthWriter23.write(Main.this,ticket,json);});}
 @JavascriptInterface public void openGoogle23(String url){runOnUiThread(()->{try{Uri u=Uri.parse(url);if(!"https".equals(u.getScheme())||!"accounts.google.com".equals(u.getAuthority())||!"/o/oauth2/v2/auth".equals(u.getPath()))return;externalFlow23=SystemClock.elapsedRealtime();startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){externalFlow23=0;status("No se pudo abrir Google en el navegador.");}});}
 @JavascriptInterface public void persistSession24(String owner,String token){try{SessionStore24.save(getPreferences(0),owner,token);}catch(Exception e){runOnUiThread(()->status("No se pudo conservar la sesión en este dispositivo."));}}
 @JavascriptInterface public String restoreSession24(){try{return SessionStore24.read(getPreferences(0));}catch(Exception e){SessionStore24.clear(getPreferences(0));return "";}}
 @JavascriptInterface public String savedEmail(){return getPreferences(0).getString("loginMail","");}
 @JavascriptInterface public boolean hasSavedSession(){return getPreferences(0).contains("sessionCipher");}
 @JavascriptInterface public void forgetLogin(){StrengthRemote249.logout(Main.this);mapViewOwner249="";pendingMapOwner249="";HabitReminder249.clear(Main.this);photoReturn.clear();runOnUiThread(()->SportTracker24.pauseForLogout());SessionStore24.clear(getPreferences(0));getPreferences(0).edit().remove("loginMail").remove("loginSecret").remove("loginIV").remove("sessionCipher").apply();}
 @JavascriptInterface public void rememberLogin(String email,String token){try{LoginVault.save(getPreferences(0),email,token);}catch(Exception e){forgetLogin();runOnUiThread(()->status("No se pudo recordar la cuenta."));}}
 @JavascriptInterface public void loginBiometric(boolean saved,boolean reveal){promptLogin(saved,reveal,false);}
 @JavascriptInterface public void unlock(){promptLogin(false,false,true);}
 private void promptLogin(boolean saved,boolean reveal,boolean diary){runOnUiThread(()->{
 if(requestingBio)return;
 if(Build.VERSION.SDK_INT<28){if(!diary&&!saved&&!reveal)web.evaluateJavascript("authenticated12(null,false)",null);else status("La biometría requiere Android 9 o posterior.");return;}
 requestingBio=true;
 android.hardware.biometrics.BiometricPrompt prompt=new android.hardware.biometrics.BiometricPrompt.Builder(Main.this).setTitle("Desbloquear Vera").setNegativeButton("Cancelar",getMainExecutor(),(d,w)->requestingBio=false).build();
 android.hardware.biometrics.BiometricPrompt.AuthenticationCallback callback=new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback(){
 public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult result){requestingBio=false;if(!isFinishing()&&!isDestroyed()){if(diary){web.evaluateJavascript("window.openDiary?.()",null);return;}try{String value=saved?org.json.JSONObject.quote(LoginVault.read(getPreferences(0),result.getCryptoObject().getCipher())):"null";web.evaluateJavascript("authenticated12("+value+","+reveal+")",null);}catch(Exception e){forgetLogin();status("Escribe de nuevo tus credenciales.");}}}
 public void onAuthenticationError(int code,CharSequence message){requestingBio=false;status(message.toString());}
 };
 try{if(saved)prompt.authenticate(new android.hardware.biometrics.BiometricPrompt.CryptoObject(LoginVault.decryption()),new CancellationSignal(),getMainExecutor(),callback);
 else prompt.authenticate(new CancellationSignal(),getMainExecutor(),callback);
 }catch(Exception e){requestingBio=false;forgetLogin();status("Escribe la contraseña para volver a vincular este dispositivo.");web.evaluateJavascript("render()",null);}
 });}

 @JavascriptInterface public void chooseSensor249(String owner){runOnUiThread(()->sportSensor.select(owner));}
 @JavascriptInterface public String sensorSnapshot249(String owner){return sportSensor.snapshot(owner);}
 @JavascriptInterface public void closeSensor249(){runOnUiThread(()->sportSensor.close());}
 @JavascriptInterface public void exportDocument249(String name,String data){
  if(name==null||data==null||data.length()>8000000||!name.matches("vera-[a-z-]{1,40}\\.(csv|tcx|gpx|json|txt)"))return;
  runOnUiThread(()->{
   if(backupPayload!=null){status("Ya hay un archivo pendiente de guardar.");return;}
   Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
   intent.addCategory(Intent.CATEGORY_OPENABLE);
   intent.setType(name.endsWith(".csv")?"text/csv":(name.endsWith(".tcx")||name.endsWith(".gpx"))?"application/xml":name.endsWith(".json")?"application/json":"text/plain");
   intent.putExtra(Intent.EXTRA_TITLE,name);backupPayload=data;
   try{startActivityForResult(intent,7);}catch(ActivityNotFoundException e){backupPayload=null;status("El dispositivo no ofrece selector de archivos.");}
  });
 }
 @JavascriptInterface public void exportBackup(String json){runOnUiThread(()->{if(backupPayload!=null)return;Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("application/json");intent.putExtra(Intent.EXTRA_TITLE,"vera-diario.json");backupPayload=json;try{startActivityForResult(intent,7);}catch(ActivityNotFoundException e){backupPayload=null;status("El dispositivo no ofrece selector de archivos.");}});}


 @JavascriptInterface public void openHealthSettings244(){runOnUiThread(()->navigateHealth244("permissions"));}
 @JavascriptInterface public void openGoogleFit244(){runOnUiThread(()->navigateHealth244("fit"));}
 @JavascriptInterface public void refreshHealth21(String ticket){runOnUiThread(()->{if(Build.VERSION.SDK_INT>=34)HealthReader.read(Main.this,ticket);else if(ticket!=null&&ticket.matches("[A-Za-z0-9_-]{1,100}")&&web!=null)web.evaluateJavascript("healthImport21("+org.json.JSONObject.quote(ticket)+",'error',[{type:'all',message:'Health Connect requiere Android 14 o posterior en esta APK.'}])",null);});}
 @JavascriptInterface public void health21(String ticket){runOnUiThread(()->{if(ticket==null||!ticket.matches("[A-Za-z0-9_-]{1,100}"))return;if(healthTicket21!=null){healthTicket21=ticket;return;}if(Build.VERSION.SDK_INT<34){status("Health Connect requiere Android 14 o posterior en esta APK.");return;}healthTicket21=ticket;externalFlow23=SystemClock.elapsedRealtime();requestPermissions(HealthWriter23.permissions(),4);});}
 }
 void navigationResult244(String target,String stage,String route,String message){if(web==null||isFinishing()||isDestroyed())return;org.json.JSONObject result=new org.json.JSONObject();try{result.put("target",target);result.put("stage",stage);result.put("route",route==null?org.json.JSONObject.NULL:route);result.put("message",message);}catch(Exception ignored){}web.evaluateJavascript("window.healthNavigationResult244?.("+result.toString()+")",null);}
 void navigateHealth244(String target){String route=HealthNavigation244.open(target,destination->{Intent intent;if("fit_launcher".equals(destination))intent=getPackageManager().getLaunchIntentForPackage("com.google.android.apps.fitness");else if("health_permissions".equals(destination))intent=new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME,getPackageName());else if("health_home".equals(destination))intent=new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS");else if("app_settings".equals(destination))intent=new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()));else return false;if(intent==null)return false;startActivity(intent);return true;});
  if(route==null){String message="fit".equals(target)?"No se pudo abrir Google Fit en este perfil de Android. Comprueba que esté instalado y habilitado.":"No se pudieron abrir los permisos. En Ajustes de Android busca Health Connect y después Permisos de aplicaciones.";navigationResult244(target,"error",null,message);status(message);return;}
  externalFlow23=SystemClock.elapsedRealtime();healthNavigationTarget244=target;healthNavigationRoute244=route;String message="fit".equals(target)?"Se ha solicitado abrir Google Fit. Activa su conexión con Health Connect y vuelve a Vera.":"app_settings".equals(route)?"Se han abierto los ajustes generales de Vera. Desde Android busca los permisos de Health Connect.":"Se ha solicitado abrir Health Connect. Revisa los permisos de Vera y vuelve a la app.";navigationResult244(target,"launched",route,message);
 }
 void status(String s){if(web==null||isFinishing()||isDestroyed())return;web.evaluateJavascript("msg("+org.json.JSONObject.quote(s)+")",null);}
 public void onRequestPermissionsResult(int id,String[] p,int[] g){super.onRequestPermissionsResult(id,p,g);if(id==30&&g.length>0&&g[0]==0){try{startSteps(new org.json.JSONObject(SessionStore24.read(getPreferences(0))).optString("owner"));}catch(Exception ignored){}}if(id==29){status(g.length>0&&g[0]==0?"Bluetooth permitido. Pulsa Elegir sensor.":"Bluetooth pendiente.");}if(id==24){status(checkSelfPermission("android.permission.ACCESS_FINE_LOCATION")==PackageManager.PERMISSION_GRANTED?"Ubicación precisa permitida. Pulsa Iniciar GPS para comenzar tu actividad.":"El GPS deportivo necesita ubicación precisa. Puedes registrar la actividad manualmente.");}if(id==3&&microphone!=null){if(g.length>0&&g[0]==0)microphone.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});else microphone.deny();microphone=null;}if(id==4&&Build.VERSION.SDK_INT>=34){String ticket=healthTicket21;healthTicket21=null;externalFlow23=0;if(web!=null)web.evaluateJavascript("(function(){if(typeof window.healthPermissionResult244==='function'){window.healthPermissionResult244("+org.json.JSONObject.quote(ticket)+");return true;}return false;})()",used->{if(!"true".equals(used)&&!isFinishing()&&!isDestroyed())HealthReader.read(this,ticket);});}}
 protected void onActivityResult(int req,int result,Intent d){super.onActivityResult(req,result,d);if(req==31){final String owner=pendingMapOwner249;pendingMapOwner249="";if(result==RESULT_OK&&d!=null&&d.getData()!=null&&currentOwner249(owner)){final Uri uri=d.getData();new Thread(()->{try{Route249.installMap(this,owner,uri);runOnUiThread(()->status("Mapa disponible sin conexión."));}catch(Exception e){runOnUiThread(()->status("Se necesita un MBTiles ráster PNG/JPEG válido de hasta 128 MB."));}}).start();}return;}if(req==7){String payload=backupPayload;backupPayload=null;if(result==RESULT_OK&&payload!=null&&d!=null&&d.getData()!=null){final Uri uri=d.getData();new Thread(()->{try(java.io.OutputStream out=getContentResolver().openOutputStream(uri,"wt")){out.write(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8));runOnUiThread(()->status("Archivo guardado."));}catch(Exception e){runOnUiThread(()->status("No se pudo guardar el archivo."));}}).start();}}if(req==5||req==2){
 Uri selected=null;
 if(req==5){Uri target=Uri.parse("content://app.vera.coach.visionbeta.capture/machine.jpg");revokeUriPermission(target,Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);if(result==RESULT_OK&&new java.io.File(getCacheDir(),"vera-camera.jpg").length()>0)selected=target;}
 else if(result==RESULT_OK&&d!=null)selected=d.getData();
 ValueCallback<Uri[]> callback=picker;picker=null;
 if(callback!=null){callback.onReceiveValue(selected==null?null:new Uri[]{selected});if(selected==null)photoReturn.clear();}
 else {photoReturn.complete(selected);web.evaluateJavascript("window.dispatchEvent(new Event('vera-photo-recovered'))",null);}
 }}
 protected void onDestroy(){if(stepListener!=null)((android.hardware.SensorManager)getSystemService(SENSOR_SERVICE)).unregisterListener(stepListener);if(sportSensor!=null)sportSensor.close();if(microphone!=null){microphone.deny();microphone=null;}if(picker!=null){picker.onReceiveValue(null);picker=null;}backupPayload=null;if(web!=null){web.removeJavascriptInterface("VeraNative");web.stopLoading();if(web.getParent() instanceof ViewGroup)((ViewGroup)web.getParent()).removeView(web);web.destroy();web=null;}super.onDestroy();}
}
