const careNames={
 patients:['Patients','రోగులు','Visit history','సందర్శనల చరిత్ర'],
 families:['Families','కుటుంబాలు','Members by home','ఇంటి సభ్యులు'],
 pregnancy:['Pregnancy register','గర్భిణీల రిజిస్టర్','Antenatal visits','గర్భధారణ పరీక్షలు'],
 vaccination:['Child vaccinations','పిల్లల టీకాలు','Doses and follow-ups','డోసులు, తదుపరి తేదీలు'],
 diseases:['Disease statistics','వ్యాధుల గణాంకాలు','Reports by village','గ్రామాల వారీగా'],
 medicine:['Medicines','మందులు','Stock and distribution','నిల్వ, పంపిణీ'],
 attendance:['Attendance','హాజరు','Daily fieldwork','రోజువారీ పని'],
 summary:['Monthly reports','నెలవారీ నివేదికలు','Totals and charts','మొత్తాలు, చార్టులు'],
 calendar:['Calendar','క్యాలెండర్','Upcoming visits','రాబోయే సందర్శనలు']
}
const symbols=[
'M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 .01 0M16 10h6m-3-3v6',
'M2 11 12 3l10 8M5 9v12h14V9M10 21v-8h4v8',
'M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6zM9 12h6m-3-3v6',
'M4 20l4-4m-2-2 9-9 4 4-9 9zM14 4l6 6m-3-3 3-3m-2-2 4 4M10 10l2 2',
'M3 3v18h18M7 15l4-5 4 3 6-8',
'M5 11l7-7a6 6 0 0 1 8 8l-7 7a6 6 0 0 1-8-8Zm4-4 8 8',
'M8 5H4v16h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',
'M5 3h14v18H5zM9 16v-3m3 3V8m3 8v-6',
'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2']
const cname=k=>t(...careNames[k])
const sym=k=>{const i=Object.keys(careNames).indexOf(k);return '<span class="sq c'+i%6+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[i]+'"/></svg></span>'}
const uidCare=()=>encode(bytes(12))
const getRows=k=>data.modules?.[k]||[]
const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase()
const uniquePeople=rows=>[...new Map([...rows].reverse().map(r=>[r.person,r])).values()]
const byDate=list=>[...list].sort((a,b)=>b.date.localeCompare(a.date))
const groupBy=(list,key)=>{let map=new Map();for(const x of list){let k=key(x);if(!map.has(k))map.set(k,[]);map.get(k).push(x)}return map}
const none=msg=>'<div class="empty"><p>'+msg+'</p></div>'
const toolsLine=(...parts)=>'<div class="tools">'+parts.join('')+'</div>'
const heading=(k,extra='')=>'<div class="strip"><div class="row">'+sym(k)+'<h2>'+cname(k)+'</h2></div>'+extra+'</div>'
const strip=(a,b='')=>'<div class="strip"><h3>'+a+'</h3>'+b+'</div>'
const notice=s=>'<div class="hintbox">'+s+'</div>'
const summaryStats=(...a)=>'<div class="stats">'+a.map(([n,title])=>stat(n,title)).join('')+'</div>'
const applyRows=(k,rows)=>update({...data,modules:{...data.modules,[k]:rows}},k,t('Register updated','రిజిస్టర్ నవీకరించబడింది'))
let careState={},period='',selectedDay='',filters={},lastExport=null
function resetCare(){period='';selectedDay='';careState={};filters={};lastExport=null}
function hub(){
 return '<div class="strip"><h2>'+t('Fieldwork','క్షేత్ర సేవలు')+'</h2>'+btn('calendar',t('View calendar →','క్యాలెండర్ →'),'pill')+'</div><div class="hub">'+Object.keys(careNames).map(k=>btn(k,sym(k)+'<span>'+cname(k)+'<small>'+t(...careNames[k].slice(2))+'</small></span>')).join('')+'</div>'
}
function home(saved){
 const rows=sorted(),pending=events(),current=rows.filter(r=>r.date.startsWith(today().slice(0,7)))
 $('view').innerHTML=(saved?'<div class="card"><h2>✓ '+t('Visit saved','నమోదైంది')+'</h2>'+actions(btn('same',t('＋ Same home','＋ అదే ఇల్లు'),'primary',saved.id),btn('new',t('Next home →','తదుపరి ఇల్లు →')))+'</div>':'')+'<div class="hero">'+art+'<div class="eyebrow">'+workerTitle()+' · '+esc(data.workerName||data.worker)+' · '+display(today())+'</div><h1>'+esc(data.area)+'</h1><p>'+t('Your visits and fieldwork at a glance.','మీ సందర్శనలు, రోజువారీ పని వివరాలు.')+'</p>'+actions(btn('new',t('＋ New visit','＋ సందర్శన'),'bright'),btn('patients',t('Find patient','రోగిని వెతకండి')),btn('report',t('↓ Export Excel','↓ ఎక్సెల్'),'wide'))+'</div>'+summaryStats([rows.filter(r=>r.date===today()).length,t('Today','నేడు')],[current.length,t('This month','ఈ నెల')],[pending.filter(r=>r.date<=today()).length,t('Due now','గడువు')])+hub()+'<section class="card">'+strip(t('Follow-ups','తదుపరి సందర్శనలు'),btn('calendar',t('See all','అన్నీ'),'pill'))+(pending.slice(0,5).map(eventRow).join('')||none(t('No upcoming visits.','తదుపరి సందర్శనలు లేవు.')))+'</section><section class="card">'+strip(t('Recent visits','ఇటీవలి సందర్శనలు'),btn('records',t('Records','రికార్డులు'),'pill'))+rows.slice(0,4).map(r=>entry(r)).join('')+'</section>'
}
function statsChart(map){
 let bins=[...map].map(([label,a])=>[label,a.length]).sort((a,b)=>b[1]-a[1])
 if(!bins.length)return none(t('No records in this period.','ఈ కాలంలో రికార్డులు లేవు.'))
 let max=bins[0][1]||1
 return '<div class="chart">'+bins.map(([s,n])=>'<div class="between"><span>'+esc(s)+'</span><b>'+n+'</b></div><div class="track"><span style="width:'+n*100/max+'%"></span></div>').join('')+'</div>'
}
function houseKey(r){return norm(r.village||data.area)+'|'+norm(r.family||r.address)}
function people(family=false){
 const all=sorted(),persons=uniquePeople(all),groups=groupBy(persons,houseKey)
 $('view').innerHTML=heading(tab,btn('new',t('＋ Visit','＋ సందర్శన'),'primary'))+summaryStats([persons.length,t('People','వ్యక్తులు')],[groups.size,t('Homes','ఇళ్లు')],[all.length,t('Visits','సందర్శనలు')])+'<section class="card">'+(family?notice(t('People are grouped by village and family code, or by address if the code is blank. Use separate family codes for shared addresses.','గ్రామం, కుటుంబ కోడ్ ఆధారంగా సమూహాలు. కోడ్ లేకపోతే చిరునామా వాడతాం. ఒకే చిరునామాలో వేర్వేరు కుటుంబాలకు వేర్వేరు కోడ్‌లు వాడండి.')):'')+input('lookup',t('Search name, village, address or family code','పేరు, గ్రామం, చిరునామా లేదా కుటుంబ కోడ్ వెతకండి'),'','search','autocomplete="off"')+'<div id="results"></div></section>'
 function draw(){
 const matches=r=>norm([r.name,r.relative,r.address,r.family,r.village].join(' ')).includes(norm($('lookup').value))
 const row=r=>'<div class="entry"><div class="between"><b>'+esc(r.name)+(r.age!==''?' · '+esc(r.age):'')+'</b><small>'+display(r.date)+'</small></div><small>'+esc([r.relative,r.address,r.village].filter(Boolean).join(' · '))+'</small>'+toolsLine(btn('history',t('History','చరిత్ర'),'pill',r.id),btn('repeat',t('Revisit','మళ్లీ'),'',r.id),btn('same',t('＋ Member','＋ సభ్యుడు'),'',r.id))+'</div>'
 $('results').innerHTML=(family?[...groups.values()].filter(g=>g.some(matches)).map(g=>'<details class="family" '+($('lookup').value?'open':'')+'><summary>'+esc([g[0].family,g[0].address,g[0].village||data.area].filter(Boolean).join(' · '))+' <small>'+g.length+' '+t('members','సభ్యులు')+'</small></summary>'+g.map(row).join('')+'</details>').join(''):persons.filter(matches).map(row).join(''))||none(t('No matching patients. Add a visit to get started.','రికార్డులు లేవు. సందర్శన నమోదు చేయండి.'))
 }
 $('lookup').oninput=draw;draw()
}
function historyView(r){
 const visits=sorted().filter(x=>x.person===r.person)
 $('view').innerHTML=heading('patients',btn('patients',t('Back','వెనుకకు')))+'<section class="card">'+strip(esc(r.name),btn('repeat',t('＋ Revisit','＋ మళ్లీ'),'primary',r.id))+'<p>'+esc(r.address)+'</p>'+toolsLine(btn('fromPreg',t('Pregnancy entry','గర్భిణీ నమోదు'),'',r.id),btn('fromVac',t('Vaccine entry','టీకా నమోదు'),'',r.id))+visits.map(x=>'<div class="entry">'+strip(display(x.date),btn('edit',t('Edit','మార్చు'),'',x.id))+'<p>'+labels()[4]+' · '+esc(x.disease||'—')+'</p><p>'+labels()[5]+' · '+esc(x.medicine||'—')+'</p>'+(x.next?t('Next visit','తదుపరి సందర్శన')+' · '+display(x.next):'')+'</div>').join('')+'</section>'
}
const pregFields=[
 ['date','Registration date','నమోదు తేదీ','past',1],
 ['name','Name','గర్భిణీ పేరు','text',1],
 ['age','Age (years)','వయస్సు (ఏళ్లు)','age',1],
 ['relative','Husband / support person','భర్త / సహాయకుని పేరు'],
 ['phone','Phone if authorized','అనుమతితో ఫోన్ నంబర్','tel'],
 ['village','Village / area','గ్రామం / ప్రాంతం','text',1],
 ['address','House no. / address','ఇంటి నం. / చిరునామా','text',1],
 ['mcp','MCP card available','మాతా శిశు సంరక్షణ కార్డు ఉందా','yn'],
 ['ref','Local register reference','స్థానిక రిజిస్టర్ సంఖ్య'],
 ['lmp','Last menstrual period (LMP)','చివరి రుతుస్రావం తేదీ','past'],
 ['edd','Expected delivery (EDD)','అంచనా ప్రసవ తేదీ','date'],
 ['gravida','Pregnancies incl. current','ప్రస్తుతంతో కలిపి గర్భాల సంఖ్య','positive'],
 ['births','Previous deliveries','గత ప్రసవాల సంఖ్య','count'],
 ['anc','Last antenatal check-up','చివరి గర్భధారణ పరీక్ష','past'],
 ['ancCount','Antenatal visits recorded','గర్భధారణ పరీక్షల సంఖ్య','count'],
 ['next','Next antenatal visit','తదుపరి గర్భధారణ పరీక్ష','date'],
 ['td','Latest Td dose date','చివరి టీడీ టీకా తేదీ','past'],
 ['risk','High risk per clinician','వైద్యులు తెలిపిన అధిక ప్రమాదం','yn'],
 ['facility','Facility / ANM','ఆరోగ్య కేంద్రం / ఏఎన్‌ఎం'],
 ['state','Follow-up status','పర్యవేక్షణ స్థితి','preg',1],
 ['note','Referral / follow-up note','రిఫరల్ / తదుపరి వివరాలు']
]
const spec={
 pregnancy:pregFields,
 vaccination:[['date','Entry date','నమోదు తేదీ','past',1],['name','Child name','పిల్లల పేరు','text',1],['relative','Parent / guardian','తల్లి / తండ్రి / సంరక్షకులు','text',1],['dob','Date of birth','పుట్టిన తేదీ','past'],['village','Village / area','గ్రామం / ప్రాంతం','text',1],['address','Address','చిరునామా'],['vaccine','Vaccine','టీకా','text',1],['dose','Dose label','డోసు వివరాలు','text',1],['state','Status','స్థితి','vac',1],['given','Date administered','టీకా ఇచ్చిన తేదీ','past'],['next','Next scheduled date','తదుపరి తేదీ','date'],['note','Facility / notes','కేంద్రం / వివరాలు']],
 medicine:[['date','Transaction date','లావాదేవీ తేదీ','past',1],['name','Medicine / strength','మందు పేరు / బలం','text',1],['unit','Stock unit','నిల్వ ప్రమాణం','text',1],['batch','Batch','బ్యాచ్'],['expiry','Expiry date','గడువు తేదీ','date'],['state','Movement','లావాదేవీ రకం','move',1],['qty','Quantity','పరిమాణం','positive',1],['recipient','Source or recipient code','మూలం లేదా లబ్ధిదారు కోడ్'],['note','Notes','వివరాలు']],
 attendance:[['date','Work date','పని తేదీ','past',1],['state','Status','స్థితి','work',1],['village','Village / area','గ్రామం / ప్రాంతం'],['start','Start time','ప్రారంభ సమయం','time'],['end','End time','ముగింపు సమయం','time'],['task','Work performed','చేసిన పని'],['note','Notes','వివరాలు']]
}
const choiceSets={
 yn:[['Unknown','తెలియదు'],['Yes','అవును'],['No','లేదు']],
 preg:[['Active','పర్యవేక్షణలో'],['Delivered','ప్రసవం అయింది'],['Transferred','బదిలీ'],['Closed','ముగిసింది']],
 vac:[['Scheduled','షెడ్యూల్ చేశారు'],['Given','ఇచ్చారు'],['Deferred','వాయిదా']],
 move:[['Received','అందినవి'],['Distributed','పంపిణీ'],['Removed','తొలగించినవి']],
 work:[['Fieldwork','క్షేత్ర పని'],['Present','హాజరు'],['Leave','సెలవు'],['Absent','గైర్హాజరు']]
}
const labelFor=f=>t(f[1],f[2])
const optionsFor=k=>choiceSets[k]?.map(v=>t(...v))
function valueFor(r,f){
 let v=r[f[0]]??''
 if(v==='')return ''
 return optionsFor(f[3])?.[v]??(['age','positive','count'].includes(f[3])?Number(v):v)
}
const newText=()=>t('＋ Add entry','＋ నమోదు')
const editText=()=>t('Edit','మార్చు')
function dataGrid(cols,rows,buttons=false){
 return '<div class="tablewrap" tabindex="0"><table><thead><tr>'+(buttons?'<th>'+t('Action','చర్య')+'</th>':'')+cols.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([id,values])=>'<tr>'+(buttons?'<td>'+btn('changeCare',editText(),'pill',id)+'</td>':'')+values.map(x=>'<td>'+esc(x===''?'—':x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function careInput(f,x){
 const [key,,,kind='text',required]=f,id='care_'+key,lab=labelFor(f)+(required?' *':''),v=x[key]??'',opts=optionsFor(kind)
 if(opts)return '<label>'+lab+'<select id="'+id+'" name="'+id+'" '+(required?'required':'')+'>'+(kind==='yn'||kind==='preg'?'':'<option value="">'+t('Choose','ఎంచుకోండి')+'</option>')+options(opts,v===''?(kind==='yn'||kind==='preg'?0:-1):v)+'</select></label>'
 const count=['age','positive','count'].includes(kind)
 return input(id,lab,v,count?'number':kind==='past'?'date':kind,(required?'required ':'')+(kind==='past'?'max="'+today()+'" ':'')+(['past','date'].includes(kind)?'min="1900-01-01" ':'')+(count?'min="'+(kind==='positive'||kind==='age'?1:0)+'" max="'+(kind==='age'?130:9999999)+'" step="1" inputmode="numeric"':'maxlength="'+(key==='note'?300:120)+'"'))
}
function stock(rows){
 const groups=groupBy(byDate(rows),r=>JSON.stringify([r.name,r.unit,r.batch].map(norm)))
 return [...groups.values()].map(g=>[g[0].name,g[0].unit,g[0].batch,g.reduce((n,r)=>n+(r.state==='0'?1:-1)*r.qty,0)])
}
function registerPage(k){
 const cols=spec[k],all=byDate(getRows(k)),headers=cols.map(labelFor)
 const balances=k==='medicine'?stock(all):[]
 $('view').innerHTML=heading(k,btn('addCare',newText(),'primary'))+(k==='medicine'?'<section class="card">'+strip(t('Stock on hand','ప్రస్తుత నిల్వ'))+notice(t('Start with stock received. Match name, unit and batch for each transaction.','మొదట వచ్చిన నిల్వను నమోదు చేయండి. పేరు, యూనిట్, బ్యాచ్ ఒకే విధంగా నమోదు చేయండి.'))+dataGrid([...headers.slice(1,4),t('Balance','మిగులు')],balances.map(row=>['',row]))+'</section>':'')+'<section class="card">'+pair(input('lookup',t('Search entries','నమోదులు వెతకండి'),'','search','autocomplete="off"'),input('filterMonth',t('Entry month · blank for all','నమోదు నెల · అన్నింటికీ ఖాళీగా ఉంచండి'),'','month'))+strip('<span id="tally"></span>',btn('exportCare',t('Export Excel','ఎక్సెల్ ఎగుమతి')))+'<small>'+t('Swipe across to see all columns. Excel includes the filtered rows.','అన్ని నిలువు వరుసలకు పక్కకు జరపండి. కనిపించే వివరాలే ఎక్సెల్‌లో వస్తాయి.')+'</small><div id="results"></div></section>'
 function draw(){
 const matched=all.filter(r=>r.date.startsWith($('filterMonth').value)&&norm(cols.map(f=>valueFor(r,f)).join(' ')).includes(norm($('lookup').value)))
 const rows=matched.map(r=>[r.id,cols.map(f=>valueFor(r,f))])
 lastExport=[headers,...rows.map(x=>x[1])]
 $('tally').textContent=rows.length+' / '+all.length
 $('results').innerHTML=rows.length?'<div class="compactRows">'+matched.map(r=>{
 const keys={pregnancy:['village','address','state','next','edd'],vaccination:['relative','vaccine','dose','state','next'],medicine:['batch','qty','unit','state'],attendance:['state','village','task']}[k]
 return '<article>'+strip(esc(r.name||display(r.date)),btn('changeCare',editText(),'pill',r.id))+(r.name?'<small>'+display(r.date)+'</small>':'')+keys.map(key=>cols.find(f=>f[0]===key)).filter(f=>r[f[0]]).map(f=>'<div><small>'+labelFor(f)+'</small> '+esc(valueFor(r,f))+'</div>').join('')+'</article>'
 }).join('')+'</div><details class="fullRows" '+(matchMedia('(min-width:681px)').matches?'open':'')+'><summary>'+t('View full table','పూర్తి పట్టిక చూడండి')+'</summary>'+dataGrid(headers,rows,true)+'</details>':none(t('No entries here. Add an entry or change filters.','నమోదులు లేవు. కొత్తగా నమోదు చేయండి లేదా ఫిల్టర్లు మార్చండి.'))
 }
 $('lookup').oninput=$('filterMonth').oninput=draw;draw()
}
function careForm(k,{old,prior}){
 const fields=spec[k],rows=getRows(k),x=old||{date:today(),village:prior?.village||data.area,name:prior?.name,relative:prior?.relative,address:prior?.address,age:prior?.age}
 const sections=k==='pregnancy'?[[0,9,t('Registration','నమోదు')],[9,18,t('Pregnancy and check-ups','గర్భధారణ, పరీక్షలు')],[18,fields.length,t('Care and status','సంరక్షణ, స్థితి')]]:[[0,fields.length,old?editText():newText()]]
 const del=t('Delete','తొలగించు')
 $('view').innerHTML=heading(k,btn(k,t('Back','వెనక్కి')))+'<section class="card">'+notice(t('* Required. Use documented information only. Leave unknown details blank.','* తప్పనిసరి. నమోదైన సమాచారం మాత్రమే వాడండి. తెలియని వివరాలు ఖాళీగా ఉంచండి.'))+'<form id="careForm" class="dashform" autocomplete="off" spellcheck="false">'+sections.map(([a,b,title])=>'<fieldset><legend>'+title+'</legend><div class="pair">'+fields.slice(a,b).map(f=>careInput(f,x)).join('')+'</div></fieldset>').join('')+actions(submit(t('Save entry','నమోదు సేవ్ చేయండి')),btn(k,t('Cancel','రద్దు')),(old?btn('removeCare',del,'danger'):''))+'</form></section>'
 const form=$('careForm')
 if(k==='vaccination'&&!demo)vWorkerButton(old)
 const others=rows.filter(r=>r!==old)
 const commit=list=>k==='medicine'&&stock(list).some(row=>row[3]<0)?err(t('Insufficient stock for this batch and unit.','ఈ బ్యాచ్, యూనిట్‌కు తగిన నిల్వ లేదు.')):applyRows(k,list)
 if(old)form.querySelector('[data-a=removeCare]').onclick=e=>{e.stopPropagation();dialog(t('Delete this entry?','ఈ నమోదు తొలగించాలా?'),'<p>'+esc(old.name||old.date)+'</p>',del,async()=>{modal.close();await commit(others)})}
 form.oninput=()=>dirty=true
 form.onsubmit=e=>{
 e.preventDefault()
 const r={id:old?.id||uidCare(),person:old?.person||prior?.person}
 for(const f of fields){const el=$('care_'+f[0]);r[f[0]]=el.value.trim();if(f[4]&&!r[f[0]]){el.focus();return err(labelFor(f)+t(' is required',' తప్పనిసరి'))}}
 const samePerson=y=>r.person&&y.person?r.person===y.person:['name','relative','address','village'].every(key=>norm(r[key])===norm(y[key]))
 if(k==='pregnancy'){
 if(+r.age<1)return err(t('Enter age in completed years.','పూర్తయిన సంవత్సరాల వయస్సు నమోదు చేయండి.'))
 if(r.state==='0'&&others.some(y=>y.state==='0'&&samePerson(y)))return err(t('Active entry already exists. Edit it first.','క్రియాశీల నమోదు ఉంది. దాన్ని మార్చండి.'))
 if((r.lmp&&r.edd&&r.edd<=r.lmp)||(r.next&&r.next<(r.anc||r.date)))return err(t('Check the order of pregnancy and visit dates.','గర్భధారణ, సందర్శన తేదీలు సరిచూడండి.'))
 }
 if(k==='vaccination'){
 if(r.state==='1'?!r.given:(!r.next||r.given))return err(t('For a given dose enter the actual date. Otherwise enter only the scheduled date.','టీకా ఇచ్చినట్లయితే ఇచ్చిన తేదీ, లేకుంటే షెడ్యూల్ తేదీ మాత్రమే నమోదు చేయండి.'))
 if(r.dob>r.date||(r.given&&r.given<r.dob)||(r.next&&r.next<(r.given||r.dob)))return err(t('Check vaccination dates.','టీకా తేదీలు సరిచూడండి.'))
 if(others.some(y=>samePerson(y)&&norm(r.vaccine)===norm(y.vaccine)&&norm(r.dose)===norm(y.dose)&&r.dob===y.dob))return err(t('This dose already exists. Edit the existing entry.','ఈ మోతాదు ఇప్పటికే ఉంది. పాత నమోదు మార్చండి.'))
 }
 if(k==='attendance'){
 if(others.some(y=>y.date===r.date))return err(t('Edit the existing entry for this day.','ఈ రోజు ఉన్న నమోదు మార్చండి.'))
 if(r.end&&(!r.start||r.end<=r.start))return err(t('Check start and end times.','ప్రారంభ, ముగింపు సమయాలు సరిచూడండి.'))
 }
 commit([r,...others])
 }
}
function events(){
 const list=follow().map(r=>({date:r.next,k:'repeat',r,label:t('Home visit','ఇంటి సందర్శన')}))
 for(const r of getRows('pregnancy').filter(r=>r.state==='0')){
 if(r.next)list.push({r,date:r.next,k:'pregnancy',label:t('Antenatal visit','గర్భధారణ పరీక్ష')})
 if(r.edd)list.push({r,date:r.edd,k:'pregnancy',label:t('Expected delivery','అంచనా ప్రసవం')})
 }
 for(const r of getRows('vaccination'))if(r.next)list.push({r,date:r.next,k:'vaccination',label:r.vaccine+' · '+t('Follow-up','తదుపరి సందర్శన')})
 return list.sort((a,b)=>a.date.localeCompare(b.date))
}
function eventRow({date,k,r,label}){
 return '<div class="entry"><div><strong>'+esc(r.name)+'</strong><br><small>'+esc(label)+' · '+display(date)+'</small></div>'+btn(k==='repeat'?k:'openEvent',t('Open','తెరువు'),'pill',k==='repeat'?r.id:k+':'+r.id)+'</div>'
}
function monthBar(){
 return '<div class="monthbox">'+btn('prevMonth','‹')+'<input id="careMonth" aria-label="'+t('Month','నెల')+'" type="month" min="1900-01" max="9999-12" value="'+period+'">'+btn('nextMonth','›')+'</div>'
}
function calendarPage(){
 const start=new Date(period+'-01T12:00Z'),list=events(),days=groupBy(list,r=>r.date)
 let html=t('Sun Mon Tue Wed Thu Fri Sat','ఆది సోమ మం బుధ గురు శుక్ర శని').split(' ').map(s=>'<small>'+s+'</small>').join('')+'<i></i>'.repeat(start.getUTCDay())
 for(let i=1;i<=31;i++){
 start.setUTCDate(i)
 if(start.getUTCDate()!==i)break
 const date=start.toISOString().slice(0,10),n=days.get(date)?.length
 html+=btn('selectDay',i+(n?'<b>● '+n+'</b>':''),(n?'marked ':'')+(date===selectedDay?'selected ':'')+(date===today()?'now':''),date)
 }
 const agenda=list.filter(e=>e.date.startsWith(selectedDay||period))
 const previous=list.filter(e=>e.date<today()&&!e.date.startsWith(period))
 $('view').innerHTML=heading(tab,btn('now',t('Today','నేడు')))+'<section class="card">'+monthBar()+'<div class="cal">'+html+'</div>'+strip(selectedDay?display(selectedDay):t('Monthly schedule','నెల షెడ్యూల్'),selectedDay?btn('selectDay',t('Show month','నెల చూపు')):'')+(agenda.map(eventRow).join('')||none(t('Nothing scheduled.','షెడ్యూల్‌లో ఏమీ లేదు.')))+(previous.length?'<details class="family"><summary>'+t('Past dates in other months','ఇతర నెలల్లో గత తేదీలు')+' · '+previous.length+'</summary>'+previous.map(eventRow).join('')+'</details>':'')+'</section>'
}
function analytics(){
 const during=r=>r.date.startsWith(period),visits=data.rows.filter(during),byVillage=groupBy(visits,r=>norm(r.village||data.area))
 let html=heading(tab,btn('exportCare',t('Export Excel','ఎక్సెల్ ఎగుమతి')))+'<section class="card">'+monthBar()
 if(tab==='diseases'){
 const villages=[...byVillage.keys()],selected=filters.village
 const diseaseList=rows=>groupBy(rows.filter(r=>r.disease?.trim()),r=>norm(r.disease))
 const shown=byVillage.has(selected)?[selected]:villages
 html+='<label>'+t('Village','గ్రామం')+'<select id="byVillage">'+options([t('All villages','అన్ని గ్రామాలు'),...villages],villages.indexOf(selected)+1)+'</select></label>'+notice(t('Counts visits by the disease text entered. Repeat visits count again. Missing villages use the worker area.','నమోదైన వ్యాధి వివరాల ఆధారంగా సందర్శనల లెక్క. మళ్లీ చేసిన సందర్శనలు కూడా లెక్కిస్తాం. గ్రామం లేకుంటే కార్యకర్త ప్రాంతం వాడతాం.'))
 lastExport=[[t('Month','నెల'),t('Village','గ్రామం'),labels()[4],t('Visits','సందర్శనలు')]]
 for(const village of shown){
 const bins=diseaseList(byVillage.get(village))
 html+=strip(esc(village))+statsChart(bins)
 for(const [disease,rows] of bins)lastExport.push([period,village,disease,rows.length])
 }
 if(!shown.length)html+=statsChart([])
 }else{
 const work=getRows('attendance').filter(during).filter(r=>+r.state<2)
 const counts=new Map([[t('Visits','సందర్శనలు'),visits],[cname('patients'),uniquePeople(visits)],[cname('families'),[...groupBy(uniquePeople(visits),houseKey).keys()]]])
 
 counts.set(t('New pregnancy registrations','కొత్త గర్భిణుల నమోదులు'),getRows('pregnancy').filter(during))
 counts.set(t('Child doses given','పిల్లలకు ఇచ్చిన టీకాలు'),getRows('vaccination').filter(r=>r.state==='1'&&r.given.startsWith(period)))
 counts.set(t('Distribution entries','పంపిణీ నమోదులు'),getRows('medicine').filter(r=>r.state==='1'&&during(r)))
 counts.set(t('Days worked','పని చేసిన రోజులు'),work)
 html+=strip(t('Activity this month','నెలవారీ కార్యకలాపాలు'))+statsChart(counts)+strip(t('Visits by village','గ్రామాల వారీగా సందర్శనలు'))+statsChart(byVillage)+toolsLine(btn('visitSheet',t('Visit spreadsheet','సందర్శనల ఎక్సెల్')),btn('diseases',cname('diseases')))
 lastExport=[[t('Month','నెల'),t('Activity','కార్యకలాపం'),t('Count','సంఖ్య')],...[...counts,...byVillage].map(([label,list])=>[period,label,list.length])]
 }
 $('view').innerHTML=html+'</section>'
 if($('byVillage'))$('byVillage').onchange=e=>{filters.village=[...byVillage.keys()][+e.target.value-1];analytics()}
 bindMonth()
}
function bindMonth(){
 $('careMonth').onchange=e=>{if(e.target.value&&e.target.validity.valid){period=e.target.value;selectedDay='';render(tab)}}
}
function carePage(k,ctx={}){
 careState=ctx
 if(k==='patients')return ctx.patient?historyView(ctx.patient):people()
 if(k==='families')return people(true)
 if(spec[k])return ctx.form?careForm(k,ctx):registerPage(k)
 period=period||today().slice(0,7)
 if(k==='calendar'){calendarPage();bindMonth()}else analytics()
}
function careClick(a,id,r){
 switch(a){
 case 'visitSheet':month=period;render('report');break
 case 'history':render('patients',{patient:r});break
 case 'fromPreg':case 'fromVac':render(a==='fromPreg'?'pregnancy':'vaccination',{form:true,prior:r});break
 case 'addCare':render(tab,{form:true});break
 case 'changeCare':case 'openEvent':{
 const [k,rid]=a==='openEvent'?id.split(':'):[tab,id];render(k,{form:true,old:getRows(k).find(x=>x.id===rid)});break
 }
 case 'now':selectedDay=today();period=selectedDay.slice(0,7);render(tab);break
 case 'selectDay':selectedDay=id;render(tab);break
 case 'prevMonth':case 'nextMonth':{
 const dt=new Date(period+'-01T12:00Z');dt.setUTCMonth(dt.getUTCMonth()+(a==='prevMonth'?-1:1))
 if(dt.getUTCFullYear()>=1900&&dt.getUTCFullYear()<10000)period=dt.toISOString().slice(0,7)
 selectedDay='';render(tab);break
 }
 case 'exportCare':{
 const rows=lastExport,name=(demo?'SAMPLE-':'')+'ASHA-'+tab+'-'+($('filterMonth')?$('filterMonth').value||'all':period)+'.xlsx'
 dialog(cname(tab),'<p>'+t('Rows','వరుసలు')+' · '+(rows.length-1)+'</p>'+notice(t('Excel files are unencrypted. Share only with authorized staff.','ఎక్సెల్ ఫైల్‌కు రక్షణ లేదు. అనుమతి ఉన్న సిబ్బందితో మాత్రమే పంచుకోండి.')),t('Save Excel','ఎక్సెల్ సేవ్ చేయండి'),async()=>{busy=true;modal.close();try{await file(name,await workbook(rows))}catch{err(t('Export failed','ఎగుమతి విఫలమైంది'))}finally{busy=false}})
 break
 }
 default:return false
 }
 return true
}
function sampleCare(){
 const base={date:today(),name:'Sample A',village:data.area,address:'House 1',state:'0'}
 data.modules={pregnancy:[{...base,id:uidCare(),person:'0',age:'25',next:offset(2),edd:offset(60)}],vaccination:[{...base,id:uidCare(),name:'Sample child',relative:'Example',vaccine:'Sample',dose:'1',next:offset(4)}],medicine:[{...base,id:uidCare(),name:'Example only',unit:'Pack',qty:'12'}],attendance:[{date:today(),state:'0',village:data.area,id:uidCare()}]}
}


// Keep partially completed entries in memory across language changes.
function translateEntry(){
 const form=$('shotForm')||$('entry')||$('careForm')||$('login')||$('settings')
 if(!form||form.tagName!=='FORM')return false
 const before=dirty,y=scrollY
 const files=['certificate','receipt'].map(id=>[id,$(id)?.files])
 const values=Array.from(form.elements).filter(el=>el.id&&el.type!=='file').map(el=>[el.id,el.value,el.checked])
 te=!te
 render(tab,tab==='gate'?signup:tab==='new'?editState:careState)
 for(const [id,v,checked] of values){
  const el=$(id)
  if(!el)continue
  if(el.type==='checkbox'||el.type==='radio')el.checked=checked
  else if(el.tagName!=='BUTTON')el.value=v
 }
 for(const [id,list] of files)if(list?.length&&$(id))$(id).files=list
 if($('role_family'))refreshRole()
 if($('showPW'))$('showPW').dispatchEvent(new Event('change'))
 dirty=before
 refreshMeter()
 scrollTo(0,y)
 return true
}
function refreshMeter(){
 const meter=$('meter')
 if(!meter)return
 const fields=Array.from(meter.closest('form').querySelectorAll('[required]'))
 const done=fields.filter(el=>el.value.trim()&&el.validity.valid).length
 $('filled').textContent=done+' / '+fields.length
 $('fillBar').style.width=(100*done/fields.length)+'%'
 meter.classList.toggle('complete',done===fields.length)
}
function enhancePage(){
 const form=$('careForm')||$('entry')
 if(form&&form.querySelector('[required]')){
 form.insertAdjacentHTML('afterbegin','<div id="meter"><div class="between"><span>'+t('Required fields','తప్పనిసరి వివరాలు')+'</span><strong id="filled"></strong></div><div><i id="fillBar"></i></div></div>')
 form.addEventListener('input',refreshMeter)
 form.addEventListener('change',refreshMeter)
 refreshMeter()
 }
 if(tab==='home'){
 const tiles=document.querySelectorAll('#view>.stats .stat')
 tiles.forEach((tile,i)=>{
 const button=document.createElement('button')
 button.type='button';button.className='stat quick';button.dataset.a=['todayList','monthList','dueList'][i]
 button.innerHTML=tile.innerHTML+'<span aria-hidden="true">↗</span>'
 if(i===2&&events().some(e=>e.date<=today()))button.classList.add('attention')
 tile.replaceWith(button)
 })
 const grid=document.querySelector('.hub')
 grid.insertAdjacentHTML('beforebegin','<div class="finder"><input id="findTool" type="search" autocomplete="off" aria-label="'+t('Find a tool','సేవ వెతకండి')+'" placeholder="'+t('Search tools in English or Telugu','తెలుగు లేదా ఇంగ్లీషులో వెతకండి')+'"><div id="noTool" role="status"></div></div>')
 $('findTool').oninput=e=>{
 let count=0
 for(const b of grid.children){
 const match=norm(careNames[b.dataset.a].join(' ')).includes(norm(e.target.value))
 b.hidden=!match
 if(match)count++
 }
 $('noTool').textContent=count?'':t('No match. Try “pregnancy” or “medicine”.','సేవ దొరకలేదు. గర్భిణీ లేదా మందులు అని వెతకండి.')
 }
 }
 document.querySelector('nav .active')?.setAttribute('aria-current','page')
}
function showList(a){
 const due=a==='dueList',prefix=a==='todayList'?today():today().slice(0,7)
 const rows=due?events().filter(e=>e.date<=today()):sorted().filter(r=>r.date.startsWith(prefix))
 const title=due?t('Due today and overdue','నేటి, గడువు దాటిన సందర్శనలు'):prefix===today()?t('Visits today','నేటి సందర్శనలు'):t('Visits this month','ఈ నెల సందర్శనలు')
 $('view').innerHTML='<section class="card">'+strip(title,btn('home',t('Back to home','హోమ్‌కు వెళ్ళండి')))+(rows.map(r=>due?eventRow(r):entry(r)).join('')||none(due?t('Nothing due today.','ఈ రోజు గడువులు లేవు.'):t('No visits recorded yet.','ఇంకా సందర్శనలు లేవు.')))+toolsLine(btn(due?'calendar':'new',due?cname('calendar'):t('＋ New visit','＋ కొత్త సందర్శన'),'primary'))+'</section>'
}
