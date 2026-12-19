import {view, requestJira, requestConfluence, invoke} from '@forge/bridge';
import {loadIssue, loadPage, siteOrigin} from './sources.js';
import {mount} from './app.js';
const context=async ()=>{
  const ctx=await view.getContext();
  const key=ctx.extension?.issue?.key ?? ctx.issueKey;
  const origin=siteOrigin(ctx.siteUrl ?? new URL(ctx.extension?.location).origin);
  return {key,origin};
};
mount({
  job:()=>invoke('jobStatus'),
  issue:async()=>{const {key,origin}=await context();return loadIssue(requestJira,key,origin);},
  spec:async selected=>{const {origin}=await context();return loadPage(requestConfluence,selected,origin);}
});
