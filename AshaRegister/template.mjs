import {Workbook, SpreadsheetFile} from '@oai/artifact-tool'
import fs from 'node:fs/promises'
const book=Workbook.create()
const sheet=book.worksheets.add('Visits')
const head=['Visit date','Worker code','Village / area','Household ID','Visit type','Outcome','Members','Next visit','Example field']
sheet.getRange('A1:I2').values=[head,['2026-01-01','W001','Example','001','Household survey','Completed',4,'2026-02-01','Sample']]
sheet.getRange('A1:I1').format={fill:'#12645F',font:{bold:true,color:'#FFFFFF'},rowHeight:28,verticalAlignment:'center'}
sheet.getRange('A2:I2').format={fill:'#EDF7F5',font:{color:'#153D3B'},rowHeight:25,verticalAlignment:'center'}
sheet.getRange('A1:I2').format.columnWidth=23
sheet.freezePanes.freezeRows(1)
await (await SpreadsheetFile.exportXlsx(book)).save('base.xlsx')
await fs.writeFile('template.png',new Uint8Array(await (await book.render({sheetName:'Visits',range:'A1:I2',scale:.75})).arrayBuffer()))
