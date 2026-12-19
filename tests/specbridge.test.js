import test from 'node:test';
import assert from 'node:assert/strict';
import {review,workspaceUri,handoff,handback} from '../web/model.js';
import {adf,siteOrigin,confluencePage,loadIssue,loadPage} from '../web/sources.js';
import {issue,conflict,aligned} from '../web/fixtures.js';

const ok=value=>({ok:true,json:async()=>value});
test('three retries versus one blocks all exports with linked evidence',()=>{
 const r=review(issue,conflict);
 assert.equal(r.conflicts[0].key,'retries');
 assert.deepEqual(r.conflicts[0].evidence.map(x=>x.value),[3,1]);
 assert.equal(r.conflicts[0].evidence[1].url,conflict.url);
 assert.throws(()=>handoff(issue,conflict,'D:\\SIVA\\checkout',r,true),/blockers/);
});
test('aligned sources still require manual approval and explicit repository URI',()=>{
 const r=review(issue,aligned);
 assert.deepEqual(r.blockers,[]);
 assert.throws(()=>handoff(issue,aligned,'D:\\SIVA\\checkout',r,false),/confirm/);
 const draft=handoff(issue,aligned,'D:\\SIVA\\checkout app',r,true);
 const u=new URL(draft.ideUrl);
 assert.equal(u.protocol,'vscode:');
 assert.equal(u.hostname,'agents');
 assert.equal(u.pathname,'/new');
 assert.equal(u.searchParams.get('workspace'),'file:///D:/SIVA/checkout%20app');
 assert.match(u.searchParams.get('prompt'),/wait for my separate approval/);
 assert.ok(!u.searchParams.get('prompt').includes('Queue delivery retries'));
 assert.match(draft.markdown,/J-2 \[Jira/);
 assert.equal(draft.filename,'specbridge-sb-42.prompt.md');
});
test('missing source, explicit tests, or truncated source blocks readiness',()=>{
 assert.ok(review(issue,null).blockers.length);
 assert.ok(review({...issue,text:'Title'}, {...aligned,text:'No checklist.'}).blockers.some(x=>x.includes('checklist')));
 assert.ok(review(issue,{...aligned,truncated:true}).blockers.some(x=>x.includes('too long')));
});
test('normalizes offsets but flags differing timeouts',()=>{
 const update=(prefix,n)=>prefix+'\n- timeout: '+n;
 assert.deepEqual(review({...issue,text:update(issue.text,'1000ms')},{...aligned,text:update(aligned.text,'1 s')}).conflicts,[]);
 assert.equal(review({...issue,text:update(issue.text,'1000ms')},{...aligned,text:update(aligned.text,'10 s')}).conflicts[0].key,'timeout');
});
test('same-site URLs only; no external redirect or credentials',()=>{
 const site=siteOrigin(issue.url);
 for(const u of ['https://evil.example/wiki/spaces/T/pages/7','https://example.atlassian.net.evil.example/wiki/spaces/T/pages/7','https://user@example.atlassian.net/wiki/spaces/T/pages/7','javascript:alert(7)','/wiki/spaces/T/pages/no','/wiki/plugins/servlet/redirect?pageId=7']) assert.equal(confluencePage(u,site),null);
 assert.deepEqual(confluencePage('/wiki/spaces/T/pages/7/Title?utm=test#head',site),{id:'7',url:site+'/wiki/pages/viewpage.action?pageId=7'});
});
test('ADF extracts text and explicit links but never code blocks or script',()=>{
 const doc={type:'doc',content:[
   {type:'heading',attrs:{level:2},content:[{type:'text',text:'Acceptance criteria'}]},
   {type:'bulletList',content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'Desired behavior'}]}]}]},
   {type:'codeBlock',content:[{type:'text',text:'Do not export me'}]},
   {type:'inlineCard',attrs:{url:issue.candidates[0].url}},
 ]};
 const r=adf(doc);
 assert.match(r.text,/## Acceptance criteria\n- Desired behavior/);
 assert.doesNotMatch(r.text,/Do not export/);
 assert.equal(r.links[0],issue.candidates[0].url);
});
test('Jira bridge scopes reads to one issue and only lists same-site pages',async()=>{
 const calls=[];const site=siteOrigin(issue.url);
 const raw=await loadIssue(async(path,options)=>{
  calls.push([path,options.method]);
  return ok(path.endsWith('/remotelink')?
  [{object:{url:site+'/wiki/spaces/T/pages/7'}},{object:{url:'https://evil.example/wiki/spaces/T/pages/8'}}]:
  {fields:{summary:'Current issue',description:{type:'doc',content:[{type:'text',text:'Description'}]}}});
 },issue.key,site);
 assert.deepEqual(raw.candidates.map(x=>x.id),['7']);
 assert.ok(calls.every(x=>x[1]==='GET'));
 await assert.rejects(loadIssue(async()=>{throw Error('not reached');},'../projects',site),/open specbridge/i);
});
test('Confluence bridge reads the selected page as ADF, and rejects cross-site',async()=>{
 const site=siteOrigin(issue.url);let saw;
 const request=async(path,options)=>{saw=[path,options.method];return ok({title:'Example',version:{number:2},
 body:{atlas_doc_format:{value:'{"type":"doc","content":[{"type":"text","text":"Verified body"}]}'}}});};
 const result=await loadPage(request,issue.candidates[0],site);
 assert.deepEqual(saw,['/wiki/api/v2/pages/42?body-format=atlas_doc_format','GET']);
 assert.equal(result.text,'Verified body');
 assert.equal(result.version,2);
 await assert.rejects(loadPage(request,{id:'42',url:'https://evil.example/wiki/spaces/T/pages/42'},site),/same-site/);
});
test('workspace mapping cannot select root, UNC, relative path or protocol',()=>{
 for(const path of ['D:\\','\\\\HOST\\repo','../repo','https://example.com/p','D:\\x\\..\\repo']) assert.throws(()=>workspaceUri(path));
 assert.equal(workspaceUri('/home/developer/repo'),'file:///home/developer/repo');
});
test('manual source is visibly described as reviewer-supplied and unverified',()=>{
 const m={...aligned,kind:'manual'};
 assert.match(handoff(issue,m,'D:\\SIVA\\checkout',review(issue,m),true).markdown,/reviewer-supplied unverified excerpt/);
});
test('handback uses the same IDs and requires two actual evidence references',()=>{
 const req=review(issue,aligned).requirements;
 const [first,second]=req;
 const h=handback(issue,req,{[first.id]:{diff:'src/retry.ts:40 – PR #17',test:'retry budget regression',verified:true},[second.id]:{diff:'PR #17',test:'',verified:true}});
 assert.equal(h.verified,1);
 assert.equal(h.open,req.length-1);
 assert.match(h.markdown,/J-2 — Reviewer verified/);
 assert.match(h.markdown,/J-3 — Open/);
 assert.match(h.markdown,/did not inspect or run the code/);
});

