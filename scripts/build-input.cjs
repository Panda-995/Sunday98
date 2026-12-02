'use strict';
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),compiler=path.join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');
if(!fs.existsSync(compiler))throw Error('需要 Windows .NET Framework 4.x C# 编译器');
execFileSync(compiler,['/nologo','/optimize+','/platform:x64','/target:exe','/reference:System.Windows.Forms.dll','/out:'+path.join(root,'src/native/Sunday98.Input.exe'),path.join(root,'src/native/KeyboardInput.cs')],{stdio:'inherit',windowsHide:true});
console.log(execFileSync(path.join(root,'src/native/Sunday98.Input.exe'),['--self-test'],{encoding:'utf8',windowsHide:true}).trim());
