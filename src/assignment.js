export const ASSIGNED='avi:jira:assigned:issue';
const idOk=x=>typeof x==='string' && /^[A-Za-z0-9:._-]{1,160}$/.test(x);
const projectOk=x=>typeof x==='string' && /^[A-Z][A-Z0-9_]{0,49}$/.test(x);
const allowedRepo=x=>typeof x==='string' && /^[a-z0-9][a-z0-9-]{0,59}$/i.test(x);

/** Only an operator-declared mapping may create a pending review row. */
export function assignmentRoute(event,config) {
 if(event?.eventType!==ASSIGNED || event.selfGenerated) return null;
 const issueId=event.issue?.id, project=event.issue?.fields?.project?.key;
 const changeId=event.changelog?.id;
 const change=event.changelog?.items?.find(x=>x.fieldId==='assignee'||x.field==='assignee');
 const account=change?.to;
 if(!idOk(issueId)||!projectOk(project)||!idOk(changeId)||!idOk(account)||change.from===account) return null;
 if(typeof event.issue?.fields?.assignee?.accountId==='string'&&event.issue.fields.assignee.accountId!==account)return null;
 const repo=config?.find?.(x=>x?.enabled===true&&x.project===project&&x.account===account&&allowedRepo(x.repository));
 if(!repo)return null;
 const eventDate=Date.parse(event.issue?.fields?.updated??'');
 if(!Number.isFinite(eventDate)) return null;
 return {issueId,project,account,changeId,repository:repo.repository,eventDate};
}

export function currentAssignment(job,{issueId,assignee,requester,changedId,project},config,now=Date.now()) {
 if(!job||job.issueId!==issueId||job.project!==project||job.account!==assignee||job.account!==requester||
    job.changeId!==changedId||!Number.isFinite(job.eventDate)||job.eventDate>now+60000||now-job.eventDate>7*24*3600000)return null;
 if(!config?.some?.(x=>x?.enabled===true&&x.project===project&&x.account===requester&&x.repository===job.repository))return null;
 return {state:'pending-review',repository:job.repository,changeId:job.changeId};
}
