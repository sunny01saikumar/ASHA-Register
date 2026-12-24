const fs=require('fs')
const html=fs.readFileSync('layout.txt','utf8').replace('/*VAULT*/',()=>fs.readFileSync('vault.js','utf8')).replace('/*CARE_MODULE*/',()=>fs.readFileSync('care.js','utf8')+'\n'+fs.readFileSync('diary.js','utf8')+'\n'+fs.readFileSync('vaccines.js','utf8')+'\n'+fs.readFileSync('field.js','utf8')).replace('/*CARE_STYLE*/',()=>fs.readFileSync('care.css','utf8'))
new Function(html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')))
const js=fs.readFileSync('node_modules/jszip/dist/jszip.min.js','utf8')
const notice=fs.readFileSync('node_modules/jszip/LICENSE.markdown','utf8').split('The GPL')[0]
fs.writeFileSync('ASHA Register.html',html.replace('/*ZIP_LIBRARY*/',()=>js+'\n/*'+notice+'*/').replace('WORKBOOK_DATA',fs.readFileSync('base.xlsx').toString('base64')))
