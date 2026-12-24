import {Workbook,SpreadsheetFile} from '@oai/artifact-tool'
import fs from 'node:fs/promises'
import vm from 'node:vm'
const source=await fs.readFile('care.js','utf8')
const fields=vm.runInNewContext(source.slice(source.indexOf('const pregFields='),source.indexOf('const spec='))+';pregFields')
const book=Workbook.create(),sheet=book.worksheets.add('Pregnancy')
const headers=sheet.getRange('A1:U1')
headers.values=[Array.from(fields,([key,en,te,kind,req])=>(req?'* ':'')+en+'\n'+te)]
headers.format={fill:'#12645F',font:{bold:true,color:'#FFFFFF'},rowHeight:72,verticalAlignment:'center',wrapText:true}
sheet.getRange('J1:Q1').format.fill='#315983'
sheet.getRange('R1:U1').format.fill='#804366'
for(const [i,f] of fields.entries()){
 const c=String.fromCharCode(65+i)
 sheet.getRange(c+'1').format.columnWidth=Math.max(f[1].length+7,26)
 if(['date','past'].includes(f[3]))sheet.getRange(c+'2:'+c+'101').setNumberFormat('yyyy-mm-dd')
 if(['phone','ref'].includes(f[0]))sheet.getRange(c+'2:'+c+'101').setNumberFormat('@')
}
sheet.freezePanes.freezeRows(1)
for(let i=2;i<=100;i+=2)sheet.getRange('A'+i+':U'+i).format.fill='#EDF6F5'
await fs.mkdir('outputs/asha-register',{recursive:true})
await (await SpreadsheetFile.exportXlsx(book)).save('outputs/asha-register/Pregnancy Register.xlsx')
await fs.writeFile('pregnancy.png',new Uint8Array(await (await book.render({sheetName:'Pregnancy',range:'A1:E4',scale:.7})).arrayBuffer()))
