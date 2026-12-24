// India UIP age bands. Calendar anchors are review dates, never catch-up instructions.
const vLabel=()=>t('Vaccines','టీకాలు')
const vGuide=()=>t('India UIP · Review dates only. A missing entry does not mean a missed vaccination. Confirm timing and any catch-up with your ANM or clinic.','భారత యూఐపీ · ఇవి సమీక్ష తేదీలు మాత్రమే. నమోదు లేకపోతే టీకా వేయలేదని అర్థం కాదు. తేదీలను ఏఎన్‌ఎం లేదా వైద్యులతో నిర్ధారించండి.')
const vNames={
 BCG:['BCG','బీసీజీ'],HepB:['Hepatitis B','హెపటైటిస్ బి'],OPV:['OPV','ఓపీవీ'],Penta:['Pentavalent','పెంటావాలెంట్'],RVV:['Rotavirus','రోటావైరస్'],IPV:['fIPV','ఎఫ్‌ఐపీవీ'],PCV:['PCV','పీసీవీ'],MR:['MR','ఎంఆర్'],JE:['JE','జేఈ'],DPT:['DPT','డీపీటీ'],Td:['Td','టీడీ'],HPV:['HPV','హెచ్‌పీవీ']}
const vBands=[
 [0,0,'Birth','పుట్టినప్పుడు','BCG HepB OPV0'],
 [42,0,'6 weeks','6 వారాలు','OPV1 Penta1 RVV1 IPV1 PCV1'],
 [70,0,'10 weeks','10 వారాలు','OPV2 Penta2 RVV2'],
 [98,0,'14 weeks','14 వారాలు','OPV3 Penta3 RVV3 IPV2 PCV2'],
 [0,9,'9–11 months','9–11 నెలలు','MR1 IPV3 PCVb JE1',12],
 [0,16,'16–23 months','16–23 నెలలు','MR2 DPTb1 OPVb JE2',24],
 [0,60,'5–6 years','5–6 సంవత్సరాలు','DPTb2',84],
 [0,120,'10 years','10 సంవత్సరాలు','Td1',132],
 [0,168,'14 years','14 సంవత్సరాలు','HPV',180],
 [0,192,'16 years','16 సంవత్సరాలు','Td2',204]]
