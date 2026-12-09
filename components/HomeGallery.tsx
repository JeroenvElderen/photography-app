import React,{useMemo,useState} from 'react';
import { Image,Pressable,RefreshControl,ScrollView,StyleSheet,Text,View,useWindowDimensions } from 'react-native';
import { Camera,RefreshCw } from 'lucide-react-native';

type GalleryPhoto={id:string;uri:string;title:string;ratio:number};
type Props<T extends GalleryPhoto>={photos:readonly T[];bottomPadding:number;onOpen:(photo:T)=>void;onCreate:()=>void;refreshing?:boolean;onRefresh?:()=>void;loading?:boolean};
function Photograph({photo,width,onOpen}:{photo:GalleryPhoto;width:number;onOpen:()=>void}){
 const [failed,setFailed]=useState(false);const [attempt,setAttempt]=useState(0);
 const ratio=Number.isFinite(photo.ratio)&&photo.ratio>0?Math.max(.5,Math.min(2.4,photo.ratio)):1;
 return <Pressable accessibilityRole="imagebutton" accessibilityLabel={photo.title||'Open photograph'} onPress={onOpen} style={[s.tile,{width,height:width/ratio}]}><Image key={photo.uri+attempt} source={{uri:photo.uri}} resizeMode="cover" style={StyleSheet.absoluteFillObject} onLoad={()=>setFailed(false)} onError={()=>setFailed(true)}/>{failed&&<Pressable accessibilityLabel="Retry loading photograph" onPress={e=>{e.stopPropagation();setFailed(false);setAttempt(n=>n+1);}} style={s.retry}><RefreshCw size={22} color="#AFA6C7"/></Pressable>}</Pressable>;
}
export default function HomeGallery<T extends GalleryPhoto>({photos,bottomPadding,onOpen,onCreate,refreshing=false,onRefresh,loading=false}:Props<T>){
 const {width}=useWindowDimensions();const colWidth=Math.max(1,(Math.min(width,700)-22)/2);
 const columns=useMemo(()=>{const cols:T[][]=[[],[]];const heights=[0,0];for(const p of photos){const i=heights[0]<=heights[1]?0:1;cols[i].push(p);const ratio=Number.isFinite(p.ratio)&&p.ratio>0?Math.max(.5,Math.min(2.4,p.ratio)):1;heights[i]+=colWidth/ratio+6;}return cols;},[photos,colWidth]);
 return <ScrollView style={s.root} contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} showsVerticalScrollIndicator={false} refreshControl={onRefresh?<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#A77BFF" colors={['#8C58FA']}/>:undefined} contentContainerStyle={[s.content,{paddingBottom:bottomPadding},!photos.length&&{flexGrow:1}]}>
 {photos.length?<View style={s.grid}>{columns.map((col,i)=><View key={i} style={s.column}>{col.map(photo=><Photograph key={photo.id} photo={photo} width={colWidth} onOpen={()=>onOpen(photo)}/>)}</View>)}</View>:!loading?<View style={s.empty}><Camera size={35} color="#9B78F1" strokeWidth={1.5}/><Text style={s.heading}>Your next great photograph</Text><Text style={s.muted}>Photographs from the community will appear here.</Text><Pressable onPress={onCreate} style={s.action}><Text style={s.actionText}>Publish a photograph</Text></Pressable></View>:null}
 </ScrollView>;
}
const s=StyleSheet.create({root:{flex:1,minHeight:0,backgroundColor:'#090B13'},content:{paddingHorizontal:8,paddingTop:2},grid:{flexDirection:'row',justifyContent:'center',gap:6},column:{gap:6},tile:{backgroundColor:'#191C28',borderRadius:13,overflow:'hidden'},retry:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',backgroundColor:'#191C28'},empty:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:28,gap:12},heading:{color:'#F4F2FC',fontSize:18,fontWeight:'600',textAlign:'center'},muted:{color:'#A9A7B8',fontSize:13,textAlign:'center'},action:{backgroundColor:'#7945E8',paddingHorizontal:18,paddingVertical:12,borderRadius:12},actionText:{color:'#fff',fontWeight:'600',fontSize:14}});
