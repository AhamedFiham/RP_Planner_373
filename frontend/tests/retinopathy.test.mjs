import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRetinopathyApi, artifactPath, errorMessage } from '../features/retinopathy/lib/api.js';
import { normalizeAnalysis, normalizeRecord } from '../features/retinopathy/lib/contract.js';
import { CLASS_KEYS, percent, validateRetinalFile } from '../features/retinopathy/lib/constants.js';
const distribution = Object.fromEntries(CLASS_KEYS.map((k,i)=>[k,i===2?.6:.1]));
const quality = (label,gate) => { const class_id=label==='Acceptable'?1:0; return { label, gate, class_id, confidence:.9, model_version:'test', probabilities:{ Unacceptable:class_id?.1:.9, Acceptable:class_id?.9:.1 } }; };
function response(label='Acceptable',gate='proceed') { return { status:gate==='proceed'?'completed':'quality_rejected', assessment_id:'a'.repeat(24), image_quality:quality(label,gate),
 prediction:gate==='proceed'?{class_id:2,class_name:'Moderate NPDR',confidence:.6,is_calibrated:true,probabilities:distribution,model_version:'test'}:null,
 gradcam:{available:gate==='proceed',artifacts:{}},reliability:{status:'uncertain_prediction',requires_review:true},guidance:{message:'Review required'} }; }
test('acceptable image keeps the backend prediction',()=>assert.equal(normalizeAnalysis(response()).result.confidence,.6));
test('unacceptable image cannot proceed',()=>assert.throws(()=>normalizeAnalysis(response('Unacceptable'))));
test('unacceptable image has no prediction',()=>assert.equal(normalizeAnalysis(response('Unacceptable','reupload')).result,null));
test('acceptable image cannot be rejected',()=>assert.throws(()=>normalizeAnalysis(response('Acceptable','reupload'))));
test('five classes retain numeric fractions and formatting',()=>{const r=normalizeAnalysis(response()).result;assert.deepEqual(r.probabilities,[.1,.1,.6,.1,.1]);assert.equal(percent(r.confidence),'60.0%');assert.equal(r.reliability.requires_review,true);});
test('reject cannot contain severity',()=>{const r=response('Unacceptable','reupload');r.prediction=response().prediction;assert.throws(()=>normalizeAnalysis(r));});
test('reject invalid probabilities or class mapping',()=>{const r=response();r.prediction={...r.prediction,class_name:'No DR'};assert.throws(()=>normalizeAnalysis(r));r.prediction={...response().prediction,probabilities:{...distribution,no_dr:9}};assert.throws(()=>normalizeAnalysis(r));});
test('uncalibrated status retained',()=>{const r=response();r.prediction.is_calibrated=false;assert.equal(normalizeAnalysis(r).result.calibrated,false);});
test('partial response remains partial',()=>{const r=response();r.status='partial';r.gradcam.available=false;assert.equal(normalizeAnalysis(r).result.gradcam.available,false);});
test('historical failures have no generated result',()=>assert.equal(normalizeRecord({assessment_status:'failed'}),null));
test('file validation and maximum size',()=>{assert.equal(validateRetinalFile({name:'x.jpg',type:'image/jpeg',size:10}), '');for(const f of [{name:'x.txt',type:'text/plain',size:1},{name:'x.png',type:'image/png',size:0},{name:'x.png',type:'image/png',size:11*1024*1024}])assert.ok(validateRetinalFile(f));});
test('artifact references cannot exfiltrate bearer tokens',()=>{for(const url of ['https://evil.test/x','//evil.test/x','/api/auth/me','/api/retinopathy/artifacts/../x'])assert.throws(()=>artifactPath(url));assert.equal(artifactPath(`/api/retinopathy/assessments/${'a'.repeat(24)}/artifacts/${'b'.repeat(24)}`).startsWith('/api'),true);});
test('safe error messages',()=>{assert.match(errorMessage(401),/session/);assert.match(errorMessage(503,'model_unavailable'),/models/);assert.match(errorMessage(503),/unavailable/);});
test('authenticated multipart without manual content type; history pagination and deletion',async()=>{
 const previous=global.fetch; const requests=[];
 global.fetch=async(url,options)=>{requests.push({url,options});return new Response(options.method==='DELETE'?null:'{}',{status:options.method==='DELETE'?204:200,headers:{'Content-Type':'application/json'}});};
 try {const api=createRetinopathyApi('test-token');await api.analyze(new Blob(['image'],{type:'image/png'}));await api.history(2);await api.remove('a'.repeat(24));assert.equal(requests[0].options.headers.Authorization,'Bearer test-token');assert.equal(requests[0].options.headers['Content-Type'],undefined);assert.ok(requests[0].options.body.get('image'));assert.match(requests[1].url,/page=2&limit=10/);assert.equal(requests[2].options.method,'DELETE');} finally {global.fetch=previous;}
});
test('401 invokes existing logout callback and hides server details',async()=>{
 const previous=global.fetch;let loggedOut=false;global.fetch=async()=>new Response(JSON.stringify({detail:'/private/server/secret'}),{status:401});
 try {await assert.rejects(()=>createRetinopathyApi('test',()=>loggedOut=true).health(),/session/);assert.equal(loggedOut,true);}finally{global.fetch=previous;}
});
test('aborted requests propagate without success',async()=>{
 const previous=global.fetch;global.fetch=async()=>{throw new DOMException('Aborted','AbortError');};
 try{await assert.rejects(()=>createRetinopathyApi('test').health(),{name:'AbortError'});}finally{global.fetch=previous;}
});

test('every API method the retinopathy pages call exists on the client',async()=>{
 const {readdir,readFile}=await import('node:fs/promises');const folder=new URL('../features/retinopathy/components/',import.meta.url);
 const files=[...(await readdir(folder)).filter(name=>name.endsWith('.jsx')).map(name=>new URL(name,folder)),new URL('../features/retinopathy/hooks/useRetinopathyAnalysis.js',import.meta.url)];
 const client=createRetinopathyApi('test');const used=new Set();
 for(const file of files)for(const [,method] of (await readFile(file,'utf8')).matchAll(/\bapi\.(\w+)\(/g))used.add(method);
 assert.ok(used.size>0);for(const method of used)assert.equal(typeof client[method],'function',`api.${method} is missing`);
});
