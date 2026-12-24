async function sealRecord(k,label,record){
 const iv=bytes(12)
 const value=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(label)},k,utf.encode(JSON.stringify(record)))
 return encode(iv)+'.'+encode(new Uint8Array(value))
}
async function openRecord(k,label,record){
 const [iv,value]=record.split('.')
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:utf.encode(label)},k,decode(value))))
}
function storedRegister(id){
 const snapshot=RegisterDB.load(id)
 if(snapshot==='ERROR')throw Error('Read failure')
 return snapshot||(id===legacyStore?localStorage.getItem(id):null)
}
function readAccount(id){return storedRegister(id)}
let sealCache=[]
function clearSeals(){sealCache=[]}
async function openLocal(text,pw){
 const a=JSON.parse(text)
 if(a.version===1)return decrypt(text,pw)
 if(a.version!==2)throw Error()
 const k=await derive(pw,a.salt)
 const profile=await openRecord(k,a.revision+'/profile',a.profile)
 if(profile.total!==a.visits.length)throw Error()
 const tags=profile.tags||a.visits.map((_,i)=>a.revision+'/'+i)
 if(tags.length!==a.visits.length)throw Error()
 const saved=await Promise.all(a.visits.map((s,i)=>openRecord(k,tags[i],s)))
 sealCache=saved.map((r,i)=>({raw:JSON.stringify(r),tag:tags[i],cipher:a.visits[i]}))
 const records=profile.order?profile.order.map(i=>saved[i]):saved
 delete profile.tags;delete profile.order
 const rows=[],modules={}
 for(const r of records){
 if(['diary','children','shots','contacts','assigned','claims','trials','cases'].includes(r.moduleName)||Object.hasOwn(spec,r.moduleName))(modules[r.moduleName]??=[]).push(r.record)
 else rows.push(r)
 }
 profile.modules=modules
 delete profile.total
 return {k,s:a.salt,d:{...profile,rows}}
}
async function saveLocal(next,k,s){
 const revision=encode(bytes(16)),{rows:visits,modules={},...profile}=next
 const rows=[...visits,...Object.entries(modules).flatMap(([moduleName,list])=>list.map(record=>({moduleName,record})))]
 const cache=last&&JSON.parse(last).version===2?sealCache:[]
 const slots=new Array(rows.length),order=[],index=new Map(cache.map((c,i)=>[c.raw,i]))
 const raw=rows.map(r=>JSON.stringify(r))
 for(const [j,value] of raw.entries()){
 const i=index.get(value)
 if(i!==undefined&&i<rows.length&&!slots[i]){order[j]=i;slots[i]=cache[i]}
 }
 let free=0
 for(const [j,r] of rows.entries()){
 if(order[j]!==undefined)continue
 while(slots[free])free++
 const i=free++,tag=revision+'/'+i
 order[j]=i;slots[i]={raw:raw[j],tag,cipher:await sealRecord(k,tag,r)}
 }
 const snapshot={version:2,revision,salt:s,profile:await sealRecord(k,revision+'/profile',{...profile,total:rows.length,tags:slots.map(c=>c.tag),order}),visits:slots.map(c=>c.cipher)}
 const value=JSON.stringify(snapshot)
 if(!RegisterDB.commit(storeName,last?JSON.parse(last).revision||'':'',value))throw Error('changed')
 sealCache=slots;last=value
 if(storeName===legacyStore)try{localStorage.removeItem(storeName)}catch{}
}
async function persist(next){
 if(!demo)await saveLocal(next,key,salt)
 data=next;dirty=false
}
async function backupLocal(){
 busy=true
 try{
 const iv=bytes(12),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(JSON.stringify(data)))
 const value=JSON.stringify({version:1,salt,iv:encode(iv),cipher:encode(new Uint8Array(cipher))})
 await file('ASHA-backup-'+today()+'.json',new Blob([value],{type:'application/json'}))
 }catch{err(t('Backup failed.','బ్యాకప్ విఫలమైంది.'))}finally{busy=false}
}
