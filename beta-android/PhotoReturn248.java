package app.vera.coach.visionbeta;

import android.content.ContentResolver;
import android.content.SharedPreferences;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import org.json.JSONObject;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Short-lived, account-scoped handoff when Android recreates VERA while the external picker is open. */
final class PhotoReturn248 {
 private static final String KEY="pendingPhoto248", PREFIX="/camera-recovery248/";
 private final SharedPreferences prefs;
 private final ContentResolver resolver;
 PhotoReturn248(SharedPreferences prefs,ContentResolver resolver){this.prefs=prefs;this.resolver=resolver;}
 private JSONObject pending(){
  try{JSONObject p=new JSONObject(prefs.getString(KEY,""));long age=System.currentTimeMillis()-p.getLong("time");if(age>=0&&age<=30*60*1000)return p;}catch(Exception ignored){}
  return null;
 }
 private boolean owns(String owner){
  try{return owner!=null&&!owner.isEmpty()&&owner.equals(new JSONObject(SessionStore24.read(prefs)).optString("owner"));}catch(Exception ex){return false;}
 }
 synchronized void clear(){prefs.edit().remove(KEY).apply();}
 synchronized void clear(String owner){JSONObject p=pending();if(p!=null&&owns(owner)&&owner.equals(p.optString("owner")))clear();}
 synchronized void prepare(String owner,String route){
  clear();if(!owns(owner)||route==null||route.isEmpty()||route.length()>64)return;
  try{JSONObject p=new JSONObject().put("owner",owner).put("route",route).put("time",System.currentTimeMillis()).put("key",UUID.randomUUID().toString());prefs.edit().putString(KEY,p.toString()).commit();}catch(Exception ignored){}
 }
 synchronized void complete(Uri uri){
  JSONObject p=pending();if(p==null||!owns(p.optString("owner"))||uri==null||!"content".equals(uri.getScheme())){clear();return;}
  try{String mime=resolver.getType(uri);if(mime==null||!mime.startsWith("image/")){clear();return;}
   p.put("source",uri.toString()).put("mime",mime);prefs.edit().putString(KEY,p.toString()).commit();
  }catch(Exception e){clear();}
 }
 synchronized String get(String owner){
  JSONObject p=pending();if(p==null||!owns(owner)||!owner.equals(p.optString("owner"))||!p.has("source"))return "";
  try{return new JSONObject().put("route",p.getString("route")).put("uri","https://localhost"+PREFIX+p.getString("key")).toString();}catch(Exception e){return "";}
 }
 synchronized WebResourceResponse open(String path){
  JSONObject p=pending();if(p==null||!path.equals(PREFIX+p.optString("key"))||!owns(p.optString("owner")))return null;
  try{InputStream in=resolver.openInputStream(Uri.parse(p.getString("source")));if(in==null)return null;
   Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");
   return new WebResourceResponse(p.getString("mime"),null,200,"OK",headers,in);
  }catch(Exception e){return null;}
 }
}
