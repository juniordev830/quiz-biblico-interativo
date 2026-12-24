import { readFileSync, writeFileSync } from 'node:fs';
const licenses = ['LICENSE', 'src/assets/DM-Sans-LICENSE.txt', ...['react','react-dom','scheduler'].map(name => 'node_modules/'+name+'/LICENSE')];
writeFileSync('dist/THIRD_PARTY_NOTICES.txt', licenses.map(path => '===== '+path+' =====\n'+readFileSync(path,'utf8')).join('\n\n'));
