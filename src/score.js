export const weights=[['Piscine',25],['Climatisation',20],['Surface',15],['Budget tout compris',15],['Emplacement',10],['Garage / stationnement',10],['Charges et rangement',5]];
const round=n=>Math.round(n); const clamp=n=>Math.max(0,Math.min(1,n));
export function costs(x){let base=x.rent+(x.electricCost??45)+(x.internetCost??40)+(x.otherMonthlyCost??0);return {base,box:base+(x.storage==='yes'?0:45)};}
export function score(x){
 let c=costs(x);const bonus=[x.parking==='closed',x.internet==='included',x.electricity==='included',x.area>45,(x.rooms??2)>=3].filter(Boolean).length;
 let limit=(bonus>=2||x.exceptional&&bonus>=1)?1100:1050, target=Math.min(1000,900+25*bonus);
 const possible=x.storage==='unknown'?c.base:c.box;
 const budgetReview=x.budgetReview===true&&x.rent<=1100&&possible>limit&&possible<=1120&&limit===1100;
 const budgetPoints=possible>limit?0:round(15*(c.box<=target?1:0.65+0.35*clamp((limit-c.box)/Math.max(1,limit-target))));
 const zone=x.location==='outside'&&(/^Cannes\b|^Golfe-Juan\b|^Vallauris\b|^Le Cannet\b|^Mougins\b/.test(x.title))?'cannes':x.location;
 let vals=[
  [x.pool==='yes'?25:x.pool==='unknown'?8:0,x.pool==='yes'?'Piscine annoncée':x.pool==='unknown'?'Accès à confirmer':'Pas de piscine'],
  [x.climate==='yes'?20:x.climate==='unknown'?5:0,x.climate==='yes'?'Climatisation annoncée':x.climate==='unknown'?'Climatisation non confirmée':'Absente'],
  [x.area<32?0:round(7+8*clamp((x.area-32)/14)),x.area+' m² habitables annoncés'+(x.area>45?' · bonus >45 m²':'')],
  [budgetPoints,Math.round(c.box*100)/100+' € avec box / '+limit+' € tout compris max · '+bonus+'/5 bonus'],
  [{chateau:10,nice:9,near:7,antibes:5,cannes:4,inland:3,outside:0}[zone]??0,zone==='chateau'?'Résidence actuelle':zone==='nice'?'Nice prioritaire':zone==='outside'?'Hors périmètre':'Zone élargie'],
  [x.parking==='closed'?10:x.parking==='parking'?5:0,x.parking==='closed'?'Garage fermé':x.parking==='parking'?'Parking':'Non confirmé'],
  [(x.electricity==='included'?2:0)+(x.internet==='included'?2:0)+(x.storage==='yes'?1:0),'Électricité / internet / rangement inclus']
 ];
 let details=weights.map(([label,max],i)=>({label,max,points:vals[i][0],why:vals[i][1]}));let raw=details.reduce((a,b)=>a+b.points,0);
 let blockers=[],checks=[];
 if(x.pool==='no')blockers.push('Piscine absente');else if(x.pool!=='yes')checks.push('Accès piscine locataire');
 if(x.climate==='no')blockers.push('Climatisation absente');else if(x.climate!=='yes')checks.push('Climatisation');
 if(x.area<32||x.bedroom==='no')blockers.push('T2 minimum avec chambre séparée ≥ 32 m² requis');else if(x.bedroom!=='yes')checks.push('Chambre séparée');
 if(budgetReview)checks.push('Budget estime au-dessus de 1 100 EUR ; reduction ou charges reelles a confirmer avant candidature');
 else if(x.rent>1100||possible>limit)blockers.push('Coût estimé au-dessus du plafond tout compris de '+limit+' €');
 else if(c.box>limit)checks.push('Coût avec box au-dessus de '+limit+' € · vérifier rangement/charges');
 if(zone==='outside')blockers.push('Hors zone');
 if(zone==='inland'&&!x.exceptional)checks.push('Vrai gain dans l’arrière-pays');
 if(x.lease==='no')blockers.push('Bail non annuel');else if(x.lease!=='yes')checks.push('Bail à l’année');
 if(x.availability==='paused')blockers.push('Annonce en pause');else if(x.availability==='no')blockers.push('Annonce retirée');else if(x.availability!=='yes')checks.push('Disponibilité réelle');
 if(x.archived&&!blockers.length&&!/^Hors zone|^Hors budget/i.test(x.status||''))blockers.push('Annonce archivée / à surveiller');
 let cap=blockers.length?49:checks.length?84:100;
 return {value:Math.min(raw,cap),raw,details,blockers,checks,cap,limit,grade:blockers.length?'Écartée':checks.length?'Provisoire':'Compatible'};
}