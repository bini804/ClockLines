'use strict';
function replay(text) {
  const rows=text.trim().split(/\n/).filter(s=>s.trim()).map(s=>s.trim().split(/\s+/));
  const nodes=Array.from(new Set(rows.map(r=>r[0])));
  if(!rows.length||rows.length>80||nodes.length>8)
    throw Error('Enter 1–80 events on up to eight processes.');
  const clocks=nodes.map(()=>({time:0,v:nodes.map(()=>0),last:null}));
  const events=[],sent=new Map(),arcs=[];
  const valid=x=>typeof x==='string'&&/^[\w-]{1,8}$/.test(x);
  for(const [i,[node,op,id,...extra]] of rows.entries()) {
    if(!valid(node)||!valid(id)||extra.length||!['send','recv','local'].includes(op))
      throw Error('Check event '+(i+1)+'. Use process, operation and label.');
    const lane=nodes.indexOf(node),c=clocks[lane];
    const parents=c.last===null?[]:[c.last];
    if(op==='send') {
      if(sent.has(id)) throw Error('Duplicate send '+id+'.');
      sent.set(id,i);
    } else if(op==='recv') {
      const src=events[sent.get(id)];
      if(!src||src.delivered||src.node===node) throw Error('Event '+(i+1)+' needs an unused send from another process.');
      src.delivered=true;
      parents.push(src.i);
      arcs.push({from:src.i,to:i,id});
      c.time=Math.max(c.time,src.time);
      c.v=c.v.map((n,j)=>Math.max(n,src.v[j]));
    }
    c.time++;
    c.v[lane]++;
    c.last=i;
    events.push({i,node,lane,op,id,parents,time:c.time,v:c.v.slice()});
  }
  return {nodes,events,arcs,pending:events.filter(e=>e.op==='send'&&!e.delivered).map(e=>e.id)};
}

function relation(a,b) {
  const less=a.some((x,i)=>x<b[i]),greater=a.some((x,i)=>x>b[i]);
  return less&&greater?'Concurrent':less?'Before':greater?'After':'Same event';
}

// Search the actual local and message dependencies for a causal witness.
function witness(events,from,to) {
  const queue=[to],next=new Map([[to,null]]);
  for(const i of queue) {
    if(i===from) {
      const chain=[];
      for(let j=i;j!==null;j=next.get(j)) chain.push(j);
      return chain;
    }
    for(const parent of events[i].parents) {
      if(next.has(parent)) continue;
      queue.push(parent);
      next.set(parent,i);
    }
  }
  return [];
}
if(typeof module!=='undefined') module.exports={replay,relation,witness};
