"""Settings and inventory regressions using the original UI and local resources."""
import os, shutil, runpy
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; op=runpy.run_path(str(root/'tools/browser-harness.py'))['open_page']
def clean(q,s):
 assert not s['errors'] and not s['consoleErrors'] and not s['missing'],{k:v for k,v in s.items() if k!='served'}
 assert not q.evaluate('oreui.log.some(e=>e.event==="core:exception")')
def click(q,c,i,**kwargs):
 q.locator(f'[data-container="{c}"][data-index="{i}"]').filter(visible=True).first.click(timeout=5000,**kwargs);q.wait_for_timeout(180)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 q,s=op(b,'index.html','/oreui-settings/video',storage={})
 print('settings',q.locator('#root').inner_text()[:1300],flush=True)
 assert '垂直同步' in q.locator('#root').inner_text();q.locator('[data-testid="settings-switch-browser.video.vsync"]').filter(visible=True).first.click();q.wait_for_timeout(300);assert not q.evaluate('oreui.previewSettings.get("browser.video.vsync").value');clean(q,s);q.close();print('PASS expanded video toggle',flush=True)
 for tab in ['general','audio','accessibility','keyboardAndMouse','controller','touch','storage','profile','language']:
  q,s=op(b,'index.html','/oreui-settings/'+tab,storage={});clean(q,s);print('PASS settings tab',tab,q.locator('#root').inner_text()[-140:].replace('\n',' | '),flush=True);q.close()
 q,s=op(b,'gameplay-solid.html','/gameplay/inventory',storage={})
 print('recipe ids',q.evaluate('oreui.previewInventory.recipes.map(r=>r[0])'),flush=True)
 assert q.evaluate('oreui.previewInventory.slot(29,5).itemId')=='oak_log'
 click(q,29,5);click(q,13,0);assert q.evaluate('oreui.previewInventory.slot(14,0).amount')==4
 click(q,13,0);click(q,29,5) # restore material to backpack
 click(q,29,5,button='right');click(q,13,0,button='right');click(q,29,5);click(q,14,0);assert q.evaluate('oreui.previewInventory.slot(59,0).itemId')=='oak_planks';assert q.evaluate('oreui.previewInventory.slot(13,0).amount')==0
 click(q,29,11);click(q,29,9);click(q,6,0);assert q.evaluate('oreui.previewInventory.slot(6,0).itemId')=='iron_helmet';assert not q.evaluate('oreui.getModel("inventoryModel").info.shouldHelmetIconBeVisible')
 click(q,29,0,modifiers=['Shift']);assert q.evaluate('oreui.previewInventory.slot(28,0).amount')==40
 print('PASS manual crafting, armor, shift transfer',flush=True)
 q.locator('mc-recipebook-open-close-toggle').filter(visible=True).first.click();q.wait_for_timeout(700);print('book',q.evaluate('oreui.getModel("recipeBookModel")'),flush=True);print('recipe slots',q.locator('[data-container="21"]').count(),flush=True);print('missing',q.evaluate('Array.from(oreui.missing).slice(-20)'),flush=True);assert q.evaluate('oreui.getModel("recipeBookModel").open');assert q.locator('[data-container="21"]').filter(visible=True).count()>0;# Original recipe selection fills the grid; clicking its output consumes the input.
 click(q,21,0);assert q.evaluate('oreui.previewInventory.slot(13,0).itemId')=='oak_log';click(q,14,0);assert q.evaluate('oreui.previewInventory.slot(59,0).amount')==4
 # Original tab index selects the construction category.
 q.locator('mc-recipebook-tabs .tabWrapper').filter(visible=True).nth(1).click();q.wait_for_timeout(300);assert q.evaluate('oreui.getModel("recipeBookModel").selectedTab')==2
 # Search and craftable filter use the original registered commands; select a recipe by name.
 q.locator('mc-recipebook-tabs .tabWrapper').filter(visible=True).first.click();q.wait_for_timeout(200)
 q.locator('mc-recipebook-search input').filter(visible=True).first.fill('木棍');q.wait_for_timeout(300)
 assert q.evaluate('oreui.getModel("recipeBookModel").searchString')=='木棍';assert q.evaluate('oreui.getModel("recipeBookContainerItemsModel").slotCount')==1
 clean(q,s);q.close();print('PASS original recipe book selection and search',flush=True)
 for actor in ['hopper','dispenser','furnace','workbench','anvil','loom']:
  q,s=op(b,'gameplay-solid.html','/gameplay/block-actors/'+actor,storage={});print(actor, 'visible slots',q.locator('[data-container]').filter(visible=True).count(), 'missing',q.evaluate('Array.from(oreui.missing).slice(-10)'),flush=True);clean(q,s)
  if actor=='furnace':
   click(q,29,1);click(q,25,0);click(q,29,8);click(q,24,0);q.wait_for_timeout(3100);assert q.evaluate('oreui.previewInventory.slot(26,0).amount')>=1;click(q,26,0);assert q.evaluate('oreui.previewInventory.slot(59,0).itemId')=='stone';print('PASS furnace input, fuel, result',flush=True)
  q.close()
 b.close()
