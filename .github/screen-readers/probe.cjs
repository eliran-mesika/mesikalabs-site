const {voiceOver: reader, voiceOverKeyCodeCommands:k}=require('@guidepup/guidepup');
const {execFileSync}=require('node:child_process');
const {appendFileSync}=require('node:fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 try{
  await reader.start();
  for(const path of ['', 'he/', 'word-trail/','he/word-trail/']){
   const url='https://mesikalabs.com/'+path;
   execFileSync('open',['-a','Safari',url]);
   await wait(4800);
   async function action(a,fn){
    await wait(300);
    await fn();
    const speech=await reader.lastSpokenPhrase();
    const text=await reader.itemText();
    appendFileSync('announcements.jsonl',JSON.stringify({url,a,speech,text})+'\n');
    console.log(a,speech,text);
    return speech;
   }
   for(let i=0;i<4;i++){
    const s=await action('control',()=>reader.perform(k.findNextControl));
    if(/Accessibility|נגישות/.test(s))break;
   }
   await action('act',()=>reader.act());
   await action('describe',()=>reader.perform(k.describeItem));
   for (let a of ['Tab','Tab','Space','Space','Tab','Tab','Tab','Tab','Escape']) {
     await action(a,()=>reader.press(a));
   }
   await action('return',()=>reader.perform(k.describeItemWithKeyboardFocus));
   await reader.press('Command+w',{capture:false});
  }
 }finally{await reader.stop()}
})().catch(e=>{console.error(e);process.exitCode=1})
