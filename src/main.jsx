const pages=import.meta.env.MODE==='pages';
import React,{useEffect,useMemo,useState,useRef} from 'react';import{createRoot}from'react-dom/client';import{score,costs}from'./score.js';import'./styles.css';
const euro=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
const short=n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n);
const key=pages?"pepites:"+location.pathname:'pepites-v1'; const pathPrefix=window.location.pathname.match(/^\/v\/[a-zA-Z0-9_-]+(?=\/|$)/)?.[0]||'';const localUrl=u=>u?.startsWith('/')?pathPrefix+u:u;
function Photo({src,alt='',...rest}){const[failed,F]=useState(false);useEffect(()=>F(false),[src]);return !src||failed?<span className="missing">Photo indisponible</span>:<img src={localUrl(src)} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>F(true)} {...rest}/>}
function Badge({value,yes,unknown,no}){return <span className={'pill '+(value==='yes'?'ok':value==='no'?'bad':'maybe')}>{value==='yes'?'✓ '+yes:value==='no'?no:'? '+unknown}</span>}
const steps = {
 'Sélection':['À vérifier','Intéressé','Prioritaire','À revoir','En attente'],
 'Contact':['À contacter','À appeler','Appelé sans réponse','Message laissé','Contact envoyé','Réponse reçue','À relancer','Relancé','Envoi non confirmé'],
 'Visite':['Visite demandée','Visite prévue','Visite effectuée','Visite à reporter','Visite annulée'],
 'Dossier':['Dossier demandé','Dossier à compléter','Dossier envoyé','Candidature envoyée','En cours d’étude','Sur liste d’attente','Dossier accepté','Bail à signer'],
 'Terminé':['Bail signé','Logement obtenu','Refus du bailleur','Je refuse','Ne correspond pas','Déjà loué','Annonce retirée','Doublon','Annonce suspecte','Sans réponse · abandon','Je retire ma candidature','Ne pas postuler','Refus / abandonnée'],
 'Motif d’exclusion':['Trop cher','Charges trop élevées','Trop petit','Pas de chambre séparée','Pas de piscine accessible','Pas de climatisation','Bail temporaire','Hors secteur','Stationnement inadapté','État du logement','Conditions incompatibles','Autre motif']
}
const closed=new Set([...steps['Terminé'],...steps['Motif d’exclusion']])
const fmt=d=>d?d.split('-').reverse().join('/'):'Non indiquée'
const current=(x,saved)=>saved[x.id]?.track||x.application||'Non envoyée'
const excluded=(x,saved)=>x.rating.blockers.length>0||closed.has(saved[x.id]?.track)
function Dates({x}){
 return <div className="dates">
   <div><span>Publication d’origine</span><strong>{fmt(x.published)}</strong></div>
   <div><span>Ajout sur Les Pépites</span><strong>{x.addedInferred?'≈ ':''}{fmt(x.added)}</strong></div>
   {x.dateNote&&<small>{x.dateNote}</small>}
 </div>
}
function Actions({x,state,mark}){
 const [edit,setEdit]=useState(false)
 const personal=state.number||''
 const number=personal||x.phone
 const normalized=number?.replace(/[ ().-]/g,'').replace(/^0/,'+33')
 const valid=/^\+?[1-9]\d{7,14}$/.test(normalized||'')
 const label=personal?'Contact enregistré':x.phoneSource?.includes('cylex')?'Agence · annuaire':x.phone?.startsWith('06')?'Contact location':'Agence'
 const change=track=>mark(x.id,{track})
 return <section className="follow" aria-label={'Suivi de '+x.title}>
 <div className="callrow">
 {valid?<a className="call" href={'tel:'+normalized} aria-label={'Appeler '+number}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 1Q4 18 3 6q0-3 1-3Z"/></svg>{/^0\d{9}$/.test(number)?number.match(/../g).join(' '):number}</a>:<span>Numéro non publié ou non vérifié</span>}
 {valid&&!personal&&<a href={x.phoneSource} target="_blank" rel="noreferrer">{label} ↗</a>}
 </div>
 <label className="status">Suivi<select aria-label={'Statut de '+x.title} value={state.track||''} onChange={e=>change(e.target.value)}>
 <option value="">{x.application||'Non envoyée'} · initial</option>
 {Object.entries(steps).map(([group,list])=><optgroup label={group} key={group}>{list.map(s=><option key={s}>{s}</option>)}</optgroup>)}
 </select></label>
 <div className="miniActions">
 {closed.has(state.track)?<button onClick={()=>change('')}>Rétablir le suivi initial</button>:<>
 <button onClick={()=>change('Refus du bailleur')}>Refus du bailleur</button>
 <button onClick={()=>change('Ne correspond pas')}>Ne correspond pas</button></>}
 </div>
 <button className="editline" aria-expanded={edit} onClick={()=>setEdit(!edit)}>{edit?'Fermer':state.memo||state.when||personal?'Modifier mon suivi':'+ Note, date ou téléphone'}</button>
 {state.when&&!edit&&<div>Échéance · {fmt(state.when)}</div>}
 {state.memo&&!edit&&<p className="memo">{state.memo}</p>}
 {edit&&<div className="fields"><label>Téléphone du contact · privé<input type="tel" value={personal} maxLength={24} placeholder="06 00 00 00 00" onChange={e=>mark(x.id,{number:e.target.value})}/></label>
 {personal&&!valid&&<span>Numéro incomplet ou invalide</span>}
 <label>Date de visite ou de relance<input type="date" value={state.when||''} onChange={e=>mark(x.id,{when:e.target.value})}/></label>
 <label>Ma note<textarea rows="3" maxLength={500} value={state.memo||''} onChange={e=>mark(x.id,{memo:e.target.value})}/></label>
 <small>Enregistré sur ce navigateur. Aucun envoi ni rappel automatique.</small></div>}
 </section>
}
function App(){
 const [filter,F]=useState(''),[feedback,notify]=useState(null)
 useEffect(()=>{if(!feedback)return;const id=setTimeout(()=>notify(null),6500);return()=>clearTimeout(id)},[feedback])

 const[data,D]=useState(null),[error,E]=useState(''),[mode,M]=useState('active'),[sort,S]=useState('score'),[query,Q]=useState(''),[saved,SV]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return{}}}),[gallery,G]=useState(null),[detail,DT]=useState(null),[help,H]=useState(false),[sync,SY]=useState(false);
 const pos=useRef(null);const opener=useRef(null);
 const refresh=async()=>{try{let r=await fetch(pages?'./listings.json':localUrl('/listings.json'),{cache:'no-store'});if(!r.ok)throw Error('Données indisponibles');D(await r.json());E('')}catch(e){E(e.message)}};
 useEffect(()=>{refresh();if(pages)return;fetch(localUrl('/api/preferences'),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>{if(x&&typeof x==='object'){SV(prev=>{const out={...prev};for(const [id,v] of Object.entries(x))out[id]={...prev[id],...v};return out});SY(true)}}).catch(()=>{})},[]);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{E('Stockage local indisponible. Les modifications risquent d’être perdues.')}},[saved]);
 function mark(id,patch){if('track' in patch)notify({id,before:saved[id]?.track||'',text:(patch.track||'Suivi rétabli')+(closed.has(patch.track)?' · Archives':'')});const next={...saved,[id]:{...saved[id],...patch}};SV(next);if(sync&&('track' in patch||'favorite' in patch)) fetch(localUrl('/api/preferences'),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(Object.entries(next).map(([k,{track,favorite}])=>[k,{track,favorite}])))}).catch(()=>{})}
 const items=useMemo(()=>data?.listings.map(x=>({...x,photos:x.photos.map(u=>x.photoCache?.[u]||u),rating:score(x),cost:costs(x)}))||[],[data]);
 const latest=items.filter(x=>!x.rating.blockers.length).map(x=>x.added).filter(Boolean).sort().at(-1) || null;
 const visible=useMemo(()=>items.filter(x=>(mode==='all'||mode==='latest'&&!excluded(x,saved)&&x.added===latest||mode==='owners'&&!excluded(x,saved)&&x.privateOwner||mode==='requests'&&!excluded(x,saved)&&current(x,saved)==='Dossier demandé'||mode==='archived'&&excluded(x,saved)||mode==='favorites'&&saved[x.id]?.favorite||mode==='active'&&!excluded(x,saved))&&(!filter||current(x,saved)===filter)&&(!query||[x.title,x.agency,x.notes,saved[x.id]?.memo,'T'+(x.rooms??2)].join(' ').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>sort==='rent'?a.rent-b.rent:sort==='area'?b.area-a.area:sort==='cost'?a.cost.box-b.cost.box:b.rating.value-a.rating.value||a.rent-b.rent),[items,mode,query,sort,saved,latest,filter]);
 const showGallery=(x,i=0)=>{opener.current=document.activeElement;G({x,i})};
 const closeGallery=()=>{G(null);requestAnimationFrame(()=>opener.current?.focus())};
 const next=(d)=>G(g=>g?{...g,i:(g.i+d+g.x.photos.length)%g.x.photos.length}:null);
 useEffect(()=>{if(!gallery)return;const fn=e=>{if(e.key==='Escape')closeGallery();if(e.key==='ArrowRight')next(1);if(e.key==='ArrowLeft')next(-1)};document.addEventListener('keydown',fn);document.body.style.overflow='hidden';return()=>{document.removeEventListener('keydown',fn);document.body.style.overflow=''}},[gallery?.x.id]);
 const details=detail&&items.find(x=>x.id===detail);
 return <><header className="top"><div className="brand"><div className="logo">⌂</div><div><span className="eyebrow">CÔTE D’AZUR · VEILLE PRIVÉE</span><h1>Les Pépites<span>.</span></h1></div></div><button className="icon" title="Actualiser les annonces" aria-label="Actualiser" onClick={refresh}>↻</button></header>
 <main><section className="intro"><div><p className="eyebrow">TROUVER MIEUX, PAS JUSTE PLUS GRAND</p><h2>Le prochain chez-moi.</h2><p>Cannes à Èze · Piscine + climatisation · T2 / T3 et plus • 32 m² min.</p></div><button className="secondary" onClick={()=>H(!help)}>Comment je note ?</button></section>
 {help&&<section className="panel guide"><h3>Note sur 100</h3><p>Piscine 25 · Climatisation 20 · Surface 15 · Budget tout compris 15 · Emplacement 10 · Stationnement 10 · Charges/rangement 5.</p><p>Critère obligatoire non rempli : annonce écartée, max. 49. Point essentiel à vérifier : note provisoire, max. 84. Cible 1 000 € tout compris, marge de 50 € pour une bonne offre. Plafond 1 100 € pour une vraie pépite, selon ses atouts. Un T3 ou plus apporte un bonus de budget pour la pièce supplémentaire. Les rares pistes au-dessus du plafond restent uniquement à vérifier, jamais compatibles.</p><p>Estimations : +45 € d’électricité et +40 € d’internet si non inclus, +45 € de box si conservé. Une surface généreuse, une cabine, un dressing ou une cave peuvent remplacer le box actuel ; vérifier sur place.</p></section>}
 <div className="metrics"><div><small>Pistes à vérifier</small><strong>{items.filter(x=>!excluded(x,saved)).length}</strong></div><div><small>Favoris</small><strong>{items.filter(x=>saved[x.id]?.favorite).length}</strong></div><div><small>Photos</small><strong>{items.reduce((a,x)=>a+x.photos.length,0)}</strong></div></div>
 <div className="controls"><div className="tabs" aria-label="Filtrer les annonces">{[['active','Pistes'],['latest','Nouveautés'],['owners','Particuliers'],['requests','Dossiers demandés'],['favorites','Favoris'],['archived','Archives ('+items.filter(x=>excluded(x,saved)).length+')'],['all','Toutes ('+items.length+')']].map(([m,t])=><button key={m} className={mode===m?'selected':''} onClick={()=>{M(m);F('')}}>{t}</button>)}</div><div className="search"><input aria-label="Chercher" placeholder="Quartier, agence, note…" value={query} onChange={e=>Q(e.target.value)}/><select aria-label="Trier par" value={sort} onChange={e=>S(e.target.value)}><option value="score">Meilleure note</option><option value="rent">Loyer croissant</option><option value="cost">Coût mensuel</option><option value="area">Surface décroissante</option></select></div></div>
 <select className="trackfilter" aria-label="Filtrer par statut" value={filter} onChange={e=>{F(e.target.value);M('all')}}><option value="">Tous les statuts</option>{[...new Set(items.map(x=>current(x,saved)))].sort().map(v=><option key={v}>{v}</option>)}</select>
 <p className="resultline">Les surfaces et équipements sont ceux annoncés. Avant toute candidature, vérifier la surface habitable, la disponibilité, le bail annuel en résidence principale, l’accès à la piscine et le fonctionnement de la climatisation.</p><p className="resultline">{visible.length} annonce{visible.length!==1?'s':''} · {data?'Actualisé le '+new Date(data.updated).toLocaleDateString('fr-FR'):'Chargement…'}</p>
 {error&&<div className="panel">{error} <button onClick={refresh}>Réessayer</button></div>}
 <div className="grid">{visible.map(x=><article className={'card '+(excluded(x,saved)?'archived':'')} key={x.id}>
 <div className="cover"><button className="photoButton" aria-label={'Voir les '+x.photos.length+' photos : '+x.title} onClick={()=>showGallery(x)} disabled={!x.photos.length}><Photo src={x.photos[0]} alt={x.title}/><span className="photoCount">▧ {x.photos.length} photos</span></button><button className={'heart '+(saved[x.id]?.favorite?'liked':'')} aria-label={saved[x.id]?.favorite?'Retirer des favoris':'Ajouter aux favoris'} onClick={()=>mark(x.id,{favorite:!saved[x.id]?.favorite})}>{saved[x.id]?.favorite?'♥':'♡'}</button><div className={'score '+(x.rating.blockers.length?'red':x.rating.value>=80?'green':'gold')}><strong>{x.rating.value}</strong><small>/100</small></div></div>
 <div className="cardbody"><div className="kicker"><span>{x.rating.grade}</span><span>Contrôle · {fmt(x.checked)}</span></div><h3>{x.title}</h3>{x.agency&&<small>{x.agency} · {x.status}</small>}<div className="price"><strong>{euro(x.rent)}</strong><span> / mois {x.ccUnknown?'· charges à vérifier':'CC'}</span><b>T{x.rooms??2} · {short(x.area)} m²</b></div><div className="badges"><Badge value={x.pool} yes="Piscine" unknown="Piscine" no="Sans piscine"/><Badge value={x.climate} yes="Clim" unknown="Clim" no="Sans clim"/><span className="pill">{x.parking==='closed'?'Garage fermé':x.parking==='parking'?'Parking':'Parking ?'}</span></div>
 <Dates x={x}/><div className="cost">Coût mensuel estimé <strong>{euro(x.cost.base)}–{euro(x.cost.box)}</strong><small>{x.ccUnknown?'Hors charges éventuelles':'Selon conservation du box'} · plafond {euro(x.rating.limit)}</small></div>
 <p className="note">{x.rating.blockers.length?x.rating.blockers.join(' · '):x.rating.checks.join(' · ')||'Critères essentiels vérifiés'}</p>
 <div className="cardactions"><button className="primary" onClick={()=>DT(x.id)}>Voir la fiche & la note</button><a className="source" href={x.url} target="_blank" rel="noreferrer">Annonce ↗</a></div>
 <Actions x={x} state={saved[x.id]||{}} mark={mark}/></div></article>)}</div>
 {!visible.length&&data&&<div className="panel empty">Aucune annonce dans cette sélection.</div>}
 {feedback&&<div role="status" className="feedback">{feedback.text} <button onClick={()=>{mark(feedback.id,{track:feedback.before});notify(null)}}>Annuler</button></div>}
 <footer>≈ Date reconstituée à partir des imports · Les statuts ne déclenchent aucun envoi.<br/>Les Pépites · {pages?'Favoris et suivi sur ce navigateur uniquement':'Suivi local'}{!pages&&<><br/><a href={import.meta.env.VITE_SHEET} target="_blank" rel="noreferrer">Tableau Google Sheets ↗</a></>}</footer>
 </main>
 {details&&<div className="overlay detailOverlay" onClick={()=>DT(null)}><section role="dialog" aria-modal="true" aria-label="Fiche appartement" className="detail" onClick={e=>e.stopPropagation()}><div className="detailhead"><div><p className="eyebrow">FICHE · {details.rating.grade.toUpperCase()}</p><h2>{details.title}</h2></div><button className="icon" aria-label="Fermer la fiche" onClick={()=>DT(null)}>×</button></div><div className="summary"><strong>{details.rating.value}<small>/100</small></strong><div><b>{euro(details.rent)} {details.ccUnknown?'· charges à vérifier':'CC'}</b><br/>T{details.rooms??2} · {short(details.area)} m²</div></div><h3>Toutes les photos ({details.photos.length})</h3><div className="thumbs">{details.photos.map((p,i)=><button key={p} onClick={()=>showGallery(details,i)} aria-label={'Agrandir photo '+(i+1)}><Photo src={p} alt={'Photo '+(i+1)}/></button>)}</div><h3>Pourquoi cette note ?</h3>{details.rating.details.map(d=><div className="barrow" key={d.label}><div><b>{d.label}</b><span>{d.points}/{d.max}</span></div><div className="track"><div style={{width:d.points/d.max*100+'%'}}/></div><small>{d.why}</small></div>)}{details.rating.cap<100&&<p className="warning">Note brute : {details.rating.raw}/100. Plafond {details.rating.cap}/100 : {[...details.rating.blockers,...details.rating.checks].join(' · ')}.</p>}
 <Dates x={details}/><h3>Coût réel et points à contrôler</h3><dl><dt>Charges</dt><dd>{details.charges}</dd><dt>Stationnement et rangement</dt><dd>{details.parkingText}</dd><dt>Coût sans box / avec box</dt><dd>{euro(details.cost.base)} / {euro(details.cost.box)}</dd><dt>Disponibilité et bail</dt><dd>{details.terms}</dd><dt>Frais / dépôt</dt><dd>{details.fees==null?'Non renseignés':euro(details.fees)} / {details.deposit==null?'Non renseigné':euro(details.deposit)}</dd><dt>À vérifier</dt><dd>{details.notes}</dd><dt>Annonceur</dt><dd>{details.agency}</dd></dl>{details.otherUrl&&<a className="source" href={details.otherUrl} target="_blank" rel="noreferrer">Autre source ↗</a>}<a className="primary external" href={details.url} target="_blank" rel="noreferrer">Ouvrir l’annonce originale ↗</a></section></div>}
 {gallery&&<div role="dialog" aria-modal="true" aria-label="Galerie photos" className="lightbox" onTouchStart={e=>{pos.current=e.changedTouches[0].clientX}} onTouchEnd={e=>{if(pos.current!=null){let delta=e.changedTouches[0].clientX-pos.current;if(Math.abs(delta)>45)next(delta<0?1:-1);pos.current=null}}}><div className="lighttop"><span>{gallery.x.title} · {gallery.i+1}/{gallery.x.photos.length}</span><button aria-label="Fermer galerie" autoFocus onClick={closeGallery}>×</button></div><div className="largephoto"><button className="nav previous" aria-label="Photo précédente" onClick={()=>next(-1)}>‹</button><Photo key={gallery.i} src={gallery.x.photos[gallery.i]} alt={'Photo '+(gallery.i+1)} loading="eager"/><button className="nav following" aria-label="Photo suivante" onClick={()=>next(1)}>›</button></div><div className="strip">{gallery.x.photos.map((p,i)=><button key={p} className={gallery.i===i?'current':''} aria-label={'Voir photo '+(i+1)} onClick={()=>G({...gallery,i})}><Photo src={p}/></button>)}</div></div>}
 </>
}
createRoot(document.getElementById('root')).render(<App/>);

