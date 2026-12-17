const {screenReaderTest:test}=require('@guidepup/playwright');
const {appendFileSync}=require('node:fs');
const {NVDAKeyCodeCommands}=require('@guidepup/guidepup');
test('Compare native focus restoration on the public menu',async({screenReader:reader,page})=>{
 test.setTimeout(420000);
 for(const mode of ['baseline','explicit-modal','delay','delay300','prevent','hidden','native-trigger','manual-focus','return-before','nonmodal','baseline']){
  await page.goto('https://mesikalabs.com/');
  await page.locator('#access-open').waitFor();
  await page.evaluate(mode=>{
   const b=document.querySelector('#access-open'),d=document.querySelector('#access-panel');
   if(mode==='explicit-modal') d.setAttribute('aria-modal','true');
   if(mode.startsWith('delay')||mode==='prevent')d.addEventListener('cancel',e=>{
     e.preventDefault();if(mode==='prevent')d.close();else setTimeout(()=>d.close(),mode==='delay'?50:300);
   });
   if(mode==='native-trigger')b.onclick=()=>{b.focus();setTimeout(()=>d.showModal(),150)};
   if(mode==='manual-focus')b.onclick=()=>{d.showModal();d.querySelector('button').focus()};
   if(mode==='return-before')d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();d.close();b.focus()}});
   if(mode==='nonmodal'||mode==='hidden'){
     d.setAttribute('aria-modal','true');
     const siblings=[...document.body.children].filter(x=>x!==d);
     b.onclick=()=>{d.show();if(mode==='hidden')siblings.forEach(x=>x.setAttribute('aria-hidden','true'))};
     d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(mode==='hidden')siblings.forEach(x=>x.removeAttribute('aria-hidden'));d.close();b.focus()}});
   }
  },mode);
  const trigger=page.locator('#access-open');
  for(let i=0;i<14&&!await trigger.evaluate(e=>e===document.activeElement);i++)await page.keyboard.press('Tab');
  await page.waitForTimeout(450);
  await reader.perform(NVDAKeyCodeCommands.reportCurrentFocus);
  await reader.press('Enter');await page.waitForTimeout(600);
  if(mode!=='close-click')for(let i=0;i<6;i++)await page.keyboard.press('Tab');
  await page.waitForTimeout(400);
  await reader.clearSpokenPhraseLog();
  if(mode==='native-key')await page.keyboard.press('Escape');else await reader.press(mode==='close-click'?'Enter':'Escape');
  await page.waitForTimeout(650);
  const speech=await reader.spokenPhraseLog();
  const actual=await page.evaluate(()=>document.activeElement.id);
  await reader.perform(NVDAKeyCodeCommands.reportCurrentFocus);
  const row={mode,speech,actual,final:await reader.lastSpokenPhrase()};
  appendFileSync('announcements.jsonl',JSON.stringify(row)+'\n');
 }
});
