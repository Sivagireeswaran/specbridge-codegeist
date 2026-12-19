import test from 'node:test';
import assert from 'node:assert/strict';
import {mount} from '../web/app.js';
import {issue,conflict,aligned} from '../web/fixtures.js';

class Element {
  constructor(value='') {
    this.value=value;this.children=[];this.handlers={};
    this.classList={ toggle(){} };
  }
  addEventListener(type,fn){this.handlers[type]=fn;}
  emit(type){return this.handlers[type]({target:this});}
  replaceChildren(...values){this.children=values;}
  append(...values){this.children.push(...values);}
  get firstElementChild(){return this.children[0];}
  removeAttribute(name){delete this[name];}
  text(){return (this.textContent??'')+this.children.map(x=>x.text()).join('');}
}

test('changing the selected Confluence link cannot let an earlier fetch overwrite the new source', async ()=>{
  const nodes={};
  const previous=globalThis.document;
  globalThis.document={
    getElementById:id=>nodes[id]??=new Element(),
    createElement:()=>new Element(),
    createTextNode:value=>Object.assign(new Element(),{textContent:value}),
  };
  let resolveOld;
  const old=new Promise(resolve=>{resolveOld=resolve;});
  const selected='https://example.atlassian.net/wiki/pages/viewpage.action?pageId=43';
  try{
    mount({
      issue:async()=>issue,
      spec:async source=>source.id==='42' ? old : {...aligned,url:selected,title:'Current selected source'},
    });
    await Promise.resolve();
    const {linked,pageUrl,fetchPage,doc,verdict}=nodes;
    linked.value=conflict.url;linked.emit('change');
    assert.equal(pageUrl.value,conflict.url);
    const stale=fetchPage.emit('click');
    assert.equal(fetchPage.disabled,true);
    linked.value=selected;linked.emit('change');
    assert.equal(pageUrl.value,selected);
    assert.equal(fetchPage.disabled,false);
    await fetchPage.emit('click');
    assert.match(doc.text(),/Current selected source/);
    resolveOld(conflict);
    await stale;
    assert.match(doc.text(),/Current selected source/);
    assert.doesNotMatch(doc.text(),/Checkout retry specification v1/);
    assert.equal(verdict.textContent,'Ready for human review');
  } finally {globalThis.document=previous;}
});
