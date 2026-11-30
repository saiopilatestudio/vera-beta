package app.vera.coach.visionbeta;
public class BleDecoder249Test {
 static void eq(double expected,double actual){if(Double.compare(expected,actual)!=0)throw new AssertionError(expected+" != "+actual);}
 public static void main(String[] args){
  BleDecoder249 d=new BleDecoder249();
  eq(83,d.decode(0x2a37,new byte[]{0,83}));eq(258,d.decode(0x2a37,new byte[]{1,2,1}));
  eq(Double.NaN,d.decode(0x2a37,new byte[]{1,7}));eq(250,d.decode(0x2a63,new byte[]{0,0,(byte)250,0}));
  eq(-2,d.decode(0x2a63,new byte[]{0,0,-2,-1}));eq(Double.NaN,d.decode(0x2a5b,new byte[]{2,-1,-1,0,-4}));
  eq(60,d.decode(0x2a5b,new byte[]{2,0,0,0,0}));eq(Double.NaN,d.decode(0x2a5b,new byte[]{2,0,0,0,0}));
  d.reset();eq(Double.NaN,d.decode(0x2a5b,new byte[]{3,0,0,0,0,0,0,1,0,0,4}));eq(120,d.decode(0x2a5b,new byte[]{3,0,0,0,0,0,0,2,0,0,6}));
  eq(Double.NaN,d.decode(0x2a5b,new byte[]{0,0}));System.out.println("PASS HR8/16, power, cadence rollover, disconnect, gaps and malformed packets");
 }
}

