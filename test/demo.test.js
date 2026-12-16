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
 class MockFormData{
  constructor(form){this.form=form}
  get(k){return this.form.values[k]??null}
  [Symbol.iterator](){return Object.entries(this.form.values)[Symbol.iterator]()}
 }
 const context=vm.createContext({
  document:{getElementById:k=>elements[k]??=( {innerHTML:'',textContent:'',open:false,showModal(){this.open=true},close(){this.open=false}}),addEventListener(){}},
  localStorage:{getItem(){return null},setItem(){}},
  setTimeout(){},clearTimeout(){},FormData:MockFormData
 });
 vm.runInContext(script,context);
 return {run:s=>vm.runInContext(s,context),elements};
}
const queryForm=(scenario)=>"({dataset:{bank:'yes'},values:{bankId:'B1',companyName:'示例汽车销售有限公司',taxNumber:'91360100MA1DEMO001',vins:'TEST0000000000008',scenario:"+JSON.stringify(scenario)+"}})";
test('five menu pages render; overview is removed and invoice is the landing page',()=>{
 const {run,elements}=setup();
 assert.ok(elements.page.innerHTML.includes('发票查询'));
 assert.ok(!elements.nav.innerHTML.includes('数据概览'));
 assert.equal((elements.nav.innerHTML.match(/data-action="nav"/g)||[]).length,5);
 for(const menu of ['invoice','banklog','supplierlog','errors','settings']){
  run('go('+JSON.stringify(menu)+')');
  assert.ok(elements.page.innerHTML.length>100,menu+' should render');
 }
 run("go('overview')");
 assert.ok(elements.page.innerHTML.includes('发票查询'),'unknown old overview route falls back to invoice');
 assert.ok(!elements.page.innerHTML.includes('企业管理'));
 run("go('settings')");
 assert.ok(elements.page.innerHTML.includes('供应商管理'));
});
test('invoice page contains six compact overview metric cards in one desktop row',()=>{
 const {run,elements}=setup();
 run("go('invoice')");
 assert.equal((elements.page.innerHTML.match(/class="summary-stat"/g)||[]).length,6);
 assert.ok(elements.page.innerHTML.includes('接入银行'));
 assert.ok(elements.page.innerHTML.includes('涉及企业'));
 assert.ok(elements.page.innerHTML.includes('累计车辆'));
 assert.ok(elements.page.innerHTML.includes('银行查询 VIN 次数'));
 assert.ok(elements.page.innerHTML.includes('供应商调用次数'));
 assert.ok(elements.page.innerHTML.includes('待处理异常'));
 assert.ok(html.includes('grid-template-columns:repeat(6,minmax(0,1fr))'));
});
test('invoice page displays supplier lockIn status',()=>{
 const {run,elements}=setup();
 run("go('invoice')");
 assert.ok(elements.page.innerHTML.includes('授权/同步状态'));
 assert.ok(elements.page.innerHTML.includes('今日未授权，展示为历史数据'));
});
test('supplier success is one synchronous VIN status API call',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('今日已同步更新')+')');
 assert.equal(run('state.supplierlogs[0].type'),'获取企业VIN状态');
 assert.equal(run('state.supplierlogs[0].code'),200);
 assert.equal(run('state.supplierlogs[0].response.data[0].lockIn'),'今日已同步更新');
 assert.equal(run("state.invoices.find(i=>i.vin==='TEST0000000000008').result"),'已返回发票数据');
 assert.equal(run('state.banklogs[0].response.data[0].lockIn'),'今日已同步更新');
 assert.equal(run('state.tasks[0].status'),'已完成');
});
test('lockIn historical-data status is successful response, not enterprise-management error',()=>{
 const {run}=setup();
 const errorCount=run('state.errors.length');
 run('submitQuery('+queryForm('今日未授权，展示为历史数据')+')');
 assert.equal(run('state.supplierlogs[0].status'),'成功');
 assert.equal(run('state.supplierlogs[0].response.data[0].lockIn'),'今日未授权，展示为历史数据');
 assert.equal(run("state.invoices.find(i=>i.vin==='TEST0000000000008').result"),'已返回历史数据');
 assert.equal(run('state.errors.length'),errorCount);
});
test('supplier 403 response creates a distinct interface exception',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('403')+')');
 assert.equal(run('state.supplierlogs[0].http'),403);
 assert.equal(run('state.supplierlogs[0].code'),403);
 assert.equal(run('state.supplierlogs[0].response.msg'),'身份校验失败');
 assert.equal(run('state.errors[0].code'),403);
 assert.equal(run('state.banklogs[0].response.supplierError.code'),403);
});
test('401 and 402 are represented as supplier interface errors',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('401')+')');
 run('submitQuery('+queryForm('402')+')');
 assert.ok(run("state.errors.some(e=>e.code===401&&e.message==='未开通接口权限')"));
 assert.ok(run("state.errors.some(e=>e.code===402&&e.message==='该接口访问次数已达上限')"));
});
test('HTML content escapes untrusted values',()=>{
 const {run}=setup();
 assert.equal(run("esc('<script>')"),'&lt;script&gt;');
});
