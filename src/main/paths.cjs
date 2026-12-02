'use strict';
const fs=require('node:fs'),path=require('node:path');
function storagePaths({packaged,execPath,root,localAppData,appData,override}){
 const installed=!!packaged&&fs.existsSync(path.join(path.dirname(execPath),'installed.json'));
 const dataDir=override||(installed?path.join(localAppData||appData,'Sunday98','data'):path.join(packaged?path.dirname(execPath):root,packaged?'data':'.data'));
 return {dataDir,installationMode:installed?'installed':'portable'};
}
module.exports={storagePaths};
