// AtlasLens local economy rules. Production awards and debits must be server-authoritative.
export const ranks = [
 {name:'Explorer',xp:0,coins:100,perk:'Publish, vote, comment and enter Starter competitions'},
 {name:'Observer',xp:200,coins:50,perk:'Create photography collections'},
 {name:'Creator',xp:500,coins:100,perk:'Personalise portfolio layouts'},
 {name:'Artisan',xp:1200,coins:200,perk:'Create private photography challenges'},
 {name:'Visionary',xp:2500,coins:350,perk:'Create public competitions using approved templates'},
 {name:'Virtuoso',xp:5000,coins:500,perk:'Create photography clubs and communities'},
 {name:'Master',xp:10000,coins:750,perk:'Host custom competitions and community events'},
 {name:'Luminary',xp:20000,coins:1000,perk:'Host workshops and mentor photographers'},
 {name:'Icon',xp:40000,coins:2000,perk:'Apply to judge official competitions'},
 {name:'Legend',xp:75000,coins:5000,perk:'Apply to organise championships and advise the community'}
] as const;
export const tiers = [
 {name:'Starter',fee:5,minRank:0},{name:'Bronze',fee:10,minRank:0},
 {name:'Silver',fee:25,minRank:1},{name:'Gold',fee:50,minRank:3},
 {name:'Platinum',fee:100,minRank:4},{name:'Diamond',fee:250,minRank:6},
 {name:'Championship',fee:500,minRank:9}
] as const;
export type Tier=typeof tiers[number];
export const PHOTO_XP=20;
export const WIN_XP=300;
export const rewardCutoff=(participants:number)=>Math.max(0,Math.min(50,Math.floor((Math.floor(participants)-1)/10)*10));
export function placementXP(place:number,participants:number){
 if(!Number.isInteger(place)||place<1||place>rewardCutoff(participants))return 0;
 return place===1?300:place===2?250:place===3?200:place<=10?150:place<=20?100:place<=30?75:place<=40?50:35;
}
const weight=(place:number)=>place===1?100:place===2?75:place===3?50:place<=10?25:place<=20?15:place<=30?10:place<=40?6:3;
export function prizeDistribution(participants:number,fee:number){
 const n=rewardCutoff(participants);
 if(!Number.isSafeInteger(participants)||!Number.isSafeInteger(fee)||participants<11||fee<1||!Number.isSafeInteger(participants*fee))return [];
 const pool=participants*fee;
 const weights=Array.from({length:n},(_,i)=>weight(i+1));
 const total=weights.reduce((a,b)=>a+b,0);
 const amounts=weights.map(w=>Math.floor(pool*w/total));
 amounts[0]+=pool-amounts.reduce((a,b)=>a+b,0);
 return amounts.map((coins,i)=>({place:i+1,coins,xp:placementXP(i+1,participants)}));
}
export type VerifiedResult={competitionId:string;place:number;participants:number;fee:number};
export function getVerifiedRewards(results:readonly VerifiedResult[]){
 const seen=new Set<string>();let coins=0,xp=0,wins=0;
 for(const r of results){if(seen.has(r.competitionId))continue;const reward=prizeDistribution(r.participants,r.fee).find(x=>x.place===r.place);if(!reward)continue;seen.add(r.competitionId);coins+=reward.coins;xp+=reward.xp;if(r.place===1)wins++;}
 return {coins,xp,wins};
}
export function progression(photoCount:number,competitionXP:number){
 const xp=Math.max(0,photoCount)*PHOTO_XP+Math.max(0,competitionXP);
 let index=0;for(let i=1;i<ranks.length;i++){if(xp>=ranks[i].xp)index=i;}
 const next=ranks[index+1];const floor=ranks[index].xp;
 return {xp,index,rank:ranks[index].name,nextRank:next?.name??null,next:next?.xp??null,remaining:next?next.xp-xp:0,percent:next?Math.max(0,Math.min(100,(xp-floor)/(next.xp-floor)*100)):100};
}
export type WalletTransaction={id:string;label:string;amount:number};
export function rankTransactions(index:number):WalletTransaction[]{
 return ranks.slice(0,index+1).map((r,i)=>({id:'rank-'+i,label:i===0?'Welcome reward':r.name+' rank reward',amount:r.coins}));
}
export const balanceOf=(transactions:readonly WalletTransaction[])=>transactions.reduce((a,t)=>a+t.amount,0);
export type LocalWallet={joined:Record<string,number>;transactions:WalletTransaction[]};
export function changeEntry(wallet:LocalWallet,id:string,fee:number,earned:number,eligible:boolean):LocalWallet{
 const oldFee=wallet.joined[id];
 if(oldFee!==undefined){
  const joined={...wallet.joined};delete joined[id];
  return {joined,transactions:[{id:id+'-refund-'+wallet.transactions.length,label:'Entry refund · '+id,amount:oldFee},...wallet.transactions]};
 }
 if(!eligible||!Number.isSafeInteger(fee)||fee<1||earned+balanceOf(wallet.transactions)<fee)return wallet;
 return {joined:{...wallet.joined,[id]:fee},transactions:[{id:id+'-entry-'+wallet.transactions.length,label:'Entry · '+id,amount:-fee},...wallet.transactions]};
}
