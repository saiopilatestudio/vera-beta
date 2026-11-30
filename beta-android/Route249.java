package app.vera.coach.visionbeta;
import android.content.*;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.*;
import java.security.MessageDigest;
import java.util.Locale;
import org.json.*;

/** Optional local routes and imported raster MBTiles belong to one account. */
final class Route249 {
 private static String key(String owner)throws Exception{
  if(owner==null||owner.isEmpty()||owner.length()>400)throw new IllegalArgumentException();
  byte[] b=MessageDigest.getInstance("SHA-256").digest(owner.getBytes("UTF-8"));StringBuilder k=new StringBuilder();
  for(byte n:b)k.append(String.format(Locale.ROOT,"%02x",n));return k.toString();
 }
 private static File path(Context c,String owner,String ext)throws Exception{return new File(c.getFilesDir(),"route249-"+key(owner)+ext);}
 static synchronized void enable(Context c,String owner,int days){
  try{if(days!=1&&days!=7)throw new IllegalArgumentException();c.getSharedPreferences("route249",0).edit().putLong(key(owner),System.currentTimeMillis()+days*86400000L).apply();}
  catch(Exception ignored){}
 }
 static synchronized void erase(Context c,String owner){try{c.getSharedPreferences("route249",0).edit().remove(key(owner)).apply();path(c,owner,".tsv").delete();}catch(Exception ignored){}}
 static synchronized void append(Context c,String owner,String session,double lat,double lon,long at){
  try{long expires=c.getSharedPreferences("route249",0).getLong(key(owner),0);if(expires<=System.currentTimeMillis())return;File file=path(c,owner,".tsv");if(file.length()>1500000)return;
   try(FileOutputStream out=new FileOutputStream(file,true)){out.write((session+"\t"+at+"\t"+lat+"\t"+lon+"\t"+expires+"\n").getBytes("UTF-8"));}
  }catch(Exception ignored){}
 }
 static synchronized String read(Context c,String owner){
  try{
   long now=System.currentTimeMillis(),expires=c.getSharedPreferences("route249",0).getLong(key(owner),0);
   JSONObject result=new JSONObject().put("map",path(c,owner,".mbtiles").exists()).put("enabled",expires>now).put("expires",expires);
   File file=path(c,owner,".tsv");JSONArray points=new JSONArray();StringBuilder retained=new StringBuilder();boolean expired=false;
   if(file.exists())try(BufferedReader reader=new BufferedReader(new InputStreamReader(new FileInputStream(file),"UTF-8"))){
    String line;while((line=reader.readLine())!=null){String[] v=line.split("\t");
     if(v.length!=5||Long.parseLong(v[4])<=now){expired=true;continue;}
     retained.append(line).append('\n');points.put(new JSONArray().put(v[0]).put(Long.parseLong(v[1])).put(Double.parseDouble(v[2])).put(Double.parseDouble(v[3])));
    }
   }
   if(expired){
    if(retained.length()==0)file.delete();
    else{File tmp=File.createTempFile("route249",".tmp",c.getFilesDir());try{try(OutputStream out=new FileOutputStream(tmp)){out.write(retained.toString().getBytes("UTF-8"));}android.system.Os.rename(tmp.getPath(),file.getPath());}finally{tmp.delete();}}
   }
   return result.put("points",points).toString();
  }catch(Exception e){return "{}";}
 }
 static synchronized void removeMap(Context c,String owner){try{path(c,owner,".mbtiles").delete();}catch(Exception ignored){}}
 static synchronized void installMap(Context c,String owner,Uri uri)throws Exception{
  File map=path(c,owner,".mbtiles"),tmp=File.createTempFile("map249",".tmp",c.getFilesDir());
  try{
   try(InputStream input=c.getContentResolver().openInputStream(uri);OutputStream out=new FileOutputStream(tmp)){byte[] buffer=new byte[65536];int count;long size=0;while((count=input.read(buffer))!=-1){size+=count;if(size>128L*1024*1024)throw new IOException();out.write(buffer,0,count);}}
   try(SQLiteDatabase db=SQLiteDatabase.openDatabase(tmp.getPath(),null,SQLiteDatabase.OPEN_READONLY);
    Cursor cursor=db.rawQuery("SELECT tile_data FROM tiles WHERE length(tile_data) BETWEEN 8 AND 3000000 LIMIT 1",null)){
    if(!cursor.moveToFirst()||mime(cursor.getBlob(0))==null)throw new IOException();
   }
   android.system.Os.rename(tmp.getPath(),map.getPath());
  }finally{tmp.delete();}
 }
 private static String mime(byte[] b){if(b.length>8&&b[0]==(byte)137&&b[1]==80&&b[2]==78&&b[3]==71)return "image/png";if(b.length>3&&b[0]==(byte)255&&b[1]==(byte)216&&b[2]==(byte)255)return "image/jpeg";return null;}
 static synchronized WebResourceResponse tile(Context c,String owner,String value){try{
  String[] parts=value.split("/");if(parts.length!=5)return null;int z=Integer.parseInt(parts[2]),x=Integer.parseInt(parts[3]),y=Integer.parseInt(parts[4]);if(z<0||z>22||x<0||y<0||x>=(1<<z)||y>=(1<<z))return null;
  File map=path(c,owner,".mbtiles");if(!map.exists())return null;
  try(SQLiteDatabase db=SQLiteDatabase.openDatabase(map.getPath(),null,SQLiteDatabase.OPEN_READONLY);Cursor cursor=db.rawQuery("SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=? AND length(tile_data) <= 3000000 LIMIT 1",new String[]{""+z,""+x,""+((1<<z)-1-y)})){
   if(!cursor.moveToFirst())return null;byte[] data=cursor.getBlob(0);String type=mime(data);return type==null?null:new WebResourceResponse(type,null,new ByteArrayInputStream(data));}
 }catch(Exception e){return null;}}
}
