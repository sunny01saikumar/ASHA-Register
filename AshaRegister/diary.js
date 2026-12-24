const personal=()=>data?.role==='family'
const familyTitle=()=>t('Patient / Family','రోగి / కుటుంబం')
const workerTitle=()=>t('ASHA worker','ఆశా కార్యకర్త')
function chooseRole(){
 return '<fieldset class="roles"><legend>'+t('Who will use this account?','ఈ ఖాతాను ఎవరు వాడతారు?')+'</legend>'+[['worker',workerTitle(),'patients'],['family',familyTitle(),'families'],['anm',roleLabel('anm'),'pregnancy'],['supervisor',roleLabel('supervisor'),'summary']].map(([v,s,icon])=>'<label><input type="radio" name="role" id="role_'+v+'" value="'+v+'" '+(v==='worker'?'checked':'')+'><span>'+sym(icon)+s+'</span></label>').join('')+'</fieldset><div id="roleHint" class="hintbox"></div>'
}
function refreshRole(){
 const family=$('role_family').checked
 for(const id of ['workerName','worker','area','displayName']){
  const show=(id==='displayName')===family
  $(id).disabled=!show
  $(id).closest('label').hidden=!show
 }
 $('worker').closest('.pair').hidden=family
 const role=$('role_anm').checked?'anm':$('role_supervisor').checked?'supervisor':'worker'
 $('workerName').parentElement.firstChild.nodeValue=roleLabel(role)+' · '+labels()[0]
 $('roleHint').textContent=!family&&role!=='worker'?t('Review only your own and imported cases. No official account access.','మీ కేసులు, దిగుమతి చేసినవి మాత్రమే. అధికారిక అనుమతి లేదు.'):family?t('Keep your own health diary on this device. It is separate from ASHA records.','మీ ఆరోగ్య డైరీ ఈ పరికరంలో మాత్రమే ఉంటుంది. ఆశా రికార్డులతో సంబంధం లేదు.'):t('Manage your own household visits and monthly reports on this device.','ఈ పరికరంలో మీ ఇంటి సందర్శనలు, నెలవారీ నివేదికలు నిర్వహించండి.')
}
const diaryKinds=()=>[t('Visit','సందర్శన'),t('Medicine','మందు'),t('Vaccination','టీకా'),t('Health note','ఆరోగ్య గమనిక'),t('Appointment','అపాయింట్‌మెంట్')]
const diaryIcons=['patients','medicine','vaccination','summary','calendar']
const diaryNav=()=>({home:t('Home','హోమ్'),vaccines:vLabel(),journal:t('Diary','డైరీ'),plans:t('Appointments','అపాయింట్‌మెంట్లు'),account:t('Account','ఖాతా')})
const diaryRows=()=>getRows('diary')
const memberNames=()=>[...new Map([data.displayName,...diaryRows().map(r=>r.member)].map(n=>[norm(n),n])).values()]
const upcoming=()=>diaryRows().filter(r=>r.kind===4&&!r.done&&r.preference!==2&&r.preference!==1).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
const diaryAdd=()=>btn('writeNote',t('＋ Add entry','＋ కొత్త నమోదు'),'primary','0')
const scheduleBtn=()=>btn('writeNote',t('＋ Appointment','＋ అపాయింట్‌మెంట్'),'','4')
function diaryCard(r){
 const due=r.kind===4&&!r.done
 const when=display(r.date)+(r.time?' · '+esc(r.time):'')
 return '<article class="diaryCard">'+sym(diaryIcons[r.kind])+'<div><small>'+diaryKinds()[r.kind]+' · '+esc(r.member)+'</small><h3>'+esc(r.title)+'</h3><div class="'+(due&&r.date<=today()?'attentionText':'subtle')+'">'+when+(r.done?' ✓ '+t('Completed','పూర్తయింది'):due&&r.date<today()?' · '+t('Past date','గడువు దాటింది'):due&&r.date===today()?' · '+t('Today','నేడు'):'')+'</div>'+(r.note?'<p>'+esc(r.note)+'</p>':'')+appointmentInfo(r)+familyActions(r)+toolsLine(btn('editNote',editText(),'pill',r.id),r.kind===4?btn('finishNote',r.done?t('Reopen','మళ్లీ తెరువు'):t('Mark done','పూర్తయింది'),'pill',r.id):'')+'</div></article>'
}
function diaryHome(){
 const next=upcoming(),recent=byDate(diaryRows().filter(r=>r.kind!==4||r.done)).slice(0,3)
 $('view').innerHTML='<div class="hero familyHero">'+art+'<div class="eyebrow">'+familyTitle()+'</div><h1>'+esc(data.displayName)+'</h1><p>'+t('My family health diary','మా కుటుంబ ఆరోగ్య డైరీ')+'</p>'+actions(btn('writeNote',t('＋ Add entry','＋ కొత్త నమోదు'),'bright','0'),scheduleBtn())+'</div>'+vBanner()+'<section class="card">'+strip(t('Next appointment','తదుపరి అపాయింట్‌మెంట్'),btn('plans',t('See all','అన్నీ')+' · '+next.length,'pill'))+(next.length?diaryCard(next[0]):notice(t('No appointments planned. Add a date to see it here.','అపాయింట్‌మెంట్లు లేవు. తేదీ నమోదు చేస్తే ఇక్కడ కనిపిస్తుంది.')))+'</section>'+strip(t('My diary','నా డైరీ'),btn('journal',t('All entries','అన్ని నమోదులు'),'pill'))+'<div class="hub diaryHub">'+diaryKinds().slice(0,4).map((s,i)=>btn('filterKind',sym(diaryIcons[i])+'<span>'+s+'<small>'+diaryRows().filter(r=>r.kind===i).length+' '+t(diaryRows().filter(r=>r.kind===i).length===1?'entry':'entries','నమోదులు')+'</small></span>','',String(i))).join('')+'</div><section class="card">'+strip(t('Recent entries','ఇటీవలి నమోదులు'))+(recent.map(diaryCard).join('')||none(t('Add your first visit, medicine, vaccination or note.','మీ మొదటి సందర్శన, మందు, టీకా లేదా గమనిక నమోదు చేయండి.')))+'</section>'
}
function diaryList(plan,ctx){
 const names=memberNames(),kinds=diaryKinds()
 const select=(id,label,items,idx)=>'<label>'+label+'<select id="'+id+'">'+options(items,idx)+'</select></label>'
 $('view').innerHTML='<section class="card">'+strip(diaryNav()[tab],plan?scheduleBtn():diaryAdd())+(plan?notice(t('Optional alerts cover confirmed appointments marked for alerts. Browser alerts need this diary open and unlocked.','అలర్టులు ఎంచుకున్న నిర్ధారిత తేదీలకు మాత్రమే. వెబ్ అలర్టులకు డైరీ తెరిచి ఉండాలి.')+toolsLine(btn('appointmentAlerts',t('Alert settings','అలర్ట్ సెట్టింగులు')))):'')+pair(select('memberFilter',t('Person','వ్యక్తి'),[t('Everyone','అందరూ'),...names],ctx.member||0),select('kindFilter',plan?t('Status','స్థితి'):t('Type','రకం'),plan?[t('Pending','పెండింగ్'),t('Completed','పూర్తయింది')]:[t('All entries','అన్ని నమోదులు'),...kinds],ctx.filter||0))+input('diarySearch',t('Search diary','డైరీలో వెతకండి'),ctx.query||'','search','autocomplete="off"')+'<div id="diaryResults"></div></section>'
 function draw(){
 ctx.member=+$('memberFilter').value;ctx.filter=+$('kindFilter').value;ctx.query=$('diarySearch').value
 const list=plan?(ctx.filter?byDate(diaryRows().filter(r=>r.done)):diaryRows().filter(r=>r.kind===4&&!r.done).sort((a,b)=>a.date.localeCompare(b.date))):byDate(diaryRows())
 const rows=list.filter(r=>(!ctx.member||norm(names[ctx.member-1])===norm(r.member))&&(plan||!ctx.filter||ctx.filter===r.kind+1)&&norm([r.title,r.note,r.member].join(' ')).includes(norm(ctx.query)))
 $('diaryResults').innerHTML=rows.map(diaryCard).join('')||none(t('No matching entries.','సరిపోలే నమోదులు లేవు.'))
 }
 $('memberFilter').onchange=$('kindFilter').onchange=$('diarySearch').oninput=draw;draw()
}
function saveDiary(rows,dest){
 return update({...data,modules:{...data.modules,diary:rows}},dest,t('Diary updated','డైరీ నవీకరించబడింది')).then(()=>{if(personal())vRefresh()})
}
function diaryForm(ctx){
 const old=diaryRows().find(r=>r.id===ctx.id),r=old||{kind:ctx.kind||0,member:data.displayName,date:today()}
 const back=ctx.back||'home'
 $('view').innerHTML='<section class="card">'+strip(old?editText():t('New diary entry','కొత్త డైరీ నమోదు'),btn(back,t('Cancel','రద్దు')))+'<form id="careForm" autocomplete="off"><label>'+t('Entry type','నమోదు రకం')+'<select id="diaryKind">'+options(diaryKinds(),r.kind)+'</select></label>'+input('diaryMember',t('Your name or family member *','మీ పేరు లేదా కుటుంబ సభ్యుని పేరు *'),r.member,'text','list="members" required maxlength="100"')+'<datalist id="members">'+memberNames().map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist>'+input('diaryTitle',t('Entry *','నమోదు *'),r.title,'text','required maxlength="120"')+pair(input('diaryDate',t('Date *','తేదీ *'),r.date,'date','required min="1900-01-01" max="2100-12-31"'),input('diaryTime',t('Time','సమయం'),r.time,'time'))+'<label>'+t('Notes','వివరాలు')+'<textarea id="diaryNote" rows="4" maxlength="600">'+esc(r.note)+'</textarea></label>'+actions(submit(t('Save entry','నమోదు సేవ్ చేయండి')),old?btn('eraseNote',t('Delete','తొలగించు'),'danger',r.id):'')+'</form></section>'
 extraDiary(r);$('careForm').oninput=()=>dirty=true
 $('careForm').onsubmit=e=>{
 e.preventDefault()
 const item={id:old?.id||uidCare(),kind:+$('diaryKind').value,member:$('diaryMember').value.trim(),title:$('diaryTitle').value.trim(),date:$('diaryDate').value,time:$('diaryTime').value,note:$('diaryNote').value.trim()}
 if(!item.member||!item.title)return err(t('Enter a name and title.','పేరు, శీర్షిక నమోదు చేయండి.'))
 if(item.kind!==4&&item.date>today())return err(t('Use Appointment for future dates.','భవిష్యత్ తేదీలకు అపాయింట్‌మెంట్ ఎంచుకోండి.'))
 if(old?.question)item.question=old.question
 if(item.kind===4)Object.assign(item,{place:val('place'),bring:val('bring'),phone:val('phoneClinic'),confirmed:$('clinicDate').checked,preference:+val('reminderType')})
 item.done=item.kind===4&&!!old?.done&&old.date===item.date&&old.time===item.time
 saveDiary([item,...diaryRows().filter(x=>x!==old)],item.kind===4&&!item.done?'plans':'journal').then(()=>{if(item.preference===1&&diaryRows().includes(item))previewEntry(item,true)})
 }
}
function diaryPage(dest,ctx={}){
 careState=ctx
 if(dest==='vaccines')return vHome(ctx)
 if(dest==='home'){vRefresh();return diaryHome()}
 if(dest==='diaryEdit'){diaryForm(ctx);enhancePage();return}
 if(dest==='journal'||dest==='plans')return diaryList(dest==='plans',ctx)
 $('view').innerHTML='<section class="card">'+strip(familyTitle())+'<h2>'+esc(data.displayName)+'</h2><p>'+esc(data.username)+'</p>'+notice(t('This diary stays in your local account. No ASHA worker can see it through their account. Anyone using your login can see every family entry.','ఈ డైరీ మీ స్థానిక ఖాతాలో మాత్రమే ఉంటుంది. ఆశా కార్యకర్త ఖాతాలో కనిపించదు. మీ లాగిన్ వాడే వారికి అన్ని కుటుంబ నమోదులు కనిపిస్తాయి.'))+(demo?'':toolsLine(btn('backup',t('Encrypted backup','ఎన్‌క్రిప్ట్ చేసిన బ్యాకప్'),'primary')))+'<p>'+t('Restore a backup from the login screen using its original password.','లాగిన్ పేజీలో అసలు పాస్‌వర్డ్‌తో బ్యాకప్ పునరుద్ధరించండి.')+'</p></section>'
}
function diaryClick(a,id){
 if(/^v[A-Z]/.test(a))return vClick(a,id)
 const r=diaryRows().find(x=>x.id===id)
 if(a==='language'){te=!te;render(tab,careState)}
 else if(Object.hasOwn(diaryNav(),a))render(a)
 else if(a==='filterKind')render('journal',{filter:+id+1})
 else if(a==='writeNote'||(a==='editNote'&&r))render('diaryEdit',{id:r?.id,kind:+id,back:tab})
 else if(a==='finishNote'&&r?.kind===4)saveDiary(diaryRows().map(x=>x===r?{...x,done:!x.done}:x),tab)
 else if(a==='eraseNote'&&r)dialog(t('Delete this entry?','ఈ నమోదు తొలగించాలా?'),'<p>'+esc(r.title)+'</p>',t('Delete','తొలగించు'),async()=>{modal.close();await saveDiary(diaryRows().filter(x=>x!==r),'journal')})
}
function diaryDemo(){
 demo=true
 data={role:'family',displayName:'Sample A',username:'sample',rows:[],fields:[],modules:{children:[{id:'sample',name:'Sample B',dob:offset(-36)}],diary:[{kind:4,date:offset(2),time:'10:30',title:t('Clinic visit','క్లినిక్ సందర్శన')},{kind:0,date:today(),title:t('Home visit','ఇంటి సందర్శన')},{kind:2,date:offset(-4),title:t('Vaccination visit','టీకా సందర్శన')}].map((r,i)=>({...r,id:uidCare(),member:i===2?'Sample B':'Sample A'}))}}
 render('home')
}
function validateProfile(d){
 if(!Array.isArray(d.rows)||!Array.isArray(d.fields))throw Error()
 if(d.role==='family'){
 if(!d.username||typeof d.displayName!=='string'||!d.displayName.trim()||d.rows.length||Object.keys(d.modules||{}).some(k=>!['diary','children','shots'].includes(k)))throw Error()
 for(const k of ['children','shots'])if(d.modules?.[k]&&!Array.isArray(d.modules[k]))throw Error()
 const list=d.modules?.diary||[]
 if(!Array.isArray(list)||!list.every(r=>typeof r.member==='string'&&typeof r.title==='string'&&typeof r.date==='string'&&Number.isInteger(r.kind)&&r.kind>=0&&r.kind<5&&typeof r.id==='string'))throw Error()
 }else if((d.role!==undefined&&!['worker','anm','supervisor'].includes(d.role))||!d.worker||!d.area||d.modules?.diary)throw Error()
}
