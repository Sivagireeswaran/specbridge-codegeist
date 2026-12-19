import {confluencePage} from './sources.js';
import {review,handoff,handback,workspaceUri} from './model.js';
import * as sample from './fixtures.js';
export function mount(api){
 const el=id=>document.getElementById(id);
 const put=(id,t)=>{el(id).textContent=t;};
 const dom=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
 const link=(label,url)=>{const a=dom('a',label);a.href=url;a.target='_blank';a.rel='noreferrer noopener';return a;};
 let issue,spec,result,entries={},draft,busy=false,serial=0;
 const status=t=>put('state',t);
 function approval(){
   let mapped=false;
   try{workspaceUri(el('repo').value);mapped=true;}catch{}
   el('prepare').disabled=busy||!result||!!result.blockers.length||!mapped||!el('approved').checked;
 }
 function clearDraft(){
   draft=null;
   el('download').disabled=true;
   el('copyBrief').disabled=true;
   el('openIDE').hidden=true;
   el('openIDE').removeAttribute('href');
   el('brief').value='';el('brief').hidden=true;
 }
 function invalidateComment(){
   el('comment').hidden=true;el('comment').value='';el('copyHandback').disabled=true;
   const h=handback(issue,result.requirements,entries);
   put('coverage',h.verified+' reviewer-verified · '+h.open+' open');
 }
 function evidence(){
   entries={};el('evidence').replaceChildren();
   const enabled=!result.blockers.length&&result.requirements.length>0;
   el('makeHandback').disabled=!enabled;
   if(!enabled) el('evidence').append(dom('p','Resolve readiness blockers before recording implementation evidence.'));
   if(enabled) for(const req of result.requirements){
     const row=dom('div');row.className='evidence';
     row.append(dom('strong',req.id+' · '+req.text));
     const e={diff:'',test:'',verified:false};entries[req.id]=e;
     for(const [k,title] of [['diff','Diff / PR reference'],['test','Test reference or result']]){
       const l=dom('label',title+' for '+req.id);const input=dom('input');input.maxLength=300;
       input.addEventListener('input',()=>{e[k]=input.value;e.verified=false;checked.checked=false;invalidateComment();});
       l.append(input);row.append(l);
     }
     const checkbox=dom('label','');checkbox.className='check';
     const checked=dom('input');checked.type='checkbox';
     checked.addEventListener('change',()=>{
       e.verified=checked.checked&&Boolean(e.diff.trim()&&e.test.trim());
       if(checked.checked&&!e.verified)status('Add both a diff and test reference to mark '+req.id+' verified.');
       checked.checked=e.verified;invalidateComment();
     });
     checkbox.append(checked,document.createTextNode('I verified both references for '+req.id));row.append(checkbox);
     el('evidence').append(row);
   }
   invalidateComment();
 }
 function update(){
   clearDraft();el('approved').checked=false;
   result=review(issue,spec);
   el('doc').replaceChildren(...(spec?[
     document.createTextNode((spec.kind==='live'?'Live Confluence: ':spec.kind==='manual'?'Unverified reviewer excerpt: ':'Synthetic example: ')),
     link(spec.title,spec.url),...(spec.version?[document.createTextNode(' · v'+spec.version)]:[])
   ]:[]));
   put('verdict',result.blockers.length?'Blocked: resolve the issues below':'Ready for human review');
   el('verdict').classList.toggle('blocked',!!result.blockers.length);
   el('blockers').replaceChildren(...result.blockers.map(b=>dom('li',b)));
   el('requirements').replaceChildren(...result.requirements.map(r=>{
     const li=dom('li',r.id+' · '+r.text+' ');
     li.append(link(r.source+' · extracted line '+r.line,r.url));return li;
   }));
   el('conflicts').replaceChildren(...result.conflicts.map(c=>{
     const box=dom('article');box.className='evidence';box.append(dom('h3',c.key+' mismatch'));
     for(const f of c.evidence){const p=dom('p',f.value+' '+f.unit+' · '+f.text+' ');p.append(link(f.source+' · extracted line '+f.line,f.url));box.append(p);}
     return box;
   }));
   evidence();approval();
 }
 async function load(){
   const seq=++serial;busy=true;el('workspace').hidden=true;clearDraft();
   status(api?'Reading the Jira issue…':'Synthetic scenario. No Jira or Confluence requests are sent.');
   try{
     const loaded=api?await api.issue():sample.issue;
     if(seq!==serial)return;
     issue=loaded;spec=api?null:sample.conflict;
     el('pageUrl').value=api?'':sample.conflict.url;
     el('linked').replaceChildren(dom('option','Choose a linked page'));
     el('linked').firstElementChild.value='';
     for(const p of issue.candidates){const o=dom('option','Confluence page '+p.id);o.value=p.url;el('linked').append(o);}
     el('linkedBox').hidden=!api||!issue.candidates.length;
     el('issue').replaceChildren(link(issue.key,issue.url),document.createTextNode(' · '+issue.title));
     put('issueWarn',issue.warning??'');
     el('demoControls').hidden=Boolean(api);
     el('fetchPage').hidden=!api;el('refresh').hidden=!api;
     el('manualBox').hidden=!api;el('pageUrl').readOnly=!api;
     el('workspace').hidden=false;
     status(api?'Live Jira evidence loaded. Select a specification to compare.':'Synthetic scenario. No Jira or Confluence requests are sent.');
     put('queue',api?'Checking for an opted-in assignment draft…':'Fixture assignment queued · checkout-sandbox · review required.');
     update();
     if(api?.job) void api.job().then(job=>{
       if(seq!==serial)return;
       put('queue',job?.state==='pending-review'?'Assignment queued for review · '+job.repository:'No current opted-in assignment draft for this issue.');
     }).catch(()=>{if(seq===serial)put('queue','Assignment queue unavailable in this installation. Manual review still works.');});
   }catch(e){if(seq===serial)status(e instanceof Error?e.message:'Could not load issue.');}
   finally{if(seq===serial){busy=false;approval();}}
 }
 function validate(){return confluencePage(el('pageUrl').value.trim(),new URL(issue.url).origin);}
 function invalidateSelection(){
   serial++;
   busy=false;
   el('fetchPage').disabled=false;
   spec=null;
   update();
 }
 el('linked').addEventListener('change',()=>{
   el('pageUrl').value=el('linked').value;
   invalidateSelection();
 });
 el('pageUrl').addEventListener('input',invalidateSelection);
 el('excerpt').addEventListener('input',()=>{serial++;busy=false;el('fetchPage').disabled=false;if(spec?.kind==='manual'){spec=null;update();}});
 el('refresh').addEventListener('click',load);
 el('fetchPage').addEventListener('click',async()=>{
   const source=validate();
   if(!source){status('Enter a supported Confluence page URL from the current Jira site.');return;}
   const seq=++serial;busy=true;el('fetchPage').disabled=true;spec=null;update();status('Reading selected Confluence page…');
   try{const next=await api.spec(source);if(seq!==serial)return;spec=next;status('Live Confluence source loaded.');}
   catch(e){if(seq===serial)status((e instanceof Error?e.message:'Unable to read page.')+' You can instead select another page or apply a non-sensitive reviewer excerpt.');}
   finally{if(seq===serial){busy=false;el('fetchPage').disabled=false;update();}}
 });
 el('useManual').addEventListener('click',()=>{
   const p=validate(), excerpt=el('excerpt').value.trim();
   if(!p||!excerpt){status('A valid same-site page URL and nonempty excerpt are required.');return;}
   serial++;busy=false;el('fetchPage').disabled=false;
   spec={kind:'manual',title:'Selected page',url:p.url,text:excerpt.slice(0,18000),truncated:excerpt.length>18000};
   status('Reviewer excerpt applied. The text was not independently checked against Confluence.');update();
 });
 el('demoConflict').addEventListener('click',()=>{spec=sample.conflict;update();status('Synthetic example: Jira says three retries and Confluence says one.');});
 el('demoFixed').addEventListener('click',()=>{spec=sample.aligned;update();status('Synthetic example: updated Confluence spec now agrees with Jira.');});
 function clearApproval(){el('approved').checked=false;clearDraft();approval();}
 el('repo').addEventListener('input',clearApproval);
 el('approved').addEventListener('change',()=>{clearDraft();approval();});
 el('prepare').addEventListener('click',()=>{
   try{
     draft=handoff(issue,spec,el('repo').value,result,el('approved').checked);
     const b=el('brief');b.value=draft.markdown;b.hidden=false;
     el('openIDE').href=draft.ideUrl;el('openIDE').hidden=false;
     el('download').disabled=false;el('copyBrief').disabled=false;
     status('Review the brief. The VS Code link opens an unsent draft and contains no raw document text.');
   }catch(e){status(e.message);}
 });
 el('download').addEventListener('click',()=>{
   if(!draft)return;
   const url=URL.createObjectURL(new Blob([draft.markdown],{type:'text/markdown'}));
   const a=dom('a');a.href=url;a.download=draft.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 async function copy(source){
   try{await navigator.clipboard.writeText(el(source).value);status('Copied.');}
   catch{el(source).focus();el(source).select();status('Clipboard permission was not granted. The text is selected; use Ctrl+C.');}
 }
 el('copyBrief').addEventListener('click',()=>copy('brief'));
 el('makeHandback').addEventListener('click',()=>{
   if(!result||result.blockers.length)return;
   el('comment').value=handback(issue,result.requirements,entries).markdown;
   el('comment').hidden=false;el('copyHandback').disabled=false;
 });
 el('copyHandback').addEventListener('click',()=>copy('comment'));
 void load();
}
