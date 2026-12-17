'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function setup(saved=null){
 const elements={};
 class MockFormData{
  constructor(form){this.form=form}
  get(k){return this.form.values[k]??null}
  [Symbol.iterator](){return Object.entries(this.form.values)[Symbol.iterator]()}
 }
 const context=vm.createContext({
  document:{body:{classList:{toggle(){},remove(){}}},getElementById:k=>elements[k]??=( {innerHTML:'',textContent:'',open:false,showModal(){this.open=true},close(){this.open=false}}),addEventListener(){}},
  localStorage:{getItem(k){if(k==='bank-invoice-demo-v3-users')return JSON.stringify([{id:'TEST-ADMIN',name:'测试管理员',phone:'13800000000',role:'superadmin',passwordHash:'test-hash',createdAt:'2026-12-17'}]);return saved},setItem(){}},
  sessionStorage:{getItem(){return 'TEST-ADMIN'},setItem(){},removeItem(){}},
  TextEncoder:require('node:util').TextEncoder,
  crypto:require('node:crypto').webcrypto,
  setTimeout(){},clearTimeout(){},FormData:MockFormData
 });
 vm.runInContext(script,context);
 return {run:s=>vm.runInContext(s,context),elements};
}
const queryForm=(scenario)=>"({dataset:{bank:'yes'},values:{bankId:'B1',companyName:'示例汽车销售有限公司',taxNumber:'91360100MA1DEMO001',vins:'TEST0000000000008',scenario:"+JSON.stringify(scenario)+"}})";
const manualQueryForm=(scenario)=>"({dataset:{bank:'no'},values:{companyName:'示例汽车销售有限公司',taxNumber:'91360100MA1DEMO001',vins:'TEST0000000000008',scenario:"+JSON.stringify(scenario)+"}})";
test('V0.8 adopts a light enterprise-console shell without changing the four business menus',()=>{
 assert.ok(html.includes('<div class="topbar">'));
 assert.ok(html.includes('<div class="top-brand">'));
 assert.ok(html.includes('<div class="breadcrumb">'));
 assert.ok(html.includes('<div class="nav-label">业务前台</div>'));
 assert.ok(!html.includes('<span class="role-chip">'),'no role chip is shown because this prototype has no login');
 assert.ok(html.includes('V2.0 · 独立演示环境'));
 assert.ok(html.includes('background:#fff;color:var(--ink);border-right:1px solid var(--line)'));
 assert.ok(html.includes('background:#eaf2ff;color:#205fc9'));
 assert.ok(!html.includes('<header>'),'legacy header layout is removed');
 const {run,elements}=setup();
 run("go('banklog')");
 run("go('supplierlog')");
 assert.equal((elements.nav.innerHTML.match(/data-action="nav"/g)||[]).length,5);
});
test('V0.8 log pages preserve shared filter and export layout',()=>{
 const {run,elements}=setup();
 run("go('banklog')");
 assert.ok(elements.page.innerHTML.includes('class="filters log-filters bank-filters"'));
 assert.ok(elements.page.innerHTML.includes('data-action="export-bank"'));
 assert.ok(elements.page.innerHTML.includes('>导出</button>'));
 assert.ok(!elements.page.innerHTML.includes('导出 CSV'));
 run("go('supplierlog')");
 assert.ok(elements.page.innerHTML.includes('class="filters log-filters supplier-filters"'));
 assert.ok(elements.page.innerHTML.includes('data-action="export-supplier"'));
 assert.ok(elements.page.innerHTML.includes('>导出</button>'));
 assert.ok(!elements.page.innerHTML.includes('导出 CSV'));
});
test('V0.8 uses consistent line icons and a compact desktop filter row',()=>{
 const {run,elements}=setup();
 assert.equal((elements.nav.innerHTML.match(/<svg class="menu-svg"/g)||[]).length,5);
 assert.ok(!elements.nav.innerHTML.includes('⌕'));
 assert.ok(!elements.nav.innerHTML.includes('▤'));
 assert.ok(!elements.nav.innerHTML.includes('⇄'));
 assert.ok(!elements.nav.innerHTML.includes('⚙'));
 assert.ok(html.includes('nav button{min-height:44px'));
 assert.ok(html.includes('font-size:14px;font-weight:500'));
 assert.ok(html.includes('grid-template-columns:repeat(5,minmax(0,1fr)) auto'));
 assert.ok(html.includes('grid-template-columns:repeat(5,minmax(0,1fr)) auto'));
 assert.ok(html.includes('--blue:#2f5fe3'));
 run("go('invoice')");
 assert.ok(elements.page.innerHTML.includes('class="filters "'));
 assert.ok(elements.page.innerHTML.includes('>导出</button>'));
 assert.ok(!elements.page.innerHTML.includes('导出 CSV'));
 run("go('banklog')");
 assert.ok(elements.page.innerHTML.includes('class="filters log-filters bank-filters"'));
 assert.ok(elements.page.innerHTML.includes('>导出</button>'));
 run("go('supplierlog')");
 assert.ok(elements.page.innerHTML.includes('class="filters log-filters supplier-filters"'));
 assert.ok(elements.page.innerHTML.includes('>导出</button>'));
});
test('V0.9 removes explanatory note banners while retaining page content',()=>{
 const {run,elements}=setup();
 const removed=[
  '授权状态直接读取供应商响应字段 lockIn',
  '银行侧查询视图：重点展示查询时间',
  '内部运维视图：保留 HTTP 状态',
  '企业授权由企业自行在供应商侧完成'
 ];
 for(const page of ['invoice','banklog','supplierlog','settings']){
  run('go('+JSON.stringify(page)+')');
  for(const phrase of removed)assert.ok(!elements.page.innerHTML.includes(phrase),page+' should not show '+phrase);
 }
 run("go('invoice')");
 assert.ok(elements.page.innerHTML.includes('授权/同步状态'));
 run("go('banklog')");
 assert.ok(elements.page.innerHTML.includes('查询时间'));
 run("go('supplierlog')");
 assert.ok(!elements.page.innerHTML.includes('响应 code'));
 assert.ok(!elements.page.innerHTML.includes('HTTP 状态'));
 run("go('settings')");
 assert.ok(!elements.page.innerHTML.includes('供应商管理'));
});
test('V0.9 gives all query forms a subtle framed filter container',()=>{
 assert.ok(html.includes('.filters{padding:12px 14px;background:#f7f9fc;border:1px solid #e5eaf2;border-radius:10px;'));
 assert.ok(html.includes('.filters input,.filters select{background:#fff}'));
 assert.ok(html.includes('@media(max-width:700px){.filters{padding:10px}}'));
 const {run,elements}=setup();
 for(const page of ['invoice','banklog','supplierlog']){
  run('go('+JSON.stringify(page)+')');
  assert.ok(elements.page.innerHTML.includes('class="filters ' )||elements.page.innerHTML.includes('class="filters"'),page+' should retain its query form');
 }
});
test('V1.0 improves list typography and row spacing to match the supplied reference',()=>{
 assert.ok(html.includes('th{font-size:14px;line-height:1.4;font-weight:650'));
 assert.ok(html.includes('td{font-size:16px;line-height:1.5'));
 assert.ok(html.includes('td,th{padding:16px 14px}'));
 assert.ok(html.includes('.pill{font-size:14px;line-height:1.4;font-weight:600'));
 assert.ok(html.includes('@media(max-width:700px)'));
 const {run,elements}=setup();
 run("go('invoice')");
 assert.ok(elements.page.innerHTML.includes('<strong>示例汽车销售有限公司</strong>'));
 run("go('banklog')");
 assert.ok(elements.page.innerHTML.includes('<table>'));
 run("go('supplierlog')");
 assert.ok(elements.page.innerHTML.includes('<table>'));
 run("go('settings')");
 assert.ok(elements.page.innerHTML.includes('<table>'));
});
test('four menu pages render; standalone exception management is removed',()=>{
 const {run,elements}=setup();
 assert.ok(elements.page.innerHTML.includes('发票查询'));
 assert.equal((elements.nav.innerHTML.match(/data-action="nav"/g)||[]).length,5);
 for(const menu of ['invoice','banklog','supplierlog','settings']){
  run('go('+JSON.stringify(menu)+')');
  assert.ok(elements.page.innerHTML.length>100,menu+' should render');
 }
 run("go('errors')");
 assert.ok(elements.page.innerHTML.includes('发票查询'),'old exception route falls back to invoice');
 assert.ok(!elements.nav.innerHTML.includes('异常管理'));
 assert.ok(!elements.page.innerHTML.includes('标记已处理'));
 assert.ok(!elements.page.innerHTML.includes('处理状态'));
 assert.ok(!elements.page.innerHTML.includes('企业管理'));
 run("go('settings')");
 assert.ok(!elements.page.innerHTML.includes('供应商管理'));
});
test('access management removes supplier management and keeps only bank configuration',()=>{
 const {run,elements}=setup();
 run("go('settings')");
 const page=elements.page.innerHTML;
 assert.ok(page.includes('银行管理'));
 assert.ok(!page.includes('供应商管理'));
 assert.ok(!page.includes('供应商接口地址'));
 assert.ok(!page.includes('鉴权方式'));
 assert.ok(!page.includes('正式环境由服务端校验银行请求'));
 assert.ok(!page.includes('两套凭证不得混用'));
 assert.ok(!page.includes('Secret 仅保存在服务端安全配置中'));
});
test('bank configuration rows expose delete and deletion preserves historical logs',()=>{
 const {run,elements}=setup();
 const bankLogCount=run('state.banklogs.length');
 const supplierLogCount=run('state.supplierlogs.length');
 run("go('settings')");
 assert.ok(elements.page.innerHTML.includes('data-action="delete-config"'));
 assert.ok(elements.page.innerHTML.includes('>删除</button>'));
 run("deleteConfig('B1',true)");
 assert.equal(run("state.banks.some(x=>x.id==='B1')"),false);
 assert.equal(run('state.banklogs.length'),bankLogCount);
 assert.equal(run('state.supplierlogs.length'),supplierLogCount);
 assert.ok(elements.page.innerHTML.includes('银行管理'));
});
test('invoice page contains five compact overview metric cards in one desktop row',()=>{
 const {run,elements}=setup();
 run("go('invoice')");
 assert.equal((elements.page.innerHTML.match(/class="summary-stat"/g)||[]).length,5);
 assert.ok(elements.page.innerHTML.includes('接入银行'));
 assert.ok(!elements.page.innerHTML.includes('涉及企业'));
 assert.ok(!elements.page.innerHTML.includes('累计车辆'));
 assert.ok(elements.page.innerHTML.includes('银行查询 VIN 当日次数'));
 assert.ok(elements.page.innerHTML.includes('银行查询 VIN 累计次数'));
 assert.ok(!elements.page.innerHTML.includes('供应商调用次数'));
 assert.ok(elements.page.innerHTML.includes('异常调用累计次数'));
 assert.equal(run('exceptionCallCount()'),6);
 assert.equal(run('requestVinCount(state.banklogs[0])+requestVinCount(state.banklogs[1])'),3);
 assert.ok(html.includes('grid-template-columns:repeat(5,minmax(0,1fr))'));
});
test('invoice page displays supplier lockIn status',()=>{
 const {run,elements}=setup();
 run("go('invoice')");
 assert.ok(elements.page.innerHTML.includes('授权/同步状态'));
 assert.ok(elements.page.innerHTML.includes('今日未授权，展示为历史数据'));
});
test('invoice workspace distinguishes local filtering from a manual supplier query',()=>{
 const {run,elements}=setup();
 run("go('invoice')");
 assert.equal((elements.page.innerHTML.match(/class="summary-stat"/g)||[]).length,5);
 assert.ok(elements.page.innerHTML.includes('内部发票数据工作台'));
 assert.ok(elements.page.innerHTML.includes('筛选仅查询平台已保存的发票档案'));
 assert.ok(elements.page.innerHTML.includes('手动发起查询'));
 assert.ok(!elements.page.innerHTML.includes('>主动查询</button>'));
 run("queryForm(false)");
 assert.equal(elements['dialog-title'].textContent,'手动发起查询');
 const body=elements['dialog-body'].innerHTML;
 for(const field of ['企业名称','纳税人识别号','VIN 列表（支持批量','模拟供应商返回场景','确认查询并调用供应商'])assert.ok(body.includes(field),field);
 assert.ok(!body.includes('不生成银行查询记录'));
});
test('manual invoice query updates invoice records and supplier logs without creating a bank query record',()=>{
 const {run,elements}=setup();
 const bankCount=run('state.banklogs.length');
 const supplierCount=run('state.supplierlogs.length');
 run('submitQuery('+manualQueryForm('今日已同步更新')+')');
 assert.equal(run('state.banklogs.length'),bankCount);
 assert.equal(run('state.supplierlogs.length'),supplierCount+1);
 assert.equal(run("state.supplierlogs[0].request[0].vinList[0]"),'TEST0000000000008');
 assert.equal(run("state.supplierlogs[0].response.code"),200);
 assert.equal(run("state.invoices.find(x=>x.vin==='TEST0000000000008').result"),'已返回发票数据');
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'成功');
 assert.ok(elements.page.innerHTML.includes('TEST0000000000008'));
 assert.ok(elements.page.innerHTML.includes('手动发起查询'));
});
test('failed manual invoice query records the documented supplier 403 response',()=>{
 const {run}=setup();
 const bankCount=run('state.banklogs.length');
 const invoiceCount=run('state.invoices.length');
 run('submitQuery('+manualQueryForm('vendor403')+')');
 assert.equal(run('state.banklogs.length'),bankCount);
 assert.equal(run('state.invoices.length'),invoiceCount);
 assert.equal(run("state.supplierlogs[0].httpStatus"),403);
 assert.equal(run("state.supplierlogs[0].response.code"),403);
 assert.equal(run("state.supplierlogs[0].response.msg"),'身份校验失败');
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'失败');
});test('successful manual query stores the supplier response data schema',()=>{
 const {run}=setup();
 const invoiceCount=run('state.invoices.length');
 const supplierCount=run('state.supplierlogs.length');
 run('submitQuery('+manualQueryForm('今日已同步更新')+')');
 assert.equal(run('state.invoices.length'),invoiceCount+1);
 assert.equal(run('state.supplierlogs.length'),supplierCount+1);
 assert.equal(run('state.supplierlogs[0].response.code'),200);
 assert.equal(run('state.supplierlogs[0].response.msg'),'操作成功');
 assert.equal(run('state.supplierlogs[0].response.data[0].companyName'),'示例汽车销售有限公司');
 assert.ok(run('state.supplierlogs[0].response.data[0].taxNumber').includes('****'));
 assert.equal(run('state.supplierlogs[0].response.data[0].lockIn'),'今日已同步更新');
 assert.equal(run('state.supplierlogs[0].response.data[0].list[0].vin'),'TEST0000000000008');
 for(const field of ['fpzl','fpzt','kprq'])assert.ok(run('state.supplierlogs[0].response.data[0].list[0]["'+field+'"]'));
 assert.equal(run('supplierResult(state.supplierlogs[0])'),'成功');
});test('failed manual query preserves an existing invoice record and logs supplier 403',()=>{
 const {run,elements}=setup();
 const before=JSON.parse(run("JSON.stringify(state.invoices.find(x=>x.vin==='TEST0000000000001'))"));
 const form="({dataset:{bank:'no'},values:{companyName:'示例汽车销售有限公司',taxNumber:'91360100MA1DEMO001',vins:'TEST0000000000001',scenario:'vendor403'}})";
 run('submitQuery('+form+')');
 const after=JSON.parse(run("JSON.stringify(state.invoices.find(x=>x.vin==='TEST0000000000001'))"));
 assert.deepEqual(after,before);
 assert.equal(run('state.supplierlogs[0].response.code'),403);
 assert.equal(run('state.supplierlogs[0].httpStatus'),403);
 assert.equal(elements.toast.textContent,'查询失败：身份校验失败');
});test('invoice archive uses authorization and sync status as the only data-return indicator',()=>{
 const {run,elements}=setup();
 run("go('invoice')");
 assert.ok(elements.page.innerHTML.includes('授权/同步状态'));
 assert.ok(elements.page.innerHTML.includes('今日已同步更新'));
 assert.ok(elements.page.innerHTML.includes('今日未授权，展示为历史数据'));
 assert.ok(!elements.page.innerHTML.includes('最近获取结果'));
 assert.ok(!elements.page.innerHTML.includes('已返回历史数据'));
 assert.ok(!elements.page.innerHTML.includes('value="接口调用失败"'));
});
test('supplier success uses the documented VIN status API and response data',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('今日已同步更新')+')');
 assert.equal(run('state.supplierlogs[0].type'),'获取企业 VIN 状态');
 assert.ok(run('state.supplierlogs[0].endpoint').endsWith('/api/v1/data/vin'));
 assert.equal(run('state.supplierlogs[0].response.code'),200);
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'成功');
 assert.equal(run('state.supplierlogs[0].response.data[0].lockIn'),'今日已同步更新');
 assert.equal(run('state.supplierlogs[0].response.data[0].list[0].vin'),'TEST0000000000008');
 assert.equal(run('state.supplierlogs[0].response.msg'),'操作成功');
 assert.equal(run("state.invoices.find(i=>i.vin==='TEST0000000000008').result"),'已返回发票数据');
 assert.equal(run('state.banklogs[0].response.data[0].lockIn'),'今日已同步更新');
 assert.equal(run('exceptionCallCount()'),6);
});test('lockIn historical-data status is successful response, not enterprise-management error',()=>{
 const {run}=setup();
 const errorCount=run('exceptionCallCount()');
 run('submitQuery('+queryForm('今日未授权，展示为历史数据')+')');
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'成功');
 assert.equal(run('state.supplierlogs[0].response.msg'),'操作成功');
 assert.equal(run("state.invoices.find(i=>i.vin==='TEST0000000000008').result"),'已返回历史数据');
 assert.equal(run('exceptionCallCount()'),errorCount);
});
test('supplier 403 failure is recorded separately from bank-facing response',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('vendor403')+')');
 assert.equal(run('state.supplierlogs[0].httpStatus'),403);
 assert.equal(run('state.supplierlogs[0].response.code'),403);
 assert.equal(run('state.supplierlogs[0].response.msg'),'身份校验失败');
 assert.equal(run('supplierResult(state.supplierlogs[0])'),'失败');
 assert.equal(run('state.banklogs[0].response'),null);
 assert.equal(run("bankResult(state.banklogs[0])"),'失败');
 assert.ok(!run('state.errors'));
});test('supplier error scenarios use the three documented supplier error codes',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('vendor403')+')');
 run('submitQuery('+queryForm('vendor401')+')');
 run('submitQuery('+queryForm('vendor402')+')');
 for(const code of [403,401,402])assert.ok(run('state.supplierlogs.some(e=>e.httpStatus==='+code+'&&e.response.code==='+code+')'));
});test('bank-facing query records hide technical columns and show business-readable detail',()=>{
 const {run,elements}=setup();
 run("go('banklog')");
 for(const label of ['查询时间','所属银行','企业名称','税号','VIN 总数','查询结果','导出'])assert.ok(elements.page.innerHTML.includes(label),label);
 assert.ok(elements.page.innerHTML.includes('<th>所属银行</th>'));
 assert.ok(elements.page.innerHTML.includes('九江银行'));
 for(const technical of ['HTTP 状态','响应 code','X-Request-ID','api/plain/v1/data/vin','传输失败','未生成响应','暂未返回结果'])assert.ok(!elements.page.innerHTML.includes(technical),technical);
 assert.ok(elements.page.innerHTML.includes('log-filters'));
 assert.ok(!elements.page.innerHTML.includes('接入银行'));
 assert.ok(!elements.page.innerHTML.includes('耗时'));
 run("detail('bank','RQ-001')");
 const body=elements['dialog-body'].innerHTML;
 for(const field of ['请求企业及车辆','返回发票信息','技术排查信息（请求与响应报文）','请求 Body（JSON）','响应 Body（JSON）','companyName','taxNumber','vinList','code','msg','企业名称','VIN 列表','发票种类','发票状态','开票日期'])assert.ok(body.includes(field),field);
  for(const hidden of ['X-Request-ID','HTTP 状态','涉及企业数'])assert.ok(!body.includes(hidden),hidden);
 assert.ok(!body.includes('api/plain/v1/data/vin'));
 assert.ok(!body.includes('Content-Type'));
 assert.ok(!body.includes('关联供应商调用'));
 assert.ok(!body.includes('供应商 lockIn'));
});
test('bank query supports inclusive date range and lists enterprise names',()=>{
 const {run,elements}=setup();
 run("state.banklogs[0].time='2026-12-17 08:00:00';page='banklog';filters={startDate:'2026-12-16',endDate:'2026-12-16'};render()");
 assert.equal(run('shown.length'),1,'date range includes matching end date and excludes later date');
 assert.ok(elements.page.innerHTML.includes('开始日期'));
 assert.ok(elements.page.innerHTML.includes('结束日期'));
 assert.ok(elements.page.innerHTML.includes('type="date"'));
 assert.ok(elements.page.innerHTML.includes('示例汽车贸易有限公司'));
 assert.ok(elements.page.innerHTML.includes('<th>企业名称</th><th>税号</th>'));
 assert.ok(!elements.page.innerHTML.includes('company-cell-name'));
 assert.ok(!elements.page.innerHTML.includes('company-cell-tax'));
 assert.ok(elements.page.innerHTML.includes('91360100MA1DEMO002'));
 run("state.banklogs[1].request.push({companyName:'第三家示例企业',taxNumber:'91360100MA1DEMO003',vinList:['TEST0000000000009']});filters={};render()");
 assert.ok(elements.page.innerHTML.includes('示例汽车贸易有限公司'));
 assert.ok(elements.page.innerHTML.includes('91360100MA1DEMO002'));
 assert.ok(elements.page.innerHTML.includes('第三家示例企业'));
 assert.ok(elements.page.innerHTML.includes('91360100MA1DEMO003'));
});
test('bank business detail sections are independently collapsible and initially expanded',()=>{
 const {run,elements}=setup();
 run("detail('bank','RQ-001')");
 const body=elements['dialog-body'].innerHTML;
 assert.ok(body.includes('<details class="business-details" open><summary>请求企业及车辆</summary>'));
 assert.ok(body.includes('<details class="business-details" open><summary>返回发票信息</summary>'));
 assert.ok(body.includes('技术排查信息（请求与响应报文）'));
 assert.equal((body.match(/class="business-details" open/g)||[]).length,2);
 assert.equal((body.match(/<details/g)||[]).length,3);
});
test('bank detail exposes request and response JSON bodies, not standalone trace fields',()=>{
 const {run,elements}=setup();
 run("detail('bank','RQ-001')");
 const body=elements['dialog-body'].innerHTML;
 assert.ok(body.includes('请求 Body（JSON）'));
 assert.ok(body.includes('响应 Body（JSON）'));
 assert.ok(body.includes('响应 Body（JSON）'));
 assert.ok(body.includes('companyName'));
 assert.ok(body.includes('code')&&body.includes('200'));
 assert.ok(body.includes('响应 code'));
 assert.ok(body.includes('处理提示信息'));
 assert.ok(!body.includes('平台返回说明'));
 for(const hidden of ['HTTP 状态','X-Request-ID'])assert.ok(!body.includes(hidden),hidden);
});
test('bank-facing status labels avoid exposing transport-level terminology',()=>{
 const {run,elements}=setup();
 run("state.banklogs[0].response=null;state.banklogs[0].httpStatus=502;go('banklog')");
 assert.ok(elements.page.innerHTML.includes('失败'));
 assert.ok(!elements.page.innerHTML.includes('传输失败'));
 assert.ok(!elements.page.innerHTML.includes('未生成响应'));
 assert.equal(run("bankDisplayResult(state.banklogs[0])"),'失败');
 run("state.banklogs[0].httpStatus=null;go('banklog')");
 assert.ok(!elements.page.innerHTML.includes('暂未返回结果'));
 assert.equal(run("bankDisplayResult(state.banklogs[0])"),'失败');
});
test('bank query result only has success and failure; non-200 HTTP is always failure',()=>{
 const {run,elements}=setup();
 run("go('banklog')");
 assert.ok(elements.page.innerHTML.includes('查询结果'));
 assert.ok(!elements.page.innerHTML.includes('暂未返回结果'));
 run("state.banklogs[0].response={code:200};state.banklogs[0].httpStatus=502;go('banklog')");
 assert.equal(run("bankResult(state.banklogs[0])"),'失败','non-200 HTTP overrides any body code');
 assert.ok(elements.page.innerHTML.includes('失败'));
 run("state.banklogs[0].response=null;state.banklogs[0].httpStatus=200;go('banklog')");
 assert.equal(run("bankResult(state.banklogs[0])"),'失败','HTTP 200 without a valid business response is failure');
 run("state.banklogs[0].httpStatus=null;go('banklog')");
 assert.equal(run("bankDisplayResult(state.banklogs[0])"),'失败','missing response is represented as failure');
});
test('bank business result is determined by response code, not HTTP 200',()=>{
 const {run,elements}=setup();
 run("state.banklogs[0].response.code=3001;state.banklogs[0].httpStatus=200;go('banklog')");
 assert.ok(!elements.page.innerHTML.includes('<th>响应 code</th>'),'business-facing table hides technical response code');
 assert.ok(elements.page.innerHTML.includes('失败'));
 assert.equal(run("bankResult(state.banklogs[0])"),'失败');
 assert.equal(run("bankDisplayResult(state.banklogs[0])"),'失败');
 run("detail('bank','RQ-001')");
 assert.ok(elements['dialog-body'].innerHTML.includes('3001'),'technical response code remains available in details');
});
test('supplier call records show the bank source column and omit supplier/API name columns',()=>{
 const {run,elements}=setup();
 run("go('supplierlog')");
 const page=elements.page.innerHTML;
 for(const label of ['平台调用时间','所属银行','企业名称','税号','VIN 总数','供应商响应 msg','调用结果'])assert.ok(page.includes(label),label);
 assert.ok(page.includes('九江银行'));
 for(const hidden of ['供应商名称','接口名称','响应 code','HTTP 状态'])assert.ok(!page.includes('<th>'+hidden+'</th>'),hidden);
 for(const hidden of ['调用来源','银行接口调用','内部手动查询','企业组数'])assert.ok(!page.includes('<th>'+hidden+'</th>')&&!page.includes('label>'+hidden),hidden);
 assert.ok(!page.includes('name="code"'));
 assert.ok(!page.includes('name="sourceType"'));
 assert.ok(page.includes('class="filters log-filters supplier-filters"'));
 assert.ok(page.includes('开始日期')&&page.includes('结束日期'));
 assert.equal((page.match(/type="date"/g)||[]).length,2);
 for(const status of ['成功','失败'])assert.ok(page.includes('value="'+status+'"'));
 run("state.supplierlogs[0].time='2026-12-17 08:00:00';filters={startDate:'2026-12-16',endDate:'2026-12-16'};render()");
 assert.equal(run('shown.length'),4);
 run("filters={status:'失败'};render()");
 assert.equal(run('shown.length'),3);
});test('supplier call result has only success or failure and respects HTTP plus supplier business code',()=>{
 const {run,elements}=setup();
 run("go('supplierlog')");
 run("state.supplierlogs[0].httpStatus=502;state.supplierlogs[0].response={code:200,msg:'操作成功'};render()");
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'失败','non-200 HTTP response is failure even if body code is 200');
 run("state.supplierlogs[0].httpStatus=200;state.supplierlogs[0].response={code:2001,msg:'身份校验失败'};render()");
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'失败','non-200 supplier business code is failure');
 run("state.supplierlogs[0].httpStatus=200;state.supplierlogs[0].response={code:200,msg:'操作成功'};render()");
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'成功');
 run("state.supplierlogs[0].httpStatus=200;state.supplierlogs[0].response=null;render()");
 assert.equal(run("supplierResult(state.supplierlogs[0])"),'失败','missing valid supplier response is failure');
 assert.ok(!elements.page.innerHTML.includes('传输失败'));
 assert.ok(!elements.page.innerHTML.includes('未取得响应'));
});
test('supplier detail follows the 2026-12-07 supplier API document and bank detail layout',()=>{
 const {run,elements}=setup();
 run("detail('supplier','SL-001')");
 const body=elements['dialog-body'].innerHTML;
 for(const field of ['平台调用时间','企业名称','VIN 总数','响应 msg','响应 code','调用结果','companyName','taxNumber','vinList','lockIn','fpzl','fpzt','kprq','HMAC-SHA256','Content-Type','appKey','timestamp','nonce','sign','Secret 仅作为 HMAC 密钥','/api/v1/data/vin'])assert.ok(body.includes(field),field);
 for(const hidden of ['供应商名称','企业 VIN 数据批量推送','请求方式','接口地址','来源银行','2001','/api/v1/invoice/vin/batch/push'])assert.ok(!body.includes(hidden),hidden);
 assert.ok(body.includes('请求企业及车辆'));
 assert.ok(body.includes('返回发票信息'));
 assert.ok(body.includes('技术排查信息（请求与响应报文）'));
 assert.ok(body.includes('Request Body（JSON 数组）'));
 assert.ok(body.includes('Response Body（JSON）'));
 assert.ok(body.includes('HTTP 状态码'));
 assert.equal((body.match(/class="business-details" open/g)||[]).length,2);
 assert.equal((body.match(/<details/g)||[]).length,3);
 run("detail('supplier','SL-003')");
 const failed=elements['dialog-body'].innerHTML;
 assert.ok(failed.includes('403'));
 assert.ok(failed.includes('身份校验失败'));
 assert.ok(!failed.includes('400'));
 assert.ok(!failed.includes('2001'));
});test('bank and supplier log pages share the filter layout and export their confirmed columns',()=>{
 const {run,elements}=setup();
 run("go('banklog')");
 assert.ok(elements.page.innerHTML.includes('class="filters log-filters bank-filters"'));
 assert.ok(elements.page.innerHTML.includes('data-action="export-bank"'));
 assert.ok(elements.page.innerHTML.includes('导出当前筛选结果'));
 assert.equal(JSON.stringify(run('bankExportRows(shown)')),JSON.stringify([
  ['2026-12-16 10:15:00','九江银行','示例汽车销售有限公司','91360100MA1DEMO001',2,'成功'],
  ['2026-12-16 10:20:00','九江银行','示例汽车贸易有限公司','91360100MA1DEMO002',1,'成功'],
  ['2026-12-15 09:40:00','九江银行','示例汽车销售有限公司','91360100MA1DEMO001',1,'失败'],
  ['2026-12-15 09:45:00','九江银行','示例汽车贸易有限公司','91360100MA1DEMO002',1,'失败'],
  ['2026-12-15 09:50:00','九江银行','示例汽车销售有限公司','91360100MA1DEMO001',2,'失败']
 ]));
 run("go('supplierlog')");
 assert.ok(elements.page.innerHTML.includes('class="filters log-filters supplier-filters"'));
 assert.ok(elements.page.innerHTML.includes('data-action="export-supplier"'));
 assert.ok(!elements.page.innerHTML.includes('响应 code'));
 assert.ok(!elements.page.innerHTML.includes('HTTP 状态'));
 assert.ok(elements.page.innerHTML.includes('供应商响应 msg'));
 assert.ok(elements.page.innerHTML.includes('<th>所属银行</th>'));
 assert.ok(!elements.page.innerHTML.includes('<th>供应商名称</th>'));
 assert.ok(!elements.page.innerHTML.includes('<th>接口名称</th>'));
 const rows=JSON.parse(JSON.stringify(run('supplierExportRows(shown)')));
 assert.equal(rows.length,5);
 assert.deepEqual(rows[0],['2026-12-16 10:15:01','九江银行','示例汽车销售有限公司','91360100MA1DEMO001',2,'操作成功','成功']);
 assert.deepEqual(rows[2],['2026-12-16 09:40:00','—','示例汽车销售有限公司','91360100MA1DEMO001',1,'身份校验失败','失败']);
 run("filters={status:'失败'};render()");
 assert.equal(run('shown.length'),3,'export source follows current filters, not only the current page');
 assert.equal(JSON.parse(JSON.stringify(run('supplierExportRows(shown)'))).length,3);
});test('invoice page removes the three low-value KPI cards and splits daily/cumulative bank VIN and exception counts',()=>{
 const {run,elements}=setup();
 run("state.banklogs.forEach(x=>x.time=day()+' 10:00:00');state.supplierlogs.forEach(x=>x.time=day()+' 10:00:00');go('invoice')");
 const page=elements.page.innerHTML;
 assert.equal((page.match(/class="summary-stat"/g)||[]).length,5);
 for(const removed of ['涉及企业','累计车辆','供应商调用次数'])assert.ok(!page.includes(removed),removed);
 for(const label of ['银行查询 VIN 当日次数','银行查询 VIN 累计次数','异常调用当日次数','异常调用累计次数'])assert.ok(page.includes(label),label);
 assert.equal(run('bankQueryVinCount()'),7);
 assert.equal(run('bankQueryVinCountToday()'),7);
 assert.equal(run('exceptionCallCount()'),6);
 assert.equal(run('exceptionCallCountToday()'),6);
});
test('supplier call source metadata is shown separately from supplier API fields',()=>{
 const {run,elements}=setup();
 assert.equal(run("supplierSourceLabel(state.supplierlogs[0])"),'银行接口调用');
 assert.equal(run("supplierSourceBank(state.supplierlogs[0])"),'九江银行');
 run("go('supplierlog')");
 assert.ok(elements.page.innerHTML.includes('<th>所属银行</th>'));
 assert.ok(elements.page.innerHTML.includes('九江银行'));
 assert.ok(!elements.page.innerHTML.includes('<th>供应商名称</th>'));
 assert.ok(!elements.page.innerHTML.includes('<th>接口名称</th>'));
});test('new bank API and internal manual queries write different supplier-call source metadata',()=>{
 const {run}=setup();
 run('submitQuery('+queryForm('今日已同步更新')+')');
 assert.equal(run('state.supplierlogs[0].sourceType'),'bank_api');
 assert.equal(run('state.supplierlogs[0].sourceBankId'),'B1');
 assert.equal(run('state.supplierlogs[0].sourceBankName'),'九江银行');
 assert.equal(run('state.supplierlogs[0].sourceCredentialId'),'B1');
 assert.equal(run('state.supplierlogs[0].bankRequestId'),run('state.banklogs[0].id'));
 assert.equal(run('state.banklogs[0].bankId'),'B1');
 run('submitQuery('+manualQueryForm('今日已同步更新')+')');
 assert.equal(run('state.supplierlogs[0].sourceType'),'internal_manual');
 assert.equal(run('state.supplierlogs[0].sourceBankName'),null);
 assert.equal(run('state.supplierlogs[0].sourceOperator'),undefined);
});
test('supplier call table and export use source bank rather than supplier/API names',()=>{
 const {run,elements}=setup();
 run("go('supplierlog')");
 const page=elements.page.innerHTML;
 for(const label of ['企业名称','税号','所属银行'])assert.ok(page.includes('<th>'+label+'</th>'));
 assert.ok(!page.includes('<th>供应商名称</th>'));
 assert.ok(!page.includes('<th>接口名称</th>'));
 const rows=JSON.parse(JSON.stringify(run('supplierExportRows(shown)')));
 assert.deepEqual(rows[0],['2026-12-16 10:15:01','九江银行','示例汽车销售有限公司','91360100MA1DEMO001',2,'操作成功','成功']);
 assert.deepEqual(rows[2],['2026-12-16 09:40:00','—','示例汽车销售有限公司','91360100MA1DEMO001',1,'身份校验失败','失败']);
});test('supplier detail hides unavailable config/request IDs and operator identity when there is no login',()=>{
 const {run,elements}=setup();
 run("detail('supplier','SL-003')");
 const body=elements['dialog-body'].innerHTML;
 for(const label of ['银行接入配置 ID','关联银行请求 ID','内部操作人'])assert.ok(!body.includes(label),label);
 assert.ok(!html.includes('<span id="role-label">'));
 assert.ok(!html.includes('<span class="role-chip">'));
 assert.equal(run('state.supplierlogs[0].sourceOperator'),undefined);
});
test('legacy supplier calls are linked to a bank only when request payload and timestamp match',()=>{
 const first=setup();
 const saved=JSON.parse(first.run('JSON.stringify(state)'));
 saved.supplierlogs.forEach(x=>{delete x.sourceType;delete x.sourceBankId;delete x.sourceBankName;delete x.sourceCredentialId});
 const next=setup(JSON.stringify(saved));
 assert.equal(next.run("supplierSourceLabel(state.supplierlogs.find(x=>x.id==='SL-001'))"),'银行接口调用');
 assert.equal(next.run("supplierSourceBank(state.supplierlogs.find(x=>x.id==='SL-001'))"),'九江银行');
 assert.equal(next.run("supplierSourceLabel(state.supplierlogs.find(x=>x.id==='SL-003'))"),'来源待确认');
});test('daily KPI counts use local calendar day while cumulative counts retain all log records',()=>{
 const {run}=setup();
 run("state.banklogs.forEach(x=>x.time='2000-01-01 00:00:00');state.supplierlogs.forEach(x=>x.time='2000-01-01 00:00:00');state.banklogs[0].time=day()+' 10:00:00';state.banklogs[1].time=day()+' 10:10:00';state.banklogs[0].response={code:3001,msg:'失败'};state.supplierlogs[0].time=day()+' 10:15:00';state.supplierlogs[0].response={code:2001,msg:'失败'}");
 assert.equal(run('bankQueryVinCount()'),7);
 assert.equal(run('bankQueryVinCountToday()'),3);
 assert.equal(run('exceptionCallCount()'),8);
 assert.equal(run('exceptionCallCountToday()'),2);
});
test('bank credentials include masked appKey and Secret fields with one shared reveal control',()=>{
 const {run,elements}=setup();
 run("state.banks[0].appKey='sk-7f016123456789a777';state.banks[0].secret='secret-value-123456789';go('settings')");
 const page=elements.page.innerHTML;
 for(const label of ['银行名称','appKey','状态'])assert.ok(page.includes(label),label);
 assert.ok(page.includes('sk-7f016*****a777'));
 run("configForm('B1')");
 const form=elements['dialog-body'].innerHTML;
 assert.ok(form.includes('name="appKey"'));
 assert.ok(form.includes('name="secret"'));
 assert.equal((form.match(/data-credential="1"/g)||[]).length,2);
 assert.equal((form.match(/data-masked="1"/g)||[]).length,2);
 assert.ok(form.includes('*****'));
 assert.ok(html.includes("e.stopPropagation()"));
 assert.ok(html.includes("fields.forEach(x=>{if(reveal)"));
 assert.ok(form.includes('data-action="toggle-credentials"'));
 assert.ok(form.includes('显示全部'));
 run("saveConfig({dataset:{id:'B1'},querySelector:s=>s.includes('appKey')?{value:'sk-7f016*****a777',dataset:{masked:'1'}}:s.includes('secret')?{value:'••••••••',dataset:{masked:'1'}}:{value:'九江银行wer'}})");
 assert.equal(run("state.banks[0].appKey"),'sk-7f016123456789a777');
 assert.equal(run("state.banks[0].secret"),'secret-value-123456789');
});
test('failed API calls are counted from their respective logs, not manually managed exceptions',()=>{
 const {run,elements}=setup();
 assert.equal(run('state.supplierlogs.filter(x=>supplierResult(x)==="失败").length'),3);
 assert.equal(run('state.banklogs.filter(x=>bankResult(x)==="失败").length'),3);
 assert.equal(run('exceptionCallCount()'),6);
 run("state.banklogs[0].response.code=3001;state.banklogs[0].httpStatus=200;go('invoice')");
 assert.equal(run('exceptionCallCount()'),7);
 assert.ok(elements.page.innerHTML.includes('异常调用累计次数'));
});
test('non-200 gateway responses are counted as transport failures',()=>{
 const {run}=setup();
 run("state.banklogs[0].response=null;state.banklogs[0].httpStatus=502");
 assert.equal(run("bankResult(state.banklogs[0])"),'失败');
 assert.equal(run('exceptionCallCount()'),7);
});
test('HTML content escapes untrusted values',()=>{
 const {run}=setup();
 assert.equal(run("esc('<script>')"),'&lt;script&gt;');
});

