export function upgradeCost(progress,stat){return 40+progress.upgrades[stat]*45}
export function buyPermanent(progress,stat){
 if(!['vitality','strength'].includes(stat))return false;
 if(progress.upgrades[stat]>=5)return false;
 const cost=upgradeCost(progress,stat);
 if(progress.gold<cost)return false;
 progress.gold-=cost;progress.upgrades[stat]++;return true;
}
