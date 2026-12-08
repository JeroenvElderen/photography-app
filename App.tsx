import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ActivityIndicator, Image, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, Share, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { House, Compass, Plus, Trophy, UserRound, SlidersHorizontal, Search, Heart, Ellipsis, X, Mountain, PawPrint, Zap, Camera, Check, Bookmark, ImagePlus, Bell, Info, MessageCircle, Share2, ChevronDown, Pencil, Award } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Path } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { extractMetadata, inferDevice, metadataLabels, type PhotoMetadata } from './metadata';
import { cloudConfigured, supabase, getClient, attachAuthRefresh, loadSnapshot, publishCloudPhoto, updateCloudProfile, setCloudReaction, createChallengeDraft, type ChallengeDraft, type Session, type Snapshot } from './cloud';
import { ranks, PHOTO_XP, progression as getProgression, rankTransactions, balanceOf, changeEntry, prizeDistribution, getVerifiedRewards, rewardCutoff, type VerifiedResult, type LocalWallet } from './economy';

const C = { bg:'#FFFFFF', panel:'#FFFFFF', line:'#E1E0ED', text:'#15172B', muted:'#63667C', purple:'#7135DB', accent:'#7828D9' };

function Gradient({kind='accent'}:{kind?:'accent'|'photo'|'background'}) {
 const colors=kind==='accent'?['#A72DF2','#7523DB','#5146E8']:kind==='photo'?['#000000','#000000','#000000']:['#F8F9FF','#FBFAFE','#EAE2FC'];
 const opacities=kind==='photo'?[0,0.12,0.68]:[1,1,1];
 return <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%"><Defs><LinearGradient id="fill" x1="0%" y1="0%" x2={kind==='photo'?'0%':'100%'} y2="100%"><Stop offset="0%" stopColor={colors[0]} stopOpacity={opacities[0]}/><Stop offset="55%" stopColor={colors[1]} stopOpacity={opacities[1]}/><Stop offset="100%" stopColor={colors[2]} stopOpacity={opacities[2]}/></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#fill)"/></Svg></View>;
}
function BrandMark(){return <Svg width={36} height={36} viewBox="0 0 40 40"><Defs><LinearGradient id="brand" x1="0%" y1="100%" x2="100%" y2="0%"><Stop offset="0%" stopColor="#A726F0"/><Stop offset="55%" stopColor="#7544F3"/><Stop offset="100%" stopColor="#367DF5"/></LinearGradient></Defs><Path d="M2 35 L18 3 L24 14 L12 35 Z M23 9 L39 35 L29 35 L20 19 Z" fill="url(#brand)"/></Svg>;}
function FeedImage({uri}:{uri:string}){const [failed,setFailed]=useState(false);const [attempt,setAttempt]=useState(0);return <View style={[StyleSheet.absoluteFill,{backgroundColor:'#F0F0F3'}]}><Image key={attempt} source={{uri}} style={{width:'100%',height:'100%'}} resizeMode="cover" onLoad={()=>setFailed(false)} onError={()=>setFailed(true)}/>{failed&&<View style={s.imagePlaceholder}><Pressable onPress={e=>{e.stopPropagation();setFailed(false);setAttempt(v=>v+1);}} style={s.retry}><Camera size={22} color={C.muted}/><Text style={s.muted}>Retry</Text></Pressable></View>}</View>;}
type CompetitionKind='Standard'|'Flash';
type Competition={title:string;description:string;genre:string;kind:CompetitionKind;fee:number;duration:string;photoId:string};
const levels=ranks.map(r=>r.name);
const rankThresholds=ranks.map(r=>r.xp);
// No demo competition results are trusted or awarded.
const verifiedResults:readonly VerifiedResult[]=[];
type Progression=ReturnType<typeof getProgression>;
function RankCard({progress,photoCount,wins,onPress}:{progress:Progression;photoCount:number;wins:number;onPress?:()=>void}){
 return <View style={s.rankCard}><View style={s.rankHeader}><View style={s.rankEmblem}><Award size={28} color={C.purple}/></View><View style={{flex:1,gap:3}}><Text style={s.rankCaption}>PHOTOGRAPHER EXPERIENCE</Text><Text style={s.rankTitle}>{progress.rank}</Text></View><Text style={s.rankXP}>{progress.xp.toLocaleString()} XP</Text></View><View style={s.rankTrack}><View style={[s.rankFill,{width:`${progress.percent}%`}]}><Gradient/></View></View><Text style={s.muted}>{progress.nextRank?progress.remaining.toLocaleString()+' XP to '+progress.nextRank:'Highest experience tier reached'}</Text><View style={s.rankSources}><Text style={s.muted}>{photoCount} photos · {photoCount*PHOTO_XP} XP</Text><Text style={s.muted}>{wins} wins · {progress.xp-photoCount*PHOTO_XP} competition XP</Text></View>{onPress&&<Pressable onPress={onPress} style={s.rankLink}><Text style={s.rankLinkText}>Explore my experience level</Text><Text style={s.skillArrow}>›</Text></Pressable>}</View>;
}
const genres = ['Animals','Nature','Portraits','Action','Street','Architecture','Macro','Travel','Other'];
const devices = ['Phone','DSLR','Mirrorless','Other'];
const edits = ['Unedited','Light editing','Creative editing','Unknown'];
type Photo = {id:string; uri:string; title:string; author:string; genre:string; level:string; device:string; edit:string; likes:number; ratio:number; own?:boolean; description?:string;metadata?:PhotoMetadata};
const image = (id:string) => 'https://images.unsplash.com/'+id+'?auto=format&fit=crop&w=800&q=85';
const initial:Photo[] = [
{id:'1',uri:image('photo-1558788353-f76d92427f16'),title:'A loyal companion',author:'Demo photographer',genre:'Animals',level:'Creator',device:'DSLR',edit:'Light editing',likes:2800,ratio:.70},
{id:'2',uri:image('photo-1470770841072-f978cf4d019e'),title:'Quiet waters',author:'Demo photographer',genre:'Nature',level:'Master',device:'Mirrorless',edit:'Creative editing',likes:1900,ratio:1.45},
{id:'3',uri:image('photo-1552053831-71594a27632d'),title:'Best friend',author:'Demo photographer',genre:'Animals',level:'Explorer',device:'Phone',edit:'Unedited',likes:340,ratio:1.03},
{id:'4',uri:image('photo-1441974231531-c6227db76b6e'),title:'Into the woods',author:'Demo photographer',genre:'Nature',level:'Observer',device:'Phone',edit:'Light editing',likes:1200,ratio:1.55},
{id:'5',uri:image('photo-1464822759023-fed622ff2c3b'),title:'Above the clouds',author:'Demo photographer',genre:'Nature',level:'Visionary',device:'DSLR',edit:'Light editing',likes:987,ratio:1.36},
{id:'6',uri:image('photo-1517849845537-4d257902454a'),title:'Curious eyes',author:'Demo photographer',genre:'Animals',level:'Explorer',device:'Phone',edit:'Unedited',likes:160,ratio:.88},
{id:'7',uri:image('photo-1500648767791-00dcc994a43e'),title:'A quiet moment',author:'Demo photographer',genre:'Portraits',level:'Visionary',device:'Mirrorless',edit:'Creative editing',likes:612,ratio:.76},
{id:'8',uri:image('photo-1500530855697-b586d89ba3ee'),title:'On the road',author:'Demo photographer',genre:'Travel',level:'Observer',device:'Phone',edit:'Unedited',likes:240,ratio:1.2}
];
const tabs = [{label:'Home',Icon:House},{label:'Discover',Icon:Compass},{label:'Create',Icon:Plus},{label:'Competition',Icon:Trophy},{label:'Profile',Icon:UserRound}] as const;
type Tab = typeof tabs[number]['label'];
type Filters = {level:string[];device:string[];edit:string[];genre:string[]};
const empty = ():Filters => ({level:[],device:[],edit:[],genre:[]});
const count = (n:number) => n>=1000?(n/1000).toFixed(1)+'K':String(n);
function Chip({label,active,onPress,Icon}:{label:string;active:boolean;onPress:()=>void;Icon?:React.ComponentType<any>}) {
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={[s.chip,active&&s.chipActive]}>{active&&<Gradient/>}{Icon&&<Icon size={16} color={active?'#FFFFFF':C.text}/>}<Text style={[s.chipText,active&&{color:'#FFFFFF'}]}>{label}</Text></Pressable>;
}
function AppScreen({session}:{session:Session|null}){
 const {width}=useWindowDimensions();
 const insets=useSafeAreaInsets();
 const dockBottom=Math.max(insets.bottom,10)+5;
 const contentBottom=dockBottom+90;
 const [tab,setTab]=useState<Tab>('Home');
 const cloud=!!session;
 const [rawPhotos,setPhotos]=useState<Photo[]>(cloud?[]:initial);
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [cloudBusy,setCloudBusy]=useState(cloud);
 const [cloudError,setCloudError]=useState('');
 const ownCount=cloud?(snapshot?.progress.photo_count??0):rawPhotos.filter(p=>p.own).length;
 const verifiedRewards=cloud?{xp:snapshot?.progress.competition_xp??0,wins:snapshot?.progress.wins??0,coins:0}:getVerifiedRewards(verifiedResults);
 const winCount=verifiedRewards.wins;
 const progression=getProgression(ownCount,verifiedRewards.xp);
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
 const [discoverBrowse,setDiscoverBrowse]=useState('Genres');
 const [entryComp,setEntryComp]=useState<string|null>(null);
 const [entries,setEntries]=useState<Record<string,string>>({});
 const [homeSort,setHomeSort]=useState('Recommended');
 const [discoverSort,setDiscoverSort]=useState('Recommended');
 const sort=tab==='Discover'?discoverSort:homeSort;
 const setSort=tab==='Discover'?setDiscoverSort:setHomeSort;
 const [draftSort,setDraftSort]=useState('Recommended');
 const [newRatio,setNewRatio]=useState(.82);
 const [newUri,setNewUri]=useState('');
 const uploadRef=React.useRef<{path:string;base64:string}|null>(null);
 const [publishing,setPublishing]=useState(false);
 const [savingProfile,setSavingProfile]=useState(false);
 const pendingReactions=React.useRef(new Set<string>());
 const [newTitle,setNewTitle]=useState('');
 const [newMetadata,setNewMetadata]=useState<PhotoMetadata>({});
 const [showNewMetadata,setShowNewMetadata]=useState(false);
 const newGenre='Other';
 const newDevice=inferDevice(newMetadata);
 const newEdit='Unknown';
 const [profileMode,setProfileMode]=useState('Portfolio');
 const [wallet,setWallet]=useState<LocalWallet>({joined:{},transactions:[]});
 const earnedTransactions=rankTransactions(progression.index);
 const earned=balanceOf(earnedTransactions)+verifiedRewards.coins;
 const coinBalance=cloud?balanceOf(snapshot?.transactions??[]):earned+balanceOf(wallet.transactions);
 const transactions=cloud?(snapshot?.transactions??[]):[...wallet.transactions,...earnedTransactions.slice().reverse()];
 const joined=Object.keys(wallet.joined);
 const [walletOpen,setWalletOpen]=useState(false);
 const [ranksOpen,setRanksOpen]=useState(false);
 const [rewardCompetition,setRewardCompetition]=useState<Competition|null>(null);
 const [exampleParticipants,setExampleParticipants]=useState(60);
 const [hostOpen,setHostOpen]=useState(false);
 const [hostTitle,setHostTitle]=useState('');
 const [hostDescription,setHostDescription]=useState('');
 const [hostVisibility,setHostVisibility]=useState('Private');
 const [localHostDrafts,setLocalHostDrafts]=useState<ChallengeDraft[]>([]);
 const [hostKind,setHostKind]=useState<CompetitionKind>('Standard');
 const [savingChallenge,setSavingChallenge]=useState(false);
 const isOwner=cloud&&snapshot?.isOwner===true;
 const canCreatePrivate=isOwner||progression.index>=3;
 const canCreatePublic=isOwner||progression.index>=4;
 const hostDrafts=cloud?(snapshot?.challengeDrafts??[]):localHostDrafts;
 async function saveChallenge(){
  if(savingChallenge)return;
  if(!canCreatePrivate||(hostVisibility==='Public'&&!canCreatePublic)){Alert.alert('Permission required','Your account has not unlocked this challenge creation permission.');return;}
  if(!hostTitle.trim()||!hostDescription.trim()){Alert.alert('Complete the challenge details');return;}
  const draft={title:hostTitle.trim(),description:hostDescription.trim(),visibility:hostVisibility,kind:hostKind};
  setSavingChallenge(true);
  try{
   if(session){const id=await createChallengeDraft(draft);setSnapshot(old=>old?{...old,challengeDrafts:[{id,...draft},...old.challengeDrafts]}:old);}
   else setLocalHostDrafts(old=>[{id:'draft-'+Date.now(),...draft},...old]);
   setHostTitle('');setHostDescription('');setHostOpen(false);setCompFilter('My challenges');
  }catch(e){Alert.alert('Unable to save challenge',e instanceof Error?e.message:'Try again.');}
  finally{setSavingChallenge(false);}
 }
 function handleEntry(title:string,fee:number){
  if(cloud){Alert.alert('Live competitions coming next','Your real LensCoins are protected. Demo challenges cannot spend your cloud balance.');return;}
  if(joined.includes(title)){
   Alert.alert('Withdraw from demo?','Your entry fee will be refunded because this local demo has no submission deadline.',[{text:'Keep entry',style:'cancel'},{text:'Withdraw',onPress:()=>{setWallet(old=>old.joined[title]===undefined?old:changeEntry(old,title,fee,earned,true));setEntries(old=>{const next={...old};delete next[title];return next;});}}]);return;
  }
  if(coinBalance<fee){Alert.alert('Not enough LensCoins','Earn rank rewards and competition prizes to increase your balance.');return;}
  Alert.alert('Enter competition?',fee+' LC will be deducted from your local wallet.',[{text:'Cancel',style:'cancel'},{text:'Enter',onPress:()=>setWallet(old=>old.joined[title]!==undefined?old:changeEntry(old,title,fee,earned,true))}]);
 }
 const activeCount=Object.values(filters).reduce((a,b)=>a+b.length,0);
 const toggle=(list:string[],v:string)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];
 async function refreshCloud(){
  if(!session)return;
  setCloudBusy(true);setCloudError('');
  try{const data=await loadSnapshot(session.user.id);setSnapshot(data);setPhotos(data.photos);setProfileName(data.profile.display_name);setProfileBio(data.profile.bio);setLiked(data.liked);setSaved(data.saved);}
  catch(e){setCloudError(e instanceof Error?e.message:'Cloud data unavailable');}
  finally{setCloudBusy(false);}
 }
 useEffect(()=>{if(session){void refreshCloud();}},[session?.user.id]);
 useEffect(()=>{if(session&&tab==='Home'&&snapshot){const id=setInterval(()=>{if(!publishing&&!pendingReactions.current.size)void refreshCloud();},45*60*1000);return ()=>clearInterval(id);}},[session?.user.id,tab,!!snapshot,publishing]);
 async function reaction(id:string,type:'like'|'save'){
  const values=type==='like'?liked:saved;
  const setter=type==='like'?setLiked:setSaved;
  if(!session){setter(old=>toggle(old,id));return;}
  const k=type+id;if(pendingReactions.current.has(k))return;
  pendingReactions.current.add(k);
  try{await setCloudReaction(session.user.id,id,type,!values.includes(id));setter(old=>toggle(old,id));}
  catch(e){Alert.alert('Unable to update photo',e instanceof Error?e.message:'Try again.');}
  finally{pendingReactions.current.delete(k);}
 }
 const like=(id:string)=>{void reaction(id,'like');};
 const save=(id:string)=>{void reaction(id,'save');};
 async function saveProfile(){
  if(savingProfile)return;
  if(!draftName.trim()){Alert.alert('Enter your display name');return;}
  setSavingProfile(true);
  try{if(session)await updateCloudProfile(session.user.id,draftName.trim(),draftBio.trim());setProfileName(draftName.trim());setProfileBio(draftBio.trim());setPhotos(old=>old.map(p=>p.own?{...p,author:draftName.trim()}:p));setProfileEditing(false);}
  catch(e){Alert.alert('Unable to save profile',e instanceof Error?e.message:'Try again.');}
  finally{setSavingProfile(false);}
 }
 const visible=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const result=photos.filter(p=>(!q||[p.title,p.author,p.genre,p.level,p.device].join(' ').toLowerCase().includes(q))&&(!filters.genre.length||filters.genre.includes(p.genre))&&(!filters.level.length||filters.level.includes(p.level))&&(!filters.device.length||filters.device.includes(p.device))&&(!filters.edit.length||filters.edit.includes(p.edit)));
  return sort==='Most liked'?[...result].sort((a,b)=>b.likes-a.likes):result;
 },[photos,filters,query,sort]);
 const colWidth=(Math.min(width,700)-30)/2;
 function openFilters(){setDraft({...filters});setDraftSort(sort);setFilterOpen(true);}
 async function pick(){
  try{
   const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.85,base64:cloud,exif:true});
   if(!r.canceled){const asset=r.assets[0];if(session&&!asset.base64){Alert.alert('Unable to read photo');return;}uploadRef.current=session&&asset.base64?{path:session.user.id+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.jpg',base64:asset.base64}:null;setNewUri(asset.uri);setNewRatio(asset.width>0&&asset.height>0?asset.width/asset.height:.82);setNewMetadata(extractMetadata(asset.exif,asset.width,asset.height));setShowNewMetadata(false);}
  }catch{Alert.alert('Photo selection failed','Please try selecting a photo again.');}
 }
 async function publish(){
  if(publishing)return;
  if(!newUri||!newTitle.trim()){Alert.alert('Add a photo and title');return;}
  if(session){
   const upload=uploadRef.current;if(!upload){Alert.alert('Choose a photo again');return;}
   setPublishing(true);
   try{await publishCloudPhoto(session.user.id,upload.path,upload.base64,{title:newTitle.trim(),description:newDescription.trim(),genre:newGenre,device:newDevice,edit:newEdit,ratio:newRatio,metadata:newMetadata});uploadRef.current=null;setNewUri('');setNewTitle('');setNewDescription('');setNewMetadata({});setShowNewMetadata(false);setHomeFilters(empty());setHomeQuery('');setHomeSort('Recommended');setTab('Home');await refreshCloud();}
   catch(e){Alert.alert('Unable to publish',e instanceof Error?e.message:'Try again.');}
   finally{setPublishing(false);}return;
  }
  setPhotos(old=>[{id:'local-'+Date.now(),uri:newUri,title:newTitle.trim(),author:profileName,description:newDescription.trim(),genre:newGenre,level:getProgression(old.filter(p=>p.own).length+1,verifiedRewards.xp).rank,device:newDevice,edit:newEdit,likes:0,ratio:newRatio,own:true,metadata:newMetadata},...old]);
  setNewUri('');setNewTitle('');setNewDescription('');setNewMetadata({});setShowNewMetadata(false);setFilters(empty());setQuery('');setSort('Recommended');setTab('Home');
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
 const competitions:Competition[]=[
 {title:'Animal Expressions',description:'Capture personality through animal photography.',genre:'Animals',kind:'Standard',fee:5,duration:'7 days',photoId:'1'},
 {title:'The Art of Light',description:'Explore creative use of natural light.',genre:'Nature',kind:'Standard',fee:10,duration:'7 days',photoId:'2'},
 {title:'One Extraordinary Frame',description:'Tell a story through one photograph.',genre:'Open',kind:'Standard',fee:25,duration:'7 days',photoId:'5'},
 {title:'A Moment in Motion',description:'Capture a fleeting moment in a single frame.',genre:'Action',kind:'Flash',fee:5,duration:'24 hours',photoId:'3'},
 {title:'After the Light',description:'Find an extraordinary detail in everyday light.',genre:'Open',kind:'Flash',fee:5,duration:'6 hours',photoId:'8'}
 ];
 return <SafeAreaView edges={['top','left','right']} style={s.safe}>
  <StatusBar barStyle="dark-content"/>
  <View style={s.shell}>
   <View style={s.header}><Pressable onPress={()=>setTab('Home')} style={s.inline}><BrandMark/><View><Text style={s.brand}>AtlasLens</Text><Text style={s.brandSub}>P H O T O G R A P H Y</Text></View></Pressable><View style={s.inline}><Pressable accessibilityLabel="Search photographs" style={s.iconButton} onPress={()=>{if(tab==='Discover'){discoverSearchRef.current?.focus();return;}setTab('Home');setSearchOpen(v=>!v);}}><Search size={22} color={C.text}/></Pressable><Pressable accessibilityLabel="Notifications" style={s.iconButton} onPress={()=>Alert.alert('Notifications','No notifications yet. Live notifications will be available when accounts are connected.')}><Bell size={22} color={C.text}/></Pressable><Pressable accessibilityLabel="Your profile" style={s.avatar} onPress={()=>setTab('Profile')}><UserRound size={20} color={C.purple}/></Pressable></View></View>
   {cloud&&cloudError!==''&&<Pressable onPress={()=>void refreshCloud()} style={s.cloudNotice}><Text style={s.muted}>Cloud sync failed · Tap to retry</Text><Text style={s.muted} numberOfLines={2}>{cloudError}</Text></Pressable>}
   {cloud&&cloudBusy&&!snapshot&&<View style={s.cloudNotice}><ActivityIndicator color={C.purple}/><Text style={s.muted}>Loading your account…</Text></View>}
   {tab==='Home'&&<>
    {searchOpen&&<TextInput autoFocus placeholder="Search photographs, genres, equipment…" placeholderTextColor={C.muted} value={query} onChangeText={setQuery} style={s.input}/>}
    {cloud&&<Pressable onPress={()=>void refreshCloud()} style={s.cloudRefresh}><Text style={s.rankLinkText}>{cloudBusy?'Refreshing…':'Refresh feed'}</Text></Pressable>}
    <View style={s.filterRow}><Pressable accessibilityLabel="Advanced photography filters" onPress={openFilters} style={s.filterButton}><Gradient/><SlidersHorizontal size={21} color="#fff"/>{activeCount>0&&<View style={s.dot}/>}</Pressable><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7,alignItems:'center',paddingRight:12}}>
     <Chip label="All" active={!filters.genre.length} onPress={()=>setFilters(old=>({...old,genre:[]}))}/>
     {genres.map((g,i)=><Chip key={g} label={g} Icon={[PawPrint,Mountain,UserRound,Zap][i]} active={filters.genre.includes(g)} onPress={()=>setFilters(old=>({...old,genre:toggle(old.genre,g)}))}/>)}
    </ScrollView></View>
    {activeCount>0&&<Text style={s.filterInfo}>{visible.length} photographs · {activeCount} active filters</Text>}
    <ScrollView contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} style={s.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={[s.feed,{paddingBottom:contentBottom}]}>{masonry(visible)}</ScrollView>
   </>}
   {tab==='Discover'&&<ScrollView contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} style={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[s.discoverPage,{paddingBottom:contentBottom}]}>
    <View style={s.discoverIntro}><Text style={s.pageTitle}>Discover</Text></View>
    <View style={s.discoverSearchRow}><View style={s.discoverSearch}><Search size={19} color={C.muted}/><TextInput ref={discoverSearchRef} accessibilityLabel="Search Discover" value={query} onChangeText={setQuery} placeholder="Search photography" placeholderTextColor={C.muted} style={s.discoverInput} returnKeyType="search"/>{query.length>0&&<Pressable accessibilityLabel="Clear search" onPress={()=>setQuery('')}><X size={18} color={C.muted}/></Pressable>}</View><Pressable accessibilityLabel="Advanced Discover filters" onPress={openFilters} style={s.filterButton}><SlidersHorizontal size={20} color={C.purple}/>{activeCount>0&&<View style={[s.dot,{backgroundColor:C.purple}]}/>}</Pressable></View>
    {!query.trim()&&!activeCount&&sort==='Recommended'?<>
     <View style={s.segmentRow}>{['Genres','Experience'].map(v=><Pressable key={v} onPress={()=>setDiscoverBrowse(v)} style={[s.segment,discoverBrowse===v&&s.segmentActive]}><Text style={[s.segmentText,discoverBrowse===v&&s.segmentTextActive]}>{v}</Text></Pressable>)}</View>
     {discoverBrowse==='Genres'?<View style={s.genreGrid}>{genres.map((genre,i)=>{const Icon=[PawPrint,Mountain,UserRound,Zap,Camera,Camera,Camera,Compass,Camera][i];return <Pressable key={genre} accessibilityRole="button" onPress={()=>setFilters(old=>({...old,genre:[genre]}))} style={s.minGenre}><Icon size={20} color={C.purple}/><Text style={s.minGenreText}>{genre}</Text></Pressable>;})}</View>:<><Pressable style={s.rankLink} onPress={()=>setFilters(old=>({...old,level:[profileLevel]}))}><Text style={s.rankLinkText}>My rank · {profileLevel}</Text><Text style={s.skillArrow}>›</Text></Pressable><View style={s.skillCard}>{levels.map((level,i)=><Pressable key={level} onPress={()=>setFilters(old=>({...old,level:[level]}))} style={[s.skillRow,i<levels.length-1&&s.skillDivider]}><Text style={s.muted}>{String(i+1).padStart(2,'0')}</Text><Text style={[s.body,{flex:1}]}>{level}</Text><Text style={s.muted}>{photos.filter(p=>p.level===level).length}</Text><Text style={s.skillArrow}>›</Text></Pressable>)}</View></>}
     <View style={s.discoverHeading}><Text style={s.heading}>Popular photographs</Text><Text style={s.muted}>{cloud?'From the AtlasLens community':'From the demo community'}</Text></View>{masonry([...photos].sort((a,b)=>b.likes-a.likes))}
    </>:<><View style={s.discoverHeading}><Text style={s.heading}>{visible.length} photographs</Text><View style={s.wrap}>{Object.entries(filters).flatMap(([key,values])=>values.map(v=><Chip key={key+v} label={v+' ×'} active onPress={()=>setFilters(old=>({...old,[key]:old[key as keyof Filters].filter(x=>x!==v)}))}/>))}<Chip label="Clear all" active={false} onPress={()=>{setFilters(empty());setQuery('');setSort('Recommended');}}/></View></View>{masonry(visible)}</>}
   </ScrollView>}
   {tab==='Create'&&<ScrollView contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} style={s.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.page,{paddingBottom:contentBottom}]}>
    <Text style={s.pageTitle}>Create</Text><Text style={s.muted}>Share your perspective with a new photograph.</Text><View style={s.stepRow}><Text style={s.stepBadge}>1</Text><Text style={s.heading}>Choose your photograph</Text></View>
    <Pressable onPress={pick} style={s.upload}>{newUri?<Image source={{uri:newUri}} style={StyleSheet.absoluteFill} resizeMode="cover"/>:<><ImagePlus size={38} color={C.purple}/><Text style={s.heading}>Choose photograph</Text><Text style={s.muted}>From your photo library</Text></>}</Pressable>
    <View style={s.stepRow}><Text style={s.stepBadge}>2</Text><Text style={s.heading}>Tell its story</Text></View><TextInput value={newTitle} onChangeText={setNewTitle} placeholder="Title (required)" placeholderTextColor={C.muted} style={s.formInput} maxLength={100}/><TextInput multiline value={newDescription} onChangeText={setNewDescription} placeholder="Description (optional)" placeholderTextColor={C.muted} style={[s.formInput,{minHeight:88,textAlignVertical:'top'}]} maxLength={1500}/>
    {!!newUri&&<View style={s.autoMetadata}><Pressable accessibilityRole="button" accessibilityState={{expanded:showNewMetadata}} onPress={()=>setShowNewMetadata(x=>!x)} style={s.inline}><Camera color={C.purple} size={20}/><View style={{flex:1,gap:3}}><Text style={s.heading}>Photo details · Automatic</Text><Text style={s.muted}>{Object.keys(newMetadata).length?Object.keys(newMetadata).length+' details available':'No camera metadata available'}</Text></View><ChevronDown size={20} color={C.muted} style={{transform:[{rotate:showNewMetadata?'180deg':'0deg'}]}}/></Pressable>{showNewMetadata&&<><MetadataRows metadata={newMetadata}/><Text style={s.muted}>Camera and editing software are taken from available metadata. Exact edit intensity and genre are not inferred. Location and serial-number fields are not published.</Text></>}</View>}
    <View style={s.publishReward}><Award size={24} color={C.purple}/><View style={{flex:1,gap:4}}><Text style={s.heading}>+{PHOTO_XP} XP for publishing</Text><Text style={s.muted}>Your experience level is earned automatically. This upload will bring you to {getProgression(ownCount+1,verifiedRewards.xp).rank}.</Text></View></View>
    <Pressable disabled={publishing} style={[s.primary,publishing&&{opacity:.55}]} onPress={publish}><Text style={s.primaryText}>{publishing?'Publishing…':cloud?'Publish photograph':'Publish to local portfolio'}</Text></Pressable>
   </ScrollView>}
   {tab==='Competition'&&<ScrollView contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} style={s.scroll} contentContainerStyle={[s.page,{paddingBottom:contentBottom}]}>
    <View style={s.sectionTop}><Text style={s.pageTitle}>Competitions</Text><Pressable onPress={()=>setWalletOpen(true)} style={s.miniWallet}><Text style={s.miniCoin}>LC</Text><Text style={s.miniBalance}>{coinBalance.toLocaleString()}</Text></Pressable><Pressable accessibilityLabel="Create a challenge" onPress={()=>{if(cloud&&!snapshot){Alert.alert('Sync your account first');return;}if(!canCreatePrivate){setRanksOpen(true);return;}setHostVisibility(isOwner?'Public':'Private');setHostKind(compFilter==='Flash'?'Flash':'Standard');setHostOpen(true);}} style={s.miniHost}><Plus size={22} color={C.purple}/></Pressable></View>
    <View style={s.segmentRow}>{['Explore','Flash','My challenges'].map(v=><Pressable key={v} onPress={()=>setCompFilter(v)} style={[s.segment,compFilter===v&&s.segmentActive]}><Text style={[s.segmentText,compFilter===v&&s.segmentTextActive]}>{v}</Text></Pressable>)}</View>
    <Text style={s.muted}>{cloud?'Preview only · Live competitions coming next':compFilter==='Flash'?'Short photography challenges · Demo durations':'Open to all experience ranks · Demo challenges'}</Text>
    {compFilter==='My challenges'&&!joined.length&&!hostDrafts.length&&<Text style={s.muted}>Join a challenge to see it here.</Text>}
    {compFilter==='My challenges'&&hostDrafts.map(d=><View key={d.id} style={s.compCard}><Text style={s.heading}>{d.title}</Text><Text style={s.muted}>{d.visibility} · {d.kind} · {cloud?'Saved draft':'Local draft'}</Text><Text style={s.body}>{d.description}</Text></View>)}
    {competitions.filter(c=>compFilter==='My challenges'?joined.includes(c.title):compFilter==='Flash'?c.kind==='Flash':c.kind==='Standard').map(c=><View style={s.minCompetition} key={c.title}><View style={s.compPhoto}><FeedImage uri={(initial.find(p=>p.id===c.photoId)??initial[0]).uri}/><View pointerEvents="none" style={s.photoGradient}><Gradient kind="photo"/></View><View style={s.compPhotoCaption}><Text style={s.compTitle}>{c.title}</Text></View><View style={s.tierTag}><Text style={s.tierTagText}>{c.kind==='Flash'?'⚡ Flash · '+c.duration:c.duration}</Text></View></View><View style={s.compMeta}><View style={{flex:1,gap:3}}><Text style={s.body} numberOfLines={2}>{c.description}</Text><Text style={s.muted}>{c.genre} · Open to all ranks</Text></View><Pressable style={s.smallPrimary} onPress={()=>handleEntry(c.title,c.fee)}><Text style={s.primaryText}>{cloud?'Preview':joined.includes(c.title)?'Withdraw':'Enter · '+c.fee+' LC'}</Text></Pressable></View><Pressable onPress={()=>{setExampleParticipants(60);setRewardCompetition(c);}} style={s.prizeLink}><Trophy size={15} color={C.purple}/><Text style={s.rankLinkText}>Prizes & rewards</Text></Pressable>{joined.includes(c.title)&&<Pressable style={s.secondary} onPress={()=>setEntryComp(c.title)}><ImagePlus size={19} color={C.purple}/><Text style={s.body}>{entries[c.title]?'Change local entry':'Choose a portfolio entry'}</Text></Pressable>}{joined.includes(c.title)&&entries[c.title]&&<Text style={s.muted}>Local entry: {photos.find(p=>p.id===entries[c.title])?.title}</Text>}</View>)}
   </ScrollView>}
   {tab==='Profile'&&<ScrollView contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false} style={s.scroll} contentContainerStyle={[s.feed,{paddingBottom:contentBottom}]}>
    <View style={s.minProfile}><View style={s.profileIdentity}><View style={[s.avatar,{width:64,height:64}]}><UserRound color={C.purple} size={29}/></View><View style={{flex:1,gap:4}}><Text style={s.pageTitle} numberOfLines={1}>{profileName}</Text><Text style={s.muted}>{profileLevel} · Level {progression.index+1}{isOwner?' · Owner':cloud?'':' · Demo'}</Text></View><Pressable accessibilityLabel="Edit profile" onPress={()=>{setDraftName(profileName);setDraftBio(profileBio);setProfileEditing(true);}} style={s.miniHost}><Pencil size={20} color={C.purple}/></Pressable></View>{!!profileBio&&<Text style={s.body}>{profileBio}</Text>}<View style={s.profileStats}>{[{label:'Photos',value:ownCount},{label:'Saved',value:saved.length},{label:'Wins',value:winCount}].map(t=><View key={t.label} style={s.profileStat}><Text style={s.statValue}>{t.value}</Text><Text style={s.muted}>{t.label}</Text></View>)}</View>
    <View style={s.profileQuick}><Pressable onPress={()=>setRanksOpen(true)} style={s.quickItem}><Award size={19} color={C.purple}/><View style={{flex:1,gap:4}}><Text style={s.quickTitle}>{profileLevel} · {progression.xp} XP</Text><View style={s.rankTrack}><View style={[s.rankFill,{width:`${progression.percent}%`}]}/></View><Text style={s.muted}>{progression.nextRank?progression.remaining+' XP to '+progression.nextRank:'Highest rank'}</Text></View></Pressable><View style={s.quickDivider}/><Pressable onPress={()=>setWalletOpen(true)} style={s.quickItem}><Text style={s.miniCoin}>LC</Text><View style={{flex:1,gap:2}}><Text style={s.quickTitle}>{coinBalance} LC</Text><Text style={s.muted}>Wallet ›</Text></View></Pressable></View>
    <View style={s.segmentRow}>{['Portfolio','Saved'].map(v=><Pressable key={v} onPress={()=>setProfileMode(v)} style={[s.segment,profileMode===v&&s.segmentActive]}><Text style={[s.segmentText,profileMode===v&&s.segmentTextActive]}>{v} · {v==='Portfolio'?ownCount:saved.length}</Text></Pressable>)}</View></View>
    {cloud&&<View style={s.accountActions}><Pressable onPress={()=>void refreshCloud()}><Text style={s.rankLinkText}>Sync account</Text></Pressable><Pressable onPress={()=>Alert.alert('Sign out?','Your photos and wallet stay in your account.',[{text:'Cancel',style:'cancel'},{text:'Sign out',style:'destructive',onPress:()=>{void getClient().auth.signOut().then(({error})=>{if(error)Alert.alert('Sign out failed',error.message);});}}])}><Text style={s.rankLinkText}>Sign out</Text></Pressable></View>}
    {photos.some(p=>profileMode==='Saved'?saved.includes(p.id):p.own)?masonry(photos.filter(p=>profileMode==='Saved'?saved.includes(p.id):p.own)):<View style={s.profileEmpty}><Camera size={30} color={C.muted}/><Text style={s.heading}>{profileMode==='Saved'?'No saved photographs':'Your portfolio starts here'}</Text><Text style={s.muted}>{profileMode==='Saved'?'Save photographs you love.':'Publish your first photograph.'}</Text><Pressable onPress={()=>setTab(profileMode==='Saved'?'Discover':'Create')}><Text style={s.rankLinkText}>{profileMode==='Saved'?'Explore photographs':'Add a photograph'}</Text></Pressable></View>}
   </ScrollView>}
   <View style={[s.nav,{bottom:dockBottom}]}>{tabs.map(({label,Icon})=><Pressable key={label} accessibilityRole="tab" accessibilityState={{selected:tab===label}} accessibilityLabel={label} onPress={()=>setTab(label)} style={s.navItem}>{label==='Create'?<View style={s.create}><Gradient/><Icon size={29} color="#fff"/></View>:<Icon size={25} color={tab===label?C.purple:C.text} strokeWidth={1.8}/>}<Text numberOfLines={1} style={[s.navLabel,tab===label&&{color:C.purple}]}>{label==='Competition'?'Competitions':label}</Text>{tab===label&&label!=='Create'&&<View style={s.navIndicator}/>}</Pressable>)}</View>
  </View>
  <Modal visible={filterOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setFilterOpen(false)}><SafeAreaView style={s.modal}>
   <View style={s.modalHead}><View><Text style={s.pageTitle}>Refine your feed</Text><Text style={s.muted}>Find photography at every skill level.</Text></View><Pressable accessibilityLabel="Close filters" onPress={()=>setFilterOpen(false)}><X size={25} color={C.text}/></Pressable></View>
   <ScrollView contentContainerStyle={{padding:20,gap:20}}>{field('Photographer experience level',levels,'level')}{field('Photography genre',genres,'genre')}{field('Equipment',devices,'device')}{field('Editing style',edits,'edit')}<View style={s.section}><Text style={s.heading}>Sort by</Text><View style={s.wrap}>{['Recommended','Most liked'].map(v=><Chip key={v} label={v} active={draftSort===v} onPress={()=>setDraftSort(v)}/>)}</View></View></ScrollView>
   <View style={s.modalFooter}><Pressable onPress={()=>{setDraft(empty());setDraftSort('Recommended');}} style={s.secondary}><Text style={s.body}>Clear all</Text></Pressable><Pressable onPress={()=>{setFilters(draft);setSort(draftSort);setFilterOpen(false);}} style={[s.primary,{flex:1}]}><Text style={s.primaryText}>Apply filters</Text></Pressable></View>
  </SafeAreaView></Modal>
  <Modal visible={!!preview} animationType="fade" presentationStyle="fullScreen" onRequestClose={()=>setPreview(null)}>
   {preview&&<PhotoViewer topInset={insets.top} bottomInset={insets.bottom} key={preview.id} photo={preview} liked={liked.includes(preview.id)} saved={saved.includes(preview.id)} onLike={()=>like(preview.id)} onSave={()=>save(preview.id)} onClose={()=>setPreview(null)} comments={comments[preview.id]??[]} onComment={value=>{if(cloud){Alert.alert('Comments coming next','Live comments are not enabled in this beta.');return;}setComments(old=>({...old,[preview.id]:[...(old[preview.id]??[]),value]}));}}/>}
  </Modal>
  <Modal visible={walletOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setWalletOpen(false)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={s.pageTitle}>LensCoin wallet</Text><Pressable accessibilityLabel="Close wallet" onPress={()=>setWalletOpen(false)}><X size={25} color={C.text}/></Pressable></View><ScrollView contentContainerStyle={s.page}><View style={s.coinBar}><Text style={s.coinIcon}>LC</Text><View style={{flex:1}}><Text style={s.muted}>Available balance</Text><Text style={[s.rankTitle,{fontSize:30}]}>{coinBalance.toLocaleString()} LC</Text></View></View><Text style={s.muted}>{cloud?'Server-controlled wallet · Non-transferable, no cash value. Live competition spending is not enabled yet.':'Local demo wallet. Non-transferable, no cash value. Resets on restart.'}</Text><Text style={s.heading}>How to earn</Text><Text style={s.body}>100 LC welcome reward · Rank-up rewards · Verified competition placements.</Text><Text style={s.heading}>How to spend</Text><Text style={s.body}>Competition entry fees. Cosmetic upgrades, educational resources and other LensStore rewards are planned; they will never increase voting power.</Text><Text style={s.heading}>Transactions</Text>{transactions.map(t=><View key={t.id} style={s.walletRow}><Text style={[s.body,{flex:1}]}>{t.label}</Text><Text style={{color:t.amount>0?'#20866C':C.text,fontWeight:'700'}}>{t.amount>0?'+':''}{t.amount} LC</Text></View>)}<Text style={s.muted}>See Profile → Ranks &amp; perks for the full rank reward schedule.</Text></ScrollView></SafeAreaView></Modal>
  <Modal visible={ranksOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setRanksOpen(false)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={s.pageTitle}>Ranks & perks</Text><Pressable accessibilityLabel="Close ranks" onPress={()=>setRanksOpen(false)}><X size={25} color={C.text}/></Pressable></View><ScrollView contentContainerStyle={s.page}><RankCard progress={progression} photoCount={ownCount} wins={winCount}/><Text style={s.muted}>Ranks represent platform experience, not professional qualifications. Permissions listed are our planned unlocks; challenge drafts are available at Artisan and Visionary. Owners can create either type at any experience rank.</Text>{ranks.map((rank,i)=><View key={rank.name} style={s.compCard}><View style={s.inline}><View style={s.rankEmblem}><Award size={24} color={C.purple}/></View><View style={{flex:1}}><Text style={s.heading}>{i+1} · {rank.name}</Text><Text style={s.muted}>{rank.xp.toLocaleString()} XP · +{rank.coins} LC</Text></View><Text style={s.rankLinkText}>{i<=progression.index?'Unlocked':'Locked'}</Text></View><Text style={s.body}>{rank.perk}</Text></View>)}</ScrollView></SafeAreaView></Modal>
  <Modal visible={!!rewardCompetition} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setRewardCompetition(null)}><SafeAreaView style={s.modal}><View style={s.prizeHeader}><Text style={s.pageTitle}>Competition prizes</Text><Pressable accessibilityLabel="Close prize information" onPress={()=>setRewardCompetition(null)} style={s.iconButton}><X size={23} color={C.text}/></Pressable></View>{rewardCompetition&&<PrizeSummary competition={rewardCompetition} participants={exampleParticipants} onParticipants={setExampleParticipants}/>}</SafeAreaView></Modal>
  <Modal visible={hostOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setHostOpen(false)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={s.pageTitle}>Create challenge</Text><Pressable accessibilityLabel="Close challenge creator" onPress={()=>setHostOpen(false)}><X size={25} color={C.text}/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}><Text style={s.muted}>{isOwner?'Owner access · No rank requirement. ':''}{cloud?'Save a challenge draft to your account. Live publishing and entries are not yet enabled.':'Create a local draft.'}</Text><Text style={s.heading}>Challenge name</Text><TextInput style={s.formInput} value={hostTitle} onChangeText={setHostTitle} maxLength={80}/><Text style={s.heading}>Description and theme</Text><TextInput style={[s.formInput,{minHeight:100}]} multiline value={hostDescription} onChangeText={setHostDescription} maxLength={1000}/><Text style={s.heading}>Competition type</Text><View style={s.wrap}>{(['Standard','Flash'] as const).map(kind=><Chip key={kind} label={kind} active={hostKind===kind} onPress={()=>setHostKind(kind)}/>)}</View><Text style={s.heading}>Visibility</Text><View style={s.wrap}><Chip label="Private" active={hostVisibility==='Private'} onPress={()=>setHostVisibility('Private')}/><Chip label={canCreatePublic?'Public':'Public · Visionary required'} active={hostVisibility==='Public'} onPress={()=>{if(canCreatePublic)setHostVisibility('Public');else Alert.alert('Unlock Visionary first');}}/></View><Pressable style={s.primary} disabled={savingChallenge} onPress={saveChallenge}><Text style={s.primaryText}>{savingChallenge?'Saving…':'Save challenge draft'}</Text></Pressable></ScrollView></SafeAreaView></Modal>
  <Modal visible={profileEditing} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setProfileEditing(false)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={s.pageTitle}>Edit profile</Text><Pressable onPress={()=>setProfileEditing(false)} accessibilityLabel="Close profile editor"><X color={C.text} size={25}/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}><Text style={s.heading}>Display name</Text><TextInput style={s.formInput} value={draftName} onChangeText={setDraftName} maxLength={60}/><Text style={s.heading}>About you</Text><TextInput multiline style={[s.formInput,{minHeight:100}]} value={draftBio} onChangeText={setDraftBio} placeholder="Your photography journey" placeholderTextColor={C.muted} maxLength={500}/><Text style={s.heading}>Experience level</Text><RankCard progress={progression} photoCount={ownCount} wins={winCount}/><Text style={s.muted}>Experience is calculated from published photos and verified competition placements, not self-selected.</Text><Text style={s.muted}>{cloud?'Profile changes are saved to your account.':'Changes are local to this demo session.'}</Text><Pressable style={s.primary} disabled={savingProfile} onPress={saveProfile}><Text style={s.primaryText}>{savingProfile?'Saving…':'Save profile'}</Text></Pressable></ScrollView></SafeAreaView></Modal>
  <Modal visible={!!entryComp} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setEntryComp(null)}><SafeAreaView style={s.modal}><View style={s.modalHead}><Text style={[s.heading,{flex:1}]}>Choose an entry</Text><Pressable onPress={()=>setEntryComp(null)} accessibilityLabel="Close entries"><X color={C.text} size={24}/></Pressable></View><ScrollView contentContainerStyle={s.page}><Text style={s.muted}>{entryComp} · Local demo submission</Text>{photos.filter(p=>p.own).map(p=><Pressable key={p.id} style={s.resultRow} onPress={()=>{if(entryComp)setEntries(old=>({...old,[entryComp]:p.id}));setEntryComp(null);}}><View style={s.resultPhoto}><FeedImage uri={p.uri}/></View><Text style={[s.heading,{flex:1}]}>{p.title}</Text><Check color={C.purple} size={22}/></Pressable>)}{!photos.some(p=>p.own)&&<><Text style={s.heading}>No portfolio photographs yet</Text><Text style={s.muted}>Publish your own photograph before entering a competition.</Text><Pressable style={s.primary} onPress={()=>{setEntryComp(null);setTab('Create');}}><Text style={s.primaryText}>Create a post</Text></Pressable></>}</ScrollView></SafeAreaView></Modal>
 </SafeAreaView>;
}
function PrizeSummary({competition,participants,onParticipants}:{competition:Competition;participants:number;onParticipants:(value:number)=>void}){
 const fee=competition.fee;
 const [showRules,setShowRules]=useState(false);
 const cutoff=rewardCutoff(participants);
 const pool=participants*fee;
 const rows:{first:number;last:number;coins:number;xp:number}[]=[];
 for(const p of prizeDistribution(participants,fee)){
  const prev=rows[rows.length-1];
  if(prev&&prev.last>=4&&prev.last===p.place-1&&prev.coins===p.coins&&prev.xp===p.xp)prev.last=p.place;
  else rows.push({first:p.place,last:p.place,coins:p.coins,xp:p.xp});
 }
 return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.prizePage}>
  <Text style={s.muted}>{competition.title} · {fee} LC entry · Demo estimate</Text>
  <View style={s.prizeSummary}><View style={{flex:1,gap:3}}><Text style={s.muted}>{cutoff?'Prize pool':'Fees refunded'}</Text><Text style={s.prizeTotal}>{pool.toLocaleString()} <Text style={s.prizeUnit}>LC</Text></Text></View><View style={s.prizeSplit}/><View style={{flex:1,gap:3,alignItems:'flex-end'}}><Text style={s.muted}>Rewarded</Text><Text style={s.prizeTotal}>{cutoff?'Top '+cutoff:'None'}</Text></View></View>
  <View style={s.prizeSelector}><Text style={s.body}>Example entrants</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:6,paddingRight:2}}>{[10,11,21,31,41,51,60,100,200].map(n=><Pressable key={n} accessibilityRole="button" accessibilityState={{selected:participants===n}} onPress={()=>onParticipants(n)} style={[s.prizeChoice,participants===n&&s.prizeChoiceActive]}><Text style={[s.prizeChoiceText,participants===n&&{color:'#fff'}]}>{n}</Text></Pressable>)}</ScrollView></View>
  {cutoff>0?<><View style={s.prizeTableHeader}><Text style={[s.muted,{flex:1}]}>Placement</Text><Text style={[s.muted,s.prizeColumn]}>XP</Text><Text style={[s.muted,s.prizeColumn]}>LensCoins</Text></View>{rows.map(p=><View key={p.first} style={s.prizeTableRow}><View style={{flex:1,flexDirection:'row',alignItems:'center',gap:9}}>{p.first<=3?<View style={[s.prizeMedal,{backgroundColor:['#FBEDC8','#EDEEF2','#F3E2D6'][p.first-1]}]}><Trophy size={15} color={['#A97716','#777F90','#AD704A'][p.first-1]}/></View>:<View style={{width:29}}/>}<Text style={[s.body,p.first<=3&&{fontWeight:'700'}]}>{p.first===p.last?'#'+p.first:p.first+'–'+p.last}</Text></View><Text style={[s.body,s.prizeColumn]}>+{p.xp}</Text><Text style={[s.rankLinkText,s.prizeColumn]}>{p.coins.toLocaleString()} LC</Text></View>)}<Text style={s.muted}>Rewards are per photographer, not per placement group.</Text></>:<View style={s.profileEmpty}><Text style={s.heading}>Minimum 11 entrants required</Text><Text style={s.muted}>If the minimum is not reached, the competition is cancelled and entry fees are refunded.</Text></View>}
  <Pressable onPress={()=>setShowRules(v=>!v)} accessibilityRole="button" accessibilityState={{expanded:showRules}} style={s.prizeRules}><Text style={s.rankLinkText}>How rewards work</Text><Text style={s.muted}>{showRules?'−':'+'}</Text></Pressable>
  {showRules&&<View style={{gap:7}}>{[11,21,31,41,51].map(n=><View key={n} style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={s.muted}>{n}+ eligible entrants</Text><Text style={s.body}>Top {rewardCutoff(n)}</Text></View>)}<Text style={s.muted}>Fewer than 11 entrants: cancellation and refunds. Live rewards require verified final results.</Text></View>}
 </ScrollView>;
}
function MetadataRows({metadata,dark=false}:{metadata:PhotoMetadata;dark?:boolean}){
 const rows=Object.entries(metadataLabels).flatMap(([key,label])=>{const value=metadata[key as keyof PhotoMetadata];return value?[{key,label,value}]:[];});
 const primary=dark?'#FFFFFF':C.text;const secondary=dark?'#E2DFEB':C.muted;
 return <View style={{gap:6}}>{rows.length?rows.map(row=><View key={row.key} style={{flexDirection:'row',justifyContent:'space-between',gap:12,paddingVertical:4}}><Text style={{flex:1,color:secondary,fontSize:12}}>{row.label}</Text><Text style={{flex:1,color:primary,fontSize:13,fontWeight:'600',textAlign:'right'}}>{row.value}</Text></View>):<Text style={{color:secondary,fontSize:12}}>No camera settings available for this photograph.</Text>}{!metadata.editingSoftware&&<Text style={{color:secondary,fontSize:12}}>Editing software: not recorded</Text>}</View>;
}
function PhotoViewer({photo,liked,saved,onLike,onSave,onClose,comments,onComment,topInset,bottomInset}:{photo:Photo;liked:boolean;saved:boolean;onLike:()=>void;onSave:()=>void;onClose:()=>void;comments:string[];onComment:(value:string)=>void;topInset:number;bottomInset:number}){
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
 return <View style={v.root}><StatusBar barStyle="light-content"/><Image source={{uri:photo.uri}} blurRadius={40} resizeMode="cover" style={StyleSheet.absoluteFill}/><View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(12,10,26,0.64)'}]}/><SafeAreaView edges={['left','right']} style={[v.safe,{paddingTop:Math.max(topInset,44),paddingBottom:Math.max(bottomInset,12)}]}>
  <View style={v.top}><Pressable onPress={onClose} accessibilityLabel="Close full-screen photograph" style={v.circle}><X color="#fff" size={25}/></Pressable><View style={v.topText}><Text numberOfLines={1} style={v.author}>{photo.author}</Text><Text style={v.small}>{photo.genre} · {photo.level}</Text></View><Pressable accessibilityLabel="Share photograph" onPress={share} style={v.circle}><Share2 size={21} color="#fff"/></Pressable></View>
  <View style={v.stage} onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;setStage(old=>old.width===w&&old.height===h?old:{width:w,height:h});}}>
   <ScrollView key={attempt} style={{flex:1}} contentContainerStyle={{flexGrow:1,alignItems:'center',justifyContent:'center'}} minimumZoomScale={1} maximumZoomScale={4} bouncesZoom centerContent showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
    {failed?<Pressable style={v.failed} onPress={()=>{setFailed(false);setAttempt(x=>x+1);}}><Camera size={30} color="#fff"/><Text style={v.author}>Image unavailable</Text><Text style={v.small}>Tap to retry</Text></Pressable>:<Pressable accessibilityLabel="Toggle photo information" onPress={()=>setShowControls(x=>!x)}><Image key={attempt} source={{uri:photo.uri}} resizeMode="contain" onLoad={e=>{const {width:w,height:h}=e.nativeEvent.source;if(w>0&&h>0)setRatio(w/h);}} onError={()=>setFailed(true)} style={{width:fitWidth,height:fitHeight}}/></Pressable>}
   </ScrollView>
  </View>
  {showControls&&<View style={v.bottom}><View style={v.titleRow}><View style={{flex:1,gap:4}}><Text numberOfLines={2} style={v.title}>{photo.title}</Text><Text style={v.small}>Pinch to zoom · Tap photo to hide details</Text></View><Pressable style={v.circle} onPress={()=>setDetails(x=>!x)} accessibilityLabel="Toggle photograph information">{details?<ChevronDown size={24} color="#fff"/>:<Info size={23} color="#fff"/>}</Pressable></View><View style={v.actions}><Pressable style={v.action} accessibilityLabel={liked?'Unlike':'Like'} onPress={onLike}><Heart size={23} color={liked?'#E4AEFF':'#fff'} fill={liked?'#E4AEFF':'transparent'}/><Text style={v.actionText}>{count(photo.likes+(liked?1:0))}</Text></Pressable><Pressable style={v.action} onPress={()=>setDetails(true)}><MessageCircle size={23} color="#fff"/><Text style={v.actionText}>{comments.length}</Text></Pressable><Pressable style={v.action} onPress={onSave}><Bookmark size={23} color="#fff" fill={saved?'#fff':'transparent'}/><Text style={v.actionText}>{saved?'Saved':'Save'}</Text></Pressable></View>{details&&<ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight:190}} contentContainerStyle={{gap:10,paddingBottom:6}}>{!!photo.description&&<Text style={v.author}>{photo.description}</Text>}<View style={v.tags}>{[photo.genre,photo.level,photo.device,photo.edit].map((t,i)=><View key={i} style={v.tag}><Text style={v.small}>{t}</Text></View>)}</View><Text style={v.author}>Camera details</Text><MetadataRows metadata={photo.metadata??{}} dark/><Text style={v.author}>Comments · Local preview</Text>{comments.map((c,i)=><Text key={i} style={v.small}>You · {c}</Text>)}<View style={v.commentRow}><TextInput style={v.commentInput} value={comment} onChangeText={setComment} placeholder="Add constructive feedback…" placeholderTextColor="#C9C4D8" maxLength={500}/><Pressable accessibilityLabel="Post local comment" onPress={()=>{if(comment.trim()){onComment(comment.trim());setComment('');}}}><Text style={v.actionText}>Post</Text></Pressable></View></ScrollView>}</View>}
 </SafeAreaView></View>;
}
const v=StyleSheet.create({root:{flex:1,backgroundColor:'#100E1B'},safe:{flex:1},top:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:6,gap:12},topText:{flex:1,alignItems:'center',gap:3},circle:{width:44,height:44,borderRadius:22,backgroundColor:'rgba(255,255,255,0.14)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.24)'},author:{color:'#fff',fontSize:15,fontWeight:'600'},small:{color:'#E2DFEB',fontSize:12},stage:{flex:1,minHeight:0,justifyContent:'center'},failed:{minHeight:180,alignItems:'center',justifyContent:'center',gap:10},bottom:{marginHorizontal:12,marginBottom:8,padding:15,borderRadius:23,backgroundColor:'rgba(15,13,28,0.60)',borderColor:'rgba(255,255,255,0.18)',borderWidth:1,gap:12},titleRow:{flexDirection:'row',alignItems:'center',gap:12},title:{fontSize:24,fontWeight:'700',color:'#fff'},actions:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},action:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:7,paddingHorizontal:5},actionText:{color:'#fff',fontSize:14,fontWeight:'600'},tags:{flexDirection:'row',flexWrap:'wrap',gap:6},tag:{borderWidth:1,borderColor:'rgba(255,255,255,0.25)',borderRadius:18,paddingVertical:6,paddingHorizontal:10},commentRow:{flexDirection:'row',alignItems:'center',gap:10},commentInput:{flex:1,color:'#fff',padding:10,borderWidth:1,borderColor:'rgba(255,255,255,0.3)',borderRadius:13}});
function AccountGate(){
 const [session,setSession]=useState<Session|null>(null);
 const [ready,setReady]=useState(!cloudConfigured);
 const [error,setError]=useState('');
 useEffect(()=>{
  if(!supabase)return;
  const db=supabase;let alive=true;
  const stop=attachAuthRefresh();
  const {data:{subscription}}=db.auth.onAuthStateChange((_event,next)=>{if(alive){setSession(next);setReady(true);}});
  void db.auth.getSession().then(({data,error})=>{if(alive){if(error)setError(error.message);setSession(data.session);setReady(true);}}).catch(e=>{if(alive){setError(String(e));setReady(true);}});
  return ()=>{alive=false;subscription.unsubscribe();stop();};
 },[]);
 if(!ready)return <SafeAreaView style={s.authPage}><ActivityIndicator size="large" color={C.purple}/><Text style={s.muted}>Opening AtlasLens…</Text></SafeAreaView>;
 if(cloudConfigured&&!session)return <AuthScreen initialError={error}/>;
 return <AppScreen key={session?.user.id??'demo'} session={session}/>;
}
function AuthScreen({initialError}:{initialError:string}){
 const [mode,setMode]=useState<'login'|'register'>('login');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState(initialError);
 async function submit(){
  if(busy)return;
  if(!email.trim()||password.length<8){setMessage('Enter your email and a password of at least 8 characters.');return;}
  setBusy(true);setMessage('');
  try{
   const db=getClient();
   if(mode==='register'){const {data,error}=await db.auth.signUp({email:email.trim().toLowerCase(),password});if(error)throw error;if(!data.session){setMessage('Check your email to confirm your account, then sign in.');setMode('login');}}
   else{const {error}=await db.auth.signInWithPassword({email:email.trim().toLowerCase(),password});if(error)throw error;}
  }catch(e){setMessage(e instanceof Error?e.message:'Authentication failed. Try again.');}finally{setBusy(false);}
 }
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><StatusBar barStyle="dark-content"/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.authPage}><View style={s.authBrand}><BrandMark/><Text style={s.brand}>AtlasLens</Text></View><Text style={s.pageTitle}>{mode==='login'?'Welcome back':'Join AtlasLens'}</Text><Text style={s.muted}>{mode==='login'?'Sign in to your photography space.':'Build your portfolio and start with 100 LensCoins.'}</Text><TextInput style={s.formInput} value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"/><TextInput style={s.formInput} value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" autoComplete={mode==='register'?'new-password':'current-password'}/>{!!message&&<Text style={s.muted} accessibilityLiveRegion="polite">{message}</Text>}<Pressable disabled={busy} onPress={submit} style={[s.primary,busy&&{opacity:.55}]}><Text style={s.primaryText}>{busy?'Please wait…':mode==='login'?'Sign in':'Create account'}</Text></Pressable><Pressable onPress={()=>{setMode(v=>v==='login'?'register':'login');setMessage('');}}><Text style={[s.rankLinkText,{textAlign:'center'}]}>{mode==='login'?'New to AtlasLens? Create an account':'Already have an account? Sign in'}</Text></Pressable></ScrollView></SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><AccountGate/></SafeAreaProvider>;}
const s=StyleSheet.create({
 autoMetadata:{paddingVertical:12,gap:10,borderTopWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line},
 authPage:{flexGrow:1,justifyContent:'center',padding:24,gap:16,backgroundColor:C.bg},authBrand:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:16},cloudNotice:{paddingHorizontal:14,paddingVertical:8,gap:4,backgroundColor:'#F7F2FE'},cloudRefresh:{alignSelf:'flex-end',paddingHorizontal:14,paddingVertical:5},accountActions:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:8,paddingVertical:12},
 prizeHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,paddingVertical:8,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},prizePage:{padding:16,gap:12,paddingBottom:24},prizeSummary:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:12,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},prizeTotal:{fontSize:25,fontWeight:'800',color:C.text},prizeUnit:{fontSize:16,color:C.purple,fontWeight:'700'},prizeSplit:{width:1,height:35,backgroundColor:C.line},prizeSelector:{gap:8},prizeChoice:{minWidth:36,height:34,borderRadius:17,backgroundColor:'#F3F2F7',alignItems:'center',justifyContent:'center',paddingHorizontal:10},prizeChoiceActive:{backgroundColor:C.purple},prizeChoiceText:{fontSize:13,fontWeight:'600',color:C.text},prizeTableHeader:{flexDirection:'row',alignItems:'center',paddingVertical:6,borderBottomWidth:1,borderBottomColor:C.line},prizeColumn:{width:78,textAlign:'right',fontVariant:['tabular-nums']},prizeTableRow:{flexDirection:'row',alignItems:'center',minHeight:39,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},prizeMedal:{width:29,height:29,borderRadius:15,alignItems:'center',justifyContent:'center'},prizeRules:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:9},
 sectionTop:{flexDirection:'row',alignItems:'center',gap:8},miniWallet:{marginLeft:'auto',flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:9,minHeight:38,borderRadius:19,backgroundColor:'#FFF7E4'},miniCoin:{backgroundColor:'#F9DF96',color:'#855C17',fontSize:10,fontWeight:'800',width:25,height:25,lineHeight:25,textAlign:'center',borderRadius:13,overflow:'hidden'},miniBalance:{color:'#805718',fontWeight:'700',fontSize:14},miniHost:{width:40,height:40,alignItems:'center',justifyContent:'center',borderRadius:20,backgroundColor:'#F3EFFA'},segmentRow:{flexDirection:'row',borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line,gap:8},segment:{flex:1,alignItems:'center',paddingVertical:12,borderBottomWidth:2,borderBottomColor:'transparent'},segmentActive:{borderBottomColor:C.purple},segmentText:{color:C.muted,fontSize:14,fontWeight:'500'},segmentTextActive:{color:C.purple,fontWeight:'700'},minGenre:{width:'31.5%',minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,backgroundColor:'#F6F5F9',borderRadius:10,paddingHorizontal:4},minGenreText:{fontSize:12,color:C.text,fontWeight:'500',flexShrink:1},minCompetition:{gap:10,paddingBottom:16,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},compPhoto:{height:150,borderRadius:12,overflow:'hidden',backgroundColor:'#F2F1F5'},compPhotoCaption:{position:'absolute',bottom:10,left:12,right:12},tierTag:{position:'absolute',top:10,left:10,backgroundColor:'rgba(255,255,255,.92)',borderRadius:5,paddingHorizontal:8,paddingVertical:4},tierTagText:{fontSize:11,fontWeight:'700',color:C.text},compMeta:{flexDirection:'row',alignItems:'center',gap:10},smallPrimary:{backgroundColor:C.accent,borderRadius:8,paddingHorizontal:12,minHeight:40,justifyContent:'center',alignItems:'center'},prizeLink:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:4},minProfile:{paddingHorizontal:4,paddingTop:12,gap:14,marginBottom:12},profileQuick:{flexDirection:'row',alignItems:'center',gap:12},quickItem:{flex:1,flexDirection:'row',alignItems:'center',gap:8,paddingVertical:5},quickTitle:{fontSize:13,fontWeight:'700',color:C.text},quickDivider:{width:1,height:43,backgroundColor:C.line},profileEmpty:{alignItems:'center',gap:9,paddingVertical:32},
 coinBar:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'#FFF7E4',borderColor:'#EEDDB2',borderWidth:1,borderRadius:18,padding:14},coinIcon:{width:42,height:42,borderRadius:21,backgroundColor:'#F7D77D',borderWidth:2,borderColor:'#DBA943',color:'#82540B',textAlign:'center',textAlignVertical:'center',lineHeight:38,fontSize:13,fontWeight:'800',overflow:'hidden'},walletRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:11,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},
 rankCard:{backgroundColor:C.panel,borderWidth:1,borderColor:'#E5DDF9',borderRadius:20,padding:15,gap:10},rankHeader:{flexDirection:'row',alignItems:'center',gap:10},rankEmblem:{height:46,width:46,borderRadius:15,backgroundColor:'#F0E7FE',alignItems:'center',justifyContent:'center'},rankCaption:{fontSize:9,fontWeight:'700',letterSpacing:.7,color:C.muted},rankTitle:{fontSize:20,fontWeight:'800',color:C.text},rankXP:{fontSize:14,fontWeight:'700',color:C.purple},rankTrack:{height:5,borderRadius:5,backgroundColor:'#EEE9F8',overflow:'hidden'},rankFill:{height:'100%',borderRadius:5,overflow:'hidden',backgroundColor:C.accent},rankSources:{flexDirection:'row',justifyContent:'space-between',gap:8,flexWrap:'wrap'},rankLink:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderTopWidth:1,borderTopColor:C.line,paddingTop:6},rankLinkText:{fontSize:13,fontWeight:'600',color:C.purple},publishReward:{backgroundColor:'#F0E7FE',borderRadius:16,padding:14,flexDirection:'row',alignItems:'center',gap:10},
 stepRow:{flexDirection:'row',alignItems:'center',gap:9},stepBadge:{color:C.purple,fontSize:15,fontWeight:'700',backgroundColor:'#EFE7FE',paddingHorizontal:11,paddingVertical:6,borderRadius:10},formInput:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:15,color:C.text,padding:13,fontSize:15},compBanner:{position:'relative',overflow:'hidden',borderRadius:20,padding:18,flexDirection:'row',alignItems:'center',gap:12},profileHero:{marginTop:8,backgroundColor:C.panel,borderRadius:20,borderWidth:1,borderColor:C.line,padding:14,gap:10,marginBottom:14},profileCover:{height:86,borderRadius:15,overflow:'hidden',justifyContent:'center',alignItems:'center'},profileCoverText:{fontSize:11,fontWeight:'700',letterSpacing:2,color:'#fff'},profileIdentity:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},profileStats:{flexDirection:'row',borderTopWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:C.line,paddingVertical:10},profileStat:{flex:1,alignItems:'center',gap:3},statValue:{fontSize:19,fontWeight:'700',color:C.text},
 scroll:{flex:1,minHeight:0},discoverPage:{paddingHorizontal:11,paddingTop:14,gap:14},discoverIntro:{gap:6},discoverSearchRow:{flexDirection:'row',alignItems:'center',gap:9},discoverSearch:{flex:1,minHeight:46,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,borderRadius:17,backgroundColor:C.panel,borderWidth:1,borderColor:C.line},discoverInput:{flex:1,minWidth:0,color:C.text,fontSize:14,paddingVertical:10},discoverSection:{gap:12},discoverHeading:{gap:4},genreGrid:{flexDirection:'row',flexWrap:'wrap',gap:9},genreCard:{width:'31.5%',height:94,borderRadius:16,overflow:'hidden',backgroundColor:C.accent,justifyContent:'flex-end'},genreLabel:{padding:8,flexDirection:'row',alignItems:'center',gap:4},genreText:{color:'#fff',fontSize:12,fontWeight:'700',flexShrink:1},skillCard:{backgroundColor:C.panel,paddingHorizontal:4},skillRow:{flexDirection:'row',alignItems:'center',gap:12,minHeight:44,paddingVertical:7},skillDivider:{borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},skillNumber:{height:34,width:34,borderRadius:12,backgroundColor:'#F0E8FF',justifyContent:'center',alignItems:'center'},skillNumberText:{color:C.purple,fontSize:15,fontWeight:'700'},skillArrow:{fontSize:26,color:C.purple},highlightCard:{width:152,gap:5},highlightPhoto:{height:130,borderRadius:15,overflow:'hidden',backgroundColor:'#EAE8F1'},resultRow:{flexDirection:'row',alignItems:'center',gap:12,padding:10,borderRadius:17,backgroundColor:C.panel,borderColor:C.line,borderWidth:1},resultPhoto:{width:83,height:83,borderRadius:12,overflow:'hidden',backgroundColor:'#EAE8F1'},
 safe:{flex:1,backgroundColor:C.bg},shell:{flex:1,width:'100%',maxWidth:700,alignSelf:'center'},
 header:{height:56,flexShrink:0,backgroundColor:C.bg,zIndex:2,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:12},inline:{flexDirection:'row',alignItems:'center',gap:5},brand:{color:C.text,fontSize:23,fontWeight:'800',letterSpacing:-.8},brandSub:{color:C.muted,fontSize:7,letterSpacing:1,marginTop:1},
 avatar:{height:38,width:38,borderRadius:40,borderColor:'#D8C6FB',borderWidth:1.5,backgroundColor:'#F0E9FE',alignItems:'center',justifyContent:'center'},iconButton:{width:40,height:44,alignItems:'center',justifyContent:'center'},
 filterRow:{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:11,paddingTop:4,paddingBottom:12},filterButton:{width:44,height:44,borderRadius:22,overflow:'hidden',backgroundColor:C.accent,justifyContent:'center',alignItems:'center'},dot:{position:'absolute',right:4,top:4,width:9,height:9,borderRadius:5,backgroundColor:'#fff'},
 chip:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,paddingHorizontal:13,minHeight:42,paddingVertical:9,borderRadius:24,borderColor:C.line,borderWidth:1,backgroundColor:'rgba(255,255,255,0.82)',overflow:'hidden'},chipActive:{borderColor:C.purple,backgroundColor:C.accent},chipText:{color:C.text,fontSize:13,fontWeight:'500'},filterInfo:{color:C.muted,fontSize:12,marginHorizontal:14,marginBottom:8},
 feed:{paddingHorizontal:11,paddingBottom:102},masonry:{flexDirection:'row',gap:8,justifyContent:'center'},tile:{backgroundColor:'#EAE8F1',borderRadius:12,overflow:'hidden'},photoGradient:{position:'absolute',bottom:0,left:0,right:0,height:72},tileBottom:{position:'absolute',bottom:0,left:0,right:0,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:11,paddingVertical:12},tileText:{color:'#fff',fontSize:13,fontWeight:'600'},imagePlaceholder:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',gap:8,backgroundColor:'#EAE8F1'},retry:{padding:8},
 nav:{position:'absolute',left:12,right:12,zIndex:50,flexDirection:'row',alignItems:'center',justifyContent:'space-around',backgroundColor:'rgba(255,255,255,0.88)',borderWidth:1,borderColor:'rgba(255,255,255,0.85)',borderRadius:30,paddingVertical:7,paddingHorizontal:4,shadowColor:'#4E387B',shadowOpacity:.16,shadowRadius:14,shadowOffset:{width:0,height:4},elevation:12},navItem:{flex:1,alignItems:'center',justifyContent:'center',gap:3,minHeight:51},navLabel:{color:C.text,fontSize:10,fontWeight:'500'},navIndicator:{position:'absolute',bottom:-1,width:16,height:2,borderRadius:3,backgroundColor:C.purple},create:{width:41,height:41,backgroundColor:C.accent,borderRadius:25,overflow:'hidden',justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:'#AD79F8'},
 page:{padding:14,gap:12,paddingBottom:102},pageTitle:{fontSize:23,fontWeight:'700',color:C.text},heading:{fontSize:16,fontWeight:'600',color:C.text},body:{fontSize:15,color:C.text},muted:{fontSize:13,color:C.muted,lineHeight:19},section:{gap:10},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},input:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:13,color:C.text,fontSize:15,padding:13,marginHorizontal:14,marginBottom:10},
 upload:{height:200,backgroundColor:C.panel,borderRadius:18,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center',gap:10,overflow:'hidden'},
 primary:{backgroundColor:C.accent,borderRadius:10,minHeight:44,alignItems:'center',justifyContent:'center',padding:13},primaryText:{color:'#fff',fontWeight:'700',fontSize:15},secondary:{flexDirection:'row',gap:8,backgroundColor:C.panel,borderRadius:10,padding:10,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.line},
 modal:{flex:1,backgroundColor:C.bg},modalHead:{padding:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,borderBottomWidth:1,borderBottomColor:C.line},modalFooter:{flexDirection:'row',padding:18,gap:12,borderTopWidth:1,borderTopColor:C.line},
 empty:{paddingVertical:70,alignItems:'center',gap:12},profile:{alignItems:'center',padding:22,gap:12},compCard:{padding:12,borderRadius:19,backgroundColor:C.panel,gap:11,borderWidth:1,borderColor:C.line},compImage:{height:155,justifyContent:'flex-end'},compShade:{padding:12,backgroundColor:'rgba(0,0,0,.4)',borderBottomLeftRadius:15,borderBottomRightRadius:15},compTitle:{fontSize:21,color:'#fff',fontWeight:'700'}
});
