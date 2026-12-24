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
const click=a=>{const b=document.querySelector('[data-a="'+a+'"]');assert(b,a);b.click()}
const save=async()=>{$('dialogForm').requestSubmit();await pause();assert(!modal.open,'submit '+$('modalErr')?.textContent)}
const native=typeof openLocal==='function'
const mk=(id,person,date,next,family='A')=>({id,person,date,next,name:'Sample '+person,family,village:'Area',address:'House '+family,age:7,relative:'Example',medicine:'',disease:''})
await persist({...data,rows:[mk('x','1',offset(-5),offset(-2)),mk('y','2',offset(-4),offset(1)),mk('z','1',today(),''),mk('c','3',today(),offset(7),'B')]})
assert(events().length===3,'older task retained')
const original=last
render('route');assert(document.querySelectorAll('section.card').length===2,'group')
click('moveDown');await pause()
assert(last!==original,'persisted order')
if(native)assert(JSON.stringify(JSON.parse(last).visits)===JSON.stringify(JSON.parse(original).visits),'cipher reuse')
click('outcome1');set('nextTask',offset(3));set('question','Call clinic');await save()
assert(events().find(x=>x.log).date===offset(3),'postpone')
click('outcome0');await save();assert(events().length===2,'one task closed')
render('shift');assert(lastExport.length===3,'shift');click('correctLog');set('correctOutcome','2');set('nextTask',offset(5));await save();assert(events().length===3,'correct outcome');click('logCase');assert(modal.open,'case link');click('close')
render('pay');click('addClaim');set('activity','Visit');set('evidence','Test');set('rate','50');await save()
assert(getRows('claims')[0].values[0]==='','blank rate')
click('editClaim');set('circular','Test');set('rule','Trial');set('effective',offset(-1));set('units','3');$('verifiedRate').checked=true;await save();assert(getRows('claims')[0].values[0]==='150.00','calc')
for(te of [true,false])for(const page of Object.keys(labels2())){render(page);assert(document.documentElement.scrollWidth<=375,page+' overflow')}
render('cases');click('addCase');set('ref','HH-014');set('reported',offset(-2));set('documented',offset(-1));await save()
let packet;file=async(name,blob)=>{packet=new File([blob],name)}
async function send(code){click('sendCase');set('recipient',code);set('packetPass',password);await save();assert(packet&&!(await packet.text()).includes('HH-014'),'encrypted case')}
async function receive(){click('receive');const d=new DataTransfer();d.items.add(packet);$('packet').files=d.files;set('packetPass',password);$('dialogForm').requestSubmit();await pause();assert(modal.open&&!$('packet'),'preview');await save()}
await send('A01')
lock();click('signup');$('role_anm').click()
for(const [id,v] of Object.entries({workerName:'Test',worker:'A01',area:'Demo',username:'anm',pw:password,repeat:password}))set(id,v)
$('login').requestSubmit();await pause()
assert(reviewer()&&!getRows('cases').length,'role isolated')
render('records');assert(tab==='home','restricted');render('cases');await receive()
click('reviewCase');set('reviewNote','Test result');$('confirmCase').checked=true;await save();await send('W01')
lock();await auth('asha01');render('cases');await receive()
assert(getRows('cases')[0].state===2,'resolution returned')
click('reviewCase');set('reviewNote','Needs review');await save()
assert(getRows('cases')[0].state===3,'reopen')
const saved=last
if(native){
 const commit=RegisterDB.commit;RegisterDB.commit=()=>false
 let failed=false;try{await persist({...data,rows:[]})}catch{failed=true}
 RegisterDB.commit=commit
 assert(failed&&(await readAccount(storeName))===saved,'failed commit')
}else{
 let aborted=false;try{await browserTransaction('readwrite',(s,done,abort)=>{s.put('interrupted',storeName);abort('interrupted')})}catch{aborted=true}
 assert(aborted&&(await readAccount(storeName))===saved,'aborted transaction')
 const put=IDBObjectStore.prototype.put
 IDBObjectStore.prototype.put=function(){throw new DOMException('storage full','QuotaExceededError')}
 try{await persist({...data,rows:[]})}catch{}
 IDBObjectStore.prototype.put=put
 assert((await readAccount(storeName))===saved&&last===saved,'quota failure')
}
let rejected=false
try{last=null;await persist({...data,rows:[]})}catch(e){rejected=true}finally{last=saved}
assert(rejected&&(await readAccount(storeName))===saved,'conflict')
if(!native){
 const raw=await fromVault(storeName)
 assert(raw&&!raw.includes('HH-014'),'vault')
 const testId='test-rollback';localStorage.setItem(testId,raw);await migrateAccount(testId,raw)
 assert((await fromVault('rollback:'+testId))===raw,'rollback')
}
lock();packet=null;click('paperOnly');set('paperPlace','Test PHC');$('dialogForm').requestSubmit();await new Promise(r=>setTimeout(r,50));assert($('sharePreview')&&!data,'no login paper');click('close');assert(!packet,'no paper download')
diaryDemo();render('vaccines');click('vDose');click('doseIssue');set('issueNote','Date?');await save();assert(diaryRows()[0].question==='Date?'&&!vShots().length,'separate flag')
render('diaryEdit',{kind:2});assert($('diaryTitle').parentElement.textContent.includes('Vaccine name'),'dynamic title')
set('diaryKind','4');$('diaryKind').dispatchEvent(new Event('change'));set('diaryTitle','Clinic');set('place','Centre');set('reminderType','3');$('clinicDate').checked=true;$('careForm').requestSubmit();await pause();assert(diaryRows()[0].place==='Centre'&&vAlertDates().includes(today()),'appointment')
packet=null;click('shareEntry');click('close');assert(!packet,'cancelled')
click('paper');$('dialogForm').requestSubmit();await new Promise(r=>setTimeout(r,300));assert(packet?.name==='ASHA-family.png','print card')
lock();await auth('asha01');render('route')
return 'PASS'
'@
Run-PageTest 'scrollTo(0,125)'
Start-Sleep -Milliseconds 600

Run-PageTest 'te=true;render("route");scrollTo(0,400)'
Start-Sleep -Milliseconds 500

if($result -ne "PASS"){throw $result};Write-Output "$target passed"
(Invoke-Driver '/log' '{"type":"browser"}') | ForEach-Object {$_.message}
}
}finally{if($id){Invoke-RestMethod -Method Delete -Uri $base};Stop-Process -Id $driver.Id}
