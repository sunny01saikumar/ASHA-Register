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
async function openLocal(text,pw){
 const a=JSON.parse(text)
 if(a.version===1)return decrypt(text,pw)
 if(a.version!==2)throw Error()
 const k=await derive(pw,a.salt)
 const profile=await openRecord(k,a.revision+'/profile',a.profile)
 if(profile.total!==a.visits.length)throw Error()
 const records=await Promise.all(a.visits.map((s,i)=>openRecord(k,a.revision+'/'+i,s)))
 const rows=[],modules={}
 for(const r of records){
 if(['diary','children','shots'].includes(r.moduleName)||Object.hasOwn(spec,r.moduleName))(modules[r.moduleName]??=[]).push(r.record)
 else rows.push(r)
 }
 profile.modules=modules
 delete profile.total
 return {k,s:a.salt,d:{...profile,rows}}
}
async function saveLocal(next,k,s){
 const revision=encode(bytes(16)),{rows:visits,modules={},...profile}=next
 const rows=[...visits,...Object.entries(modules).flatMap(([moduleName,list])=>list.map(record=>({moduleName,record})))]
 const snapshot={version:2,revision,salt:s,profile:await sealRecord(k,revision+'/profile',{...profile,total:rows.length}),
 visits:await Promise.all(rows.map((r,i)=>sealRecord(k,revision+'/'+i,r)))}
 const value=JSON.stringify(snapshot)
 if(!RegisterDB.commit(storeName,last?JSON.parse(last).revision||'':'',value))throw Error('changed')
 last=value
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
