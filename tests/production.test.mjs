import test from 'node:test';
import assert from 'node:assert/strict';
import {productionSummary,productionInput,decideProduction} from '../src/production.mjs';
import {productionCard} from '../src/production-ui.mjs';
const id='00000000-0000-4000-8000-000000000001',mid='00000000-0000-4000-8000-000000000002';
const c={id,quantity:473,unit:'m²'};
const approved={id:mid,contract_id:id,quantity:100,status:'approved',amount_cents:400000};
test('aprovação, pagamento e saldo não duplicam despesas',()=>{
 const rows=[approved,{contract_id:id,quantity:50,status:'draft'},{contract_id:id,quantity:20,status:'rejected'}];
 const p=productionSummary(c,rows,[{id:mid,reference:'SUBMED:'+mid,amount:4000,paidDate:'2026-12-19'}]);
 assert.equal(p.remaining,323);assert.equal(p.approved,100);assert.equal(p.due,400000);assert.equal(p.paid,400000);assert.equal(p.open,0);
 assert.equal(productionSummary(c,rows,[]).open,400000);
 assert.match(productionCard(c,rows,[]),/Financeiro/);
});
test('valida quantidade e evidência',()=>{
 const raw={quantity:'100',workDate:'2026-01-01',evidence:'Conferido'};
 assert.equal(productionInput(raw,c,[],mid).quantity,100);
 assert.throws(()=>productionInput({...raw,quantity:474},c,[],mid));
 assert.throws(()=>productionInput({...raw,evidence:''},c,[],mid));
});
test('decisão condicionada ao estado anterior e à conta',async()=>{
 let patch,filters=[];const q={eq:(...a)=>{filters.push(a);return q},select:()=>({single:async()=>({data:{id:mid}})})};
 const client={auth:{getUser:async()=>({data:{user:{id}}})},from:()=>({update:p=>{patch=p;return q}})};
 await decideProduction(client,id,mid,'approved','2026-12-19');
 assert.deepEqual(patch,{status:'approved',due_date:'2026-12-19'});assert.deepEqual(filters.at(-1),['status','draft']);
 await assert.rejects(()=>decideProduction(client,id,mid,'rejected',null,''));
});
