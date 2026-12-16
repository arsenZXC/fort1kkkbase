const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:900,height:1100},deviceScaleFactor:+(process.argv[2]||2)});
await pg.goto('file://'+__dirname+'/doc.html');await pg.waitForFunction(()=>window.__done);await pg.evaluate(()=>document.fonts.ready);
const els=await pg.$$('.page');console.log('pages',els.length);
const fs=require('fs');fs.mkdirSync(__dirname+'/out',{recursive:true});
for(let i=0;i<els.length;i++)await els[i].screenshot({path:`${__dirname}/out/${String(i+1).padStart(2,'0')}.png`});
await b.close()})();
