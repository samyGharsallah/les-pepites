const storageKey='pepites-access:'+location.pathname
const access=location.hash.slice(1)
if(access && /^[\w-]{43}$/.test(access)) sessionStorage.setItem(storageKey,access)
export async function loadPrivate(){
 const secret=sessionStorage.getItem(storageKey)
 if(!secret)throw Error('Accès privé. Ouvre le lien personnel enregistré sur ton PC.')
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0)), 'AES-GCM',false,['decrypt'])
 const read=async path=>{
   const r=await fetch('./'+path,{cache:path==='catalog.bin'?'no-store':'default',referrerPolicy:'no-referrer'})
   if(!r.ok)throw Error('Fichier indisponible')
   const a=new Uint8Array(await r.arrayBuffer())
   return crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12))
 }
 const data=JSON.parse(new TextDecoder().decode(await read('catalog.bin')))
 return {data,read}
}
export async function getImage(path,read){
 const bytes=await read(path)
 return URL.createObjectURL(new Blob([bytes],{type:'image/'+(path.endsWith('.jpg.bin')?'jpeg':path.split('.').at(-2))}))
}
