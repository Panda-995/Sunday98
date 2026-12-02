'use strict';
/** Commit known configuration blocks, verifying every write and restoring the originals on failure. */
function commitBlocks(operations,{write,read,backup}) {
 const changed=operations.filter(o=>!o.original.equals(o.next));
 if(!changed.length)return {verified:true,changed:0,backup:null};
 const file=backup(Object.fromEntries(operations.map(o=>[o.name,o.original])));
 const attempted=new Set();
 try{for(const op of changed){attempted.add(op.name);write(op,op.next);if(!read(op).equals(op.next))throw Error('设备回读不一致：'+op.name);}}
 catch(error){let restored=true;for(const op of changed.filter(o=>attempted.has(o.name)))try{write(op,op.original);if(!read(op).equals(op.original))restored=false;}catch{restored=false;}const e=Error(error.message+(restored?'；本次更改已回退':'；恢复未确认，请保持连接并使用原始备份'));e.restored=restored;e.backup=file;throw e;}
 return {verified:true,changed:changed.length,backup:file};
}
module.exports={commitBlocks};
