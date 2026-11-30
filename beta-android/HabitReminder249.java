package app.vera.coach.visionbeta;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import java.util.Calendar;
import java.util.Arrays;

public final class HabitReminder249 extends BroadcastReceiver {
 private static final String[] KINDS={"water","routine","journal"};
 private static SharedPreferences prefs(Context c){return c.getSharedPreferences("habit249",0);}
 private static PendingIntent event(Context c,String kind,String action){
  Intent intent=new Intent(c,HabitReminder249.class).setAction(action).setData(Uri.parse("vera-habit:"+kind));
  return PendingIntent.getBroadcast(c,0,intent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 private static void schedule(Context c,String kind,long when){
  AlarmManager alarm=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
  alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,event(c,kind,"remind"));
 }
 private static void next(Context c,String kind){
  int minutes=prefs(c).getInt(kind,-1);if(minutes<0)return;
  Calendar at=Calendar.getInstance();at.set(Calendar.HOUR_OF_DAY,minutes/60);at.set(Calendar.MINUTE,minutes%60);at.set(Calendar.SECOND,0);at.set(Calendar.MILLISECOND,0);
  if(at.getTimeInMillis()<=System.currentTimeMillis())at.add(Calendar.DATE,1);
  schedule(c,kind,at.getTimeInMillis());
 }
 static void clear(Context c){
  for(String k:KINDS)configure(c,k,-1);
  prefs(c).edit().clear().apply();
 }
 static boolean configure(Context c,String kind,int minutes){
  if(!Arrays.asList(KINDS).contains(kind)||minutes < -1||minutes>=1440)return false;
  int id=18000+Arrays.asList(KINDS).indexOf(kind);
  ((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(id);
  ((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).cancel(event(c,kind,"remind"));
  prefs(c).edit().putInt(kind,minutes).apply();
  if(minutes>=0)next(c,kind);
  return true;
 }
 @Override public void onReceive(Context c,Intent intent){
  if(Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())||Intent.ACTION_TIME_CHANGED.equals(intent.getAction())||Intent.ACTION_TIMEZONE_CHANGED.equals(intent.getAction())){for(String k:KINDS)next(c,k);return;}
  String kind=intent.getData()==null?null:intent.getData().getSchemeSpecificPart();
  int index=Arrays.asList(KINDS).indexOf(kind);
  if(index<0||prefs(c).getInt(kind,-1)<0)return;
  int id=18000+index;NotificationManager manager=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
  if("snooze".equals(intent.getAction())){manager.cancel(id);schedule(c,kind,System.currentTimeMillis()+15*60000);return;}
  next(c,kind);
  if(c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED)return;
  String channel="vera_habits249";manager.createNotificationChannel(new NotificationChannel(channel,"Recordatorios personales",NotificationManager.IMPORTANCE_DEFAULT));
  PendingIntent open=PendingIntent.getActivity(c,id,new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  String[] labels={"Revisa el agua que has registrado.","Confirma tus tomas habituales en Suplementación.","Completa el diario de hoy cuando quieras."};
  manager.notify(id,new Notification.Builder(c,channel).setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle("VERA · Recordatorio personal").setContentText(labels[index]).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).setAutoCancel(true).addAction(android.R.drawable.ic_menu_recent_history,"Posponer 15 min",event(c,kind,"snooze")).build());
 }
}
