import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { progression, type WalletTransaction } from './economy';
import { AppState } from 'react-native';
import type { PhotoMetadata } from './metadata';

const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloudConfigured=Boolean(url&&key);
export const supabase=cloudConfigured?createClient(url!,key!,{
 auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}
}):null;
export function getClient():SupabaseClient {
 if(!supabase)throw new Error('Supabase is not configured.');
 return supabase;
}
export function attachAuthRefresh(){
 if(!supabase)return ()=>{};
 const client=supabase;
 if(AppState.currentState==='active')client.auth.startAutoRefresh();
 const sub=AppState.addEventListener('change',state=>{if(state==='active')client.auth.startAutoRefresh();else client.auth.stopAutoRefresh();});
 return ()=>{sub.remove();client.auth.stopAutoRefresh();};
}
export type { Session };
export type CloudPhoto={id:string;uri:string;title:string;description:string;author:string;genre:string;level:string;device:string;edit:string;ratio:number;likes:number;own:boolean;metadata?:PhotoMetadata};
export type ChallengeDraft={id:string;title:string;description:string;visibility:string;kind:string};
export type Snapshot={
 isOwner:boolean;
 challengeDrafts:ChallengeDraft[];
 profile:{display_name:string;bio:string};
 progress:{photo_count:number;competition_xp:number;wins:number;xp:number};
 transactions:WalletTransaction[];
 photos:CloudPhoto[];
 liked:string[];
 saved:string[];
};
type FeedRow={id:string;user_id:string;storage_path:string;title:string;description:string;author:string;author_xp:number;genre:string;device:string;edit:string;ratio:number;likes:number};
export async function loadSnapshot(userId:string):Promise<Snapshot>{
 const db=getClient();
 const [profile,progress,ledger,feed,likes,saves,role,drafts]=await Promise.all([
  db.from('profiles').select('display_name,bio').eq('id',userId).single(),
  db.from('account_progress').select('photo_count,competition_xp,wins,xp').eq('user_id',userId).single(),
  db.from('lenscoin_ledger').select('id,label,amount').eq('user_id',userId).order('created_at',{ascending:false}),
  db.rpc('atlas_feed',{p_limit:100,p_offset:0}),
  db.from('photo_likes').select('photo_id').eq('user_id',userId),
  db.from('photo_saves').select('photo_id').eq('user_id',userId),
  db.from('account_roles').select('role').eq('user_id',userId).maybeSingle(),
  db.from('challenge_drafts').select('id,title,description,visibility,kind').eq('host_id',userId).order('created_at',{ascending:false})
 ]);
 for(const result of [profile,progress,ledger,feed,likes,saves,role,drafts])if(result.error)throw new Error(result.error.message);
 const rows=(feed.data??[]) as FeedRow[];
 const liked=(likes.data??[]).map(r=>r.photo_id as string);
 const meta=rows.length?await db.from('photos').select('id,metadata').in('id',rows.map(r=>r.id)):null;
 if(meta?.error)throw new Error(meta.error.message);
 const metadata=new Map((meta?.data??[]).map(r=>[r.id as string,r.metadata as PhotoMetadata]));
 const paths=rows.map(r=>r.storage_path);
 const signed=paths.length?await db.storage.from('photographs').createSignedUrls(paths,3600):null;
 if(signed?.error)throw new Error(signed.error.message);
 const links=new Map((signed?.data??[]).map(x=>[x.path,x.signedUrl]));
 return {
  isOwner:role.data?.role==='owner',challengeDrafts:(drafts.data??[]) as ChallengeDraft[],
  profile:profile.data as Snapshot['profile'],progress:progress.data as Snapshot['progress'],
  transactions:(ledger.data??[]) as WalletTransaction[],
  photos:rows.flatMap(r=>{const uri=links.get(r.storage_path);if(!uri)return [];return [{id:r.id,uri,title:r.title,description:r.description,author:r.author,genre:r.genre,level:progression(0,r.author_xp).rank,device:r.device,edit:r.edit,ratio:r.ratio,likes:Math.max(0,Number(r.likes)-(liked.includes(r.id)?1:0)),own:r.user_id===userId,metadata:metadata.get(r.id)??{}}];}),
  liked,saved:(saves.data??[]).map(r=>r.photo_id as string)
 };
}
function decodeBase64(value:string):ArrayBuffer {
 const raw=atob(value);const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes.buffer;
}
// The picker returns JPEG data. Remove metadata-bearing APP segments and comments
// from that JPEG before upload; retain JFIF, ICC colour profile and Adobe colour
// transform. Retain only the orientation value from EXIF to avoid rotated images.
function stripJpegMetadata(buffer:ArrayBuffer):ArrayBuffer {
 const b=new Uint8Array(buffer);
 if(b[0]!==255||b[1]!==216)throw new Error('Unsupported photo encoding. Export as JPEG and try again.');
 const chunks:Uint8Array[]=[b.slice(0,2)];let i=2,orientation=1;
 const orientationOf=(s:Uint8Array)=>{
  try{
   if(s.length<14||String.fromCharCode(...s.slice(0,6))!=='Exif\0\0')return 1;
   const d=new DataView(s.buffer,s.byteOffset+6,s.byteLength-6);
   const little=d.getUint16(0)===0x4949;
   if(!little&&d.getUint16(0)!==0x4d4d)return 1;
   if(d.getUint16(2,little)!==42)return 1;
   const offset=d.getUint32(4,little),count=d.getUint16(offset,little);
   for(let j=0;j<count;j++){const pos=offset+2+j*12;if(d.getUint16(pos,little)===274&&d.getUint16(pos+2,little)===3&&d.getUint32(pos+4,little)===1){const n=d.getUint16(pos+8,little);return n>=1&&n<=8?n:1;}}
  }catch{return 1;}return 1;
 };
 while(i<b.length){
  if(b[i]!==255)throw new Error('Invalid JPEG header');
  const start=i;while(b[i]===255)i++;const marker=b[i++];
  if(marker===0xda){
   if(orientation!==1){const exif=new Uint8Array([255,225,0,34,69,120,105,102,0,0,73,73,42,0,8,0,0,0,1,0,18,1,3,0,1,0,0,0,orientation,0,0,0,0,0,0,0]);chunks.splice(1,0,exif);}
   chunks.push(b.slice(start));break;
  }
  if(marker===0xd9){chunks.push(b.slice(start,i));break;}
  if(i+2>b.length)throw new Error('Invalid JPEG segment');
  const len=(b[i]<<8)|b[i+1];const end=i+len;if(len<2||end>b.length)throw new Error('Invalid JPEG segment');
  const payload=b.subarray(i+2,end);
  if(marker===0xe1){const value=orientationOf(payload);if(value!==1)orientation=value;}
  const icc=marker===0xe2&&String.fromCharCode(...payload.slice(0,12))==='ICC_PROFILE\0';
  if(marker!==0xfe&&(!(marker>=0xe0&&marker<=0xef)||marker===0xe0||marker===0xee||icc))chunks.push(b.slice(start,end));
  i=end;
 }
 const result=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let at=0;for(const c of chunks){result.set(c,at);at+=c.length;}
 return result.buffer;
}
export async function publishCloudPhoto(userId:string,path:string,base64:string,data:{title:string;description:string;genre:string;device:string;edit:string;ratio:number;metadata:PhotoMetadata}){
 const db=getClient();
 if(!path.startsWith(userId+'/'))throw new Error('Invalid upload path');
 const body=stripJpegMetadata(decodeBase64(base64));
 if(body.byteLength>15*1024*1024)throw new Error('Photo exceeds 15 MB. Choose a smaller image.');
 const upload=await db.storage.from('photographs').upload(path,body,{contentType:'image/jpeg',upsert:false});
 // A retry can reuse a previously uploaded path; the RPC itself is idempotent.
 if(upload.error&&!/already exists|duplicate/i.test(upload.error.message))throw new Error(upload.error.message);
 const result=await db.rpc('atlas_publish_photo_metadata',{p_path:path,p_title:data.title,p_description:data.description,p_genre:data.genre,p_device:data.device,p_edit:data.edit,p_ratio:data.ratio,p_metadata:data.metadata});
 if(result.error)throw new Error(result.error.message);
 return result.data as string;
}
export async function updateCloudProfile(userId:string,displayName:string,bio:string){
 const {error}=await getClient().from('profiles').update({display_name:displayName,bio}).eq('id',userId);
 if(error)throw new Error(error.message);
}
export async function setCloudReaction(userId:string,photoId:string,type:'like'|'save',active:boolean){
 const table=type==='like'?'photo_likes':'photo_saves';
 const db=getClient();
 const result=active?await db.from(table).insert({user_id:userId,photo_id:photoId}):await db.from(table).delete().eq('user_id',userId).eq('photo_id',photoId);
 if(result.error&&!(active&&result.error.code==='23505'))throw new Error(result.error.message);
}

export async function createChallengeDraft(data:{title:string;description:string;visibility:string;kind:string}):Promise<string>{
 const {data:id,error}=await getClient().rpc('atlas_create_challenge_draft',{p_title:data.title,p_description:data.description,p_visibility:data.visibility,p_kind:data.kind});
 if(error)throw new Error(error.message);
 return id as string;
}
