// Transport-independent party description. Local input controls the first member.
export function expeditionPlan(seed,members){
 if(!Number.isInteger(seed)||!Array.isArray(members)||!members.length||members.length>4||
  members.some(v=>!v||typeof v.id!=='string'||!v.id||!v.kind)||new Set(members.map(v=>v.id)).size!==members.length)throw Error('Ungültige Gruppe');
 const party=members.map(({id,kind},slot)=>Object.freeze({id,kind,slot}));
 return Object.freeze({seed:seed>>>0,party:Object.freeze(party),healthScale:1+.55*(members.length-1)});
}
export function spawnParty(plan,dungeon){
 const {x,y}=dungeon.start;
 return plan.party.map((m,i)=>{
  const [dx,dy]=[[0,0],[-36,0],[36,0],[0,36]][i];
  return {...m,x:x+dx,y:y+dy};
 });
}
