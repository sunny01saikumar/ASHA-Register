param([Parameter(Mandatory=$true)][string]$DriverPath)
$ErrorActionPreference='Stop'
$driver=Start-Process $DriverPath -ArgumentList '--port=9528' -WindowStyle Hidden -PassThru
Start-Sleep 1
$base='http://localhost:9528/session'
function Invoke-Driver($path,$data){(Invoke-RestMethod -Uri "$base$path" -Method Post -ContentType application/json -Body $data).value}
try{
$id=(Invoke-Driver '' '{"capabilities":{"alwaysMatch":{"browserName":"chrome","goog:chromeOptions":{"args":["--headless=new","--window-size=1200,920"]}}}}').sessionId
$base+="/$id"

function Run-PageTest($js){Invoke-Driver '/execute/sync' (@{script=$js;args=@()}|ConvertTo-Json)}
function Capture-Page($name){$data=(Invoke-RestMethod -Uri "$base/screenshot").value;[IO.File]::WriteAllBytes("$pwd\$name.png",[Convert]::FromBase64String($data))}
function Run-AsyncCheck($js){Invoke-Driver '/execute/async' (@{script=('const callback=arguments[0];(async()=>{'+$js+'})().then(callback).catch(e=>callback(e.stack))');args=@()}|ConvertTo-Json)}
Invoke-Driver '/goog/cdp/execute' '{"cmd":"Emulation.setDeviceMetricsOverride","params":{"width":375,"height":812,"deviceScaleFactor":1,"mobile":true}}'
foreach($target in 'AshaRegister/ASHA Register.html','AshaAndroid/assets/register.html'){
$url=([uri](Resolve-Path $target).Path).AbsoluteUri
Invoke-Driver '/url' (@{url=$url}|ConvertTo-Json)
Run-PageTest "localStorage.removeItem(legacyStore);window.RegisterDB={items:new Map(),load(id){return this.items.get(id)||''},commit(id,old,v){if(old!==(JSON.parse(this.load(id)||'{}').revision||''))return false;this.items.set(id,v);return true}};render('gate');return document.documentElement.scrollWidth"

Run-PageTest "document.querySelector('[data-a=signup]').click();te=true;render('gate',true);return document.documentElement.scrollWidth"

$result=Run-AsyncCheck @'
const pause=async()=>{while(busy)await new Promise(r=>setTimeout(r,25))}
const set=(id,v)=>$(id).value=v
const assert=(v,msg)=>{if(!v)throw Error(msg+' '+main.innerText.slice(-180))}
const password='test password only'
async function auth(name,create=false,pw=password){
 render('gate',create)
 if(create){set('workerName','Sample');set('worker','W01');set('area','Village');set('repeat',pw)}
 set('username',name);set('pw',pw);$('login').requestSubmit();await pause()
}
te=false;render('gate');assert(!$('worker')&&$('username')&&$('pw'),'login')
await auth('asha01',true);assert(data?.username==='asha01','signup')
render('new');set('name','Sample A');set('address','Area');$('entry').requestSubmit();await pause();assert(data.rows.length===1,'save')
const click=a=>{let b=document.querySelector('[data-a="'+a+'"]');assert(b,a);b.click()}
click('patients');click('history');click('fromPreg')
set('care_age','25');$('care_age').dispatchEvent(new Event('input',{bubbles:true}))
click('language');assert(te&&dirty&&$('care_age').value==='25'&&$('meter').classList.contains('complete'),'language')
click('language');assert(!te&&$('care_age').value==='25','language return')
set('care_next',offset(5))
$('careForm').requestSubmit();await pause()
assert(getRows('pregnancy').length===1&&events().length===1,'pregnancy')
click('changeCare');set('care_age','26');$('careForm').requestSubmit();await pause()
assert(getRows('pregnancy')[0].age==='26','edit')
assert(lastExport.length===2&&lastExport[0].length===21,'columns')
let blob=await workbook(lastExport),zip=await JSZip.loadAsync(blob)
assert((await zip.file('xl/worksheets/sheet1.xml').async('string')).includes('U2'),'excel')
for(const [k,values] of Object.entries({vaccination:{name:'Kid',relative:'Adult',vaccine:'Example',dose:'A',state:'0',next:today()},medicine:{name:'Test',unit:'Pack',state:'0',qty:'20'},attendance:{state:'0'}})){
 render(k);click('addCare')
 for(const [id,v] of Object.entries(values))set('care_'+id,v)
 $('careForm').requestSubmit();await pause();assert(getRows(k).length===1,k)
}
render('medicine');click('changeCare');set('care_state','1');$('careForm').requestSubmit();await pause();assert(getRows('medicine')[0].state==='0'&&$('error').textContent,'stock')
lock();await auth('asha01');assert(events().length===2,'reopen')
for(te of [false,true])for(const k of ['home',...Object.keys(careNames)]){
 render(k);assert(document.documentElement.scrollWidth<=375,k+' overflow '+document.documentElement.scrollWidth)
 if(spec[k]){click('addCare');assert(document.documentElement.scrollWidth<=375,k+' form')}
}
te=false
const old={...data};delete old.username
const iv=bytes(12),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf.encode(JSON.stringify(old)))
const backup=JSON.stringify({version:1,salt,iv:encode(iv),cipher:encode(new Uint8Array(cipher))})
lock();await auth('ASHA01',true);assert(!data&&$('loginError').textContent,'duplicate')
await auth('asha02',true);assert(data?.rows.length===0,'separation')
lock();await auth('asha01',false,'wrong password only');assert(!data,'wrong password')
await auth('ASHA01');assert(data?.rows.length===1,'existing')
render('report');assert((await workbook(monthly())).size>1000,'excel')
lock();localStorage.setItem(legacyStore,backup);await auth('W01');assert(data?.rows.length===1&&data.username==='W01','migration')
lock();await auth('W01');assert(data?.rows.length===1,'reopen')
lock();restore();let dt=new DataTransfer();dt.items.add(new File([backup],'test.json'));$('source').files=dt.files;set('restoreUser','other');set('pass',password);$('dialogForm').requestSubmit();await pause();assert(data?.rows.length===1&&data.username==='other','restore')
assert(getRows('medicine').length===1,'restored module');lock();sample()
for(const key of ['todayList','monthList','dueList']){click(key);assert(tab===key&&main.querySelector('.entry'),key);click('home')}
set('findTool','pregnan');$('findTool').dispatchEvent(new Event('input'))
assert(document.querySelectorAll('.hub button:not([hidden])').length===1,'search')
lock();click('signup');$('role_family').click();set('displayName','Alex');click('language')
assert($('worker').disabled&&$('role_family').checked&&$('displayName').value==='Alex','family signup')
set('username','family01');set('pw',password);set('repeat',password);$('login').requestSubmit();await pause()
assert(personal()&&tab==='home'&&!document.querySelector('[data-a=report]'),'family home')
render('records');assert(tab==='home','guard')
click('writeNote');set('diaryTitle','Checkup');set('diaryMember','Member B');set('diaryKind','4');set('diaryDate',offset(1))
click('language');assert($('diaryTitle').value==='Checkup','retain')
$('careForm').requestSubmit();await pause();assert(tab==='plans'&&upcoming().length===1,'plan')
click('finishNote');await pause();assert(!upcoming().length,'done')
click('journal');click('editNote');set('diaryTitle','Updated');$('careForm').requestSubmit();await pause()
assert(diaryRows()[0].title==='Updated','edit')
for(te of [false,true])for(const k of Object.keys(diaryNav())){render(k);assert(document.documentElement.scrollWidth<=375,k+' overflow')}
lock();await auth('asha01');assert(!personal()&&!getRows('diary').length&&data.rows.length===1,'worker separated')
lock();await auth('family01');assert(personal()&&diaryRows().length===1&&!data.rows.length,'reopen family')
te=false;render('vaccines');click('vChild')
set('kidName','Test Kid');set('kidDob',offset(-43));$('kidJE').checked=true;$('dialogForm').requestSubmit();await pause()
assert(vKids().length===1&&vSchedule(vKids()[0]).length===27,'schedule count '+vSchedule(vKids()[0]).length)
assert(vShift('2024-02-29',12)==='2025-02-28'&&vShift('2024-05-31',9)==='2025-02-28','leap')
assert(vSchedule(vKids()[0]).find(r=>r.code==='OPV1').status==='review','past review')
assert(vName('PCVb')==='PCV booster','booster')
click('vDose');set('givenDate',offset(-42));set('clinic','Test')
function attach(id,f){const d=new DataTransfer();d.items.add(f);$(id).files=d.files}
attach('certificate',new File(['%PDF-1.4 fictional'],'file.pdf'));click('language');click('language')
$('shotForm').requestSubmit();await new Promise(r=>setTimeout(r,120));await pause()
assert(vShots()[0]?.cert.ext==='pdf','attachment')
let downloaded;file=async(name,blob)=>{downloaded=new File([blob],name)}
await vCard(vKids()[0]);assert(downloaded.name==='ASHA-card.png'&&downloaded.size>10000,'card')
await vICS(vKids()[0]);const calendar=await downloaded.text();assert(calendar.includes('BEGIN:VALARM')&&!calendar.includes('Test Kid'),'calendar')
for(te of [false,true]){render('vaccines');assert(document.documentElement.scrollWidth<=375,'overflow calendar');click('vDose');assert(document.documentElement.scrollWidth<=375,'overflow dose')}
te=false;lock();await auth('asha01');render('vaccination');click('addCare')
for(const [k,v] of Object.entries({name:'Test Kid',relative:'Adult',dob:offset(-43),vaccine:'BCG',dose:'1',state:'1',given:offset(-42)}))set('care_'+k,v)
$('careForm').requestSubmit();await pause()
const wr=getRows('vaccination').find(r=>r.name==='Test Kid');assert(wr,'worker record')
render('vaccination',{form:true,old:wr});click('signDose');set('signedDose','BCG');$('dialogForm').requestSubmit();await pause()
assert(downloaded.name==='ASHA-dose.json','signed file')
const signed=downloaded
lock();await auth('family01');render('vaccines');click('vDose')
const proof=JSON.parse(await signed.text());proof.body=proof.body.replace('Test Kid','Test KID')
attach('receipt',new File([JSON.stringify(proof)],'bad.json'));await vVerify(vKids()[0],vShots()[0]);assert(!modal.open&&$('error').textContent,'reject tamper')
attach('receipt',signed);await vVerify(vKids()[0],vShots()[0]);assert(modal.open,'check signature')
$('checkedCode').checked=true;$('dialogForm').requestSubmit();await pause()
assert(vShots()[0]?.review,'reviewed')
render('journal');click('editNote');$('careForm').requestSubmit();await pause();assert(vShots()[0].review,'retained shots')
render('account');let savedFile;file=async(name,blob)=>{savedFile=new File([blob],name)}
click('backup');await pause();assert(savedFile,'backup family')
lock();restore();let files=new DataTransfer();files.items.add(savedFile);$('source').files=files.files;set('restoreUser','copyfamily');set('pass',password);$('dialogForm').requestSubmit();await pause();assert(personal()&&diaryRows().length===1,'restore family')
assert(vShots()[0]?.review&&vKids().length===1,'vaccine restore');click('journal');click('editNote');click('eraseNote');$('dialogForm').requestSubmit();await pause();assert(!diaryRows().length,'delete family')
te=false;render('vaccines');click('vChild');set('kidName','Second');set('kidDob',offset(-2));$('dialogForm').requestSubmit();await pause()
assert(vKids().length===2&&vShots().length===1&&vSchedule(vKids()[0]).every(r=>!r.shot.id),'separate')
document.querySelector('[data-a=vChild][data-id]:not([data-id=""])').click()
click('vDeleteChild');$('dialogForm').requestSubmit();await pause();assert(vKids().length===1&&vKids()[0].name==='Test Kid','remove child')
const fake=[];window.RegisterFiles={enabled:()=>true,allowed:()=>true,remind:(...args)=>fake.push(args)}
vRefresh();assert(fake.length===1&&fake[0][1].includes(today())&&!fake[0][1].includes('Kid'),'local alerts')
delete window.RegisterFiles
return 'PASS'
'@
Run-PageTest 'scrollTo(0,125)'
Start-Sleep -Milliseconds 600

Run-PageTest 'te=true;render("vaccines");scrollTo(0,400)'
Start-Sleep -Milliseconds 500

if($result -ne "PASS"){throw $result};Write-Output "$target passed"
(Invoke-Driver '/log' '{"type":"browser"}') | ForEach-Object {$_.message}
}
}finally{if($id){Invoke-RestMethod -Method Delete -Uri $base};Stop-Process -Id $driver.Id}
