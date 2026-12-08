import React, { useMemo, useState } from 'react';
import { Alert, Image, ImageBackground, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, Share, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { House, Compass, Plus, Trophy, UserRound, SlidersHorizontal, Search, Heart, Ellipsis, X, Mountain, PawPrint, Zap, Camera, Check, Bookmark, ImagePlus, Bell, Info, MessageCircle, Share2, ChevronDown, Pencil, Award } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Path } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';

const C = { bg:'#F7F7FC', panel:'#FFFFFF', line:'#E1E0ED', text:'#15172B', muted:'#63667C', purple:'#7135DB', accent:'#7828D9' };

function Gradient({kind='accent'}:{kind?:'accent'|'photo'|'background'}) {
 const colors=kind==='accent'?['#A72DF2','#7523DB','#5146E8']:kind==='photo'?['#000000','#000000','#000000']:['#F8F9FF','#FBFAFE','#EAE2FC'];
 const opacities=kind==='photo'?[0,0.12,0.68]:[1,1,1];
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%"><Defs><LinearGradient id="fill" x1="0%" y1="0%" x2={kind==='photo'?'0%':'100%'} y2="100%"><Stop offset="0%" stopColor={colors[0]} stopOpacity={opacities[0]}/><Stop offset="55%" stopColor={colors[1]} stopOpacity={opacities[1]}/><Stop offset="100%" stopColor={colors[2]} stopOpacity={opacities[2]}/></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#fill)"/></Svg></View>;
}
function BrandMark(){return <Svg width={36} height={36} viewBox="0 0 40 40"><Defs><LinearGradient id="brand" x1="0%" y1="100%" x2="100%" y2="0%"><Stop offset="0%" stopColor="#A726F0"/><Stop offset="55%" stopColor="#7544F3"/><Stop offset="100%" stopColor="#367DF5"/></LinearGradient></Defs><Path d="M2 35 L18 3 L24 14 L12 35 Z M23 9 L39 35 L29 35 L20 19 Z" fill="url(#brand)"/></Svg>;}
function FeedImage({uri}:{uri:string}){const [state,setState]=useState<'loading'|'ready'|'error'>('loading');const [attempt,setAttempt]=useState(0);return <View style={StyleSheet.absoluteFill}><Image key={attempt} source={{uri}} style={StyleSheet.absoluteFill} resizeMode="cover" onLoadStart={()=>setState('loading')} onLoad={()=>setState('ready')} onError={()=>setState('error')}/>{state!=='ready'&&<View style={s.imagePlaceholder}><Camera size={24} color={C.muted}/>{state==='error'?<Pressable onPress={e=>{e.stopPropagation();setState('loading');setAttempt(v=>v+1);}} style={s.retry}><Text style={s.muted}>Tap to retry</Text></Pressable>:<Text style={s.muted}>Loading photo</Text>}</View>}</View>;}
const levels = ['Beginner','Hobbyist','Intermediate','Advanced','Professional'] as const;
const rankThresholds=[0,200,800,2000,5000] as const;
const PHOTO_XP=20;
const WIN_XP=300;
// Demo challenges do not have verified winners. Replace this source with server-validated results.
const verifiedCompetitionWinIds:readonly string[]=[];
function getProgression(photoCount:number,winCount:number){
 const xp=Math.max(0,photoCount)*PHOTO_XP+Math.max(0,winCount)*WIN_XP;
 let index=0;
 for(let i=1;i<rankThresholds.length;i++){if(xp>=rankThresholds[i])index=i;}
 const next=rankThresholds[index+1]??null;
 const floor=rankThresholds[index];
 return {xp,rank:levels[index],index,nextRank:levels[index+1]??null,next,remaining:next===null?0:next-xp,percent:next===null?100:Math.max(0,Math.min(100,(xp-floor)/(next-floor)*100))};
}
type Progression=ReturnType<typeof getProgression>;
function RankCard({progress,photoCount,wins,onPress}:{progress:Progression;photoCount:number;wins:number;onPress?:()=>void}){
 return <View style={s.rankCard}><View style={s.rankHeader}><View style={s.rankEmblem}><Award size={28} color={C.purple}/></View><View style={{flex:1,gap:3}}><Text style={s.rankCaption}>PHOTOGRAPHER EXPERIENCE</Text><Text style={s.rankTitle}>{progress.rank}</Text></View><Text style={s.rankXP}>{progress.xp.toLocaleString()} XP</Text></View><View style={s.rankTrack}><View style={[s.rankFill,{width:`${progress.percent}%`}]}><Gradient/></View></View><Text style={s.muted}>{progress.nextRank?progress.remaining.toLocaleString()+' XP to '+progress.nextRank:'Highest experience tier reached'}</Text><View style={s.rankSources}><Text style={s.muted}>{photoCount} photos · {photoCount*PHOTO_XP} XP</Text><Text style={s.muted}>{wins} wins · {wins*WIN_XP} XP</Text></View>{onPress&&<Pressable onPress={onPress} style={s.rankLink}><Text style={s.rankLinkText}>Explore my experience level</Text><Text style={s.skillArrow}>›</Text></Pressable>}</View>;
}
const genres = ['Animals','Nature','Portraits','Action','Street','Architecture','Macro','Travel','Other'];
const devices = ['Phone','DSLR','Mirrorless','Other'];
const edits = ['Unedited','Light editing','Creative editing'];
type Photo = {id:string; uri:string; title:string; author:string; genre:string; level:string; device:string; edit:string; likes:number; ratio:number; own?:boolean; description?:string};
const image = (id:string) => 'https://images.unsplash.com/'+id+'?auto=format&fit=crop&w=800&q=85';
const initial:Photo[] = [
{id:'1',uri:image('photo-1558788353-f76d92427f16'),title:'A loyal companion',author:'Demo photographer',genre:'Animals',level:'Intermediate',device:'DSLR',edit:'Light editing',likes:2800,ratio:.70},
{id:'2',uri:image('photo-1470770841072-f978cf4d019e'),title:'Quiet waters',author:'Demo photographer',genre:'Nature',level:'Professional',device:'Mirrorless',edit:'Creative editing',likes:1900,ratio:1.45},
{id:'3',uri:image('photo-1552053831-71594a27632d'),title:'Best friend',author:'Demo photographer',genre:'Animals',level:'Beginner',device:'Phone',edit:'Unedited',likes:340,ratio:1.03},
{id:'4',uri:image('photo-1441974231531-c6227db76b6e'),title:'Into the woods',author:'Demo photographer',genre:'Nature',level:'Hobbyist',device:'Phone',edit:'Light editing',likes:1200,ratio:1.55},
{id:'5',uri:image('photo-1464822759023-fed622ff2c3b'),title:'Above the clouds',author:'Demo photographer',genre:'Nature',level:'Advanced',device:'DSLR',edit:'Light editing',likes:987,ratio:1.36},
{id:'6',uri:image('photo-1517849845537-4d257902454a'),title:'Curious eyes',author:'Demo photographer',genre:'Animals',level:'Beginner',device:'Phone',edit:'Unedited',likes:160,ratio:.88},
{id:'7',uri:image('photo-1534528741775-53994a69da69'),title:'A quiet moment',author:'Demo photographer',genre:'Portraits',level:'Advanced',device:'Mirrorless',edit:'Creative editing',likes:612,ratio:.76},
{id:'8',uri:image('photo-1500530855697-b586d89ba3ee'),title:'On the road',author:'Demo photographer',genre:'Travel',level:'Hobbyist',device:'Phone',edit:'Unedited',likes:240,ratio:1.2}
];
const tabs = [{label:'Home',Icon:House},{label:'Discover',Icon:Compass},{label:'Create',Icon:Plus},{label:'Competition',Icon:Trophy},{label:'Profile',Icon:UserRound}] as const;
type Tab = typeof tabs[number]['label'];
type Filters = {level:string[];device:string[];edit:string[];genre:string[]};
const empty = ():Filters => ({level:[],device:[],edit:[],genre:[]});
const count = (n:number) => n>=1000?(n/1000).toFixed(1)+'K':String(n);
function Chip({label,active,onPress,Icon}:{label:string;active:boolean;onPress:()=>void;Icon?:React.ComponentType<any>}) {
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={[s.chip,active&&s.chipActive]}>{active&&<Gradient/>}{Icon&&<Icon size={16} color={active?'#FFFFFF':C.text}/>}<Text style={[s.chipText,active&&{color:'#FFFFFF'}]}>{label}</Text></Pressable>;
}
function AppScreen(){
 const {width}=useWindowDimensions();
 const insets=useSafeAreaInsets();
 const dockBottom=Math.max(insets.bottom,10)+5;
 const contentBottom=dockBottom+90;
 const [tab,setTab]=useState<Tab>('Home');
 const [rawPhotos,setPhotos]=useState(initial);
 const ownCount=rawPhotos.filter(p=>p.own).length;
 const winCount=new Set(verifiedCompetitionWinIds).size;
 const progression=getProgression(ownCount,winCount);
 const profileLevel=progression.rank;
 const photos=useMemo(()=>rawPhotos.map(p=>p.own?{...p,level:profileLevel}:p),[rawPhotos,profileLevel]);
 const [homeFilters,setHomeFilters]=useState<Filters>(empty);
 const [discoverFilters,setDiscoverFilters]=useState<Filters>(empty);
 const filters=tab==='Discover'?discoverFilters:homeFilters;
 const setFilters=tab==='Discover'?setDiscoverFilters:setHomeFilters;
 const [draft,setDraft]=useState<Filters>(empty);
 const [filterOpen,setFilterOpen]=useState(false);
 const [homeQuery,setHomeQuery]=useState('');
 const [discoverQuery,setDiscoverQuery]=useState('');
 const query=tab==='Discover'?discoverQuery:homeQuery;
 const setQuery=tab==='Discover'?setDiscoverQuery:setHomeQuery;
 const [searchOpen,setSearchOpen]=useState(false);
 const discoverSearchRef=React.useRef<TextInput>(null);
 const [liked,setLiked]=useState<string[]>([]);
 const [saved,setSaved]=useState<string[]>([]);
 const [preview,setPreview]=useState<Photo|null>(null);
 const [profileName,setProfileName]=useState('Your name');
 const [profileBio,setProfileBio]=useState('');
 const [profileEditing,setProfileEditing]=useState(false);
 const [draftName,setDraftName]=useState('');
 const [draftBio,setDraftBio]=useState('');
 const [newDescription,setNewDescription]=useState('');
 const [comments,setComments]=useState<Record<string,string[]>>({});
 const [compFilter,setCompFilter]=useState('Explore');
 const [entryComp,setEntryComp]=useState<string|null>(null);
 const [entries,setEntries]=useState<Record<string,string>>({});
 const [homeSort,setHomeSort]=useState('Recommended');
 const [discoverSort,setDiscoverSort]=useState('Recommended');
 const sort=tab==='Discover'?discoverSort:homeSort;
 const setSort=tab==='Discover'?setDiscoverSort:setHomeSort;
 const [draftSort,setDraftSort]=useState('Recommended');
 const [newRatio,setNewRatio]=useState(.82);
 const [newUri,setNewUri]=useState('');
 const [newTitle,setNewTitle]=useState('');
 const [newGenre,setNewGenre]=useState('Animals');
 const [newDevice,setNewDevice]=useState('Phone');
 const [newEdit,setNewEdit]=useState('Unedited');
 const [profileMode,setProfileMode]=useState('Portfolio');
 const [joined,setJoined]=useState<string[]>([]);
 const activeCount=Object.values(filters).reduce((a,b)=>a+b.length,0);
 const toggle=(list:string[],v:string)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];
 const like=(id:string)=>setLiked(old=>toggle(old,id));
 const save=(id:string)=>setSaved(old=>toggle(old,id));
 const visible=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const result=photos.filter(p=>(!q||[p.title,p.author,p.genre,p.level,p.device].join(' ').toLowerCase().includes(q))&&(!filters.genre.length||filters.genre.includes(p.genre))&&(!filters.level.length||filters.level.includes(p.level))&&(!filters.device.length||filters.device.includes(p.device))&&(!filters.edit.length||filters.edit.includes(p.edit)));
  return sort==='Most liked'?[...result].sort((a,b)=>b.likes-a.likes):result;
 },[photos,filters,query,sort]);
 const colWidth=(Math.min(width,700)-30)/2;
 function openFilters(){setDraft({...filters});setDraftSort(sort);setFilterOpen(true);}
 async function pick(){
  try{
   const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.85});
   if(!r.canceled){const asset=r.assets[0];setNewUri(asset.uri);setNewRatio(asset.width>0&&asset.height>0?asset.width/asset.height:.82);}
  }catch{Alert.alert('Photo selection failed','Please try selecting a photo again.');}
 }
 function publish(){
  if(!newUri||!newTitle.trim()){Alert.alert('Add a photo and title');return;}
  setPhotos(old=>[{id:'local-'+Date.now(),uri:newUri,title:newTitle.trim(),author:profileName,description:newDescription.trim(),genre:newGenre,level:getProgression(old.filter(p=>p.own).length+1,winCount).rank,device:newDevice,edit:newEdit,likes:0,ratio:newRatio,own:true},...old]);
  setNewUri('');setNewTitle('');setNewDescription('');setFilters(empty());setQuery('');setSort('Recommended');setTab('Home');
 }
 function tile(p:Photo){
  return <Pressable key={p.id} accessibilityLabel={'Open '+p.title} onPress={()=>setPreview(p)} style={[s.tile,{width:colWidth,height:colWidth/Math.max(.5,Math.min(2,p.ratio))}]}>
   <FeedImage key={p.uri} uri={p.uri}/>
   <View pointerEvents="none" style={s.photoGradient}><Gradient kind="photo"/></View>
   <View style={s.tileBottom}>
    <Pressable accessibilityLabel={liked.includes(p.id)?'Unlike photo':'Like photo'} hitSlop={8} onPress={e=>{e.stopPropagation();like(p.id);}} style={s.inline}><Heart size={19} color={liked.includes(p.id)?C.purple:'#fff'} fill={liked.includes(p.id)?C.purple:'transparent'}/><Text style={s.tileText}>{count(p.likes+(liked.includes(p.id)?1:0))}</Text></Pressable>
    <Pressable accessibilityLabel="Photo details" hitSlop={8} onPress={e=>{e.stopPropagation();setPreview(p);}}><Ellipsis size={22} color="#fff"/></Pressable>
   </View>
  </Pressable>;
 }
 function masonry(items:Photo[]){
  const cols:Photo[][]=[[],[]]; const h=[0,0];
  items.forEach(p=>{const i=h[0]<=h[1]?0:1;cols[i].push(p);h[i]+=1/Math.max(.5,Math.min(2,p.ratio))+.05;});
  return items.length?<View style={s.masonry}>{cols.map((col,i)=><View key={i} style={{gap:8}}>{col.map(tile)}</View>)}</View>:<View style={s.empty}><Camera size={36} color={C.muted}/><Text style={s.heading}>No photographs found</Text><Text style={s.muted}>Try another filter or search.</Text><Chip label="Reset filters" active onPress={()=>{setFilters(empty());setQuery('');setSort('Recommended');}}/></View>;
 }
 function field(title:string,values:readonly string[],key:keyof Filters){
  return <View style={s.section}><Text style={s.heading}>{title}</Text><View style={s.wrap}>{values.map(v=><Chip key={v} label={v} active={draft[key].includes(v)} onPress={()=>setDraft(old=>({...old,[key]:toggle(old[key],v)}))}/>)}</View></View>;
 }
 const competitions=[{title:'Animal Expressions',description:'Capture personality through animal photography.',genre:'Animals',level:'All skill levels'},{title:'The Art of Light',description:'Explore creative use of natural light.',genre:'Nature',level:'Beginner to advanced'},{title:'One Extraordinary Frame',description:'Tell a story through one photograph.',genre:'Open',level:'All skill levels'}];
 return <SafeAreaView edges={['top','left','right']} style={s.safe}>
  <StatusBar barStyle="dark-content"/>
  <Gradient kind="background"/>
  <View style={s.shell}>
   <View style={s.header}><Pressable onPress={()=>setTab('Home')} style={s.inline}><BrandMark/><View><Text style={s.brand}>AtlasLens</Text><Text style={s.brandSub}>P H O T O G R A P H Y</Text></View></Pressable><View style={s.inline}><Pressable accessibilityLabel="Search photographs" style={s.iconButton} onPress={()=>{if(tab==='Discover'){discoverSearchRef.current?.focus();return;}setTab('Home');setSearchOpen(v=>!v);}}><Search size={22} color={C.text}/></Pressable><Pressable accessibilityLabel="Notifications" style={s.iconButton} onPress={()=>Alert.alert('Notifications','No notifications yet. Live notifications will be available when accounts are connected.')}><Bell size={22} color={C.text}/></Pressable><Pressable accessibilityLabel="Your profile" style={s.avatar} onPress={()=>setTab('Profile')}><UserRound size={20} color={C.purple}/></Pressable></View></View>
   {tab==='Home'&&<>
    {searchOpen&&<TextInput autoFocus placeholder="Search photographs, genres, equipment…" placeholderTextColor={C.muted} value={query} onChangeText={setQuery} style={s.input}/>}
    <View style={s.filterRow}><Pressable accessibilityLabel="Advanced photography filters" onPress={openFilters} style={s.filterButton}><Gradient/><SlidersHorizontal size={21} color="#fff"/>{activeCount>0&&<View style={s.dot}/>}</Pressable><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7,alignItems:'center',paddingRight:12}}>
     <Chip label="All" active={!filters.genre.length} onPress={()=>setFilters(old=>({...old,genre:[]}))}/>
     {genres.map((g,i)=><Chip key={g} label={g} Icon={[PawPrint,Mountain,UserRound,Zap][i]} active={filters.genre.includes(g)} onPress={()=>setFilters(old=>({...old,genre:toggle(old.genre,g)}))}/>)}
    </ScrollView></View>
    {activeCount>0&&<Text style={s.filterInfo}>{visible.length} photographs · {activeCount} active filters</Text>}
    <ScrollView style={s.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={[s.feed,{paddingBottom:contentBottom}]}>{masonry(visible)}</ScrollView>
   </>}
   {tab==='Discover'&&<ScrollView style={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[s.discoverPage,{paddingBottom:contentBottom}]}>
    <View style={s.discoverIntro}><Text style={s.pageTitle}>Discover</Text><Text style={s.muted}>Find photographs by genre, equipment and earned experience level.</Text></View>
    <View style={s.discoverSearchRow}><View style={s.discoverSearch}><Search size={20} color={C.muted}/><TextInput ref={discoverSearchRef} accessibilityLabel="Search Discover" value={query} onChangeText={setQuery} placeholder="Search photos, genres, equipment…" placeholderTextColor={C.muted} style={s.discoverInput} returnKeyType="search"/>{query.length>0&&<Pressable accessibilityLabel="Clear search" onPress={()=>setQuery('')}><X size={19} color={C.muted}/></Pressable>}</View><Pressable accessibilityLabel="Advanced Discover filters" onPress={openFilters} style={s.filterButton}><Gradient/><SlidersHorizontal size={21} color="#fff"/>{activeCount>0&&<View style={s.dot}/>}</Pressable></View>
    {!query.trim()&&!activeCount&&sort==='Recommended'?<>
     <RankCard progress={progression} photoCount={ownCount} wins={winCount} onPress={()=>setFilters(old=>({...old,level:[profileLevel]}))}/>
     <View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>Explore by genre</Text><Text style={s.muted}>Find your inspiration</Text></View><View style={s.genreGrid}>
      {genres.map((genre,i)=>{const cover=photos.find(p=>p.genre===genre);const Icon=[PawPrint,Mountain,UserRound,Zap,Camera][i%5];return <Pressable key={genre} accessibilityRole="button" onPress={()=>setFilters(old=>({...old,genre:[genre]}))} style={s.genreCard}>{cover?<><FeedImage uri={cover.uri}/><View pointerEvents="none" style={s.photoGradient}><Gradient kind="photo"/></View></>:<View pointerEvents="none" style={StyleSheet.absoluteFill}><Gradient/></View>}<View style={s.genreLabel}><Icon size={18} color="#fff"/><Text style={s.genreText}>{genre}</Text></View></Pressable>;})}
     </View></View>
     <View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>Explore by experience level</Text><Text style={s.muted}>Browse earned community ranks, from first uploads to major milestones.</Text></View><View style={s.skillCard}>{levels.map((level,i)=><Pressable key={level} accessibilityRole="button" onPress={()=>setFilters(old=>({...old,level:[level]}))} style={[s.skillRow,i<levels.length-1&&s.skillDivider]}><View style={s.skillNumber}><Text style={s.skillNumberText}>{i+1}</Text></View><View style={{flex:1}}><Text style={s.body}>{level}</Text><Text style={s.muted}>{rankThresholds[i].toLocaleString()} XP · {photos.filter(p=>p.level===level).length} photographs</Text></View><Text style={s.skillArrow}>›</Text></Pressable>)}</View></View>
     <View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>Community highlights</Text><Text style={s.muted}>Popular photographs from the demo collection.</Text></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>{[...photos].sort((a,b)=>b.likes-a.likes).slice(0,5).map(p=><Pressable key={p.id} onPress={()=>setPreview(p)} style={s.highlightCard}><View style={s.highlightPhoto}><FeedImage uri={p.uri}/></View><Text numberOfLines={1} style={s.body}>{p.title}</Text><Text style={s.muted}>{p.level} · {count(p.likes)} likes</Text></Pressable>)}</ScrollView></View>
    </>:<View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>{visible.length} {visible.length===1?'photograph':'photographs'} found</Text><View style={s.wrap}>{Object.entries(filters).flatMap(([key,values])=>values.map(v=><Chip key={key+v} label={v+' ×'} active onPress={()=>setFilters(old=>({...old,[key]:old[key as keyof Filters].filter(x=>x!==v)}))}/>))}<Chip label="Clear all" active={false} onPress={()=>{setFilters(empty());setQuery('');setSort('Recommended');}}/></View></View>{visible.length?visible.map(p=><Pressable key={p.id} onPress={()=>setPreview(p)} style={s.resultRow}><View style={s.resultPhoto}><FeedImage uri={p.uri}/></View><View style={{flex:1,gap:4}}><Text numberOfLines={1} style={s.heading}>{p.title}</Text><Text style={s.muted}>{p.genre} · {p.level}</Text><Text style={s.muted}>{p.device} · {count(p.likes)} likes</Text></View><Text style={s.skillArrow}>›</Text></Pressable>):<View style={s.empty}><Camera size={30} color={C.muted}/><Text style={s.heading}>No matching photographs</Text><Text style={s.muted}>Try a different search or skill level.</Text></View>}</View>}
   </ScrollView>}
   {tab==='Create'&&<ScrollView style={s.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.page,{paddingBottom:contentBottom}]}>
    <Text style={s.pageTitle}>Create</Text><Text style={s.muted}>Share your perspective with a new photograph.</Text><View style={s.stepRow}><Text style={s.stepBadge}>1</Text><Text style={s.heading}>Choose your photograph</Text></View>
    <Pressable onPress={pick} style={s.upload}>{newUri?<Image source={{uri:newUri}} style={StyleSheet.absoluteFill} resizeMode="cover"/>:<><ImagePlus size={38} color={C.purple}/><Text style={s.heading}>Choose photograph</Text><Text style={s.muted}>From your photo library</Text></>}</Pressable>
    <View style={s.stepRow}><Text style={s.stepBadge}>2</Text><Text style={s.heading}>Tell its story</Text></View><TextInput value={newTitle} onChangeText={setNewTitle} placeholder="Give your photo a title" placeholderTextColor={C.muted} style={s.formInput} maxLength={100}/><TextInput multiline value={newDescription} onChangeText={setNewDescription} placeholder="The story behind this photograph (optional)" placeholderTextColor={C.muted} style={[s.formInput,{minHeight:88,textAlignVertical:'top'}]} maxLength={1500}/><View style={s.stepRow}><Text style={s.stepBadge}>3</Text><Text style={s.heading}>Photography details</Text></View>
    {([{title:'Genre',items:genres,value:newGenre,set:setNewGenre},{title:'Equipment',items:devices,value:newDevice,set:setNewDevice},{title:'Editing',items:edits,value:newEdit,set:setNewEdit}]).map(f=><View key={f.title} style={s.section}><Text style={s.heading}>{f.title}</Text><View style={s.wrap}>{f.items.map(v=><Chip key={v} label={v} active={v===f.value} onPress={()=>f.set(v)}/>)}</View></View>)}
    <View style={s.publishReward}><Award size={24} color={C.purple}/><View style={{flex:1,gap:4}}><Text style={s.heading}>+{PHOTO_XP} XP for publishing</Text><Text style={s.muted}>Your experience level is earned automatically. This upload will bring you to {getProgression(ownCount+1,winCount).rank}.</Text></View></View>
    <Pressable style={s.primary} onPress={publish}><Text style={s.primaryText}>Publish to local portfolio</Text></Pressable>
   </ScrollView>}
   {tab==='Competition'&&<ScrollView style={s.scroll} contentContainerStyle={[s.page,{paddingBottom:contentBottom}]}>
    <Text style={s.pageTitle}>Competitions</Text><Text style={s.muted}>Find your next creative challenge. Demo challenges do not award wins or XP yet.</Text><View style={s.compBanner}><Gradient/><Award size={28} color="#fff"/><View style={{flex:1,gap:4}}><Text style={s.compTitle}>Your next great shot</Text><Text style={{color:'#F4E9FF',fontSize:13}}>Earn +300 XP per verified competition win.</Text></View></View><View style={s.wrap}>{['Explore','My challenges'].map(v=><Chip key={v} label={v} active={compFilter===v} onPress={()=>setCompFilter(v)}/>)}</View>{compFilter==='My challenges'&&!joined.length&&<Text style={s.muted}>Join a challenge to see it here.</Text>}
    {competitions.filter(c=>compFilter==='Explore'||joined.includes(c.title)).map(c=><View style={s.compCard} key={c.title}><ImageBackground source={{uri:initial[competitions.findIndex(item=>item.title===c.title)].uri}} style={s.compImage} imageStyle={{borderRadius:15}}><View style={s.compShade}><Text style={s.compTitle}>{c.title}</Text></View></ImageBackground><Text style={s.muted}>{c.genre} · {c.level}</Text><Text style={s.body}>{c.description}</Text><Pressable style={s.primary} onPress={()=>setJoined(old=>toggle(old,c.title))}><Text style={s.primaryText}>{joined.includes(c.title)?'Leave demo challenge':'Join demo challenge'}</Text></Pressable>{joined.includes(c.title)&&<Pressable style={s.secondary} onPress={()=>setEntryComp(c.title)}><ImagePlus size={19} color={C.purple}/><Text style={s.body}>{entries[c.title]?'Change local entry':'Choose a portfolio entry'}</Text></Pressable>}{joined.includes(c.title)&&entries[c.title]&&<Text style={s.muted}>Local entry: {photos.find(p=>p.id===entries[c.title])?.title}</Text>}</View>)}
   </ScrollView>}
   {tab==='Profile'&&<ScrollView style={s.scroll} contentContainerStyle={[s.feed,{paddingBottom:contentBottom}]}>
    <View style={s.profileHero}><View style={s.profileCover}><Gradient/><Text style={s.profileCoverText}>YOUR PHOTOGRAPHY SPACE</Text></View><View style={s.profileIdentity}><View style={[s.avatar,{width:72,height:72,borderWidth:3,borderColor:'#fff',marginTop:-38}]}><UserRound color={C.purple} size={33}/></View><Pressable style={s.secondary} onPress={()=>{setDraftName(profileName);setDraftBio(profileBio);setProfileEditing(true);}}><Pencil size={15} color={C.purple}/><Text style={s.body}>Edit profile</Text></Pressable></View><Text style={s.pageTitle}>{profileName}</Text><Text style={s.muted}>{profileLevel} experience · Local profile</Text>{!!profileBio&&<Text style={s.body}>{profileBio}</Text>}<View style={s.profileStats}>{[{label:'Photos',value:photos.filter(p=>p.own).length},{label:'Saved',value:saved.length},{label:'Wins',value:winCount}].map(t=><View key={t.label} style={s.profileStat}><Text style={s.statValue}>{t.value}</Text><Text style={s.muted}>{t.label}</Text></View>)}</View><View style={s.wrap}><Chip label={'Portfolio · '+photos.filter(p=>p.own).length} active={profileMode==='Portfolio'} onPress={()=>setProfileMode('Portfolio')}/><Chip label={'Saved · '+saved.length} active={profileMode==='Saved'} onPress={()=>setProfileMode('Saved')}/></View></View>
    <View style={{marginBottom:14}}><RankCard progress={progression} photoCount={ownCount} wins={winCount}/></View>
    {masonry(photos.filter(p=>profileMode==='Saved'?saved.includes(p.id):p.own))}
   </ScrollView>}
   <View style={[s.nav,{bottom:dockBottom}]}>{tabs.map(({label,Icon})=><Pressable key={label} accessibilityRole="tab" accessibilityState={{selected:tab===label}} accessibilityLabel={label} onPress={()=>setTab(label)} style={s.navItem}>{label==='Create'?<View style={s.create}><Gradient/><Icon size={29} color="#fff"/></View>:<Icon size={25} color={tab===label?C.purple:C.text} strokeWidth={1.8}/>}<Text numberOfLines={1} style={[s.navLabel,tab===label&&{color:C.purple}]}>{label==='Competition'?'Competitions':label}</Text>{tab===label&&label!=='Create'&&<View style={s.navIndicator}/>}</Pressable>)}</View>
  </View>
  <Modal visible={filterOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setFilterOpen(false)}><SafeAreaView style={s.modal}>
   <View style={s.modalHead}><View><Text style={s.pageTitle}>Refine your feed</Text><Text style={s.muted}>Find photography at every skill level.</Text></View><Pressable accessibilityLabel="Close filters" onPress={()=>setFilterOpen(false)}><X size={25} color={C.text}/></Pressable></View>
   <ScrollView contentContainerStyle={{padding:20,gap:20}}>{field('Photographer experience level',levels,'level')}{field('Photography genre',genres,'genre')}{field('Equipment',devices,'device')}{field('Editing style',edits,'edit')}<View style={s.section}><Text style={s.heading}>Sort by</Text><View style={s.wrap}>{['Recommended','Most liked'].map(v=><Chip key={v} label={v} active={draftSort===v} onPress={()=>setDraftSort(v)}/>)}</View></View></ScrollView>
   <View style={s.modalFooter}><Pressable onPress={()=>{setDraft(empty());setDraftSort('Recommended');}} style={s.secondary}><Text style={s.body}>Clear all</Text></Pressable><Pressable onPress={()=>{setFilters(draft);setSort(draftSort);setFilterOpen(false);}} style={[s.primary,{flex:1}]}><Text style={s.primaryText}>Apply filters</Text></Pressable></View>
  </SafeAreaView></Modal>
  <Modal visible={!!preview} animationType="fade" presentationStyle="fullScreen" onRequestClose={()=>setPreview(null)}>
   {preview&&<PhotoViewer key={preview.id} photo={preview} liked={liked.includes(preview.id)} saved={saved.includes(preview.id)} onLike={()=>like(preview.id)} onSave={()=>save(preview.id)} onClose={()=>setPreview(null)} comments={comments[preview.id]??[]} onComment={value=>setComments(old=>({...old,[preview.id]:[...(old[preview.id]??[]),value]}))}/>}
  </Modal>
  <Modal visible={profileEditing} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setProfileEditing(false)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={s.pageTitle}>Edit profile</Text><Pressable onPress={()=>setProfileEditing(false)} accessibilityLabel="Close profile editor"><X color={C.text} size={25}/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}><Text style={s.heading}>Display name</Text><TextInput style={s.formInput} value={draftName} onChangeText={setDraftName} maxLength={60}/><Text style={s.heading}>About you</Text><TextInput multiline style={[s.formInput,{minHeight:100}]} value={draftBio} onChangeText={setDraftBio} placeholder="Your photography journey" placeholderTextColor={C.muted} maxLength={500}/><Text style={s.heading}>Experience level</Text><RankCard progress={progression} photoCount={ownCount} wins={winCount}/><Text style={s.muted}>Experience is calculated from published photos and verified competition wins, not self-selected.</Text><Text style={s.muted}>Changes are local to this session until accounts are connected.</Text><Pressable style={s.primary} onPress={()=>{if(!draftName.trim()){Alert.alert('Enter your display name');return;}setProfileName(draftName.trim());setProfileBio(draftBio.trim());setPhotos(old=>old.map(p=>p.own?{...p,author:draftName.trim()}:p));setProfileEditing(false);}}><Text style={s.primaryText}>Save profile</Text></Pressable></ScrollView></SafeAreaView></Modal>
  <Modal visible={!!entryComp} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setEntryComp(null)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={[s.heading,{flex:1}]}>Choose an entry</Text><Pressable onPress={()=>setEntryComp(null)} accessibilityLabel="Close entries"><X color={C.text} size={24}/></Pressable></View><ScrollView contentContainerStyle={s.page}><Text style={s.muted}>{entryComp} · Local demo submission</Text>{photos.filter(p=>p.own).map(p=><Pressable key={p.id} style={s.resultRow} onPress={()=>{if(entryComp)setEntries(old=>({...old,[entryComp]:p.id}));setEntryComp(null);}}><View style={s.resultPhoto}><FeedImage uri={p.uri}/></View><Text style={[s.heading,{flex:1}]}>{p.title}</Text><Check color={C.purple} size={22}/></Pressable>)}{!photos.some(p=>p.own)&&<><Text style={s.heading}>No portfolio photographs yet</Text><Text style={s.muted}>Publish your own photograph before entering a competition.</Text><Pressable style={s.primary} onPress={()=>{setEntryComp(null);setTab('Create');}}><Text style={s.primaryText}>Create a post</Text></Pressable></>}</ScrollView></SafeAreaView></Modal>
 </SafeAreaView>;
}
function PhotoViewer({photo,liked,saved,onLike,onSave,onClose,comments,onComment}:{photo:Photo;liked:boolean;saved:boolean;onLike:()=>void;onSave:()=>void;onClose:()=>void;comments:string[];onComment:(value:string)=>void}){
 const {width}=useWindowDimensions();
 const [details,setDetails]=useState(false);
 const [comment,setComment]=useState('');
 const [failed,setFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [ratio,setRatio]=useState(photo.ratio||1);
 const [stage,setStage]=useState({width,height:0});
 const [showControls,setShowControls]=useState(true);
 const fitWidth=Math.min(stage.width,stage.height>0?stage.height*ratio:stage.width);
 const fitHeight=fitWidth/ratio;
 const share=async()=>{try{await Share.share({message:photo.title+' — AtlasLens'+(photo.own?'':'\n'+photo.uri),...(photo.own?{url:photo.uri}:{})});}catch{Alert.alert('Unable to share this photograph');}};
 return <View style={v.root}><StatusBar barStyle="light-content"/><Image source={{uri:photo.uri}} blurRadius={40} resizeMode="cover" style={StyleSheet.absoluteFill}/><View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(12,10,26,0.64)'}]}/><SafeAreaView style={v.safe}>
  <View style={v.top}><Pressable onPress={onClose} accessibilityLabel="Close full-screen photograph" style={v.circle}><X color="#fff" size={25}/></Pressable><View style={v.topText}><Text numberOfLines={1} style={v.author}>{photo.author}</Text><Text style={v.small}>{photo.genre} · {photo.level}</Text></View><Pressable accessibilityLabel="Share photograph" onPress={share} style={v.circle}><Share2 size={21} color="#fff"/></Pressable></View>
  <View style={v.stage} onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;setStage(old=>old.width===w&&old.height===h?old:{width:w,height:h});}}>
   <ScrollView key={attempt} style={{flex:1}} contentContainerStyle={{flexGrow:1,alignItems:'center',justifyContent:'center'}} minimumZoomScale={1} maximumZoomScale={4} bouncesZoom centerContent showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
    {failed?<Pressable style={v.failed} onPress={()=>{setFailed(false);setAttempt(x=>x+1);}}><Camera size={30} color="#fff"/><Text style={v.author}>Image unavailable</Text><Text style={v.small}>Tap to retry</Text></Pressable>:<Pressable accessibilityLabel="Toggle photo information" onPress={()=>setShowControls(x=>!x)}><Image key={attempt} source={{uri:photo.uri}} resizeMode="contain" onLoad={e=>{const {width:w,height:h}=e.nativeEvent.source;if(w>0&&h>0)setRatio(w/h);}} onError={()=>setFailed(true)} style={{width:fitWidth,height:fitHeight}}/></Pressable>}
   </ScrollView>
  </View>
  {showControls&&<View style={v.bottom}><View style={v.titleRow}><View style={{flex:1,gap:4}}><Text numberOfLines={2} style={v.title}>{photo.title}</Text><Text style={v.small}>Pinch to zoom · Tap photo to hide details</Text></View><Pressable style={v.circle} onPress={()=>setDetails(x=>!x)} accessibilityLabel="Toggle photograph information">{details?<ChevronDown size={24} color="#fff"/>:<Info size={23} color="#fff"/>}</Pressable></View><View style={v.actions}><Pressable style={v.action} accessibilityLabel={liked?'Unlike':'Like'} onPress={onLike}><Heart size={23} color={liked?'#E4AEFF':'#fff'} fill={liked?'#E4AEFF':'transparent'}/><Text style={v.actionText}>{count(photo.likes+(liked?1:0))}</Text></Pressable><Pressable style={v.action} onPress={()=>setDetails(true)}><MessageCircle size={23} color="#fff"/><Text style={v.actionText}>{comments.length}</Text></Pressable><Pressable style={v.action} onPress={onSave}><Bookmark size={23} color="#fff" fill={saved?'#fff':'transparent'}/><Text style={v.actionText}>{saved?'Saved':'Save'}</Text></Pressable></View>{details&&<ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight:190}} contentContainerStyle={{gap:10,paddingBottom:6}}>{!!photo.description&&<Text style={v.author}>{photo.description}</Text>}<View style={v.tags}>{[photo.genre,photo.level,photo.device,photo.edit].map((t,i)=><View key={i} style={v.tag}><Text style={v.small}>{t}</Text></View>)}</View><Text style={v.author}>Comments · Local preview</Text>{comments.map((c,i)=><Text key={i} style={v.small}>You · {c}</Text>)}<View style={v.commentRow}><TextInput style={v.commentInput} value={comment} onChangeText={setComment} placeholder="Add constructive feedback…" placeholderTextColor="#C9C4D8" maxLength={500}/><Pressable accessibilityLabel="Post local comment" onPress={()=>{if(comment.trim()){onComment(comment.trim());setComment('');}}}><Text style={v.actionText}>Post</Text></Pressable></View></ScrollView>}</View>}
 </SafeAreaView></View>;
}
const v=StyleSheet.create({root:{flex:1,backgroundColor:'#100E1B'},safe:{flex:1},top:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:8,gap:12},topText:{flex:1,alignItems:'center',gap:3},circle:{width:44,height:44,borderRadius:22,backgroundColor:'rgba(255,255,255,0.14)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.24)'},author:{color:'#fff',fontSize:15,fontWeight:'600'},small:{color:'#E2DFEB',fontSize:12},stage:{flex:1,minHeight:0,justifyContent:'center'},failed:{minHeight:180,alignItems:'center',justifyContent:'center',gap:10},bottom:{marginHorizontal:12,marginBottom:8,padding:15,borderRadius:23,backgroundColor:'rgba(15,13,28,0.60)',borderColor:'rgba(255,255,255,0.18)',borderWidth:1,gap:12},titleRow:{flexDirection:'row',alignItems:'center',gap:12},title:{fontSize:24,fontWeight:'700',color:'#fff'},actions:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},action:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:7,paddingHorizontal:5},actionText:{color:'#fff',fontSize:14,fontWeight:'600'},tags:{flexDirection:'row',flexWrap:'wrap',gap:6},tag:{borderWidth:1,borderColor:'rgba(255,255,255,0.25)',borderRadius:18,paddingVertical:6,paddingHorizontal:10},commentRow:{flexDirection:'row',alignItems:'center',gap:10},commentInput:{flex:1,color:'#fff',padding:10,borderWidth:1,borderColor:'rgba(255,255,255,0.3)',borderRadius:13}});
export default function App(){return <SafeAreaProvider><AppScreen/></SafeAreaProvider>;}
const s=StyleSheet.create({
 rankCard:{backgroundColor:C.panel,borderWidth:1,borderColor:'#E5DDF9',borderRadius:20,padding:15,gap:10},rankHeader:{flexDirection:'row',alignItems:'center',gap:10},rankEmblem:{height:46,width:46,borderRadius:15,backgroundColor:'#F0E7FE',alignItems:'center',justifyContent:'center'},rankCaption:{fontSize:9,fontWeight:'700',letterSpacing:.7,color:C.muted},rankTitle:{fontSize:20,fontWeight:'800',color:C.text},rankXP:{fontSize:14,fontWeight:'700',color:C.purple},rankTrack:{height:8,borderRadius:5,backgroundColor:'#EEE9F8',overflow:'hidden'},rankFill:{height:'100%',borderRadius:5,overflow:'hidden',backgroundColor:C.accent},rankSources:{flexDirection:'row',justifyContent:'space-between',gap:8,flexWrap:'wrap'},rankLink:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,borderTopColor:C.line,paddingTop:6},rankLinkText:{fontSize:13,fontWeight:'600',color:C.purple},publishReward:{backgroundColor:'#F0E7FE',borderRadius:16,padding:14,flexDirection:'row',alignItems:'center',gap:10},
 stepRow:{flexDirection:'row',alignItems:'center',gap:9},stepBadge:{color:C.purple,fontSize:15,fontWeight:'700',backgroundColor:'#EFE7FE',paddingHorizontal:11,paddingVertical:6,borderRadius:10},formInput:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:15,color:C.text,padding:13,fontSize:15},compBanner:{position:'relative',overflow:'hidden',borderRadius:20,padding:18,flexDirection:'row',alignItems:'center',gap:12},profileHero:{marginTop:8,backgroundColor:C.panel,borderRadius:20,borderWidth:1,borderColor:C.line,padding:14,gap:10,marginBottom:14},profileCover:{height:86,borderRadius:15,overflow:'hidden',justifyContent:'center',alignItems:'center'},profileCoverText:{fontSize:11,fontWeight:'700',letterSpacing:2,color:'#fff'},profileIdentity:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},profileStats:{flexDirection:'row',borderTopWidth:1,borderBottomWidth:1,borderColor:C.line,paddingVertical:12},profileStat:{flex:1,alignItems:'center',gap:3},statValue:{fontSize:22,fontWeight:'700',color:C.text},
 scroll:{flex:1},discoverPage:{paddingHorizontal:14,paddingTop:12,gap:22},discoverIntro:{gap:6},discoverSearchRow:{flexDirection:'row',alignItems:'center',gap:9},discoverSearch:{flex:1,minHeight:46,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,borderRadius:17,backgroundColor:C.panel,borderWidth:1,borderColor:C.line},discoverInput:{flex:1,minWidth:0,color:C.text,fontSize:14,paddingVertical:10},discoverSection:{gap:12},discoverHeading:{gap:4},genreGrid:{flexDirection:'row',flexWrap:'wrap',gap:9},genreCard:{width:'31.5%',height:94,borderRadius:16,overflow:'hidden',backgroundColor:C.accent,justifyContent:'flex-end'},genreLabel:{padding:8,flexDirection:'row',alignItems:'center',gap:4},genreText:{color:'#fff',fontSize:12,fontWeight:'700',flexShrink:1},skillCard:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:20,paddingHorizontal:12},skillRow:{flexDirection:'row',alignItems:'center',gap:12,minHeight:65,paddingVertical:10},skillDivider:{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},skillNumber:{height:34,width:34,borderRadius:12,backgroundColor:'#F0E8FF',justifyContent:'center',alignItems:'center'},skillNumberText:{color:C.purple,fontSize:15,fontWeight:'700'},skillArrow:{fontSize:26,color:C.purple},highlightCard:{width:152,gap:5},highlightPhoto:{height:130,borderRadius:15,overflow:'hidden',backgroundColor:'#EAE8F1'},resultRow:{flexDirection:'row',alignItems:'center',gap:12,padding:10,borderRadius:17,backgroundColor:C.panel,borderColor:C.line,borderWidth:1},resultPhoto:{width:83,height:83,borderRadius:12,overflow:'hidden',backgroundColor:'#EAE8F1'},
 safe:{flex:1,backgroundColor:C.bg},shell:{flex:1,width:'100%',maxWidth:700,alignSelf:'center'},
 header:{height:60,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},inline:{flexDirection:'row',alignItems:'center',gap:5},brand:{color:C.text,fontSize:23,fontWeight:'800',letterSpacing:-.8},brandSub:{color:C.muted,fontSize:7,letterSpacing:1,marginTop:1},
 avatar:{height:38,width:38,borderRadius:40,borderColor:'#D8C6FB',borderWidth:1.5,backgroundColor:'#F0E9FE',alignItems:'center',justifyContent:'center'},iconButton:{width:40,height:44,alignItems:'center',justifyContent:'center'},
 filterRow:{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:11,paddingTop:4,paddingBottom:12},filterButton:{width:44,height:44,borderRadius:22,overflow:'hidden',backgroundColor:C.accent,justifyContent:'center',alignItems:'center'},dot:{position:'absolute',right:4,top:4,width:9,height:9,borderRadius:5,backgroundColor:'#fff'},
 chip:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,paddingHorizontal:13,minHeight:42,paddingVertical:9,borderRadius:24,borderColor:C.line,borderWidth:1,backgroundColor:'rgba(255,255,255,0.82)',overflow:'hidden'},chipActive:{borderColor:C.purple,backgroundColor:C.accent},chipText:{color:C.text,fontSize:13,fontWeight:'500'},filterInfo:{color:C.muted,fontSize:12,marginHorizontal:14,marginBottom:8},
 feed:{paddingHorizontal:11,paddingBottom:102},masonry:{flexDirection:'row',gap:8,justifyContent:'center'},tile:{backgroundColor:'#EAE8F1',borderRadius:18,overflow:'hidden'},photoGradient:{position:'absolute',bottom:0,left:0,right:0,height:72},tileBottom:{position:'absolute',bottom:0,left:0,right:0,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:11,paddingVertical:12},tileText:{color:'#fff',fontSize:13,fontWeight:'600'},imagePlaceholder:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',gap:8,backgroundColor:'#EAE8F1'},retry:{padding:8},
 nav:{position:'absolute',left:12,right:12,zIndex:50,flexDirection:'row',alignItems:'center',justifyContent:'space-around',backgroundColor:'rgba(250,248,255,0.74)',borderWidth:1,borderColor:'rgba(255,255,255,0.85)',borderRadius:30,paddingVertical:7,paddingHorizontal:4,shadowColor:'#4E387B',shadowOpacity:.16,shadowRadius:14,shadowOffset:{width:0,height:4},elevation:12},navItem:{flex:1,alignItems:'center',justifyContent:'center',gap:4,minHeight:58},navLabel:{color:C.text,fontSize:10,fontWeight:'500'},navIndicator:{position:'absolute',bottom:0,width:24,height:3,borderRadius:3,backgroundColor:C.purple},create:{width:47,height:47,backgroundColor:C.accent,borderRadius:25,overflow:'hidden',justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:'#AD79F8'},
 page:{padding:18,gap:16,paddingBottom:102},pageTitle:{fontSize:26,fontWeight:'700',color:C.text},heading:{fontSize:17,fontWeight:'600',color:C.text},body:{fontSize:15,color:C.text},muted:{fontSize:13,color:C.muted,lineHeight:19},section:{gap:10},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},input:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:13,color:C.text,fontSize:15,padding:13,marginHorizontal:14,marginBottom:10},
 upload:{height:230,backgroundColor:C.panel,borderRadius:18,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center',gap:10,overflow:'hidden'},
 primary:{backgroundColor:C.accent,borderRadius:14,minHeight:48,alignItems:'center',justifyContent:'center',padding:13},primaryText:{color:'#fff',fontWeight:'700',fontSize:15},secondary:{flexDirection:'row',gap:8,backgroundColor:C.panel,borderRadius:13,padding:13,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.line},
 modal:{flex:1,backgroundColor:C.bg},modalHead:{padding:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,borderBottomWidth:1,borderBottomColor:C.line},modalFooter:{flexDirection:'row',padding:18,gap:12,borderTopWidth:1,borderTopColor:C.line},
 empty:{paddingVertical:70,alignItems:'center',gap:12},profile:{alignItems:'center',padding:22,gap:12},compCard:{padding:12,borderRadius:19,backgroundColor:C.panel,gap:11,borderWidth:1,borderColor:C.line},compImage:{height:155,justifyContent:'flex-end'},compShade:{padding:12,backgroundColor:'rgba(0,0,0,.4)',borderBottomLeftRadius:15,borderBottomRightRadius:15},compTitle:{fontSize:21,color:'#fff',fontWeight:'700'}
});
