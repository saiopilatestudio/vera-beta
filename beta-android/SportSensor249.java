package app.vera.coach.visionbeta;

import android.Manifest;
import android.app.AlertDialog;
import android.bluetooth.*;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.util.*;

/** User-selected, previously paired training sensor. No address or background scan is stored. */
final class SportSensor249 {
 private final Main activity;
 private final Handler main=new Handler(Looper.getMainLooper());
 private BluetoothGatt connection;
 private final ArrayDeque<BluetoothGattCharacteristic> queue=new ArrayDeque<>();
 private String owner="", name="", status="Sin conectar";
 private JSONObject measurements=new JSONObject();
 private final BleDecoder249 decoder=new BleDecoder249();
 SportSensor249(Main activity){this.activity=activity;}
 private static UUID uuid(int n){return UUID.fromString(String.format(Locale.ROOT,"0000%04x-0000-1000-8000-00805f9b34fb",n));}
 void select(String user){
  if(user==null||user.isEmpty())return;
  if(activity.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT)!=PackageManager.PERMISSION_GRANTED){
   activity.requestPermissions(new String[]{Manifest.permission.BLUETOOTH_CONNECT},29);return;
  }
  try{
   BluetoothManager manager=(BluetoothManager)activity.getSystemService(Context.BLUETOOTH_SERVICE);
   BluetoothAdapter adapter=manager==null?null:manager.getAdapter();
   if(adapter==null||!adapter.isEnabled()){activity.status("Activa Bluetooth para elegir un sensor emparejado.");return;}
   List<BluetoothDevice> devices=new ArrayList<>();
   for(BluetoothDevice d:adapter.getBondedDevices())if(d.getType()!=BluetoothDevice.DEVICE_TYPE_CLASSIC)devices.add(d);
   if(devices.isEmpty()){activity.status("Empareja antes el sensor desde los ajustes Bluetooth de Android.");return;}
   String[] labels=new String[devices.size()];
   for(int i=0;i<labels.length;i++){String n=devices.get(i).getName();labels[i]=n==null?"Sensor "+(i+1):n;}
   new AlertDialog.Builder(activity).setTitle("Elige tu sensor deportivo").setItems(labels,(dialog,index)->connect(user,devices.get(index),labels[index])).setNegativeButton("Cancelar",null).show();
  }catch(SecurityException e){activity.status("Permiso de Bluetooth pendiente.");}
 }
 private synchronized void connect(String user,BluetoothDevice device,String label){
  close();owner=user;name=label;status="Conectando";
  try{connection=device.connectGatt(activity,false,callback,BluetoothDevice.TRANSPORT_LE);}catch(RuntimeException e){status="No se pudo conectar";}
 }
 synchronized void close(){
  BluetoothGatt previous=connection;connection=null;
  if(previous!=null)try{previous.disconnect();previous.close();}catch(RuntimeException ignored){}
  queue.clear();decoder.reset();owner="";name="";status="Sin conectar";measurements=new JSONObject();
 }
 private final BluetoothGattCallback callback=new BluetoothGattCallback(){
  public void onConnectionStateChange(BluetoothGatt g,int code,int state){main.post(()->{
   if(g!=connection)return;
   if(code==BluetoothGatt.GATT_SUCCESS&&state==BluetoothProfile.STATE_CONNECTED){status="Buscando mediciones";g.discoverServices();}
   else if(state==BluetoothProfile.STATE_DISCONNECTED||code!=BluetoothGatt.GATT_SUCCESS){g.close();connection=null;queue.clear();status="Señal perdida";measurements=new JSONObject();decoder.reset();}
  });}
  public void onServicesDiscovered(BluetoothGatt g,int code){main.post(()->{
   if(g!=connection)return;
   if(code!=BluetoothGatt.GATT_SUCCESS){status="No se pudieron leer los servicios";return;}
   for(int[] entry:new int[][]{{0x180d,0x2a37},{0x1818,0x2a63},{0x1816,0x2a5b}}){
    BluetoothGattService svc=g.getService(uuid(entry[0]));if(svc==null)continue;
    BluetoothGattCharacteristic c=svc.getCharacteristic(uuid(entry[1]));if(c!=null)queue.add(c);
   }
   if(queue.isEmpty()){status="Sensor sin mediciones compatibles";return;}subscribe(g);
  });}
  public void onDescriptorWrite(BluetoothGatt g,BluetoothGattDescriptor d,int code){main.post(()->{if(g!=connection)return;if(code==BluetoothGatt.GATT_SUCCESS)status="Esperando medición";subscribe(g);});}
  public void onCharacteristicChanged(BluetoothGatt g,BluetoothGattCharacteristic c,byte[] value){byte[] v=value.clone();main.post(()->{if(g==connection)sample(c.getUuid(),v);});}
 };
 private void subscribe(BluetoothGatt g){
  while(!queue.isEmpty()){
   BluetoothGattCharacteristic c=queue.remove();BluetoothGattDescriptor d=c.getDescriptor(uuid(0x2902));
   if(d!=null && g.setCharacteristicNotification(c,true) && g.writeDescriptor(d,BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)==BluetoothStatusCodes.SUCCESS)return;
  }
 }
 private synchronized void sample(UUID uuid,byte[] packet){
  int id=(int)(uuid.getMostSignificantBits()>>>32);
  double value=decoder.decode(id,packet);if(!Double.isFinite(value))return;
  try{measurements.put(BleDecoder249.unit(id),new JSONObject().put("value",Math.round(value)).put("at",System.currentTimeMillis()));status="Recibiendo";}catch(Exception ignored){}
 }
 synchronized String snapshot(String user){
  if(!owner.equals(user))return "{}";
  try{return new JSONObject().put("device",name).put("status",status).put("samples",measurements).toString();}catch(Exception e){return "{}";}
 }
}
