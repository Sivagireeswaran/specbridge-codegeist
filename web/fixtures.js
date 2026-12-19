const origin='https://example.atlassian.net';
export const issue={
 key:'SB-42', title:'Retry failed checkout notifications',
 text:'## Requirements\n- Queue delivery retries for failed notifications.\n- Allow three retries before marking delivery failed.\n## Acceptance criteria\n- A failed send is retried without creating a duplicate notification.\n- After the retry budget is exhausted, the failure appears in the delivery report.',
 url:origin+'/browse/SB-42',
 candidates:[{id:'42',url:origin+'/wiki/pages/viewpage.action?pageId=42'}]
};
export const conflict={kind:'demo',title:'Checkout retry specification v1',url:issue.candidates[0].url,text:'## Requirements\n- Allow one retry for failed checkout notifications.\n## Test checklist\n- Assert each retry reuses the same notification id.'};
export const aligned={kind:'demo',title:'Checkout retry specification v2',url:issue.candidates[0].url,text:'## Requirements\n- Allow three retries for failed checkout notifications.\n## Test checklist\n- Assert each retry reuses the same notification id.'};
