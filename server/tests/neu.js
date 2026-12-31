// Vor jeder Veröffentlichung: Hat docs/ sich gegenüber main geändert, braucht docs/neu.json eine neue Kennung und einen Text. Beides geht als Mitteilung an alle.
const fs=require('fs'),cp=require('child_process'),R=require('path').join(__dirname,'../..');
const ok=(n,c)=>{console.log(c?'ok  ':'FEHLER',n);if(!c)process.exitCode=1},git=(...a)=>{try{return cp.execFileSync('git',['-C',R,...a],{stdio:['ignore','pipe','ignore']}).toString()}catch(e){return''}};
const n=JSON.parse(fs.readFileSync(R+'/docs/neu.json','utf8')),app=/const NEU = '([^']*)'/.exec(fs.readFileSync(R+'/docs/index.html','utf8'))[1];
ok('Kennung gültig und in index.html gleich',/^[0-9a-z-]{1,24}$/.test(n.id)&&n.id===app);
ok('Text: 10 bis 160 Zeichen',typeof n.text==='string'&&n.text.length>=10&&n.text.length<=160);
ok('Englischer Text: 10 bis 160 Zeichen',typeof n.en==='string'&&n.en.length>=10&&n.en.length<=160);
const alt=git('show','origin/main:docs/neu.json');ok('neue Kennung und neuer Text, wenn docs/ geändert ist',!alt||!git('diff','--name-only','origin/main','--','docs').trim()||(JSON.parse(alt).id!==n.id&&JSON.parse(alt).text!==n.text));
