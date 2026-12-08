import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { progression, type WalletTransaction } from './economy';
import { AppState } from 'react-native';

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
export type CloudPhoto={id:string;uri:string;title:string;description:string;author:string;genre:string;level:string;device:string;edit:string;ratio:number;likes:number;own:boolean};
export type Snapshot={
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
 const [profile,progress,ledger,feed,likes,saves]=await Promise.all([
  db.from('profiles').select('display_name,bio').eq('id',userId).single(),
  db.from('account_progress').select('photo_count,competition_xp,wins,xp').eq('user_id',userId).single(),
  db.from('lenscoin_ledger').select('id,label,amount').eq('user_id',userId).order('created_at',{ascending:false}),
  db.rpc('atlas_feed',{p_limit:100,p_offset:0}),
  db.from('photo_likes').select('photo_id').eq('user_id',userId),
  db.from('photo_saves').select('photo_id').eq('user_id',userId)
 ]);
 for(const result of [profile,progress,ledger,feed,likes,saves])if(result.error)throw new Error(result.error.message);
 const rows=(feed.data??[]) as FeedRow[];
 const liked=(likes.data??[]).map(r=>r.photo_id as string);
 const paths=rows.map(r=>r.storage_path);
 const signed=paths.length?await db.storage.from('photographs').createSignedUrls(paths,3600):null;
 if(signed?.error)throw new Error(signed.error.message);
 const links=new Map((signed?.data??[]).map(x=>[x.path,x.signedUrl]));
 return {
  profile:profile.data as Snapshot['profile'],progress:progress.data as Snapshot['progress'],
  transactions:(ledger.data??[]) as WalletTransaction[],
  photos:rows.flatMap(r=>{const uri=links.get(r.storage_path);if(!uri)return [];return [{id:r.id,uri,title:r.title,description:r.description,author:r.author,genre:r.genre,level:progression(0,r.author_xp).rank,device:r.device,edit:r.edit,ratio:r.ratio,likes:Math.max(0,Number(r.likes)-(liked.includes(r.id)?1:0)),own:r.user_id===userId}];}),
  liked,saved:(saves.data??[]).map(r=>r.photo_id as string)
 };
}
function decodeBase64(value:string):ArrayBuffer {
 const raw=atob(value);const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes.buffer;
}
export async function publishCloudPhoto(userId:string,path:string,base64:string,data:{title:string;description:string;genre:string;device:string;edit:string;ratio:number}){
 const db=getClient();
 if(!path.startsWith(userId+'/'))throw new Error('Invalid upload path');
 const body=decodeBase64(base64);
 if(body.byteLength>15*1024*1024)throw new Error('Photo exceeds 15 MB. Choose a smaller image.');
 const upload=await db.storage.from('photographs').upload(path,body,{contentType:'image/jpeg',upsert:false});
 // A retry can reuse a previously uploaded path; the RPC itself is idempotent.
 if(upload.error&&!/already exists|duplicate/i.test(upload.error.message))throw new Error(upload.error.message);
 const result=await db.rpc('atlas_publish_photo',{p_path:path,p_title:data.title,p_description:data.description,p_genre:data.genre,p_device:data.device,p_edit:data.edit,p_ratio:data.ratio});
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
