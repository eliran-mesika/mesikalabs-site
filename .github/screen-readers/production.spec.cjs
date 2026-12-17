const {screenReaderTest:test}=require('@guidepup/playwright');
const {appendFileSync}=require('node:fs');
const {NVDAKeyCodeCommands}=require('@guidepup/guidepup');
test('Compare native focus restoration on the public menu',async({screenReader:reader,page})=>{
 test.setTimeout(420000);
 for(const mode of ['baseline','native-key','sibling','no-refocus','nonmodal','popover','inert','focus-first','close-click','without-skip-original-position','move-next','baseline']){
  await page.goto('https://mesikalabs.com/');
  await page.locator('#access-open').waitFor();
  await page.evaluate(mode=>{
   const b=document.querySelector('#access-open'),d=document.querySelector('#access-panel');
   if(mode==='sibling')b.after(d);
   if(mode==='no-refocus')b.focus=()=>{};
   if(mode==='nonmodal'||mode==='inert'){
    d.setAttribute('aria-modal','true');
    b.onclick=()=>{d.show(); if(mode==='inert')for(const x of document.body.children)if(x!==d)x.inert=true;};
    d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(mode==='inert')for(const x of document.body.children)x.inert=false;d.close();b.focus()}});
   }
   if(mode==='popover'){d.setAttribute('popover','auto');b.onclick=()=>{d.showPopover();d.setAttribute('open','');d.querySelector('button').focus()};}
   if(mode==='focus-first')d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();d.querySelector('button').focus();d.close()}});
   if(mode==='without-skip-original-position')document.querySelector('.access-skip').after(d);
   if(mode==='move-next')document.querySelector('header').after(d);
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
