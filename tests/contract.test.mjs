import test from 'node:test';
import assert from 'node:assert/strict';
import {actors as a,start,hash} from '../web/engine.mjs';
const x=hash('first'),y=hash('next'),zero='0x'+'0'.repeat(64);
const deny=async (vm,error,...args)=>{
 const n=vm.history.length;
 await assert.rejects(vm.send(...args),{message:error});
 assert.equal(vm.history.length,n);
};
test('Invalid configuration',async()=>{
 await assert.rejects(start('custody',[a[2],a[2]]),/BadRoute/);
});
test('Custody prevents skipped stages, stale receipts and replay',async()=>{
 const v=await start('custody');
 await deny(v,'WrongActor',1,'register',x);
 await v.send(0,'register',x);
 await v.send(0,'offer',x);
 await deny(v,'WrongActor',2,'respond',x,1,true);
 await v.send(0,'respond',x,1,false);
 await v.send(0,'offer',x);
 await deny(v,'StaleOffer',1,'respond',x,1,true);
 await v.send(1,'respond',x,2,true);
 await deny(v,'StaleOffer',1,'respond',x,2,true);
 await v.send(1,'offer',x);
 await v.send(2,'respond',x,3,true);
 await deny(v,'WrongStage',2,'offer',x);
 assert.deepEqual(await v.read('batches',x),[3n,false,3n]);
});
