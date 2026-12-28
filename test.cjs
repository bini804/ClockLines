const test = require('node:test');
const assert = require('node:assert/strict');
const {replay,relation,witness}=require('./engine.js');
const text='A send m\nB local x\nB recv m\nB send n\nC recv n\nC local end\nA local y';
const {events}=replay(text);
test('receive merges vectors and increments',()=>assert.deepEqual(events[2].v,[1,2,0]));
test('scalar clock follows messages',()=>assert.equal(events[4].time,4));
test('concurrent despite distinct logical times',()=>assert.equal(relation(events[5].v,events[6].v),'Concurrent'));
test('transitive path',()=>assert.deepEqual(witness(events,0,5),[0,2,3,4,5]));
test('undelivered sends',()=>assert.deepEqual(replay('A send m').pending,['m']));
test('prior snapshots stay immutable',()=>assert.deepEqual(events[0].v,[1,0,0]));
test('invalid messages',()=>{
  for(const s of ['A recv m','A send x\nA recv x','A send x\nB send x','A send y\nB recv y\nC recv y','A bad op'])
    assert.throws(()=>replay(s));
});
test('vectors agree with independent reachability for every pair',()=>{
  for(const a of events) for(const b of events) {
    const expected=a===b?'Same event':witness(events,a.i,b.i).length?'Before':
      witness(events,b.i,a.i).length?'After':'Concurrent';
    assert.equal(relation(a.v,b.v),expected);
  }
});
