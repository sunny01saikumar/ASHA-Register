param([string]$DriverPath="chromedriver.exe")
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
New-Item -ItemType Directory -Force -Path AshaAndroid/build | Out-Null
$target=([uri](Resolve-Path -LiteralPath "AshaAndroid/assets/register.html").Path).AbsoluteUri
$driver=Start-Process $DriverPath -ArgumentList '--port=9528' -WindowStyle Hidden -PassThru
Start-Sleep 1
$base='http://localhost:9528/session'
function Invoke-Driver($path,$data){(Invoke-RestMethod -Uri "$base$path" -Method Post -ContentType application/json -Body $data).value}
try{
$id=(Invoke-Driver '' '{"capabilities":{"alwaysMatch":{"browserName":"chrome","goog:chromeOptions":{"args":["--headless=new","--window-size=1200,920"]}}}}').sessionId
$base+="/$id"
Invoke-Driver '/url' (@{url=$target}|ConvertTo-Json)
function Run-PageTest($js){Invoke-Driver '/execute/sync' (@{script=$js;args=@()}|ConvertTo-Json)}
function Capture-Page($name){$data=(Invoke-RestMethod -Uri "$base/screenshot").value;[IO.File]::WriteAllBytes("$pwd\$name.png",[Convert]::FromBase64String($data))}
function Run-AsyncCheck($js){Invoke-Driver '/execute/async' (@{script=('const callback=arguments[0];(async()=>{'+$js+'})().then(callback).catch(e=>callback(e.stack))');args=@()}|ConvertTo-Json)}
Run-PageTest "sample();document.querySelector('.hero [data-a=report]').click();let ok=!!document.querySelector('[data-a=export]');render('home');return [ok,data.rows.length,document.title]"
Capture-Page 'android-demo'
Invoke-Driver '/goog/cdp/execute' '{"cmd":"Emulation.setDeviceMetricsOverride","params":{"width":375,"height":812,"deviceScaleFactor":1,"mobile":true}}'
Run-PageTest "te=true;render('home');return document.documentElement.scrollWidth"
Capture-Page 'android-mobile'
Run-PageTest "render('new');return document.documentElement.scrollWidth"
Capture-Page 'android-form'
Run-AsyncCheck @'
const pause=async()=>{while(busy)await new Promise(r=>setTimeout(r,40))}
const set=(k,v)=>$(k).value=v
const details=[]
window.RegisterDB={items:new Map(),load(id){return this.items.get(id)||''},commit(id,old,v){if(old!==(JSON.parse(this.load(id)||'{}').revision||''))return false;this.items.set(id,v);return true}}; lock();te=false;render('gate',true);set('username','demo1');set('workerName','Worker Example');set('worker','001');set('area','Example');set('pw','test passphrase only');set('repeat','test passphrase only');$('login').requestSubmit();await pause()
details.push(tab,document.documentElement.scrollWidth)
for(let date of ['2025-12-31','2026-01-01','2026-01-31','2026-02-01','2026-02-01']){
 render('new');set('date',date);set('name','\u0c38\u0c40\u0c24');set('relative','Example A');set('address','House 002');set('age',25);set('disease','Sample only');set('medicine','=1+1');window.confirm=()=>false;$('entry').requestSubmit();await pause()
}
details.push(data.rows.length,last.includes('Example A'))
render('new',{prior:data.rows[0]});details.push($('name').value,$('medicine').value==='',document.documentElement.scrollWidth)
render('new',{same:data.rows[0]});details.push($('address').value,$('name').value==='',document.documentElement.scrollWidth);window.testFile=last;lock();set('username','demo1');set('pw','test passphrase only');$('login').requestSubmit();await pause()
month='2026-01';render('report');details.push(monthly().length,document.documentElement.scrollWidth)
window.RegisterFiles={save:(filename,base64)=>{details.push(filename);if(filename.endsWith('.xlsx'))window.xlsx=base64;else window.testFile=new TextDecoder().decode(decode(base64))}}
document.querySelector('[data-a=export]').click();await pause()
goBackInRegister();details.push(tab);render('settings');document.querySelector('[data-a=backup]').click();await new Promise(r=>setTimeout(r,100))
lock();restore();let dt=new DataTransfer();dt.items.add(new File([testFile],'test.json'));$('source').files=dt.files;set('pass','test passphrase only');set('restoreUser','demo2');$('dialogForm').requestSubmit();await pause();details.push(tab,data?.rows.length)
details.push(data.workerName,JSON.parse(last).visits.length,JSON.parse(testFile).version)
lock();RegisterDB.items.clear();localStorage.setItem(legacyStore,testFile);render('gate');set('username','demo1');set('pw','test passphrase only');$('login').requestSubmit();await pause();details.push('legacy migration',data?.rows.length,localStorage.getItem(storeName)===null)
if(details.includes('TypeError')||data?.rows.length!==4||!window.xlsx)throw Error('Smoke check failed');return details
'@
$book=Run-PageTest "return window.xlsx"
if(!$book){throw "No workbook produced"};if($book){[IO.File]::WriteAllBytes("$pwd\AshaAndroid\build\test.xlsx",[Convert]::FromBase64String($book))}
(Invoke-Driver '/log' '{"type":"browser"}') | ForEach-Object {$_.message}
}finally{if($id){Invoke-RestMethod -Method Delete -Uri $base};Stop-Process -Id $driver.Id}
