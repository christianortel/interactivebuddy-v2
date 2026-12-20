// Inline the local scripts, styles and typefaces so file:// works with no server.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
const here=import.meta.dirname;
const read=name=>readFileSync(join(here,name),'utf8');
const css=read('style.css').replace(/url\("(fonts\/[^"]+)"\)/g,(_,path)=>
  'url("data:font/woff2;base64,'+readFileSync(join(here,path)).toString('base64')+'")');
const source=read('index.html');
const html=source.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>');
const licenses=['Nunito','Lilita'].map(font=>read('fonts/'+font+'.LICENSE')).join('\n\n');
const dest=join(here,'dist');
mkdirSync(dest,{recursive:true});
writeFileSync(join(dest,'Buddy Lab 2026.html'),html+'\n<!-- Font licenses\n'+licenses.replaceAll('--','- -')+'\n-->\n');
console.log('Built Buddy Lab 2026.html');
