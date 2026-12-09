import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, Search } from 'lucide-react-native';
import Svg,{Defs,LinearGradient,Stop,Path,Ellipse,Rect} from 'react-native-svg';

export function AtlasMark({size=36}:{size?:number}){
 return <Svg width={size} height={size*0.62} viewBox="0 0 64 40"><Defs><LinearGradient id="atlas" x1="0%" y1="100%" x2="100%" y2="0%"><Stop offset="0%" stopColor="#9B39FF"/><Stop offset="100%" stopColor="#6857F8"/></LinearGradient></Defs><Path d="M3 32 L27 8 L38 19 M20 32 L42 13 L61 32" fill="none" stroke="url(#atlas)" strokeWidth={6} strokeLinecap="square" strokeLinejoin="miter"/></Svg>;
}
function CoinMark(){
 return <Svg width={22} height={25} viewBox="0 0 24 28"><Defs><LinearGradient id="coin" x1="0%" y1="0%" x2="100%" y2="100%"><Stop offset="0%" stopColor="#FFF0A9"/><Stop offset="100%" stopColor="#ECA340"/></LinearGradient></Defs>{[20,15,10].map(y=><React.Fragment key={y}><Rect x={3} y={y-3} width={18} height={5} rx={2} fill="#C98524"/><Ellipse cx={12} cy={y} rx={9} ry={4} fill="#E9A43F" stroke="#FFDB84" strokeWidth={0.8}/><Ellipse cx={12} cy={y-3} rx={9} ry={4} fill="url(#coin)" stroke="#FFE4A0" strokeWidth={0.8}/></React.Fragment>)}</Svg>;
}
type Props={dark?:boolean;balance:number|null;onHome:()=>void;onSearch:()=>void;onWallet:()=>void;onNotifications:()=>void;hasNotifications?:boolean};
export default function AppHeader({dark=true,balance,onHome,onSearch,onWallet,onNotifications,hasNotifications=false}:Props){
 const ink=dark?'#F9F8FF':'#171725';
 const surface=dark?'#20212B':'#F3F0F9';
 return <View style={[s.header,{backgroundColor:dark?'#090B13':'#FFFFFF'}]}>
  <Pressable onPress={onHome} accessibilityLabel="AtlasLens Home" style={s.brand}><AtlasMark/><Text style={[s.wordmark,{color:ink}]}><Text style={{fontWeight:'700'}}>Atlas</Text>Lens</Text></Pressable>
  <View style={s.controls}>
   <Pressable accessibilityRole="button" accessibilityLabel="Search photographs" onPress={onSearch} style={[s.square,{backgroundColor:surface,borderColor:dark?'#30313D':'#E9E4F0'}]}><Search color={ink} size={23} strokeWidth={1.7}/></Pressable>
   <View style={s.right}><Pressable accessibilityRole="button" accessibilityLabel="LensCoin wallet" onPress={onWallet} style={[s.wallet,{backgroundColor:dark?'#12101E':'#F8F5FF',borderColor:dark?'#8052FA':'#C9B6F3'},dark&&s.glow]}><CoinMark/><Text style={[s.balance,{color:ink}]}>{balance===null?'—':balance.toLocaleString('en-IE')}</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={onNotifications} style={[s.square,{backgroundColor:surface,borderColor:dark?'#30313D':'#E9E4F0'}]}><Bell color={ink} size={22} strokeWidth={1.7}/>{hasNotifications&&<View style={s.dot}/>}</Pressable></View>
  </View>
 </View>;
}
const s=StyleSheet.create({header:{height:74,flexShrink:0,position:'relative',zIndex:5},brand:{position:'absolute',top:0,alignSelf:'center',flexDirection:'row',alignItems:'center',gap:6},wordmark:{fontSize:24,fontWeight:'300',letterSpacing:-.8},controls:{position:'absolute',bottom:5,left:14,right:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},right:{flexDirection:'row',alignItems:'center',gap:8},square:{width:42,height:42,borderRadius:15,borderWidth:1,alignItems:'center',justifyContent:'center'},wallet:{height:36,minWidth:92,paddingHorizontal:10,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,borderWidth:1,borderRadius:20},balance:{fontSize:15,fontWeight:'600',fontVariant:['tabular-nums']},glow:{shadowColor:'#7946FF',shadowOpacity:.65,shadowRadius:8,shadowOffset:{width:0,height:0}},dot:{position:'absolute',right:-1,top:-1,width:10,height:10,borderRadius:5,backgroundColor:'#9762FF'}});
