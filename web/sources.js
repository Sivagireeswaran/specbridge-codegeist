export function siteOrigin(value) {
  const u = new URL(value);
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !/^[a-z0-9-]+\.atlassian\.net$/i.test(u.hostname)) {
    throw new Error('This prototype supports a standard Atlassian Cloud site URL.');
  }
  return u.origin;
}

export function confluencePage(value, site) {
  let u;
  try { u = new URL(value, site); } catch { return null; }
  if (u.origin !== site || u.username || u.password || u.port || u.protocol !== 'https:') return null;
  const match = u.pathname.match(/^\/wiki\/spaces\/[A-Za-z0-9_~%-]+\/pages\/(\d{1,20})(?:\/[^/]+)?\/?$/);
  const legacy = u.pathname === '/wiki/pages/viewpage.action' ? u.searchParams.get('pageId') : null;
  const id = match?.[1] ?? (/^\d{1,20}$/.test(legacy ?? '') ? legacy : null);
  if (!id) return null;
  return { id, url: site + '/wiki/pages/viewpage.action?pageId=' + id };
}

/** Extract only ADF text and link marks. Never execute scripts or render source markup. */
export function adf(value) {
  const out = [], links = [];
  let nodes = 0, length = 0, truncated = false;
  const write = text => {
    if (length + text.length > 18000) { truncated = true; return; }
    out.push(text); length += text.length;
  };
  function walk(n, depth) {
    if (nodes++ > 6000 || depth > 35) { truncated = true; return; }
    if (!n || typeof n !== 'object') return;
    if (n.type === 'codeBlock' || n.type === 'media' || n.type === 'mediaSingle' || n.type === 'extension' || n.type === 'inlineExtension') return;
    if (n.type === 'text' && typeof n.text === 'string') write(n.text);
    if (n.type === 'heading') write('\n' + '#'.repeat(Math.min(6,Math.max(1,Number(n.attrs?.level) || 2))) + ' ');
    if (n.type === 'listItem') write('- ');
    if (n.type === 'hardBreak') write('\n');
    if ((n.type === 'inlineCard' || n.type === 'blockCard') && typeof n.attrs?.url === 'string') links.push(n.attrs.url);
    if (Array.isArray(n.marks)) for (const m of n.marks) if (m?.type === 'link' && typeof m.attrs?.href === 'string') links.push(m.attrs.href);
    if (Array.isArray(n.content)) for (const child of n.content) walk(child,depth+1);
    if (['heading','paragraph','listItem','tableCell','tableRow','blockquote'].includes(n.type)) write('\n');
  }
  walk(value,0);
  return { text:out.join('').replace(/\n{3,}/g,'\n\n').trim(), links, truncated };
}

async function read(request, path, source) {
  const res=await request(path,{method:'GET',headers:{Accept:'application/json'}});
  if (!res.ok) throw new Error(source+' could not be read (HTTP '+res.status+'). Check permissions or choose a permitted source.');
  return res.json();
}

export async function loadIssue(requestJira, key, site) {
  if (!/^[A-Z][A-Z0-9_]*-\d+$/i.test(key)) throw new Error('Open SpecBridge from an issue in Jira.');
  const raw=await read(requestJira,'/rest/api/3/issue/'+encodeURIComponent(key)+'?fields=summary,description','Jira issue');
  const desc=adf(raw.fields?.description);
  let links=desc.links, warning;
  try {
    const remote=await read(requestJira,'/rest/api/3/issue/'+encodeURIComponent(key)+'/remotelink','Jira linked pages');
    if (Array.isArray(remote)) links=links.concat(remote.map(r=>r.object?.url).filter(Boolean));
  } catch { warning='Jira remote links could not be read. Description links and explicit page selection are still available.'; }
  const candidates=[...new Map(links.map(l=>confluencePage(l,site)).filter(Boolean).map(p=>[p.id,p])).values()].slice(0,20);
  return { key, title:String(raw.fields?.summary??key), text:desc.text, url:site+'/browse/'+key, candidates, warning, truncated:desc.truncated };
}

export async function loadPage(requestConfluence, selected, site) {
  const page=confluencePage(selected.url,site);
  if(!page || page.id!==selected.id) throw new Error('Use a same-site Confluence page URL.');
  const raw=await read(requestConfluence,'/wiki/api/v2/pages/'+page.id+'?body-format=atlas_doc_format','Confluence page');
  const body=raw.body?.atlas_doc_format?.value;
  const doc=typeof body==='string' ? JSON.parse(body) : body;
  if(!doc || typeof doc!=='object') throw new Error('Confluence did not return a readable page body.');
  const out=adf(doc);
  return { title:String(raw.title??'Confluence page'), text:out.text, url:page.url, kind:'live', version:raw.version?.number, truncated:out.truncated };
}
