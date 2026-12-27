import assert from 'node:assert/strict'
import {tally} from './vote.mjs'
const day='2026-12-26'
function vote(number,id,w){
  return {number,user:{id,type:'User'},created_at:day+'T12:00:00Z',title:'BEYOND vote / '+w}
}
const votes=[vote(1,1,'Mars'),vote(2,2,'Europa'),vote(3,1,'Titan'),
  vote(4,3,'Sun'),{...vote(5,4,'Titan'),pull_request:{}},
  {...vote(6,5,'Titan'),user:{type:'Bot'}}]
assert.deepEqual(tally(votes,day),[])
assert.deepEqual(tally(votes.reverse(),'2026-12-27'),[{day,winner:'Europa',votes:2}])
assert.deepEqual(tally([...votes,vote(7,6,'Titan')],'2026-12-27'),[{day,winner:'Titan',votes:3}])
