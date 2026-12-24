function browserTransaction(mode,run){
 return new Promise((resolve,reject)=>{
 const request=indexedDB.open('asha-private-registers',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('vaults')
 request.onerror=()=>reject(request.error)
 request.onsuccess=()=>{
 const db=request.result,tx=db.transaction('vaults',mode),store=tx.objectStore('vaults')
 let result,error
 tx.oncomplete=()=>{db.close();resolve(result)}
 tx.onabort=()=>{db.close();reject(error||tx.error||Error('storage'))}
 run(store,v=>result=v,msg=>{error=Error(msg);tx.abort()})
 }
 })
}
function fromVault(id){
 return browserTransaction('readonly',(store,done)=>{const req=store.get(id);req.onsuccess=()=>done(req.result)})
}
async function readAccount(id){return (await fromVault(id))??localStorage.getItem(id)}
async function migrateAccount(id,cipher){
 if(await fromVault(id)!==undefined)return
 await browserTransaction('readwrite',(s,done,abort)=>{
 const r=s.get(id)
 r.onsuccess=()=>{
 if(r.result!==undefined||localStorage.getItem(id)!==cipher)return abort('changed')
 try{s.put(cipher,'rollback:'+id);s.put(cipher,id)}catch{return abort('storage')}
 const check=s.get('rollback:'+id)
 check.onsuccess=()=>{if(check.result!==cipher)abort('rollback')}
 }
 })
 if(await fromVault(id)!==cipher||await fromVault('rollback:'+id)!==cipher)throw Error('rollback')
}
async function persist(next){
 if(!demo){
 const id=storeName,expected=last
 const iv=bytes(12),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(JSON.stringify(next)))
 const str=JSON.stringify({version:1,salt,iv:encode(iv),cipher:encode(new Uint8Array(cipher))})
 await browserTransaction('readwrite',(s,done,abort)=>{
 const r=s.get(id)
 r.onsuccess=()=>{
 if((r.result??localStorage.getItem(id))!==expected)return abort('changed')
 try{s.put(str,id)}catch{abort('storage')}
 }
 })
 last=str
 }
 data=next;dirty=false
}
