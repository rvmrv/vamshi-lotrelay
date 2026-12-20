import fs from 'node:fs';
import solc from 'solc';
import {build} from 'esbuild';
import {catalog} from './catalog.mjs';
import {createHash} from 'node:crypto';
const sources={};
for(const [key,name] of catalog){
 const path='projects/'+key+'/'+name+'.sol';
 sources[path]={content:fs.readFileSync(path,'utf8')};
}
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{evmVersion:'cancun',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}),{import:path=>{
 if(!path.startsWith('@openzeppelin/contracts/')||path.includes('..'))return {error:'Disallowed import'};
 return {contents:fs.readFileSync('node_modules/'+path,'utf8')};
}}));
for(const err of out.errors||[]){console.log(err.formattedMessage);if(err.severity==='error')process.exit(1)}
const artifacts={};
for(const [key,name] of catalog){
 const a=out.contracts['projects/'+key+'/'+name+'.sol'][name];
 artifacts[key]={abi:a.abi,bytecode:'0x'+a.evm.bytecode.object};
}
fs.writeFileSync('web/generated.json',JSON.stringify(artifacts));
console.log(solc.version(),Object.keys(artifacts));
if(fs.existsSync('web/ui.mjs')){
 const js=(await build({entryPoints:['web/ui.mjs'],bundle:true,write:false,minify:true,platform:'browser',format:'iife',target:'es2022',legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}})).outputFiles[0].contents;
 const css=fs.readFileSync('web/site.css');
 const digest=b=>createHash('sha384').update(b).digest('base64');
 fs.mkdirSync('dist',{recursive:true});
 const write=(path,s)=>fs.writeFileSync('dist/'+path,s);
 write('app.js',js);write('site.css',css);write('mark.svg',fs.readFileSync('web/mark.svg'));
 write('index.html',fs.readFileSync('web/index.html','utf8').replace('JS_HASH',digest(js)).replace('CSS_HASH',digest(css)));
 const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));let notes='';
 for(const dir of Object.keys(lock.packages).sort()){
   if(!dir||!fs.existsSync(dir+'/package.json')||dir.includes('@esbuild/'))continue;
   const p=JSON.parse(fs.readFileSync(dir+'/package.json','utf8'));
   const file=fs.readdirSync(dir).find(f=>/^licen[cs]e(\\.txt|\\.md)?$/i.test(f));
   notes+='\n'+p.name+' '+p.version+' '+p.license+'\n'+(file?fs.readFileSync(dir+'/'+file,'utf8'):'https://www.npmjs.com/package/'+p.name)+'\n';
 }
 write('credits.txt',notes);
}