const vKeys=vBands.flatMap(b=>b[4].split(' '))
const vKids=()=>getRows('children')
const vShots=()=>getRows('shots')
const vDate=d=>d.toISOString().slice(0,10)
function vShift(s,months,days=0){
 const d=new Date(s+'T12:00Z'),day=d.getUTCDate()
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months+1);d.setUTCDate(0)
 d.setUTCDate(Math.min(day,d.getUTCDate())+days)
 return vDate(d)
}
function vName(k){
 const [,id,b,n]=k.match(/^([A-Z][a-zA-Z]*?)(b?)(\d*)$/)
 return t(...vNames[id])+(b?t(' booster',' బూస్టర్'):'')+(n?' '+n:'')
}
function vSchedule(child){
 const saved=new Map(vShots().filter(r=>r.child===child.id).map(r=>[r.code,r]))
 return vBands.flatMap(([days,m,en,local,keys,end])=>keys.split(' ').filter(k=>(child.je||!k.startsWith('JE'))&&(child.hpv||k!=='HPV')).map(code=>{
 const shot=saved.get(code)||{},date=vShift(child.dob,m,days),due=shot.plan||date
 const until=shot.plan||(!end?date:vShift(child.dob,end,-1))
 const status=shot.given?'given':until<today()?'review':due<=today()?'now':due<=offset(7)?'soon':'later'
 return {code,date,due,until,status,age:t(en,local),shot}
 }))
}
const vPending=r=>['review','now','soon'].includes(r.status)
const vStatus=s=>({given:t('Recorded','నమోదైంది'),review:t('Past date · check','తేదీ దాటింది · చూడండి'),now:t('Due window','ప్రస్తుత గడువు'),soon:t('Next 7 days','వచ్చే 7 రోజులు'),later:t('Upcoming','రాబోయేవి')})[s]
const vPlus=()=>btn('vChild',t('＋ Add child','＋ చిన్నారిని చేర్చండి'),'primary')
const vChildBy=id=>vKids().find(c=>c.id===id)
function vBanner(){
 const n=vKids().flatMap(vSchedule).filter(vPending).length
 return '<section class="card vBanner">'+sym('vaccination')+'<div><h3>'+t('Child vaccinations','చిన్నారుల టీకాలు')+'</h3><small>'+(n?n+' · '+t('Review or upcoming','సమీక్ష లేదా రాబోయేవి'):t('Calendar, doses & certificates','క్యాలెండర్, డోసులు, ధ్రువపత్రాలు'))+'</small></div>'+btn('vaccines',t('Open','తెరువు'),'pill')+'</section>'
}
function vHome(ctx){
 const kids=vKids(),c=vChildBy(ctx.child)||kids[0]
 const head=heading('vaccination',vPlus())
 if(!c){$('view').innerHTML=head+'<section class="card">'+strip(t('Start a child’s calendar','చిన్నారి క్యాలెండర్ ప్రారంభించండి'))+notice(t('Add a name and date of birth to create a calendar. Earlier diary notes remain in Diary.','క్యాలెండర్ కోసం పేరు, పుట్టిన తేదీ నమోదు చేయండి. పాత వివరాలు డైరీలోనే ఉంటాయి.'))+'<p>'+vGuide()+'</p></section>';return}
 ctx.child=c.id
 if(ctx.code)return vForm(c,ctx.code)
 const rows=vSchedule(c),done=rows.filter(r=>r.status==='given').length
 const filter=ctx.filter||'all'
 const filters=[['all',t('All','అన్నీ')],['check',t('Review & soon','సమీక్ష, త్వరలో')],['later',t('Later','తర్వాత')],['given',vStatus('given')]]
 const list=rows.filter(r=>filter==='all'||(filter==='check'?vPending(r):r.status===filter))
 const shown=list.map(r=>'<div class="vDose"><div><b>'+esc(vName(r.code))+'</b><small>'+r.age+' · '+(r.shot.plan&&!r.shot.given?t('Clinic date','క్లినిక్ తేదీ')+' ':'')+display(r.shot.given||r.due)+'</small><span class="vTag '+r.status+'">'+vStatus(r.status)+'</span>'+(r.shot.cert?' · '+t('File','ఫైల్'):'')+(r.shot.review?' · ✓ '+t('Worker checked','కార్యకర్త ధ్రువీకరణ'):'')+'</div>'+btn('vDose',r.shot.id?editText():t('Record','నమోదు'),'pill',r.code)+'</div>').join('')
 $('view').innerHTML=head+'<section class="card"><label>'+t('Child','చిన్నారి')+'<select id="kidPicker">'+options(kids.map(x=>x.name+' · '+display(x.dob)),kids.indexOf(c))+'</select></label><div class="vSummary">'+strip(t('Recorded doses','నమోదైన డోసులు'),'<b>'+done+' / '+rows.length+'</b>')+'<div class="track"><span style="width:'+100*done/rows.length+'%"></span></div>'+toolsLine(btn('vCard',t('↓ Card','↓ కార్డు'),'primary'),btn('vCalendar',t('↓ Calendar','↓ క్యాలెండర్')),btn('vNotify',t('Alerts','అలర్టులు')),btn('vChild',t('Edit child','వివరాలు మార్చు'),'',c.id))+'</div>'+notice(vGuide())+toolsLine(...filters.map(([k,s])=>btn('vFilter',s+' · '+rows.filter(r=>k==='all'||(k==='check'?vPending(r):r.status===k)).length,filter===k?'primary':'',k)))+(shown||none(t('No matching doses.','డోసులు లేవు.')))+'<small>'+t('Reference · MoHFW Routine Immunization Manual, chapter 3. HPV campaign 2026. Diary notes stay separate.','ఆధారం · ఆరోగ్య మంత్రిత్వ శాఖ టీకాల మార్గదర్శకం, అధ్యాయం 3. హెచ్‌పీవీ కార్యక్రమం 2026. డైరీ వివరాలు వేరుగా ఉంటాయి.')+'</small></section>'
 $('kidPicker').onchange=e=>render('vaccines',{child:kids[+e.target.value].id})
}
const vCheck=(id,label,checked=false)=>'<label class="check"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'>'+label+'</label>'
async function vSave(children,shots,child){
 await update({...data,modules:{...data.modules,children,shots}},'vaccines',t('Calendar updated','క్యాలెండర్ నవీకరించబడింది'),{child})
 if(personal())vRefresh()
}
function vEdit(id){
 const c=vChildBy(id),used=c&&vShots().some(r=>r.child===id)
 dialog(c?t('Edit child','చిన్నారి వివరాలు'):t('Add child','చిన్నారిని చేర్చండి'),input('kidName',t('Child name','చిన్నారి పేరు'),c?.name,'text','required maxlength="70"')+input('kidDob',t('Birth date','పుట్టిన తేదీ'),c?.dob,'date','required min="1900-01-01" max="'+today()+'"')+vCheck('kidJE',t('Include JE (only in applicable districts)','జేఈ చేర్చండి (వర్తించే జిల్లాల్లో మాత్రమే)'),c?.je)+vCheck('kidHPV',t('Include HPV (eligible girls aged 14)','హెచ్‌పీవీ చేర్చండి (అర్హత ఉన్న 14 ఏళ్ల బాలికలకు)'),c?.hpv)+(used?notice(t('Name or birth date changes clear worker checks. Remove linked doses before disabling a vaccine.','పేరు లేదా పుట్టిన తేదీ మార్చితే ధ్రువీకరణలు తొలగుతాయి. టీకా ఎంపిక తీసే ముందు దాని నమోదులు తొలగించండి.')):''),t('Save','సేవ్'),async()=>{
 const x={id:c?.id||uidCare(),name:$('kidName').value.trim(),dob:$('kidDob').value,je:$('kidJE').checked,hpv:$('kidHPV').checked}
 const valid=vSchedule(x).map(r=>r.code)
 if(!x.name||vKids().some(y=>y!==c&&norm(y.name)===norm(x.name)&&x.dob===y.dob))return $('modalErr').textContent=t('Use a distinct name.','వేరే పేరు వాడండి.')
 if(c&&vShots().some(r=>r.child===id&&(!valid.includes(r.code)||(r.given||r.plan)<x.dob)))return $('modalErr').textContent=t('Check existing doses before this change.','ముందుగా ఉన్న డోసులు తనిఖీ చేయండి.')
 const shots=vShots().map(r=>c&&r.child===id&&(x.name!==c.name||x.dob!==c.dob)?{...r,review:null}:r)
 modal.close();await vSave([x,...vKids().filter(y=>y!==c)],shots,x.id)
 })
 if(c){
 $('dialogForm').insertAdjacentHTML('beforeend',btn('vDeleteChild',t('Remove child','చిన్నారి వివరాలు తొలగించు'),'link danger',c.id))
 }
}
function vForm(c,code){
 const row=vSchedule(c).find(r=>r.code===code),s=row.shot
 $('view').innerHTML='<section class="card">'+strip(esc(vName(code)),btn('vBack',t('Back','వెనక్కి')))+'<p>'+esc(c.name)+' · '+row.age+' · '+display(row.date)+'</p>'+notice(vGuide())+'<form id="shotForm" autocomplete="off">'+input('givenDate',t('Date actually given · blank if pending','టీకా ఇచ్చిన తేదీ · ఇవ్వకపోతే ఖాళీగా ఉంచండి'),s.given,'date','min="'+c.dob+'" max="'+today()+'"')+input('planDate',t('Clinic appointment for this dose','ఈ డోసు కోసం క్లినిక్ తేదీ'),s.plan,'date','min="'+c.dob+'" max="2100-12-31"')+input('clinic',t('Clinic or notes','క్లినిక్ లేదా గమనికలు'),s.clinic,'text','maxlength="150"')+input('certificate',t('Attach certificate · JPG, PNG or PDF up to 450 KB','ధ్రువపత్రం · JPG, PNG లేదా PDF 450 KB వరకు'),'','file','accept="image/jpeg,image/png,application/pdf"')+(s.cert?toolsLine(btn('vFile',t('Download file','ఫైల్ పొందండి')))+vCheck('removeFile',t('Remove attachment','ఫైల్ తొలగించండి')):'')+'<small>'+t('Stored locally. Back up after attaching. Changing a record clears its worker check.','పరికరంలో నిల్వ అవుతుంది. బ్యాకప్ తీసుకోండి. నమోదు మార్చితే ధ్రువీకరణ తొలగుతుంది.')+'</small>'+actions(submit(t('Save dose','డోసు సేవ్')),s.id?btn('vRemove',t('Delete','తొలగించు'),'danger'):'')+'</form></section>'+(s.given?'<section class="card">'+strip(t('ASHA verification','ఆశా ధ్రువీకరణ'))+(s.review?notice('✓ '+esc(s.review.worker)+' · '+esc(s.review.code)+' · '+esc(s.review.print)):'')+'<p>'+t('Ask your worker for a signed file for this dose. Compare the code directly with them. Local accounts do not prove employment.','ఈ డోసుకు కార్యకర్త సంతకం చేసిన ఫైల్ అడగండి. కోడ్‌ను వారితో పోల్చండి. స్థానిక ఖాతా ఉద్యోగానికి రుజువు కాదు.')+'</p>'+input('receipt',t('Signed file','సంతకం చేసిన ఫైల్'),'','file','accept=".json,application/json"')+btn('vVerify',t('Check file','ఫైల్ తనిఖీ చేయండి'))+'</section>':'')
 $('view').insertAdjacentHTML('beforeend',toolsLine(btn('doseIssue',t('Flag a date mismatch','తేదీ తేడా నమోదు చేయండి')),btn('portal','U-WIN ↗','','U-WIN')))
 $('shotForm').oninput=()=>dirty=true
 $('shotForm').onsubmit=async e=>{
 e.preventDefault();if(busy)return
 const given=$('givenDate').value,plan=$('planDate').value,clinic=$('clinic').value.trim(),upload=$('certificate').files[0]
 let cert=$('removeFile')?.checked?null:s.cert
 if(upload){
 if(upload.size>450*1024)return err(t('File exceeds 450 KB.','ఫైల్ 450 KB మించకూడదు.'))
 let arr;try{arr=new Uint8Array(await upload.arrayBuffer())}catch{return err(t('Could not read this file.','ఫైల్ చదవడం సాధ్యం కాలేదు.'))}
 if(!personal()||!e.target.isConnected||$('certificate').files[0]!==upload)return
 const head=Array.from(arr.slice(0,8)).join(',')
 const ext=head.startsWith('255,216,255,')?'jpg':head==='137,80,78,71,13,10,26,10'?'png':head.startsWith('37,80,68,70,45,')?'pdf':''
 if(!ext)return err(t('Choose JPG, PNG or PDF.','JPG, PNG లేదా PDF ఎంచుకోండి.'))
 cert={ext,body:encode(arr)}
 }
 if(!given&&!plan&&!clinic&&!cert)return err(t('Add a date, note or certificate.','తేదీ, గమనిక లేదా ధ్రువపత్రం చేర్చండి.'))
 const shot={id:s.id||uidCare(),child:c.id,code,given,plan,clinic,cert,review:given===s.given&&plan===s.plan&&clinic===s.clinic&&cert===s.cert?s.review:null}
 await vSave(vKids(),[shot,...vShots().filter(r=>r!==s)],c.id)
 }
}
const vNative=()=>typeof RegisterFiles!=='undefined'&&typeof RegisterFiles.remind==='function'
const vAlertText=()=>t('Open ASHA Register to review your calendar.','క్యాలెండర్ కోసం ఆశా రిజిస్టర్ తెరవండి.')
const vAlertKey=()=> 'v-alert-'+storeName
let vLastNotice=''
function vAlertDates(){
 const dates=new Set()
 for(const r of upcoming())if(r.confirmed&&r.preference===3&&r.date>=today()){const early=vShift(r.date,0,-1);if(early>=today())dates.add(early);dates.add(r.date)}
 for(const c of vKids())for(const r of vSchedule(c)){
 if(r.status==='given')continue
 if(r.due>=today()){
 const early=vShift(r.due,0,-7)
 dates.add(early<today()?today():early);dates.add(r.due)
 }
 if(r.until<today())dates.add(today())
 else dates.add(vShift(r.until,0,1))
 }
 return [...dates].sort()
}
async function vWebAlert(){
 if(!personal()||demo||vNative()||!('Notification' in window)||Notification.permission!=='granted'||!localStorage.getItem(vAlertKey()))return
 const mark=storeName+today()
 if(mark===vLastNotice||localStorage.getItem(vAlertKey())===today()||!vAlertDates().includes(today()))return
 const opts={body:vAlertText(),tag:'asha-reminder'}
 if('serviceWorker' in navigator&&location.protocol==='https:'){
 const reg=await navigator.serviceWorker.register('/alerts.js')
 await navigator.serviceWorker.ready
 if(!personal()||mark!==storeName+today()||!localStorage.getItem(vAlertKey()))return
 await reg.showNotification('ASHA Register',opts)
 }else new Notification('ASHA Register',opts)
 vLastNotice=mark;localStorage.setItem(vAlertKey(),today())
}
function vRefresh(){
 if(!personal()||demo)return
 try{
 if(vNative()){
 if(RegisterFiles.enabled(storeName))RegisterFiles.remind(storeName,vAlertDates().join(','),te,false)
 }else vWebAlert().catch(()=>{})
 }catch{}
}
let vDay=today()
function vTick(){
 const changed=today()!==vDay;vDay=today()
 if(!personal())return
 if(changed&&tab==='vaccines'&&!careState.code&&!modal.open&&!busy)render(tab,careState)
 if(!vNative())vWebAlert().catch(()=>{})
}
setInterval(vTick,60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)vTick()})
function vAlerts(){
 if(demo)return toast(t('Use a personal account for alerts.','అలర్టులకు వ్యక్తిగత ఖాతా వాడండి.'))
 const native=vNative(),on=native?RegisterFiles.enabled(storeName):!!localStorage.getItem(vAlertKey())
 const allowed=native?RegisterFiles.allowed():('Notification' in window&&Notification.permission==='granted')
 dialog(t('Calendar alerts','క్యాలెండర్ అలర్టులు'),notice(native?t('Android reminders can appear in the background. Times may vary.','ఆండ్రాయిడ్‌లో యాప్ మూసినా అలర్టులు రావచ్చు. సమయం మారవచ్చు.'):t('Website alerts work while the diary is open and unlocked. For closed tabs download the calendar and import it into a calendar app.','డైరీ తెరిచి ఉన్నప్పుడే వెబ్ అలర్టులు వస్తాయి. ఇతర సమయాలకు క్యాలెండర్ డౌన్‌లోడ్ చేసి క్యాలెండర్ యాప్‌లో చేర్చండి.'))+'<p>'+t('One generic alert for all children, 7 days before, on the review date and after a missed date. Also covers selected confirmed appointments the day before and on the date. No names on the lock screen.','అందరి కోసం ఒకే అలర్టు. 7 రోజుల ముందు, సమీక్ష రోజు, గడువు దాటిన తర్వాత. ఎంచుకున్న అపాయింట్‌మెంట్ ముందు రోజు, అదే రోజు కూడా. పేర్లు చూపించము.')+'</p><b>'+(on&&!allowed?t('Blocked · allow notifications in device settings','పరికర సెట్టింగుల్లో నోటిఫికేషన్లకు అనుమతి ఇవ్వండి'):on?t('Enabled','ఆన్'):t('Off','ఆఫ్'))+'</b>',on?t('Turn off','ఆఫ్ చేయండి'):t('Enable','ఆన్ చేయండి'),async()=>{
 try{
 if(native)RegisterFiles.remind(storeName,on?'off':vAlertDates().join(','),te,true)
 else if(on)localStorage.removeItem(vAlertKey())
 else{
 if(!('Notification' in window)||await Notification.requestPermission()!=='granted')throw Error()
 if(!personal()||!modal.open)return
 localStorage.setItem(vAlertKey(),'1');vLastNotice=''
 try{await vWebAlert()}catch{localStorage.removeItem(vAlertKey());throw Error()}
 }
 modal.close();toast(on?t('Alerts turned off','అలర్టులు ఆఫ్ అయ్యాయి'):t('Check notification permission in settings','సెట్టింగుల్లో నోటిఫికేషన్ అనుమతి చూడండి'))
 }catch{$('modalErr').textContent=t('Alerts unavailable. Allow notifications or use Calendar download.','నోటిఫికేషన్లకు అనుమతి ఇవ్వండి లేదా క్యాలెండర్ డౌన్‌లోడ్ చేయండి.')}
 })
}
function vICS(c){
 const dates=[...new Set(vSchedule(c).filter(r=>!r.shot.given).map(r=>r.due<today()?today():r.due))].sort()
 if(!dates.length)return err(t('No pending dates.','పెండింగ్ తేదీలు లేవు.'))
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ASHA Register//Review//EN','CALSCALE:GREGORIAN']
 for(const date of dates){
 const d=date.replaceAll('-','')
 lines.push('BEGIN:VEVENT','UID:'+c.id.replace(/[^A-Za-z0-9]/g,'')+'-'+d+'@asha.local','DTSTAMP:'+stamp,'DTSTART:'+d+'T090000','DTEND:'+d+'T091500','SUMMARY:'+t('ASHA calendar review','ఆశా క్యాలెండర్'),'CLASS:PRIVATE')
 for(const alarm of ['-P7D','-PT0M'])lines.push('BEGIN:VALARM','TRIGGER:'+alarm,'ACTION:DISPLAY','DESCRIPTION:ASHA Register','END:VALARM')
 lines.push('END:VEVENT')
 }
 lines.push('END:VCALENDAR','')
 return file('ASHA-calendar.ics',new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}))
}
async function vCard(c){
 const rows=vSchedule(c),canvas=document.createElement('canvas')
 canvas.width=1340;canvas.height=360+rows.length*63
 const g=canvas.getContext('2d')
 const box=(y,h,color)=>{g.fillStyle=color;g.fillRect(0,y,1340,h)}
 function write(s,x,y,w,b=false,color='#153e43',size=26){
 g.font=(b?'bold ':'')+size+'px sans-serif';g.fillStyle=color;g.fillText(s,x,y,w)
 }
 box(0,canvas.height,'white');box(0,169,'#095c56')
 write(t('ASHA Register  /  Vaccination card','ఆశా రిజిస్టర్  /  టీకాల కార్డు'),38,52,1000,true,'white',34)
 write(c.name,38,124,760,true,'white',39)
 write(t('Born ','పుట్టిన తేదీ ')+display(c.dob),845,122,456,false,'white')
 const columns=[36,371,666,972],width=[317,275,285,332]
 const row=(a,y,b)=>a.forEach((s,i)=>write(s,columns[i],y,width[i],b))
 box(169,62,'#cfeee4')
 row([vLabel(),t('Age band','వయస్సు'),t('Review from','సమీక్ష తేదీ'),t('Given · ✓ checked','ఇచ్చిన తేదీ · ✓ తనిఖీ')],211,true)
 rows.forEach((r,i)=>{
 const y=231+i*63
 if(i%2===0)box(y,63,'#eff7f5')
 row([vName(r.code),r.age,r.due,r.shot.given?r.shot.given+(r.shot.review?' ✓':''):vStatus(r.status)],y+42,false)
 })
 write(t('Family record only · ✓ local worker check · not an official certificate','కుటుంబ నమోదు మాత్రమే · ✓ స్థానిక కార్యకర్త తనిఖీ · అధికారిక ధ్రువపత్రం కాదు'),36,canvas.height-70,1270,true)
 write(t('Confirm dates with your clinic. Created ','క్లినిక్‌లో తేదీలు నిర్ధారించండి. తయారు చేసిన తేదీ ')+today(),36,canvas.height-24,1270)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(blob&&personal()&&vKids().includes(c))await file('ASHA-card.png',blob)
}
function vDownload(a,c,s){
 dialog(t('Save a copy?','కాపీ సేవ్ చేయాలా?'),notice(a==='vCalendar'?t('Import the .ics file into your calendar. It has generic reminders only. Past dates are grouped today. Remove old imports before replacing. Your calendar may sync dates online.','క్యాలెండర్‌లో .ics ఫైల్ చేర్చండి. పేర్లు ఉండవు. గత తేదీలు ఈ రోజుకు చేర్చబడతాయి. పాత కాపీ తొలగించండి. తేదీలు ఆన్‌లైన్‌లో సింక్ కావచ్చు.'):t('This file is unencrypted. Keep it private.','ఈ ఫైలుకు రక్షణ లేదు. గోప్యంగా ఉంచండి.')),t('Download','డౌన్‌లోడ్'),async()=>{
 modal.close()
 try{
 if(a==='vCalendar')await vICS(c)
 else if(a==='vCard')await vCard(c)
 else if(['jpg','png','pdf'].includes(s.cert.ext))await file('ASHA-certificate.'+s.cert.ext,new Blob([decode(s.cert.body)],{type:({pdf:'application/pdf',png:'image/png',jpg:'image/jpeg'})[s.cert.ext]}))
 }catch{err(t('Download failed.','డౌన్‌లోడ్ విఫలమైంది.'))}
 })
}
const vAlgo={name:'ECDSA',namedCurve:'P-256'},vSignAlgo={name:'ECDSA',hash:'SHA-256'}
async function vPrint(pub){
 const hash=await crypto.subtle.digest('SHA-256',decode(pub))
 return [...new Uint8Array(hash).slice(0,10)].map(n=>n.toString(16).padStart(2,'0')).join('').match(/.{4}/g).join(' ')
}
async function vSign(r){
 if(demo||personal()||r?.state!=='1'||!r.given||!r.dob||!getRows('vaccination').includes(r))return
 const keys=vKeys
 dialog(t('Confirm the dose','డోసు నిర్ధారించండి'),'<p>'+esc([r.name,r.dob,r.vaccine,r.dose,r.given].join(' · '))+'</p><label>'+t('Match the documented vaccine and dose','నమోదైన టీకా, డోసు ఎంచుకోండి')+'<select id="signedDose" required><option value="">—</option>'+keys.map(k=>'<option value="'+k+'">'+esc(vName(k))+'</option>').join('')+'</select></label>'+notice(t('Check the original record first. Share this unencrypted file only with the authorized family. It contains name, birth date, dose, date and worker details.','అసలు రికార్డు తనిఖీ చేయండి. ఈ ఫైలులో పేరు, పుట్టిన తేదీ, డోసు, తేదీ, కార్యకర్త వివరాలు ఉంటాయి. అనుమతి ఉన్న కుటుంబానికే ఇవ్వండి.')),t('Sign & save','సంతకం చేసి సేవ్ చేయండి'),async()=>{
 const code=$('signedDose').value
 if(!vKeys.includes(code))return
 busy=true
 try{
 let pair=data.vaccineKey
 if(!pair){
 const keys=await crypto.subtle.generateKey(vAlgo,true,['sign','verify'])
 pair={private:encode(new Uint8Array(await crypto.subtle.exportKey('pkcs8',keys.privateKey))),public:encode(new Uint8Array(await crypto.subtle.exportKey('spki',keys.publicKey)))}
 if(!data||!getRows('vaccination').includes(r))return
 await persist({...data,vaccineKey:pair})
 }
 const sk=await crypto.subtle.importKey('pkcs8',decode(pair.private),vAlgo,false,['sign'])
 const body=JSON.stringify({type:'asha-dose-1',name:r.name,dob:r.dob,given:r.given,dose:code,original:r.vaccine+' · '+r.dose,worker:data.workerName||data.worker,code:data.worker})
 const signature=encode(new Uint8Array(await crypto.subtle.sign(vSignAlgo,sk,utf.encode(body))))
 const print=await vPrint(pair.public)
 if(!data||!modal.open)return
 modal.close()
 $('workerProof').textContent=t('Compare this code with the family · ','కుటుంబంతో ఈ కోడ్ పోల్చండి · ')+print
 await file('ASHA-dose.json',new Blob([JSON.stringify({body,signature,pub:pair.public})],{type:'application/json'}))
 }catch{if($('modalErr'))$('modalErr').textContent=t('Could not sign. Reload and try again.','సంతకం కాలేదు. మళ్లీ ప్రయత్నించండి.')}finally{busy=false}
 })
}
async function vVerify(c,s){
 const f=$('receipt').files[0]
 if(!f||f.size>16000)return err(t('Choose the worker’s signed JSON file.','కార్యకర్త సంతకం చేసిన JSON ఫైల్ ఎంచుకోండి.'))
 try{
 const {body,signature,pub}=JSON.parse(await f.text())
 const pk=await crypto.subtle.importKey('spki',decode(pub),vAlgo,false,['verify'])
 if(!await crypto.subtle.verify(vSignAlgo,pk,decode(signature),utf.encode(body)))throw Error()
 const p=JSON.parse(body)
 if(p.type!=='asha-dose-1'||norm(p.name)!==norm(c.name)||p.dob!==c.dob||p.dose!==s.code||p.given!==s.given||!p.worker||!p.code)throw Error()
 const print=await vPrint(pub)
 if(!personal()||!vShots().includes(s)||careState.code!==s.code||careState.child!==c.id)return
 dialog(t('Compare with your worker','కార్యకర్తతో పోల్చండి'),'<p>'+esc([p.worker,p.code,p.original,vName(p.dose),p.given].join(' · '))+'</p><b>'+esc(print)+'</b>'+notice(t('Confirm the code and dose directly with your known worker. Anyone can create a local worker account.','మీకు తెలిసిన కార్యకర్తతో కోడ్, డోసు నిర్ధారించండి. స్థానిక ఖాతా ఎవరైనా తెరవవచ్చు.'))+vCheck('checkedCode',t('I compared both in person','రెండూ స్వయంగా పోల్చాను')),t('Confirm','నిర్ధారించు'),async()=>{
 if(!$('checkedCode').checked)return $('modalErr').textContent=t('Compare the code first.','ముందుగా కోడ్ పోల్చండి.')
 modal.close();await vSave(vKids(),vShots().map(r=>r===s?{...s,review:{worker:p.worker,code:p.code,print,body,signature,pub}}:r),c.id)
 })
 }catch{if(personal())err(t('Invalid signature or different child, dose or date.','సంతకం లేదా చిన్నారి, డోసు, తేదీ సరిపోలలేదు.'))}
}
function vClick(a,id){
 const c=vChildBy(careState.child),s=c&&vShots().find(r=>r.child===c.id&&r.code===careState.code)
 if(a==='vDeleteChild'&&c&&id===c.id&&modal.open){
 modal.close()
 dialog(t('Remove child and all doses?','చిన్నారి వివరాలు, అన్ని డోసులు తొలగించాలా?'),notice(esc(c.name)+' · '+t('All linked certificates and worker checks will be deleted. Diary notes stay separate.','జత చేసిన ధ్రువపత్రాలు, కార్యకర్త ధ్రువీకరణలు తొలగుతాయి. డైరీ గమనికలు వేరుగా ఉంటాయి.')),t('Delete','తొలగించు'),async()=>{modal.close();await vSave(vKids().filter(x=>x!==c),vShots().filter(x=>x.child!==c.id))})
 }
 else if(a==='vChild')vEdit(id)
 else if(a==='vBack')render('vaccines',{child:c.id})
 else if(a==='vDose')render('vaccines',{child:c.id,code:id})
 else if(a==='vFilter')render('vaccines',{child:c.id,filter:id})
 else if(a==='vRemove')dialog(t('Delete dose and attached file?','డోసు, ఫైల్ తొలగించాలా?'),'<p>'+esc(c.name)+' · '+vName(s.code)+'</p>',t('Delete','తొలగించు'),async()=>{modal.close();await vSave(vKids(),vShots().filter(r=>r!==s),c.id)})
 else if(a==='vNotify')vAlerts()
 else if(a==='vVerify')vVerify(c,s)
 else if(['vFile','vCard','vCalendar'].includes(a))vDownload(a,c,s)
}
function vWorkerButton(old){
 const ok=old?.state==='1'&&old.given&&old.dob
 $('view').insertAdjacentHTML('beforeend','<section class="card">'+strip(t('Family verification','కుటుంబ ధ్రువీకరణ'))+notice(t('Save a given dose with birth date first, then reopen it to sign.','పుట్టిన తేదీతో ఇచ్చిన డోసు సేవ్ చేసి సంతకం కోసం మళ్లీ తెరవండి.'))+(ok?btn('signDose',t('Sign saved dose','సేవ్ చేసిన డోసుకు సంతకం చేయండి'),'primary',old.id):'')+'<p id="workerProof"></p></section>')
}