test('bank failure demo records use documented business codes and can be filtered and inspected',()=>{
 const {run,elements}=setup();
 run("go('banklog');filters={status:'失败'};render()");
 assert.equal(run('shown.length'),3);
 assert.equal(JSON.stringify(run('shown.map(x=>x.response.code)')),JSON.stringify([1003,2001,3001]));
 for(const [id,code,msg] of [
  ['RQ-DEMO-FAIL-1003',1003,'参数字段格式或长度不符'],
  ['RQ-DEMO-FAIL-2001',2001,'身份校验失败'],
  ['RQ-DEMO-FAIL-3001',3001,'数据查询暂不可用，请稍后重试']
 ]){
  run('detail("bank",'+JSON.stringify(id)+')');
  const body=elements['dialog-body'].innerHTML;
  assert.ok(body.includes('响应 code'));
  assert.ok(body.includes(String(code)));
  assert.ok(body.includes(msg));
  assert.ok(body.includes('本次响应未包含发票明细'));
 }
 assert.equal(run('state.supplierlogs.length'),5);
});
test('existing browser data gets failure samples once without losing saved records',()=>{
 const first=setup();
 const saved=JSON.parse(first.run('JSON.stringify(state)'));
 saved.banklogs=saved.banklogs.filter(x=>!x.id.startsWith('RQ-DEMO-FAIL-'));
 saved.banklogs.push({...saved.banklogs[0],id:'USER-SAVED-RECORD'});
 const next=setup(JSON.stringify(saved));
 assert.equal(next.run('state.banklogs.length'),6);
 assert.ok(next.run("state.banklogs.some(x=>x.id==='USER-SAVED-RECORD')"));
 assert.equal(next.run('mergeBankFailureExamples(state.banklogs).length'),6);
 const again=setup(next.run('JSON.stringify(state)'));
 assert.equal(again.run('state.banklogs.length'),6);
});

test('platform branding uses the Changjiu invoice logo and title',()=>{
 assert.ok(html.includes('<title>长久发票服务平台</title>'));
 assert.ok(html.includes('assets/changjiu-logo.svg'));
 assert.ok(html.includes('<strong>长久发票服务平台</strong>'));
 assert.ok(!html.includes('<div class="logo">票</div>'));
});


test('login and personnel management expose first-admin setup and restricted edit fields',()=>{
 assert.ok(html.includes('首次使用，请创建首位超级管理员'));
 assert.ok(html.includes("'login-form'"));
 assert.ok(html.includes("'setup-form'"));
 const {run,elements}=setup();
 run("go('people')");
 assert.ok(elements.page.innerHTML.includes('人员信息'));
 run("userForm('TEST-ADMIN','edit')");
 const edit=elements['dialog-body'].innerHTML;
 assert.ok(edit.includes('name=\"name\"'));
 assert.ok(edit.includes('name=\"phone\"'));
 assert.ok(!edit.includes('name=\"role\"'));
 assert.ok(!edit.includes('name=\"password\"'));
 run("userForm('TEST-ADMIN','reset')");
 assert.ok(elements['dialog-body'].innerHTML.includes('name=\"password\"'));
});
