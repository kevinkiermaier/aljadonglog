import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPublished } from '../src/lib/publication.mjs';

const post = (id, draft=false) => ({
  id, data:{ draft, pubDate:new Date('2026-12-27'), title:'주문 CSV에서 중복을 찾아 보세요' },
  body:'입력 주문번호 두 건 → 출력 중복 한 건. [근거](https://docs.python.org/3/) ![결과](/examples/result.svg) [연습 파일](/examples/orders.csv)'
});
const review = { result:'입력 주문번호 두 건 → 출력 중복 한 건', source:'https://docs.python.org/3/', visual:'/examples/result.svg', material:'/examples/orders.csv' };
const select = (posts, reviews={}) => selectPublished(posts, ['existing'], reviews).map(p=>p.id);
test('grandfather existing URLs, always respect drafts',()=>{
  assert.deepEqual(select([post('existing'),post('pending',true)],{pending:review}),['existing']);
  assert.deepEqual(select([post('existing',true)]),[]);
});
test('unreviewed batches stay out even with draft false',()=>{
  assert.deepEqual(select(Array.from({length:5},(_,i)=>post('batch-'+i))),[]);
});
test('reviewed posts require visible evidence and material',()=>{
  assert.deepEqual(select([post('ready')],{ready:review}),['ready']);
  for(const k of Object.keys(review)) {
    assert.throws(()=>select([post('bad')],{bad:{...review,[k]:'missing'}}));
  }
});
test('a fourth reviewed article on one KST day blocks the build',()=>{
  const posts=['a','b','c','d'].map(x=>post(x));
  posts[3].data.pubDate=new Date('2026-12-26T15:00:01Z');
  assert.throws(()=>select(posts,Object.fromEntries(posts.map(p=>[p.id,review]))));
});
