'use strict';
const fs=require('node:fs');const path=require('node:path');const {execFileSync}=require('node:child_process');const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),pkg=require('../package.json');
execFileSync(process.execPath,[path.join(root,'scripts/build-input.cjs')],{stdio:'inherit',windowsHide:true});const out=path.resolve(root,'..','Sunday98-Portable-v'+pkg.version);
const existing=fs.existsSync(path.join(out,'Sunday98.exe'));if(existing&&!process.argv.includes('--refresh'))throw Error('目标版本已存在，请更换版本号，或用 --refresh 更新本地构建');
function copy(source,target){const stat=fs.lstatSync(source);if(stat.isDirectory()){fs.mkdirSync(target,{recursive:true});for(const name of fs.readdirSync(source))copy(path.join(source,name),path.join(target,name));}else if(stat.isFile()){fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target);}else throw Error('不支持的文件类型：'+source);}
if(!existing){
  const electronExecutable=require('electron');
  copy(path.dirname(electronExecutable),out);
  fs.renameSync(path.join(out,path.basename(electronExecutable)),path.join(out,'Sunday98.exe'));
}
const resource=path.join(out,'resources/app');fs.mkdirSync(resource,{recursive:true});copy(path.join(root,'src'),path.join(resource,'src'));
fs.writeFileSync(path.join(resource,'package.json'),JSON.stringify({name:pkg.name,productName:'Sunday98',version:pkg.version,main:pkg.main,dependencies:pkg.dependencies},null,2));
const deps=execFileSync('npm.cmd',['ls','--omit=dev','--all','--parseable'],{cwd:root,encoding:'utf8',shell:true,windowsHide:true}).trim().split(/\r?\n/).slice(1);
for(const dep of deps){const relative=path.relative(path.join(root,'node_modules'),dep);if(relative.startsWith('..')||path.isAbsolute(relative))throw Error('依赖路径不在项目中');copy(dep,path.join(resource,'node_modules',relative));}
fs.mkdirSync(path.join(out,'data'),{recursive:true});fs.copyFileSync(path.join(root,'README.md'),path.join(out,'使用说明.md'));
const files=[];function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())scan(p);else files.push({file:path.relative(out,p),bytes:fs.statSync(p).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')});}}scan(out);
const artifacts=path.join(root,'artifacts');
fs.mkdirSync(artifacts,{recursive:true});
fs.writeFileSync(path.join(artifacts,'package-manifest.json'),JSON.stringify({version:pkg.version,files,totalBytes:files.reduce((n,f)=>n+f.bytes,0)},null,2));console.log(JSON.stringify({folder:out,files:files.length,megabytes:Math.round(files.reduce((n,f)=>n+f.bytes,0)/1048576)}));
