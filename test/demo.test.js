'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function setup(){
 const elements={};
 const context=vm.createContext({document:{getElementById:k=>elements[k]??=( {innerHTML:'',textContent:'',open:false,showModal(){this.open=true},close(){this.open=false}}),addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},setTimeout(){},clearTimeout(){},FormData:class{constructor(f){this.f=f}get(k){return this.f.values[k]}}});
 vm.runInContext(script,context);
 return {run:s=>vm.runInContext(s,context),elements};
}
test('all six pages render',()=>{const {run,elements}=setup();for(const menu of ['overview','invoice','banklog','supplierlog','errors','settings']){run('go('+JSON.stringify(menu)+')');assert.ok(elements.page.innerHTML.includes('heading'));}assert.ok(elements.nav.innerHTML.includes('接入管理'))});
test('retry remains pending until pull and history is immutable',()=>{const {run}=setup();const response=run('JSON.stringify(state.banklogs[1].response)');run("retry('E1')");assert.equal(run("state.tasks.find(t=>t.id==='T2').status"),'等待结果');run('pull()');assert.equal(run("state.errors.find(e=>e.id==='E1').status"),'已处理');assert.equal(run("state.invoices.find(i=>i.id==='I7').result"),'已获取发票');assert.equal(run('JSON.stringify(state.banklogs[1].response)'),response)});
test('bank request pending then subsequent lookup succeeds',()=>{const {run}=setup();const f="({dataset:{bank:'yes'},values:{bankId:'B1',companyId:'D1',vins:'TEST0000000000008'}})";run('submitQuery('+f+')');assert.equal(run('state.banklogs[0].code'),3001);run('pull()');run('submitQuery('+f+')');assert.equal(run('state.banklogs[0].code'),200);assert.equal(run('state.banklogs[0].response.data[0].list[0].vin'),'TEST0000000000008');assert.equal(run('state.banklogs[1].code'),3001)});
test('unauthorized query does not create supplier task',()=>{const {run}=setup();const count=run('state.tasks.length');run("submitQuery({dataset:{bank:'yes'},values:{bankId:'B1',companyId:'D2',vins:'TEST0000000000009'}})");assert.equal(run('state.tasks.length'),count);assert.equal(run("state.invoices.find(i=>i.vin==='TEST0000000000009').result"),'未授权');assert.equal(run('state.banklogs[0].code'),3001)});
test('HTML content escapes user input',()=>{const {run}=setup();assert.equal(run("esc('<script>')"),'&lt;script&gt;')});
