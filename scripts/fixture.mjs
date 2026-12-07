import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const sha = value => createHash('sha256').update(value).digest('hex');
const pkg = 'kariricode/fixture';
const version = 'snapshot-fixture';
const prefix = '/components/' + pkg + '/' + version + '/';
const identity = {package:pkg,version,revision:null,tag:null,artifactSha256:sha('synthetic fixture'),route:prefix};
const pages = [];
function add(path,kind,title,content,meta={}) {
  pages.push({route:{path:prefix+path,package:pkg,version,kind,title,source:null,sha256:null,line:null,locale:null,...meta},content});
}
add('','overview','Fixture component',{format:'navigation'});
add('api/','api','API',{format:'navigation'});
const architecture = {schemaVersion:'1.1',nodes:[{name:'Fixture\\Service',kind:'class',incoming:0,outgoing:0}],edges:[],cycles:[],namespaces:{nodes:[{name:'Fixture',incoming:0,outgoing:0,instability:null,abstractness:0,distance:null}],edges:[],cycles:[]}};
add('architecture/','architecture','Architecture',{format:'architecture',report:architecture});
add('traceability/','traceability','Traceability',{format:'traceability',report:{links:[]}});
add('evidence/','evidence','Evidence',{format:'evidence-index',sources:[]});
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aBfQAAAAASUVORK5CYII=','base64');
const english = '# Fixture guide\n\nSynthetic documentation. [Portuguese](README.pt-br.md).\n\n![Fixture pixel](docs/assets/pixel.png)\n';
const portuguese = '# Guia de exemplo\n\nDocumento sintético. [English](README.md).\n';
for (const [path,text,locale] of [['README.md',english,'en'],['README.pt-br.md',portuguese,'pt-BR']]) {
  add('documents/'+sha(path)+'/',locale==='en'?'overview':'translation',path,{format:'markdown',text},{source:path,sha256:sha(text),locale});
}
const bundle = {schemaVersion:'1.0',catalog:{schemaVersion:'1.0',passed:true,publicationRequired:false,components:[identity],routes:pages.map(p=>p.route)},pages,assets:[{path:'docs/assets/pixel.png',sha256:sha(png),extension:'png',base64:png.toString('base64')}],passed:true,issues:[]};
if (!process.argv[2]) throw Error('Expected output path');
await writeFile(process.argv[2],JSON.stringify(bundle),{flag:'wx'});
