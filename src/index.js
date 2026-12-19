import api,{route} from '@forge/api';
import {kvs} from '@forge/kvs';
import Resolver from '@forge/resolver';
import {assignmentRoute,currentAssignment} from './assignment.js';

function mappings(){
 try {const m=JSON.parse(process.env.SPECBRIDGE_ASSIGNMENT_MAP??'[]');return Array.isArray(m)?m:[];}
 catch {return [];}
}
const ttl={value:7,unit:'DAYS'};
const key=(issue,change,account)=>'assignment:'+issue+':'+change+':'+account;
export async function onAssignment(event) {
 const job=assignmentRoute(event,mappings());
 if(!job)return;
 const storageKey=key(job.issueId,job.changeId,job.account);
 try { await kvs.set(storageKey,job,{keyPolicy:'FAIL_IF_EXISTS',ttl}); }
 catch(e) {
   // A present identical key means at-least-once delivery already succeeded.
   const existing=await kvs.get(storageKey);
   if(!existing)throw e;
 }
}

const resolvers=new Resolver();
resolvers.define('jobStatus',async({context})=>{
 const id=context?.extension?.issue?.id;
 if(typeof id!=='string'||!/^\d{1,20}$/.test(id)||!context.accountId)return null;
 // Use current user's Jira permissions, not app-wide read access; no client-supplied issue or account.
 const response=await api.asUser().requestJira(route`/rest/api/3/issue/${id}?fields=project,assignee`,{headers:{Accept:'application/json'}});
 if(!response.ok)return null;
 const issue=await response.json();
 const assignee=issue.fields?.assignee?.accountId;
 if(assignee!==context.accountId)return null;
 const first=await api.asUser().requestJira(route`/rest/api/3/issue/${id}/changelog?startAt=0&maxResults=1`,{headers:{Accept:'application/json'}});
 if(!first.ok)return null;
 const report=await first.json();
 if(!Number.isInteger(report.total)||report.total<1)return null;
 // Jira returns changelog oldest first. Inspect at most the latest 100 records;
 // abstain if the latest assignee change is not visible inside this bounded slice.
 const start=Math.max(0,report.total-100);
 const last=await api.asUser().requestJira(route`/rest/api/3/issue/${id}/changelog?startAt=${start}&maxResults=100`,{headers:{Accept:'application/json'}});
 if(!last.ok)return null;
 const page=await last.json();
 if(!Array.isArray(page.values)||page.isLast!==true)return null;
 const history=[...page.values].reverse().find(c=>c?.items?.some(i=>i.fieldId==='assignee'||i.field==='assignee'));
 const changedId=history?.id;
 if(typeof changedId!=='string'||!/^\d{1,30}$/.test(changedId))return null;
 const job=await kvs.get(key(id,changedId,assignee));
 return currentAssignment(job,{issueId:id,assignee,requester:context.accountId,changedId,project:issue.fields?.project?.key},mappings());
});
export const handler=resolvers.getDefinitions();
