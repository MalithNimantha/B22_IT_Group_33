import { Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { type M01World, state, note } from './batch_01_helpers';
import { uiCheck } from './batch_04_ui_helpers';

function yellow(css: string | null): boolean {
  const m = css?.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return false;
  const [r,g,b] = m.slice(1).map(Number);
  return r >= 220 && g >= 180 && b <= 220 && r > b + 20;
}
Then('M01-UI-009 checks redirect and exact notification', async function (this: M01World) {
  const s = state(this);
  uiCheck(this,'4.1','/admin/sales',s.values.url,s.values.url === '/admin/sales');
  uiCheck(this,'4.2','Sale completed successfully',s.values.toastText,
    s.values.toastVisible && s.values.toastText === 'Sale completed successfully');
  await finish(this,'M01-UI-009');
});
Then('M01-UI-010 checks Sales List navigation', async function (this: M01World) {
  const actual = state(this).values.url;
  uiCheck(this,'1.1','/admin/sales',actual,actual === '/admin/sales');
  await finish(this,'M01-UI-010');
});
Then('M01-UI-011 checks the default quantity', async function (this: M01World) {
  const actual = state(this).values.quantity;
  uiCheck(this,'1.1','1',actual,actual === '1');
  await finish(this,'M01-UI-011');
});
Then('M01-UI-012 checks the rendered total price', async function (this: M01World) {
  const s = state(this);
  const body = s.values.buyBody as string;
  const actual = body.match(/Total Price\s*(?:Rs\.?\s*)?([0-9,]+\.[0-9]{2})/)?.[1] ?? null;
  uiCheck(this,'1.1','1,500.00',actual,
    s.values.initialQuantity === '1' && actual === '1,500.00');
  await finish(this,'M01-UI-012');
});
Then('M01-UI-013 checks yellow banner and disabled purchase', async function (this: M01World) {
  const s = state(this);
  uiCheck(this,'1.1',{text:'This plant is out of stock',color:'yellow',insideCard:true},
    {text:s.values.bannerText,color:s.values.bannerColor,parentColor:s.values.bannerParentColor,
      insideCard:s.values.bannerInsideCard},
    s.values.bannerVisible && s.values.bannerText === 'This plant is out of stock' &&
    s.values.bannerInsideCard && (yellow(s.values.bannerColor) || yellow(s.values.bannerParentColor)));
  uiCheck(this,'1.2',true,s.values.purchaseDisabled,s.values.purchaseDisabled === true);
  await finish(this,'M01-UI-013');
});
Then('M01-UI-014 checks not-found message and Back to Catalog', async function (this: M01World) {
  const s = state(this);
  uiCheck(this,'1.1',true,s.values.notFoundVisible,s.values.notFoundVisible === true);
  const back = { visible: s.values.backVisible, enabled: s.values.backEnabled,
    href: s.values.backHref, className: s.values.backClass };
  uiCheck(this,'1.2','Visible actionable button-styled Back to Catalog link to /client/plants',
    back, back.visible === true && back.enabled === true && back.href === '/client/plants' &&
      typeof back.className === 'string' && back.className.split(/\s+/).includes('btn'));
  await finish(this,'M01-UI-014');
});
Then('M01-UI-015 checks redirect and exact notification', async function (this: M01World) {
  const s = state(this);
  uiCheck(this,'2.1','/client/purchases',s.values.url,s.values.url === '/client/purchases');
  uiCheck(this,'2.2','Purchase completed successfully.',s.values.toastText,
    s.values.toastVisible && s.values.toastText === 'Purchase completed successfully.');
  await finish(this,'M01-UI-015');
});
Then('M01-UI-016 checks the stock checkpoint and stale-page rejection', async function (this: M01World) {
  const s = state(this), body = s.values.aBody as string;
  uiCheck(this,'4.1',{url:'/client/purchases',message:'Purchase completed successfully.'},
    {url:s.values.bRedirect,visible:s.values.bToast},
    s.values.bRedirect === '/client/purchases' && s.values.bToast === true);
  uiCheck(this,'5.1',2,s.values.stockCheckpoint,s.values.stockCheckpoint === 2 && s.values.bRenderedStockTwo === true);
  uiCheck(this,'7.1','/client/plants/'+s.values.plant.id+'/buy',s.values.aPath,
    s.values.aPath === '/client/plants/'+s.values.plant.id+'/buy');
  uiCheck(this,'7.2','Only 2 items available in stock',body,
    s.values.aAlertVisible === true && body.includes('Only 2 items available in stock'));
  uiCheck(this,'7.3',2,{serverStock:s.values.aStock,renderedBody:body},
    s.values.aStock === 2 && s.values.aRenderedStockTwo === true);
  await finish(this,'M01-UI-016');
});
async function finish(w:M01World,id:string):Promise<void>{
  const checks=state(w).checks;
  await note(w,{caseId:id,assertionResults:checks});
  assert.ok(checks.length>0,'No UI assertions evaluated');
  assert.ok(checks.every(x=>x.passed),id+' failed UI assertions: '+checks.filter(x=>!x.passed).map(x=>x.id).join(', '));
}
