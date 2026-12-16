'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'));
const port = Number(process.env.PORT || 8080);
http.createServer((req,res)=>{
  const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end()}
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(req.method==='HEAD'?undefined:'{"status":"ok","mode":"demo"}')}
  if(pathname!=='/'&&pathname!=='/index.html'){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Not found')}
  res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:html);
}).listen(port,'0.0.0.0',()=>console.log('Invoice demo listening on port '+port));
