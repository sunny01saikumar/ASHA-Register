const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const root = path.resolve(__dirname, '..')
const output = path.join(root, 'dist')
const html = fs.readFileSync(path.join(root, 'AshaRegister', 'ASHA Register.html'), 'utf8')
  .replace(/\r\n?/g, '\n')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
if (scripts.length !== 2 || !html.includes('<head>')) throw Error('Unexpected ASHA Register layout')
const hashes = scripts.map(([, source]) =>
  "'sha256-" + createHash('sha256').update(source).digest('base64') + "'")
const policy = [
  "default-src 'none'", 'script-src ' + hashes.join(' '),
  "style-src 'unsafe-inline'", 'img-src data:', "worker-src 'self'", "connect-src 'self'",
  "form-action 'none'", "base-uri 'none'", "object-src 'none'"
].join('; ')
const outputHtml = html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="'+policy+'"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">')
fs.mkdirSync(output,{recursive:true})
if (fs.readdirSync(output).some(name=>!['index.html','alerts.js'].includes(name))) throw Error('Unexpected files in dist')
fs.writeFileSync(path.join(output,'index.html'),outputHtml)
fs.copyFileSync(path.join(root,'AshaRegister','alerts.js'),path.join(output,'alerts.js'))
console.log('Prepared browser edition in dist/index.html')
