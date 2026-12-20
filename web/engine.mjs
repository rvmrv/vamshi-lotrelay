import {createVM} from '@ethereumjs/vm';
import {createAddressFromString} from '@ethereumjs/util';
import {Interface,hexlify,getBytes,id,concat,keccak256} from 'ethers';
import builds from './generated.json' with {type:'json'};

export const actors=['11','22','33','44','55'].map(x=>'0x'+x.repeat(20));
export {id as hash,keccak256};
export const defaults={custody:actors.slice(1,3)};
export async function start(key,params=defaults[key]??[]){
 const vm=await createVM(),artifact=builds[key],abi=new Interface(artifact.abi);
 const caller=i=>createAddressFromString(actors[i]);
 const history=[];
 function check(res){
   const r=res.execResult;
   if(r.exceptionError){
     const reason=r.returnValue.length>=4?abi.parseError(hexlify(r.returnValue)):null;
     throw Error(reason?.name??r.exceptionError.error);
   }
   for(const [,topics,bytes] of r.logs??[]){
     const event=abi.parseLog({topics:topics.map(x=>hexlify(x)),data:hexlify(bytes)});
     history.push({name:event.name,args:Array.from(event.args),gas:r.executionGasUsed});
   }
   return r.returnValue;
 }
 const dep=await vm.evm.runCall({caller:caller(0),data:getBytes(concat([artifact.bytecode,abi.encodeDeploy(params)])),gasLimit:8000000n});
 check(dep);
 const to=dep.createdAddress;
 async function invoke(actor,method,args,read){
   const r=await vm.evm.runCall({caller:caller(actor),to,data:getBytes(abi.encodeFunctionData(method,args)),isStatic:read,gasLimit:2000000n});
   const decoded=abi.decodeFunctionResult(method,check(r));
   return decoded.length===1?decoded[0]:Array.from(decoded);
 }
 return {history,address:to.toString(),read:(m,...args)=>invoke(0,m,args,true),send:(i,m,...args)=>invoke(i,m,args,false)};
}
