package app.vera.coach.visionbeta;
import android.app.*;
import android.content.*;
import org.json.*;
import java.util.UUID;

/** One explicitly prepared set, one immutable PendingIntent, one journal identity. */
public final class StrengthRemote249 extends BroadcastReceiver {
 private static final String PREF="vera-strength-remote249",KEY="pending",CHANNEL="vera-strength249";
 private static final int NOTIFICATION=24939;
 private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,0);}
 private static JSONObject pending(Context c){try{return new JSONObject(prefs(c).getString(KEY,"{}"));}catch(Exception e){return new JSONObject();}}
 static synchronized boolean arm(Context c,String owner,String candidate){
  try{
   if(owner==null||owner.isEmpty()||candidate==null||candidate.length()>5000)return false;
   JSONObject old=pending(c);if(old.has("id"))return false;
   JSONObject row=new JSONObject(candidate);
   if(!"Entrenamiento".equals(row.optString("kind"))||!row.optString("id").matches("external-[a-zA-Z0-9-]{8,80}")||row.optString("exercise").isEmpty())return false;
   JSONObject p=new JSONObject().put("owner",owner).put("id",row.getString("id")).put("nonce",UUID.randomUUID().toString()).put("at",System.currentTimeMillis()).put("row",row);
   if(!prefs(c).edit().putString(KEY,p.toString()).commit())return false;
   try{show(c,p);return true;}catch(Exception e){clear(c);return false;}
  }catch(Exception e){return false;}
 }
 static synchronized void logout(Context c){if(!pending(c).has("done"))clear(c);else c.getSystemService(NotificationManager.class).cancel(NOTIFICATION);}
 static synchronized void clear(Context c){prefs(c).edit().remove(KEY).apply();c.getSystemService(NotificationManager.class).cancel(NOTIFICATION);}
 static synchronized String read(Context c,String owner){
  JSONObject p=pending(c);if(!p.optString("owner").equals(owner))return "{}";
  if(!p.has("done")&&System.currentTimeMillis()-p.optLong("at")>7200000){clear(c);return "{}";}
  p.remove("owner");p.remove("nonce");return p.toString();
 }
 static synchronized void acknowledge(Context c,String owner,String id){JSONObject p=pending(c);if(p.optString("owner").equals(owner)&&p.optString("id").equals(id))clear(c);}
 public void onReceive(Context c,Intent i){synchronized(StrengthRemote249.class){try{
  JSONObject p=pending(c);
  if(!p.has("id")||p.has("done")||!p.optString("nonce").equals(i.getStringExtra("nonce"))||System.currentTimeMillis()-p.getLong("at")>7200000)return;
  p.put("done",System.currentTimeMillis());if(prefs(c).edit().putString(KEY,p.toString()).commit())show(c,p);
 }catch(Exception ignored){}}}
 private static void show(Context c,JSONObject p)throws Exception{
  NotificationManager nm=c.getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Series y descanso",NotificationManager.IMPORTANCE_DEFAULT));
  JSONObject row=p.getJSONObject("row");
  Notification.Builder b=new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("VERA · "+row.getString("exercise")).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE);
  if(!p.has("done")){
   Intent click=new Intent(c,StrengthRemote249.class).setData(android.net.Uri.parse("vera:confirm-"+p.getString("nonce"))).putExtra("nonce",p.getString("nonce"));
   PendingIntent pending=PendingIntent.getBroadcast(c,0,click,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   b.setContentText("Serie preparada · "+row.getDouble("enteredKg")+" kg · "+row.getJSONArray("reps").getInt(0)+" rep.").addAction(new Notification.Action.Builder(null,"Confirmar serie realizada",pending).build());
  }else{
   long rest=p.getLong("done")+row.optInt("plannedRestSeconds",90)*1000L;
   b.setContentText("Serie confirmada · descanso").setWhen(rest).setUsesChronometer(true).setChronometerCountDown(true).setTimeoutAfter(Math.max(1000,rest-System.currentTimeMillis()));
  }
  nm.notify(NOTIFICATION,b.build());
 }
}