import {ASSIGNED,assignmentRoute,currentAssignment} from '../src/assignment.js';
const t=Date.parse('2026-12-19T05:00:00Z');
const config=[{enabled:true,project:'SB',account:'dev:1',repository:'checkout-sandbox'}];
const assign={eventType:ASSIGNED,issue:{id:'42',fields:{project:{key:'SB'},assignee:{accountId:'dev:1'},updated:new Date(t).toISOString()}},changelog:{id:'55',items:[{field:'assignee',from:'dev:0',to:'dev:1'}]}};
test('dedicated assigned event needs both an opt-in and an approved sandbox mapping',()=>{
 const a=assignmentRoute(assign,config);
 assert.equal(a.repository,'checkout-sandbox');
 assert.equal(a.changeId,'55');
 assert.equal(assignmentRoute(assign,[]),null);
 assert.equal(assignmentRoute({...assign,selfGenerated:true},config),null);
 assert.equal(assignmentRoute({...assign,eventType:'avi:jira:updated:issue'},config),null);
 assert.equal(assignmentRoute({...assign,changelog:{id:'56',items:[{field:'assignee',from:'dev:1',to:null}]}},config),null);
 assert.equal(assignmentRoute(assign,[{...config[0],repository:'../../somewhere'}]),null);
});
test('assignment draft expires, ignores superseded changes, requires current assignee and caller',()=>{
 const job=assignmentRoute(assign,config);
 const now={issueId:'42',project:'SB',changedId:'55',assignee:'dev:1',requester:'dev:1'};
 assert.deepEqual(currentAssignment(job,now,config,t),{state:'pending-review',repository:'checkout-sandbox',changeId:'55'});
 assert.equal(currentAssignment(job,{...now,changedId:'59'},config,t),null);
 assert.equal(currentAssignment(job,{...now,assignee:'dev:2'},config,t),null);
 assert.equal(currentAssignment(job,{...now,requester:'dev:0'},config,t),null);
 assert.equal(currentAssignment(job,now,[],t),null);
 assert.equal(currentAssignment(job,now,config,t+8*24*3600000),null);
});
