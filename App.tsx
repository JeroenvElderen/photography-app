import React, { useMemo, useState } from 'react';
import { Alert, Image, ImageBackground, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { House, Compass, Plus, Trophy, UserRound, SlidersHorizontal, Search, Heart, Ellipsis, X, Mountain, PawPrint, Zap, Camera, Check, Bookmark, ImagePlus, Bell } from 'lucide-react-native';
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
const levels = ['Beginner','Hobbyist','Intermediate','Advanced','Professional'];
const genres = ['Animals','Nature','Portraits','Action','Street','Architecture','Macro','Travel','Other'];
const devices = ['Phone','DSLR','Mirrorless','Other'];
const edits = ['Unedited','Light editing','Creative editing'];
type Photo = {id:string; uri:string; title:string; author:string; genre:string; level:string; device:string; edit:string; likes:number; ratio:number; own?:boolean};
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
 const [photos,setPhotos]=useState(initial);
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
 const [homeSort,setHomeSort]=useState('Recommended');
 const [discoverSort,setDiscoverSort]=useState('Recommended');
 const sort=tab==='Discover'?discoverSort:homeSort;
 const setSort=tab==='Discover'?setDiscoverSort:setHomeSort;
 const [draftSort,setDraftSort]=useState('Recommended');
 const [newRatio,setNewRatio]=useState(.82);
 const [newUri,setNewUri]=useState('');
 const [newTitle,setNewTitle]=useState('');
 const [newGenre,setNewGenre]=useState('Animals');
 const [newLevel,setNewLevel]=useState('Beginner');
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
  setPhotos(old=>[{id:'local-'+Date.now(),uri:newUri,title:newTitle.trim(),author:'You',genre:newGenre,level:newLevel,device:newDevice,edit:newEdit,likes:0,ratio:newRatio,own:true},...old]);
  setNewUri('');setNewTitle('');setFilters(empty());setQuery('');setSort('Recommended');setTab('Home');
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
 function field(title:string,values:string[],key:keyof Filters){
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
    <View style={s.discoverIntro}><Text style={s.pageTitle}>Discover</Text><Text style={s.muted}>Find inspiration, explore genres and discover photographers at your skill level.</Text></View>
    <View style={s.discoverSearchRow}><View style={s.discoverSearch}><Search size={20} color={C.muted}/><TextInput ref={discoverSearchRef} accessibilityLabel="Search Discover" value={query} onChangeText={setQuery} placeholder="Search photos, genres, equipment…" placeholderTextColor={C.muted} style={s.discoverInput} returnKeyType="search"/>{query.length>0&&<Pressable accessibilityLabel="Clear search" onPress={()=>setQuery('')}><X size={19} color={C.muted}/></Pressable>}</View><Pressable accessibilityLabel="Advanced Discover filters" onPress={openFilters} style={s.filterButton}><Gradient/><SlidersHorizontal size={21} color="#fff"/>{activeCount>0&&<View style={s.dot}/>}</Pressable></View>
    {!query.trim()&&!activeCount&&sort==='Recommended'?<>
     <View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>Explore by genre</Text><Text style={s.muted}>Find your inspiration</Text></View><View style={s.genreGrid}>
      {genres.map((genre,i)=>{const cover=photos.find(p=>p.genre===genre);const Icon=[PawPrint,Mountain,UserRound,Zap,Camera][i%5];return <Pressable key={genre} accessibilityRole="button" onPress={()=>setFilters(old=>({...old,genre:[genre]}))} style={s.genreCard}>{cover?<><FeedImage uri={cover.uri}/><View pointerEvents="none" style={s.photoGradient}><Gradient kind="photo"/></View></>:<View pointerEvents="none" style={StyleSheet.absoluteFill}><Gradient/></View>}<View style={s.genreLabel}><Icon size={18} color="#fff"/><Text style={s.genreText}>{genre}</Text></View></Pressable>;})}
     </View></View>
     <View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>Explore by skill level</Text><Text style={s.muted}>Photography for every stage of your journey.</Text></View><View style={s.skillCard}>{levels.map((level,i)=><Pressable key={level} accessibilityRole="button" onPress={()=>setFilters(old=>({...old,level:[level]}))} style={[s.skillRow,i<levels.length-1&&s.skillDivider]}><View style={s.skillNumber}><Text style={s.skillNumberText}>{i+1}</Text></View><View style={{flex:1}}><Text style={s.body}>{level}</Text><Text style={s.muted}>{['First steps and fundamentals','Everyday photography','Develop your own style','Refine your technique','Explore professional work'][i]}</Text></View><Text style={s.skillArrow}>›</Text></Pressable>)}</View></View>
     <View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>Community highlights</Text><Text style={s.muted}>Popular photographs from the demo collection.</Text></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>{[...photos].sort((a,b)=>b.likes-a.likes).slice(0,5).map(p=><Pressable key={p.id} onPress={()=>setPreview(p)} style={s.highlightCard}><View style={s.highlightPhoto}><FeedImage uri={p.uri}/></View><Text numberOfLines={1} style={s.body}>{p.title}</Text><Text style={s.muted}>{p.level} · {count(p.likes)} likes</Text></Pressable>)}</ScrollView></View>
    </>:<View style={s.discoverSection}><View style={s.discoverHeading}><Text style={s.heading}>{visible.length} {visible.length===1?'photograph':'photographs'} found</Text><View style={s.wrap}>{Object.entries(filters).flatMap(([key,values])=>values.map(v=><Chip key={key+v} label={v+' ×'} active onPress={()=>setFilters(old=>({...old,[key]:old[key as keyof Filters].filter(x=>x!==v)}))}/>))}<Chip label="Clear all" active={false} onPress={()=>{setFilters(empty());setQuery('');setSort('Recommended');}}/></View></View>{visible.length?visible.map(p=><Pressable key={p.id} onPress={()=>setPreview(p)} style={s.resultRow}><View style={s.resultPhoto}><FeedImage uri={p.uri}/></View><View style={{flex:1,gap:4}}><Text numberOfLines={1} style={s.heading}>{p.title}</Text><Text style={s.muted}>{p.genre} · {p.level}</Text><Text style={s.muted}>{p.device} · {count(p.likes)} likes</Text></View><Text style={s.skillArrow}>›</Text></Pressable>):<View style={s.empty}><Camera size={30} color={C.muted}/><Text style={s.heading}>No matching photographs</Text><Text style={s.muted}>Try a different search or skill level.</Text></View>}</View>}
   </ScrollView>}
   {tab==='Create'&&<ScrollView style={s.scroll} contentContainerStyle={[s.page,{paddingBottom:contentBottom}]}>
    <Text style={s.pageTitle}>Create</Text><Text style={s.muted}>Add a photograph to your local demo portfolio.</Text>
    <Pressable onPress={pick} style={s.upload}>{newUri?<Image source={{uri:newUri}} style={StyleSheet.absoluteFill} resizeMode="cover"/>:<><ImagePlus size={38} color={C.purple}/><Text style={s.heading}>Choose photograph</Text><Text style={s.muted}>From your photo library</Text></>}</Pressable>
    <TextInput value={newTitle} onChangeText={setNewTitle} placeholder="Give your photo a title" placeholderTextColor={C.muted} style={s.input}/>
    {([{title:'Genre',items:genres,value:newGenre,set:setNewGenre},{title:'Skill level',items:levels,value:newLevel,set:setNewLevel},{title:'Equipment',items:devices,value:newDevice,set:setNewDevice},{title:'Editing',items:edits,value:newEdit,set:setNewEdit}]).map(f=><View key={f.title} style={s.section}><Text style={s.heading}>{f.title}</Text><View style={s.wrap}>{f.items.map(v=><Chip key={v} label={v} active={v===f.value} onPress={()=>f.set(v)}/>)}</View></View>)}
    <Pressable style={s.primary} onPress={publish}><Text style={s.primaryText}>Add to portfolio</Text></Pressable>
   </ScrollView>}
   {tab==='Competition'&&<ScrollView style={s.scroll} contentContainerStyle={[s.page,{paddingBottom:contentBottom}]}>
    <Text style={s.pageTitle}>Competitions</Text><Text style={s.muted}>Sample challenges · no live voting yet</Text>
    {competitions.map((c,i)=><View style={s.compCard} key={c.title}><ImageBackground source={{uri:initial[i].uri}} style={s.compImage} imageStyle={{borderRadius:15}}><View style={s.compShade}><Text style={s.compTitle}>{c.title}</Text></View></ImageBackground><Text style={s.muted}>{c.genre} · {c.level}</Text><Text style={s.body}>{c.description}</Text><Pressable style={s.primary} onPress={()=>setJoined(old=>toggle(old,c.title))}><Text style={s.primaryText}>{joined.includes(c.title)?'Leave demo challenge':'Join demo challenge'}</Text></Pressable></View>)}
   </ScrollView>}
   {tab==='Profile'&&<ScrollView style={s.scroll} contentContainerStyle={[s.feed,{paddingBottom:contentBottom}]}>
    <View style={s.profile}><View style={[s.avatar,{width:76,height:76}]}><UserRound color={C.purple} size={36}/></View><Text style={s.pageTitle}>Your portfolio</Text><Text style={s.muted}>Local preview · no account connected</Text><View style={s.wrap}><Chip label={'Portfolio · '+photos.filter(p=>p.own).length} active={profileMode==='Portfolio'} onPress={()=>setProfileMode('Portfolio')}/><Chip label={'Saved · '+saved.length} active={profileMode==='Saved'} onPress={()=>setProfileMode('Saved')}/></View></View>
    {masonry(photos.filter(p=>profileMode==='Saved'?saved.includes(p.id):p.own))}
   </ScrollView>}
   <View style={[s.nav,{bottom:dockBottom}]}>{tabs.map(({label,Icon})=><Pressable key={label} accessibilityRole="tab" accessibilityState={{selected:tab===label}} accessibilityLabel={label} onPress={()=>setTab(label)} style={s.navItem}>{label==='Create'?<View style={s.create}><Gradient/><Icon size={29} color="#fff"/></View>:<Icon size={25} color={tab===label?C.purple:C.text} strokeWidth={1.8}/>}<Text numberOfLines={1} style={[s.navLabel,tab===label&&{color:C.purple}]}>{label==='Competition'?'Competitions':label}</Text>{tab===label&&label!=='Create'&&<View style={s.navIndicator}/>}</Pressable>)}</View>
  </View>
  <Modal visible={filterOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setFilterOpen(false)}><SafeAreaView style={s.modal}>
   <View style={s.modalHead}><View><Text style={s.pageTitle}>Refine your feed</Text><Text style={s.muted}>Find photography at every skill level.</Text></View><Pressable accessibilityLabel="Close filters" onPress={()=>setFilterOpen(false)}><X size={25} color={C.text}/></Pressable></View>
   <ScrollView contentContainerStyle={{padding:20,gap:20}}>{field('Photography skill level',levels,'level')}{field('Photography genre',genres,'genre')}{field('Equipment',devices,'device')}{field('Editing style',edits,'edit')}<View style={s.section}><Text style={s.heading}>Sort by</Text><View style={s.wrap}>{['Recommended','Most liked'].map(v=><Chip key={v} label={v} active={draftSort===v} onPress={()=>setDraftSort(v)}/>)}</View></View></ScrollView>
   <View style={s.modalFooter}><Pressable onPress={()=>{setDraft(empty());setDraftSort('Recommended');}} style={s.secondary}><Text style={s.body}>Clear all</Text></Pressable><Pressable onPress={()=>{setFilters(draft);setSort(draftSort);setFilterOpen(false);}} style={[s.primary,{flex:1}]}><Text style={s.primaryText}>Apply filters</Text></Pressable></View>
  </SafeAreaView></Modal>
  <Modal visible={!!preview} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setPreview(null)}><SafeAreaView style={s.modal}>{preview&&<><View style={s.modalHead}><Text style={s.heading}>Photograph</Text><Pressable accessibilityLabel="Close photo" onPress={()=>setPreview(null)}><X size={25} color={C.text}/></Pressable></View><ScrollView contentContainerStyle={s.page}><Image source={{uri:preview.uri}} style={{width:'100%',aspectRatio:preview.ratio,borderRadius:17,backgroundColor:C.panel}} resizeMode="contain"/><Text style={s.pageTitle}>{preview.title}</Text><Text style={s.muted}>{preview.author}</Text><View style={s.inline}><Pressable onPress={()=>like(preview.id)} style={s.secondary}><Heart color={C.purple} size={21} fill={liked.includes(preview.id)?C.purple:'transparent'}/><Text style={s.body}>{count(preview.likes+(liked.includes(preview.id)?1:0))}</Text></Pressable><Pressable onPress={()=>save(preview.id)} style={s.secondary}><Bookmark color={C.purple} size={21} fill={saved.includes(preview.id)?C.purple:'transparent'}/><Text style={s.body}>{saved.includes(preview.id)?'Saved':'Save'}</Text></Pressable></View><View style={s.wrap}>{[preview.genre,preview.level,preview.device,preview.edit].map((v,i)=><View key={i} style={s.chip}><Text style={s.chipText}>{v}</Text></View>)}</View></ScrollView></>}</SafeAreaView></Modal>
 </SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><AppScreen/></SafeAreaProvider>;}
const s=StyleSheet.create({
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
