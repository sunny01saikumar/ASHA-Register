import {Workbook,SpreadsheetFile} from '@oai/artifact-tool'
import fs from 'node:fs/promises'
const book=Workbook.create(), sheet=book.worksheets.add('Visits')
const headers=sheet.getRange('A1:F1')
headers.values=[['Name','Father/Husband Name','Age','Address','Disease','Medicine']]
headers.format={fill:'#12645F',font:{bold:true,color:'#FFFFFF'},rowHeight:30,verticalAlignment:'center'}
for(const [i,w] of [26,32,10,42,28,32].entries()) sheet.getRange('ABCDEF'[i]+'1').format.columnWidth=w
sheet.freezePanes.freezeRows(1)
await fs.mkdir('outputs/asha-register',{recursive:true})
await (await SpreadsheetFile.exportXlsx(book)).save('outputs/asha-register/ASHA Register Template.xlsx')
await fs.writeFile('blank.png',new Uint8Array(await (await book.render({sheetName:'Visits',range:'A1:F4',scale:.85})).arrayBuffer()))
