package app.vera.coach.visionbeta;
/** SIG Heart Rate Measurement, Cycling Power Measurement and CSC Measurement values. */
final class BleDecoder249 {
 private int crank=-1, event=-1;
 void reset(){crank=-1;event=-1;}
 static String unit(int id){return id==0x2a37?"bpm":id==0x2a63?"watts":id==0x2a5b?"rpm":"";}
 private static int u16(byte[] v,int i){return (v[i]&255)|((v[i+1]&255)<<8);}
 double decode(int id,byte[] v){
  if(v==null||v.length<2)return Double.NaN;
  if(id==0x2a37)return (v[0]&1)==0?(v[1]&255):v.length<3?Double.NaN:u16(v,1);
  if(id==0x2a63)return v.length<4?Double.NaN:(short)u16(v,2);
  if(id!=0x2a5b||(v[0]&2)==0)return Double.NaN;
  int offset=(v[0]&1)!=0?7:1;if(v.length<offset+4)return Double.NaN;
  int nextCrank=u16(v,offset),nextEvent=u16(v,offset+2);
  int steps=(nextCrank-crank)&65535,ticks=(nextEvent-event)&65535;
  boolean ready=event>=0;crank=nextCrank;event=nextEvent;
  if(!ready||ticks==0)return Double.NaN;
  double rpm=steps*61440.0/ticks;return rpm>300?Double.NaN:rpm;
 }
}

