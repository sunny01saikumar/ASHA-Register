const fs=require('fs')
const base=fs.readFileSync('../AshaRegister/ASHA Register.html','utf8')
const bridge=`async function file(name,blob){
 try{
   const encoded=encode(new Uint8Array(await blob.arrayBuffer()))
   RegisterFiles.save(name,encoded)
 }catch{err(t('Could not open the file picker.','ఫైల్ సేవ్ చేయడం సాధ్యపడలేదు.'))}
}
function goBackInRegister(){
 if(busy)return true
 if(modal.open){modal.close();return true}
 if(!data)return false
 if(dirty&&!confirm(t('Discard unsaved changes?','సేవ్ చేయని మార్పులను తీసివేయాలా?')))return true
 if(tab==='home')lock();else render('home')
 return true
}`
let html=base.replace(/function file\(name,blob\)[^\n]*/,()=>bridge)
 .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">`)
 .replaceAll('in this browser','in this app').replaceAll('browser storage','app storage')
 .replaceAll('on this browser','on this device').replaceAll('this browser’s','this app’s')
 .replaceAll('బ్రౌజర్','యాప్').replace('Try Chrome or Edge.','Update Android System WebView.')
 .replace("try{file(tag,await workbook(monthly()))","try{await file(tag,await workbook(monthly()))")
 .replace('if(a===\'backup\')return file','if(a===\'backup\')return file')
 .replace('type="file"','type="file"')
 .replace('</style>',`@media(max-width:550px){.hero .actions .wide{flex-basis:100%}nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}nav:empty{display:none}nav button{white-space:normal;overflow-wrap:anywhere}.wrap button{padding:7px}.entry .actions{margin-top:0}.entry .actions button{min-height:44px}} </style>`)
if(!html.includes('RegisterFiles.save'))throw Error('No bridge')
const begin=html.indexOf('async function persist(next)'),end=html.indexOf('function timeout()',begin)
if(begin<0||end<0)throw Error('Storage hooks absent')
html=html.slice(0,begin)+fs.readFileSync('store.js','utf8')+'\n'+html.slice(end)
html=html.replace('last=localStorage.getItem(storeName);blocked','last=storedRegister();blocked')
 .replace('const a=await decrypt(last,pw);data=a.d;','const a=await openLocal(last,pw);if(JSON.parse(last).version===1)await saveLocal(a.d,a.k,a.s);data=a.d;')
 .replace(/if\(localStorage\.getItem\(storeName\)!==last\)throw Error\(\)\s*localStorage\.setItem\(storeName,s\);last=s;/,'await saveLocal(a.d,a.k,a.s);')
 .replace(/if\(a==='backup'\)return file[^\n]*/,"if(a==='backup')return backupLocal()")
 .replace("t(fresh?'Create a register':'Unlock register',fresh?'రిజిస్టర్ సృష్టించండి'","t(fresh?'Register ASHA worker':'Unlock register',fresh?'ఆశా కార్యకర్త నమోదు'")
 .replace("await persist({worker:","await persist({workerName:$('workerName').value.trim(),worker:")
 .replace("(fresh?pair(input('worker',","(fresh?input('workerName',t('Worker name','కార్యకర్త పేరు'),'','text','required maxlength=\"120\"')+pair(input('worker',")
 .replace("esc(data.worker)+' · '+display(today())","esc(data.workerName||data.worker)+' · '+display(today())")
 .replace("<form id=\"settings\">'+pair(","<form id=\"settings\">'+input('workerName',t('Worker name','కార్యకర్త పేరు'),data.workerName||'','text','maxlength=\"120\"')+pair(")
 .replace("update({...data,worker,area}","update({...data,workerName:$('workerName').value.trim(),worker,area}")
if(html.includes('localStorage.setItem(storeName')||!html.includes('await saveLocal(a.d,a.k,a.s);data=a.d;key=')||!html.includes('input(\'workerName\''))throw Error('Check app hooks')
fs.writeFileSync('assets/register.html',html)

