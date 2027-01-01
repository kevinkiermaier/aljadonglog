import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPublished } from '../src/lib/publication.mjs';

const post = (id, draft=false) => ({
  id, data:{ draft, pubDate:new Date('2026-12-27'), title:'주문 CSV에서 중복을 찾아 보세요' },
  body:'입력 주문번호 두 건 → 출력 중복 한 건. [근거](https://docs.python.org/3/) ![결과](/examples/result.svg) [연습 파일](/examples/orders.csv) ' + '주문번호와 입금번호를 나눠 확인하는 설명 문단입니다. '.repeat(120)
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
test('reviewed posts must be long enough outside code blocks',()=>{
  const short = post('short'); short.body = review.result + ' ' + review.source + ' ![결과](' + review.visual + ') [연습 파일](' + review.material + ')';
  assert.throws(()=>select([short],{short:review}), /shorter/);
  const codeOnly = post('code'); codeOnly.body = short.body + '\n```python\n' + 'x = 1\n'.repeat(900) + '```\n';
  assert.throws(()=>select([codeOnly],{code:review}), /shorter/);
});
test('production log wording blocks a reviewed release',()=>{
  for (const phrase of ['오늘 5편을 쓰기 전', '매일 3편 발행', '예약 실행 09:00', '5차 5편 발행']) {
    const p = post('log'); p.body += ' ' + phrase;
    assert.throws(()=>select([p],{log:review}), /Production log/);
  }
  const titled = post('titled'); titled.data.title = '매일 5편 점검';
  assert.throws(()=>select([titled],{titled:review}), /Production log/);
});
test('grandfathered URLs are not re-checked for length or wording',()=>{
  const old = post('existing'); old.body = '오늘 5편'; 
  assert.deepEqual(select([old]),['existing']);
});
