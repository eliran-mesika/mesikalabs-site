const {voiceOver: reader, voiceOverKeyCodeCommands:k}=require('@guidepup/guidepup');
const {execFileSync}=require('node:child_process');
const {appendFileSync}=require('node:fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 try{
  await reader.start();
  for(const path of ['', 'he/']){
   const url='https://auratv.mesikalabs.com/'+path;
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
   for (let i=0;i<5;i++) {
     const spoken=await action('next',()=>reader.perform(k.findNextControl));
     if (/High contrast|ניגודיות/.test(spoken)) {
       await action('on',()=>reader.act());
       await action('off',()=>reader.act());
     }
   }
   await action('link',()=>reader.nextLink());
   for (let i=0;i<8;i++) {
     const spoken=await action('prev',()=>reader.perform(k.findPreviousControl));
     if (/Close|סגירה/.test(spoken)) {
       await action('close',()=>reader.act());
       break;
     }
   }
   await action('return',()=>reader.perform(k.describeItemWithKeyboardFocus));
   await reader.press('Command+w',{capture:false});
  }
 }finally{await reader.stop()}
})().catch(e=>{console.error(e);process.exitCode=1})
