const reviewer=()=>['anm','supervisor'].includes(data?.role)
const roleLabel=k=>k==='anm'?t('ANM','ఏఎన్‌ఎం'):k==='supervisor'?t('Supervisor','పర్యవేక్షకులు'):workerTitle()
const labels2=()=>({route:t('Household tasks','ఇంటి పనులు'),shift:t('Daily summary','రోజువారీ సారాంశం'),cases:t('Review cases','సమీక్ష కేసులు'),pay:t('Incentives','ప్రోత్సాహకాలు'),guide:t('Guide & pilot','మార్గదర్శి, ప్రయోగం')})
const fieldNav=()=>Object.entries(labels2()).filter(([k])=>!reviewer()||['cases','guide'].includes(k))
const fieldMenu=()=>'<div class="fieldnav">'+fieldNav().map(([k,s])=>btn(k,s,tab===k?'primary':'')).join('')+'</div>'
const saveField=(patch,dest=tab)=>update({...data,...patch},dest,t('Saved','సేవ్ అయింది'))
const stash=(k,rows,dest=tab)=>saveField({modules:{...data.modules,[k]:rows}},dest)
const fieldSelect=(id,title,list,v=0)=>'<label>'+title+'<select id="'+id+'">'+options(list,v)+'</select></label>'
const val=id=>$(id).value.trim()
const bad=s=>$('modalErr').textContent=s
const must=()=>bad(t('Complete all required details.','అన్ని తప్పనిసరి వివరాలు నమోదు చేయండి.'))
const outcomes=()=>[t('Contacted','కలిశారు'),t('Unavailable','అందుబాటులో లేరు'),t('Call again','మళ్లీ కాల్ చేయండి'),t('Reschedule','తేదీ మార్చు'),t('Reopened','మళ్లీ తెరిచారు')]
const taskName=k=>({next:t('Home visit','ఇంటి సందర్శన'),anc:t('Antenatal visit','గర్భధారణ పరీక్ష'),edd:t('Expected delivery','అంచనా ప్రసవం'),vac:t('Vaccination','టీకా'),manual:t('Assigned visit','కేటాయించిన సందర్శన')})[k]
function taskSources(d){
 const items=[]
 function add(r,kind,date,k){
 if(date)items.push({id:kind+'-'+r.id+'-'+date,source:r.id,kind,date,k,r})
 }
 for(const r of d.rows)add(r,'next',r.next,'repeat')
 for(const r of d.modules?.pregnancy||[])if(r.state==='0'){add(r,'anc',r.next,'pregnancy');add(r,'edd',r.edd,'pregnancy')}
 for(const r of d.modules?.vaccination||[])add(r,'vac',r.next,'vaccination')
 for(const r of d.modules?.assigned||[])add(r,'manual',r.date,'assigned')
 return items
}
function allTasks(){
 const logs=new Map()
 for(const l of getRows('contacts'))if(!logs.has(l.task))logs.set(l.task,l)
 const latest=new Map(uniquePeople(sorted()).map(r=>[r.person,r]))
 return taskSources(data).map(x=>{
 const log=logs.get(x.id),p=x.r.person&&latest.get(x.r.person)
 const village=x.r.village||p?.village||data.area,house=x.r.family||p?.family||x.r.address
 const group=JSON.stringify([norm(village),norm(house)||x.id])
 return {...x,original:x.date,date:log?.next||x.date,log,closed:log?.done,owner:log?.owner||x.r.owner||data.worker,village,house,group,label:taskName(x.kind)+(x.r.vaccine?' · '+x.r.vaccine:'')}
 }).sort((a,b)=>a.date.localeCompare(b.date))
}
function events(){return allTasks().filter(x=>!x.closed)}
const currentTask=id=>allTasks().find(x=>x.id===id)
let routeMode='all',shiftDate=''
function routePage(){
 const items=allTasks(),active=items.filter(x=>!x.closed)
 const groups=[...groupBy(items.filter(x=>routeMode==='closed'?x.closed:!x.closed&&(routeMode!=='due'||x.date<=today())),x=>x.group)]
 const rank=g=>{const i=(data.routeOrder||[]).indexOf(g);return i<0?Infinity:i}
 groups.sort(([a],[b])=>rank(a)-rank(b))
 const row=x=>'<article class="task">'+strip(esc(x.r.name),'<span class="vTag '+(x.closed?'given':x.date<today()?'review':'now')+'">'+display(x.date)+'</span>')+'<b>'+esc(x.label)+'</b><small>'+esc([x.owner,x.r.address,x.log?outcomes()[x.log.result]:''].filter(Boolean).join(' · '))+'</small>'+toolsLine(...(x.closed?[4]:[0,1,2,3]).map(i=>btn('outcome'+i,outcomes()[i],i===0?'primary':'',x.id)),btn('trace',t('History','చరిత్ర'),'pill',x.id),x.kind==='manual'?'':btn('source',t('Open record','రికార్డు తెరువు'),'pill',x.id))+'</article>'
 $('view').innerHTML=fieldMenu()+strip(labels2().route,btn('assignVisit',t('＋ Assign visit','＋ సందర్శన'),'primary'))+summaryStats([active.length,t('Open','పెండింగ్')],[active.filter(x=>x.date<today()).length,t('Overdue','గడువు దాటినవి')],[items.length-active.length,t('Completed','పూర్తి')])+toolsLine(...['all','due','closed'].map((k,i)=>btn('routeFilter',[t('All open','అన్నీ'),t('Due now','నేడు'),t('Completed','పూర్తి')][i],k===routeMode?'primary':'',k)))+notice(t('Use arrows to plan stops. Contact does not confirm a clinical service.','బాణాలతో క్రమం మార్చండి. కలిసినంత మాత్రాన సేవ అందినట్లు కాదు.'))+(groups.map(([g,rows],i)=>'<section class="card">'+strip((i+1)+'. '+esc([rows[0].village,rows[0].house].filter(Boolean).join(' · ')),toolsLine(i?btn('moveUp','↑','',rows[0].id):'',i<groups.length-1?btn('moveDown','↓','',rows[0].id):''))+rows.map(row).join('')+'</section>').join('')||none(t('No tasks in this view.','ఇక్కడ పనులు లేవు.')))
 for(const b of document.querySelectorAll('[data-a=moveUp],[data-a=moveDown]'))b.onclick=e=>{
 e.stopPropagation();if(busy)return
 const keys=groups.map(g=>g[0]),i=keys.indexOf(currentTask(b.dataset.id).group),j=i+(b.dataset.a==='moveUp'?-1:1)
 ;[keys[i],keys[j]]=[keys[j],keys[i]]
 saveField({routeOrder:[...keys,...(data.routeOrder||[]).filter(k=>!keys.includes(k))]})
 }
}
function assignVisit(){
 dialog(t('Assigned visit','కేటాయించిన సందర్శన'),input('ref','ID','','text','required maxlength=40')+input('who',labels()[0],'','text','required maxlength=80')+input('where',t('Village','గ్రామం'),data.area,'text','required maxlength=80')+input('house',t('Household code','ఇంటి కోడ్'),'','text','required maxlength=60')+input('owner',t('Owner','బాధ్యులు'),data.worker,'text','required maxlength=50')+input('when',t('Due date','గడువు'),today(),'date','required'),t('Add','చేర్చండి'),async()=>{
 const ref=val('ref')
 if(['ref','who','where','house','owner'].some(k=>!val(k)))return must()
 if(getRows('assigned').some(r=>norm(r.ref)===norm(ref)))return bad(t('Duplicate ID','ఈ ఐడీ ఉంది'))
 const r={id:uidCare(),ref,date:val('when'),name:val('who'),village:val('where'),family:val('house'),owner:val('owner')}
 modal.close();routeMode='all';await stash('assigned',[r,...getRows('assigned')])
 })
}
function contact(x,result,prior){
 const done=result===0
 dialog(outcomes()[result],notice(esc(x.r.name)+' · '+esc(x.label))+
 (prior?fieldSelect('correctOutcome',t('Correct outcome','ఫలితం మార్చండి'),outcomes(),result):'')+input('owner',t('Responsible worker','బాధ్యులు'),prior?.owner||x.owner,'text','required maxlength=60')+
 input('nextTask',done?t('Next date if still open','ఇంకా అవసరమైతే తదుపరి తేదీ'):t('Next date','తదుపరి తేదీ'),prior?.next||(done?'':offset(1)),'date','min="'+(prior?prior.date:today())+'" '+(done||prior?'':'required'))+
 input('question',t('Unresolved question','పెండింగ్ ప్రశ్న'),prior?.question,'text','maxlength=180')+notice(t('Only a contact with no next date and no question closes this task.','మరో తేదీ, ప్రశ్న లేనప్పుడే ఈ పని పూర్తవుతుంది.')),t('Save','సేవ్'),async()=>{
 if(prior)result=+val('correctOutcome')
 const question=val('question'),next=val('nextTask')
 if(!val('owner')||((question||result!==0)&&!next))return bad(t('Add an owner and a follow-up date for open questions.','బాధ్యులు, తదుపరి తేదీ నమోదు చేయండి.'))
 const l={id:uidCare(),task:x.id,source:x.source,kind:x.kind,name:x.r.name,ref:x.r.ref||x.source,house:x.house,village:x.village,owner:val('owner'),result,date:prior?.date||today(),at:new Date().toISOString(),question,next,done:result===0&&!next,corrects:prior?.id}
 modal.close();await stash('contacts',[l,...getRows('contacts')])
 })
}
function traceTask(x){
 const rows=getRows('contacts').filter(l=>l.task===x.id)
 dialog(esc(x.r.name),notice(esc(x.r.ref||x.source)+' · '+display(x.original))+rows.map(l=>'<p>'+display(l.date)+' · '+esc([l.owner,outcomes()[l.result],l.question,l.next].filter(Boolean).join(' · '))+'</p>').join(''),t('OK','సరే'),async()=>modal.close())
}
function shiftPage(){
 shiftDate=shiftDate||today()
 const replaced=new Set(getRows('contacts').map(x=>x.corrects))
 const logs=getRows('contacts').filter(l=>l.date===shiftDate&&!replaced.has(l.id))
 const open=events().filter(x=>x.log?.question)
 $('view').innerHTML=fieldMenu()+'<section class="card">'+strip(labels2().shift,btn('shiftExcel',t('Excel','ఎక్సెల్')))+input('shiftDay',t('Date','తేదీ'),shiftDate,'date','max="'+today()+'"')+summaryStats([logs.length,t('Actions','చర్యలు')],[logs.filter(l=>l.done).length,t('Closed','పూర్తి')],[open.length,t('Questions','ప్రశ్నలు')])+logs.map(l=>'<article class="task">'+strip(esc(l.name),currentTask(l.task)?.log?.id===l.id?btn('correctLog',editText(),'pill',l.id):'')+esc([outcomes()[l.result],l.owner,l.question,l.next].filter(Boolean).join(' · '))+toolsLine(btn('logCase',t('Flag for review','సమీక్షకు పంపండి'),'pill',l.id))+'</article>').join('')+strip(t('Still unresolved','ఇంకా పెండింగ్'))+open.map(x=>'<p>'+esc(x.r.name+' · '+x.log.question)+' · '+display(x.date)+'</p>').join('')+notice(t('Review the entries and save an encrypted backup after your shift.','వివరాలు చూసి పని తర్వాత బ్యాకప్ తీసుకోండి.'))+btn('settings',t('Backup settings','బ్యాకప్ సెట్టింగులు'))+'</section>'
 $('shiftDay').onchange=e=>{shiftDate=e.target.value;shiftPage()}
 lastExport=[['Reference','Date','Contact outcome','Issue','Owner','Next date'],...logs.map(l=>[l.ref,l.date,outcomes()[l.result],l.question,l.owner,l.next])]
}
function fieldExcel(){
 const rows=lastExport
 dialog(t('Review export','ఎగుమతి తనిఖీ'),notice(t('Unencrypted. Use only when approved. No portal submission.','రక్షణ లేని ఫైల్. అనుమతితో మాత్రమే వాడండి. పోర్టల్‌కు పంపబడదు.'))+dataGrid(rows[0],rows.slice(1).map(x=>['',x])),t('Download','డౌన్‌లోడ్'),async()=>{
 modal.close();busy=true
 try{await file((demo?'SAMPLE-':'')+'ASHA-'+tab+'-'+(tab==='shift'?shiftDate:today()).slice(0,7)+'.xlsx',await workbook(rows))}catch{err(t('Export failed','ఎగుమతి విఫలమైంది'))}finally{busy=false}
 })
}
const caseStates=()=>[t('Needs review','సమీక్ష అవసరం'),t('Under review','సమీక్షలో'),t('Reported as checked','తనిఖీ చేసినట్లు సమాచారం'),t('Reopened','మళ్లీ తెరిచారు')]
const ownerRoles=()=>[roleLabel('anm'),roleLabel('supervisor'),t('Vaccinator','టీకా సిబ్బంది'),workerTitle()]
const issueTypes=()=>[t('Date mismatch','తేదీల తేడా'),t('Missing record','రికార్డు లేదు'),t('Duplicate reference','పునరావృత ఐడీ'),t('Other question','ఇతర ప్రశ్న')]
function caseText(r){
 return '<p>'+esc([r.ref,r.date,issueTypes()[r.issue],r.contact,ownerRoles()[r.owner],r.next].filter(Boolean).join(' · '))+'</p>'+notice(t('Reported','తెలిపినది')+' · '+esc(r.reported||'—')+'<br>'+t('Documented','నమోదైనది')+' · '+esc(r.documented||'—'))+r.history.map(h=>'<p>'+esc([h.when,h.by,caseStates()[h.state],h.note].join(' · '))+'</p>').join('')
}
function casePage(){
 const rows=getRows('cases')
 $('view').innerHTML=fieldMenu()+strip(labels2().cases,btn('addCase',t('＋ Flag issue','＋ సమస్య'),'primary'))+toolsLine(btn('receive',t('Import encrypted case','కేసు దిగుమతి')),btn('caseExcel',t('Review report','నివేదిక')),btn('guide',t('Official portals','అధికారిక పోర్టళ్లు')))+notice(t('Local review only. Verify through authorized staff. Do not enter names, passwords or portal IDs. Use a PHC-approved case code.','స్థానిక సమీక్ష మాత్రమే. అధికార సిబ్బందితో తనిఖీ చేయండి. పేర్లు, పాస్‌వర్డ్‌లు, పోర్టల్ ఐడీలు వాడకండి. అనుమతించిన కోడ్ వాడండి.'))+summaryStats([rows.length,t('Cases','కేసులు')],[rows.filter(r=>r.state!==2).length,t('Open','పెండింగ్')],[rows.filter(r=>r.state!==2&&r.next<today()).length,t('Overdue','గడువు దాటినవి')])+rows.map(r=>'<section class="card">'+strip(esc(r.ref),'<span class="vTag">'+caseStates()[r.state]+'</span>')+caseText(r)+toolsLine(btn('reviewCase',r.state===2?caseStates()[3]:t('Review','సమీక్ష'),'primary',r.id),btn('sendCase',t('Preview handoff','పంపే ముందు చూడండి'),'',r.id))+'</section>').join('')
 lastExport=[['Case code','Visit date','Contact','Issue','Owner','Next date','Local status','Last reviewer','Checked at'],...rows.map(r=>[r.ref,r.date,r.contact,issueTypes()[r.issue],ownerRoles()[r.owner],r.next,caseStates()[r.state],r.history.at(-1).by,r.history.at(-1).when])]
}
function newCase(log){
 dialog(t('Flag an issue','సమస్య నమోదు'),input('ref',t('Case code','కేసు కోడ్'),'','text','required maxlength=40')+input('when',t('Visit date','సందర్శన తేదీ'),log?.date||today(),'date','required max="'+today()+'"')+fieldSelect('contactType',t('Contact','సంప్రదింపు'),[...outcomes().slice(0,3),t('Family report','కుటుంబ సమాచారం')],log?.result<3?log.result:3)+fieldSelect('issue',t('Issue','సమస్య'),issueTypes())+pair(input('reported',t('Reported date','తెలిపిన తేదీ'),'','date'),input('documented',t('Documented date','నమోదైన తేదీ'),'','date'))+fieldSelect('owner',t('Owner','బాధ్యులు'),ownerRoles())+input('nextTask',t('Next check','తదుపరి తనిఖీ'),offset(1),'date','required min="'+today()+'"'),t('Save','సేవ్'),async()=>{
 const ref=val('ref'),reported=val('reported'),documented=val('documented'),issue=+val('issue')
 if(!ref||(!issue&&(!reported||!documented||reported===documented)))return bad(t('Enter a code and two different dates for a mismatch.','కోడ్, తేడా ఉన్న రెండు తేదీలు ఇవ్వండి.'))
 if(getRows('cases').some(r=>norm(r.ref)===norm(ref)))return bad(t('Code already exists. Review that case.','కోడ్ ఉంది. ఆ కేసు చూడండి.'))
 const r={id:uidCare(),ref,issue,date:val('when'),contact:$('contactType').selectedOptions[0].textContent,owner:+val('owner'),reported,documented,next:val('nextTask'),state:0,history:[{when:new Date().toISOString(),by:data.worker,state:0,note:''}]}
 modal.close();await stash('cases',[r,...getRows('cases')],'cases')
 })
}
function reviewCase(r){
 dialog(esc(r.ref),caseText(r)+fieldSelect('owner',t('Owner','బాధ్యులు'),ownerRoles(),r.owner)+input('reviewNote',t('Review notes · no names','సమీక్ష · పేర్లు వద్దు'),'','text','required maxlength=150')+input('nextTask',t('Next check if open','తదుపరి తనిఖీ'),offset(1),'date','min="'+today()+'"')+(reviewer()&&r.state!==2?vCheck('confirmCase',t('Authorized staff checked the official record and resolved this discrepancy','అధికార సిబ్బంది అసలు రికార్డు చూసి సమస్య పరిష్కరించారు')):''),r.state===2?caseStates()[3]:t('Save review','సమీక్ష సేవ్'),async()=>{
 const state=r.state===2?3:$('confirmCase')?.checked?2:1,note=val('reviewNote')
 if(!note||state!==2&&!val('nextTask'))return must()
 const changed={...r,state,owner:+val('owner'),next:state===2?'':val('nextTask'),history:[...r.history,{state,by:data.worker,when:new Date().toISOString(),note}]}
 modal.close();await stash('cases',getRows('cases').map(x=>x===r?changed:x))
 })
}
function sendCase(r){
 dialog(t('Private handoff','వ్యక్తిగత బదిలీ'),caseText(r)+notice(t('Only this case and review history are included. Use approved channels. Give the password separately.','ఈ కేసు, సమీక్ష చరిత్ర మాత్రమే. అనుమతించిన మార్గంలో పంపండి. పాస్‌వర్డ్ వేరుగా ఇవ్వండి.'))+input('recipient',t('Recipient staff code','సిబ్బంది కోడ్'),'','text','required maxlength=32')+input('packetPass',t('File password · use 12+ unique characters','ఫైల్ పాస్‌వర్డ్ · కనీసం 12 అక్షరాలు'),'','password','required minlength=12'),t('Save encrypted file','ఎన్‌క్రిప్ట్ చేసిన ఫైల్ సేవ్'),async()=>{
 const to=val('recipient'),pw=val('packetPass')
 if(!to||pw.length<12)return must()
 busy=true
 try{
 const salt=encode(bytes(16)),iv=bytes(12),k=await derive(pw,salt)
 const cipher=encode(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,utf.encode(JSON.stringify({to,r,practice:demo})))))
 await file('ASHA-case.json',new Blob([JSON.stringify({salt,iv:encode(iv),cipher})],{type:'application/json'}));modal.close()
 }catch{bad(t('Could not export','ఎగుమతి విఫలమైంది'))}finally{busy=false}
 })
}
function receiveCase(){
 dialog(t('Open handoff','కేసు తెరవండి'),input('packet','ASHA-case.json','','file','required')+input('packetPass',t('File password','ఫైల్ పాస్‌వర్డ్'),'','password','required'),t('Preview','ముందుగా చూడండి'),async()=>{
 busy=true
 try{
 const f=$('packet').files[0];if(f.size>256000)throw Error()
 const pw=val('packetPass'),p=JSON.parse(await f.text()),k=await derive(pw,p.salt)
 const {to,r,practice}=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(p.iv)},k,decode(p.cipher))))
 if(norm(to)!==norm(data.worker)||practice!==demo||!r.id||!r.ref||!r.date||!r.history?.length||r.state!==2&&!r.next||!caseStates()[r.state]||!issueTypes()[r.issue]||!ownerRoles()[r.owner])throw Error()
 const rows=getRows('cases'),old=rows.find(x=>x.id===r.id)
 if(rows.some(x=>x!==old&&norm(x.ref)===norm(r.ref))||old&&(old.ref!==r.ref||old.history.length>=r.history.length||JSON.stringify(old.history)!==JSON.stringify(r.history.slice(0,old.history.length))))return bad(t('Duplicate or conflicting history. Check the source.','పునరావృతం లేదా చరిత్ర తేడా ఉంది. తనిఖీ చేయండి.'))
 modal.close()
 dialog(t('Check sender separately','పంపినవారిని నిర్ధారించండి'),caseText(r)+notice(t('The file password does not verify a staff identity. Check the source before accepting.','ఫైల్ పాస్‌వర్డ్ సిబ్బంది గుర్తింపును నిర్ధారించదు. మూలం తనిఖీ చేయండి.')),t('Accept case','కేసు స్వీకరించండి'),async()=>{modal.close();await stash('cases',[r,...rows.filter(x=>x!==old)])})
 }catch{bad(t('Check recipient, file, password and demo mode.','గ్రహీత, ఫైల్, పాస్‌వర్డ్, డెమో తనిఖీ చేయండి.'))}finally{busy=false}
 })
}
const amounts=()=>[t('Estimated','అంచనా'),t('Claimed','క్లెయిమ్'),t('Approved','ఆమోదం'),t('Paid','చెల్లింపు')]
const noRate=()=>t('Rate unverified','రేటు నిర్ధారణ కాలేదు')
function payPage(){
 const rows=getRows('claims')
 $('view').innerHTML=fieldMenu()+strip(labels2().pay,btn('addClaim',t('＋ Activity','＋ కార్యకలాపం'),'primary'))+notice(t('Use approved state rules only. Estimates require evidence, circular, effective date, eligibility and a verified rate.','ఆమోదించిన రాష్ట్ర నియమాలు మాత్రమే. ఆధారం, ఉత్తర్వు, తేదీ, అర్హత, రేటు అవసరం.'))+'<section class="card">'+amounts().map((a,i)=>strip(a,'₹ '+(rows.reduce((n,r)=>n+Math.round(100*Number(r.values[i])),0)/100).toFixed(2))).join('')+btn('payExcel',t('Excel','ఎక్సెల్'))+'</section>'+rows.map(r=>'<section class="card">'+strip(esc(r.activity),btn('editClaim',editText(),'',r.id))+'<small>'+esc([r.date,r.evidence,r.circular].join(' · '))+'</small>'+r.values.map((v,i)=>'<p>'+amounts()[i]+' · '+(v===''?(i?'—':noRate()):'₹ '+esc(v))+'</p>').join('')+'</section>').join('')
 lastExport=[['Date','Activity','Evidence','Circular','Effective','Eligibility','Rate','Count',...amounts()],...rows.map(r=>[r.date,r.activity,r.evidence,r.circular,r.effective,r.rule,r.rate,r.units,...r.values.map(v=>v===''?'':+v)])]
}
function claimForm(r={}){
 const money='min="0" max="10000000" step="0.01"'
 dialog(labels2().pay,input('activity',t('Activity','పని'),r.activity,'text','required maxlength=90')+input('when',t('Date','తేదీ'),r.date||today(),'date','required max="'+today()+'"')+input('evidence',t('Evidence reference','ఆధారం కోడ్'),r.evidence,'text','required maxlength=90')+input('circular',t('State circular','రాష్ట్ర ఉత్తర్వు'),r.circular)+input('effective',t('Effective from','అమలు తేదీ'),r.effective,'date')+input('rule',t('Eligibility rule','అర్హత నియమం'),r.rule)+pair(input('rate',t('Rate ₹','రేటు ₹'),r.rate,'number',money),input('units',t('Count','సంఖ్య'),r.units||1,'number','min=1 max=100000 required'))+vCheck('verifiedRate',t('Checked rate and eligibility with facilitator','సమన్వయకర్తతో రేటు, అర్హత తనిఖీ చేశాను'),r.values?.[0]!=null&&r.values[0]!=='')+amounts().slice(1).map((a,i)=>input('amount'+i,a+' ₹',r.values?.[i+1],'number',money)).join(''),t('Save','సేవ్'),async()=>{
 const x={id:r.id||uidCare(),activity:val('activity'),date:val('when'),evidence:val('evidence'),circular:val('circular'),effective:val('effective'),rule:val('rule'),rate:val('rate'),units:val('units')}
 if(!x.activity||!x.evidence)return must()
 const valid=x.circular&&x.effective&&x.effective<=x.date&&x.rule&&x.rate&&$('verifiedRate').checked
 x.values=[valid?(Math.round(+x.rate*100)*x.units/100).toFixed(2):'','0','1','2'].map((v,i)=>i?val('amount'+v):v)
 modal.close();await stash('claims',[x,...getRows('claims').filter(y=>y!==r)])
 })
}
const vaccineOptions=()=>'<datalist id="vaccinesList">'+vKeys.map(k=>'<option value="'+esc(vName(k))+'">'+esc(k)+'</option>').join('')+'</datalist>'
function adaptDiary(){
 const k=+$('diaryKind').value
 const labels=[t('Reason for visit','సందర్శన కారణం'),t('Medicine name','మందు పేరు'),t('Vaccine name','టీకా పేరు'),t('Health concern','ఆరోగ్య సమస్య'),t('Appointment purpose','అపాయింట్‌మెంట్ ఉద్దేశం')]
 $('diaryTitle').parentElement.firstChild.nodeValue=labels[k]+' *'
 $('diaryTitle').setAttribute('list',k===2?'vaccinesList':'')
 $('diaryTitle').placeholder=k===2?t('Search or type a vaccine','టీకా వెతకండి లేదా టైప్ చేయండి'):''
 $('appointmentInfo').hidden=k!==4
 $('vaxHelp').hidden=k!==2
}
function extraDiary(r){
 $('diaryTitle').parentElement.insertAdjacentHTML('afterend',vaccineOptions()+'<div id="vaxHelp">'+notice(t('For calendar reminders use Vaccines. This is a diary note.','క్యాలెండర్ గుర్తింపులకు టీకాలు వాడండి. ఇది డైరీ గమనిక.'))+'</div><div id="appointmentInfo">'+input('place',t('Clinic / location','క్లినిక్ / స్థలం'),r.place,'text','maxlength=100')+input('bring',t('Items to bring','తీసుకురావాల్సినవి'),r.bring,'text','maxlength=150')+input('phoneClinic',t('Contact for changes','మార్పుల కోసం సంప్రదించండి'),r.phone,'tel','maxlength=50')+vCheck('clinicDate',t('Clinic confirmed this date','క్లినిక్ ఈ తేదీ నిర్ధారించింది'),r.confirmed)+fieldSelect('reminderType',t('Reminder preference','గుర్తింపు ఎంపిక'),[t('Private diary','వ్యక్తిగత డైరీ'),t('Paper reminder','కాగితం'),t('No reminder','గుర్తింపు వద్దు'),t('Diary + optional device alert','డైరీ + పరికర అలర్టు')],r.preference)+'</div>')
 $('diaryKind').onchange=adaptDiary
 $('diaryDate').addEventListener('input',()=>$('clinicDate').checked=false)
 adaptDiary()
}
function appointmentInfo(r){
 if(r.kind!==4)return ''
 return notice([r.confirmed?t('Clinic date confirmed by family','కుటుంబం తెలిపిన నిర్ధారిత తేదీ'):t('Check with clinic','క్లినిక్‌తో నిర్ధారించండి'),r.place,r.bring?t('Bring ','తీసుకురండి ')+r.bring:'',r.phone].filter(Boolean).map(esc).join(' · '))
}
function previewEntry(r,paper=false,correction=false){
 const lines=[[t('Date','తేదీ'),[r.date,r.time].filter(Boolean).join(' ')],[t('Location','స్థలం'),r.place],[t('Bring','తీసుకురండి'),r.bring],[t('Clinic','క్లినిక్'),r.phone]]
 if(!paper)lines.push([t('Entry','నమోదు'),r.title],[t('Person','వ్యక్తి'),r.member],[t('Notes','గమనికలు'),r.note],[t('Question','ప్రశ్న'),r.question])
 if(r.kind===4)lines.push([t('Date status','తేదీ స్థితి'),r.confirmed?t('Clinic confirmed per family','కుటుంబం ప్రకారం నిర్ధారణ'):t('Check with clinic','క్లినిక్‌లో తనిఖీ చేయండి')])
 const title=correction?t('Correction request','సవరణ అభ్యర్థన'):paper?t('Paper reminder','కాగితం గుర్తింపు'):t('Private preview','వ్యక్తిగత ప్రివ్యూ')
 dialog(title,input('shareTo',t('Intended recipient','గ్రహీత'),paper?t('My copy','నా కాపీ'):'','text','required maxlength=65')+lines.map(([l,v],i)=>v?vCheck('share'+i,l+' · '+esc(v),i<5||i===8||correction&&i===7):'').join('')+'<div class="hintbox" id="sharePreview"></div><small>'+t('Personal copy only. Saves an unencrypted image. It may remain after sharing. You choose how to deliver it.','వ్యక్తిగత కాపీ. రక్షణ లేని చిత్రం సేవ్ అవుతుంది. పంచుకున్న తర్వాత కూడా ఉండవచ్చు. పంపే విధానం మీ ఇష్టం.')+'</small>',t('Save image','చిత్రం సేవ్'),async()=>{
 if(!val('shareTo')||!lines.some((x,i)=>$('share'+i)?.checked))return must()
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=1100;canvas.height=110+preview().length*55;g.fillStyle='#fff';g.fillRect(0,0,1100,canvas.height);g.fillStyle='#104f49';g.font='30px sans-serif'
 preview().forEach((s,i)=>g.fillText(s,40,65+i*55,1020))
 const blob=await new Promise(resolve=>canvas.toBlob(resolve))
 if(!modal.open||!$('sharePreview')||(!r.temporary&&(!personal()||!diaryRows().includes(r))))return
 modal.close();await file('ASHA-family.png',blob)
 })
 function preview(){
 const items=[t('Personal copy · ','వ్యక్తిగత కాపీ · ')+title,t('For ','గ్రహీత ')+val('shareTo'),...lines.flatMap(([l,v],i)=>$('share'+i)?.checked?[l+' · '+v]:[])]
 return items.flatMap(s=>s.match(/.{1,52}/gu)||[])
 }
 const draw=()=>$('sharePreview').textContent=preview().join('\n')
 $('dialogForm').oninput=draw;draw()
}
function familyIssue(r){
 dialog(t('Ask the clinic to check','క్లినిక్‌లో తనిఖీ కోరండి'),notice(t('This flag stays local. Show the preview to clinic staff. Use U-WIN for official vaccination records.','ఈ గుర్తు ఇక్కడే ఉంటుంది. క్లినిక్ సిబ్బందికి ప్రివ్యూ చూపండి. అధికారిక టీకా రికార్డులకు యు-విన్ వాడండి.'))+input('issueNote',t('What seems incorrect?','ఏది తప్పుగా ఉంది?'),r.question,'text','maxlength=200')+(r.question?vCheck('fixed',t('Clinic resolved this question','క్లినిక్ సమస్య పరిష్కరించింది')):''),t('Save','సేవ్'),async()=>{
 const fixed=$('fixed')?.checked,question=fixed?'':val('issueNote')
 if(!question&&!fixed)return must()
 modal.close();await saveDiary(diaryRows().map(x=>x===r?{...r,question}:x),'journal')
 })
}
const portals={RCH:'https://rch.mohfw.gov.in/RCH/', 'U-WIN':'https://uwin.mohfw.gov.in/',ABDM:'https://abdm.gov.in/'}
function openPortal(id){
 if(!Object.hasOwn(portals,id))return
 dialog(id,notice(esc(portals[id])+' · '+t('External site. No records are sent. Log in only on the official site.','బయటి సైట్. రికార్డులు పంపబడవు. అధికారిక సైట్‌లో మాత్రమే లాగిన్ అవ్వండి.')),t('Open website','వెబ్‌సైట్ తెరువు'),async()=>{
 modal.close()
 if(typeof RegisterFiles!=='undefined'&&RegisterFiles.portal)RegisterFiles.portal(id)
 else window.open(portals[id],'_blank','noopener,noreferrer')
 })
}
function familyActions(r){
 return (r.question?notice(esc(r.question)):'')+toolsLine(btn('shareEntry',t('Preview copy','కాపీ చూడండి'),'',r.id),r.kind===4?btn('paper',t('Paper card','కాగితం కార్డు'),'',r.id):'',btn('flagEntry',r.question?t('Review flag','సమీక్షించండి'):t('Flag issue','సమస్య'),'',r.id),r.question?btn('requestFix',t('Clinic preview','క్లినిక్ ప్రివ్యూ'),'',r.id):'',r.kind===2?btn('portal','U-WIN','','U-WIN'):'')
}
function pilotForm(){
 const prompts=[t('Current process · minutes','పాత విధానం · నిమిషాలు'),t('With app · minutes','యాప్‌తో · నిమిషాలు'),t('Repeated fields before','పాత పునరావృతాలు'),t('Repeated fields after','కొత్త పునరావృతాలు'),t('Missed actions before','పాత తప్పిన పనులు'),t('Missed actions after','కొత్త తప్పిన పనులు'),t('Families finding date unaided (0–5)','స్వయంగా తేదీ చూసిన కుటుంబాలు (0–5)'),t('Restore attempts','పునరుద్ధరణ ప్రయత్నాలు'),t('Successful restores','విజయాలు'),t('Support cost ₹','సహాయ ఖర్చు ₹')]
 dialog(t('Fictional trial','నమూనా పరీక్ష'),input('caseRef',t('Test code · no names','పరీక్ష కోడ్ · పేర్లు వద్దు'),'','text','required maxlength=40')+prompts.map((s,i)=>input('p'+i,s,'','number','required min=0 max='+(i===6?5:999999)+' step='+(i<2||i===9?'0.01':'1'))).join('')+vCheck('unsafePilot',t('Data loss, wrong recipient or incorrect confirmation','డేటా నష్టం, తప్పు గ్రహీత లేదా తప్పుడు నిర్ధారణ')),t('Record trial','నమోదు'),async()=>{
 const values=prompts.map((s,i)=>+val('p'+i))
 if(!val('caseRef')||values[8]>values[7])return must()
 const r={id:uidCare(),ref:val('caseRef'),date:today(),values,unsafe:$('unsafePilot').checked}
 modal.close();await stash('trials',[r,...getRows('trials')])
 })
}
function guidePage(){
 const rows=getRows('trials')
 const median=i=>{const a=rows.map(r=>r.values[i]).sort((a,b)=>a-b);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
 const reduction=i=>median(i)?(100*(1-median(i+1)/median(i))).toFixed(1)+'%':'—'
 const stop=rows.some(r=>r.unsafe||r.values[7]!==r.values[8])
 const weeks=[t('Measure time and repeated fields. Agree the report with the ANM.','సమయం, పునరావృతాలు లెక్కించండి. ఏఎన్‌ఎంతో నివేదిక నిర్ణయించండి.'),t('Offline · reorder stops, call again and refer a mismatch.','ఆఫ్‌లైన్‌లో క్రమం మార్చి, మళ్లీ కాల్ చేసి, తేడా పంపండి.'),t('Test a shared phone, appointment and optional paper copy.','ఉమ్మడి ఫోన్, తేదీ, కాగితం కాపీ పరీక్షించండి.'),t('Repeat matched cases in alternating order. Review support costs.','క్రమం మారుస్తూ సమాన కేసులు పరీక్షించి ఖర్చు చూడండి.')]
 $('view').innerHTML=fieldMenu()+'<section class="card">'+strip(t('Quick guide · v2.0','త్వరిత సహాయం · v2.0'))+notice(t('Tasks → select a household → record each person separately → review daily summary → back up. Use a case code and version for support. No patient screenshots.','ఇంటి పనులు → ఇల్లు ఎంచుకోండి → ప్రతి వ్యక్తిని విడిగా నమోదు చేయండి → సారాంశం చూడండి → బ్యాకప్ తీసుకోండి. సహాయం కోసం కేసు కోడ్, వెర్షన్ మాత్రమే ఇవ్వండి. స్క్రీన్‌షాట్లు వద్దు.'))+toolsLine(...Object.keys(portals).map(k=>btn('portal',k+' ↗','',k)))+'<p>'+t('Independent tool. Check official discrepancies with authorized staff. No automatic portal access.','స్వతంత్ర సాధనం. అధికారిక తేడాలను సిబ్బందితో తనిఖీ చేయండి. స్వయంచాలక పోర్టల్ అనుసంధానం లేదు.')+'</p></section><section class="card">'+strip(t('Four-week fictional pilot','నాలుగు వారాల నమూనా పరీక్ష'),btn('pilot',t('＋ Trial','＋ పరీక్ష'),'primary'))+notice(t('1 PHC · 5 ASHAs · 1 ANM · 5 volunteer families. Name a facilitator. Use test devices and fictional cases only.','1 పీహెచ్‌సీ · 5 ఆశాలు · 1 ఏఎన్‌ఎం · 5 కుటుంబాలు. సమన్వయకర్తను ఎంచుకోండి. నమూనా కేసులు మాత్రమే వాడండి.'))+'<ol>'+weeks.map(x=>'<li>'+x+'</li>').join('')+'</ol>'+notice(t('Targets · time −20%, repeats −30%, 4/5 families, 100% restores. Stop on loss, disclosure or false confirmation.','లక్ష్యాలు · సమయం −20%, పునరావృతాలు −30%, 4/5 కుటుంబాలు, 100% పునరుద్ధరణ. నష్టం, డేటా లీక్ లేదా తప్పుడు నిర్ధారణ ఉంటే ఆపండి.'))+(stop?'<strong class="error">'+t('PAUSE · investigate failures','ఆపండి · వైఫల్యాలు పరిశీలించండి')+'</strong>':'')+(rows.length?strip(t('Median reductions · time / repeats','మధ్యగత తగ్గుదల · సమయం / పునరావృతాలు'),reduction(0)+' / '+reduction(2))+btn('pilotExcel',t('Results · Excel','ఫలితాలు · ఎక్సెల్')):'')+rows.map(r=>'<p>'+esc(r.ref)+' · '+display(r.date)+' · '+r.values[6]+'/5 · '+r.values[8]+'/'+r.values[7]+' · ₹'+r.values[9]+'</p>').join('')+'</section>'
 lastExport=[['Test','Date','Before min','After min','Before repeats','After repeats','Before missed','After missed','Families','Attempts','Restores','Cost INR','Incident'],...rows.map(r=>[r.ref,r.date,...r.values,String(r.unsafe)])]
}
let voiceTarget=null
function voiceResult(text){
 const el=voiceTarget;voiceTarget=null
 if(!el?.isConnected||!data)return
 if(!text)return toast(t('Offline Telugu speech unavailable. Type or use your offline keyboard.','ఆఫ్‌లైన్ తెలుగు మాట అందుబాటులో లేదు. టైప్ చేయండి.'))
 dialog(t('Confirm Telugu text','తెలుగు వాక్యం నిర్ధారించండి'),input('confirmVoice',t('Review before inserting','చేర్చే ముందు చూడండి'),text,'text','required'),t('Insert','చేర్చండి'),async()=>{
 if(!el.isConnected)return
 el.value=(el.value+' '+val('confirmVoice')).trim().slice(0,el.maxLength>0?el.maxLength:500)
 modal.close();el.dispatchEvent(new Event('input',{bubbles:true}))
 })
}
async function voice(el){
 if(voiceTarget)return
 voiceTarget=el
 try{
 if(typeof RegisterFiles!=='undefined'&&RegisterFiles.telugu)return RegisterFiles.telugu()
 const Engine=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Engine||!('processLocally' in Engine.prototype)||!Engine.available||await Engine.available({langs:['te-IN'],processLocally:true})!=='available')return voiceResult('')
 const engine=new Engine()
 engine.lang='te-IN';engine.processLocally=true
 engine.onresult=e=>voiceResult(e.results[0][0].transcript)
 engine.onerror=()=>voiceResult('')
 engine.onend=()=>{if(voiceTarget===el)voiceResult('')}
 engine.start()
 }catch{voiceResult('')}
}
function voiceButtons(){
 for(const id of ['address','medicine','care_note','diaryNote']){
 const el=$(id)
 if(!el)continue
 const b=document.createElement('button');b.type='button';b.className='link';b.textContent=t('Dictate in Telugu · offline','తెలుగులో చెప్పండి · ఆఫ్‌లైన్')
 b.onclick=()=>voice(el)
 el.closest('label').after(b)
 }
}
function supervisorHome(){
 const open=getRows('cases').filter(r=>r.state!==2)
 $('view').innerHTML='<section class="hero">'+art+'<div class="eyebrow">'+roleLabel(data.role)+'</div><h1>'+esc(data.workerName)+'</h1><p>'+esc(data.worker)+' · '+esc(data.area)+'</p>'+actions(btn('cases',labels2().cases+' · '+open.length,'bright'),btn('receive',t('Import case','కేసు దిగుమతి')))+'</section>'+fieldMenu()+notice(t('Only cases created or imported here are visible. This local role grants no official access.','ఈ ఖాతాలో సృష్టించిన, దిగుమతి చేసిన కేసులు మాత్రమే కనిపిస్తాయి. అధికారిక అనుమతి లభించదు.'))+strip(t('Follow-ups','తదుపరి తనిఖీలు'))+open.sort((a,b)=>a.next.localeCompare(b.next)).map(r=>'<article class="card">'+strip(esc(r.ref),display(r.next))+issueTypes()[r.issue]+toolsLine(btn('reviewCase',t('Review','సమీక్ష'),'',r.id))+'</article>').join('')
}
function dispatchField(a,id){
 if(a==='portal'){openPortal(id);return true}
 if(a==='previousBackup'){downloadRollback();return true}
 if(personal()){
 if(a==='appointmentAlerts'){vAlerts();return true}
 if(a==='doseIssue'){doseIssue();return true}
 const r=diaryRows().find(x=>x.id===id)
 if(r&&['shareEntry','paper','requestFix'].includes(a)){previewEntry(r,a==='paper',a==='requestFix');return true}
 if(r&&a==='flagEntry'){familyIssue(r);return true}
 return false
 }
 if(reviewer()&&!['home','cases','settings','guide','language','lock','backup','receive','addCase','reviewCase','sendCase','caseExcel','pilot','pilotExcel'].includes(a))return true
 if(Object.hasOwn(labels2(),a)){render(a);return true}
 const x=/^(outcome|source|trace)/.test(a)?currentTask(id):null,r=['reviewCase','sendCase'].includes(a)?getRows('cases').find(y=>y.id===id):null
 if(a==='routeFilter'){routeMode=id;routePage()}
 else if(a==='assignVisit')assignVisit()
 else if(a.startsWith('outcome')&&x)contact(x,+a.slice(-1))
 else if(a==='trace'&&x)traceTask(x)
 else if(a==='source'&&x)render(x.k==='repeat'?'new':x.k,x.k==='repeat'?{prior:x.r}:{form:true,old:x.r})
 else if(a==='correctLog'){const l=getRows('contacts').find(y=>y.id===id);contact(currentTask(l.task),l.result,l)}
 else if(a==='addCase')newCase()
 else if(a==='logCase')newCase(getRows('contacts').find(y=>y.id===id))
 else if(a==='reviewCase'&&r)reviewCase(r)
 else if(a==='sendCase'&&r)sendCase(r)
 else if(a==='receive')receiveCase()
 else if(a==='pilot')pilotForm()
 else if(a==='addClaim')claimForm()
 else if(a==='editClaim')claimForm(getRows('claims').find(y=>y.id===id))
 else if(['caseExcel','shiftExcel','payExcel','pilotExcel'].includes(a))fieldExcel()
 else return false
 return true
}
function doseIssue(){
 const c=vChildBy(careState.child),code=careState.code
 if(!c||!code)return
 const shot=vShots().find(x=>x.child===c.id&&x.code===code)
 dialog(t('Question for the vaccinator','టీకా సిబ్బందికి ప్రశ్న'),notice(t('Saves a separate diary question. Your dose record and reminders stay unchanged. Check U-WIN with authorized staff.','ఇది వేరుగా డైరీలో సేవ్ అవుతుంది. టీకా, గుర్తింపులు మారవు. సిబ్బందితో యు-విన్‌లో తనిఖీ చేయండి.'))+input('issueNote',t('What should staff check?','ఏం తనిఖీ చేయాలి?'),'','text','required maxlength=200'),t('Flag in diary','డైరీలో సేవ్'),async()=>{
 if(!val('issueNote'))return must()
 const row={id:uidCare(),kind:2,member:c.name,title:vName(code),date:today(),time:'',question:val('issueNote'),note:shot?.given?t('Local date · ','స్థానిక తేదీ · ')+shot.given:''}
 modal.close();await saveDiary([row,...diaryRows()],'journal')
 })
}
async function downloadRollback(){
 const id=storeName
 const raw=await fromVault('rollback:'+id)
 if(id===storeName&&data&&raw)await file('ASHA-backup-'+today()+'.json',new Blob([raw],{type:'application/json'}))
}
function rollbackLink(){
 if(typeof fromVault!=='function'||demo||!data)return
 const view=$('view')
 fromVault('rollback:'+storeName).then(raw=>{if(raw&&view.isConnected)view.insertAdjacentHTML('beforeend',toolsLine(btn('previousBackup',t('Download pre-upgrade backup','పాత బ్యాకప్ పొందండి'))))}).catch(()=>{})
}
function paperOnly(){
 dialog(t('Paper reminder','కాగితం గుర్తింపు'),notice(t('No account needed. Use a clinic-confirmed date. No diary entry will be saved.','ఖాతా అవసరం లేదు. క్లినిక్ నిర్ధారించిన తేదీ వాడండి. డైరీలో సేవ్ కాదు.'))+pair(input('paperDate',t('Date','తేదీ'),today(),'date','required'),input('paperTime',t('Time','సమయం'),'','time'))+input('paperPlace',t('Clinic','క్లినిక్'),'','text','required maxlength=100')+input('paperBring',t('Bring','తీసుకురండి'),'','text','maxlength=100')+input('paperPhone',t('Contact','సంప్రదించండి'),'','tel','maxlength=40'),t('Preview','ముందుగా చూడండి'),async()=>{
 if(!val('paperPlace'))return must()
 const r={temporary:true,kind:4,date:val('paperDate'),time:val('paperTime'),place:val('paperPlace'),bring:val('paperBring'),phone:val('paperPhone'),confirmed:true}
 modal.close();previewEntry(r,true)
 })
}
