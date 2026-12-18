import test from 'node:test';
import assert from 'node:assert/strict';
import {agreementCents,agreementInput,registerAgreement,eligibleItems} from '../src/agreements.mjs';
import {agreementDialog,agreementsView} from '../src/agreements-ui.mjs';
const id='00000000-0000-4000-8000-000000000001',tid='00000000-0000-4000-8000-000000000002';
const item={key:'x',budgetId:id,itemId:'a',project:'Obra A',description:'Drywall',unit:'m²',remaining:473,plannedRate:40};
const team={id:tid,name:'Equipe A',active:true,unit:'m²'};
const raw={itemKey:'x',teamId:tid,quantity:'473',rate:'40',start:'2026-12-18',end:'2027-01-31',acceptance:'Aceite escrito',scope:'Estrutura e placas'};
test('valor congelado por quantidade e centavos',()=>{
 const r=agreementInput(raw,[item],[team],id);assert.equal(r.total_cents,1892000);assert.equal(agreementCents('1,125','40'),4500);
 assert.equal(r.contractor_id,tid);assert.equal(r.budget_id,id);
});
test('limites, escopo, datas, equipe e unidade',()=>{
 for(const patch of [{quantity:474},{rate:0},{end:'2026-01-01'},{acceptance:''},{scope:''}])assert.throws(()=>agreementInput({...raw,...patch},[item],[team],id));
 assert.throws(()=>agreementInput(raw,[item],[{...team,unit:'m'}],id));
 assert.throws(()=>agreementInput(raw,[item],[{...team,active:false}],id));
});
test('insert vinculado à sessão e confirmação',async()=>{
 let sent;const client={auth:{getUser:async()=>({data:{user:{id}}})},from:()=>({insert:row=>{sent=row;return {select:()=>({single:async()=>({data:{id}})})}}})};
 await registerAgreement(client,id,agreementInput(raw,[item],[team],id));assert.equal(sent.user_id,id);assert.equal(sent.total_cents,undefined);
 await assert.rejects(()=>registerAgreement(client,tid,{}),/Sessão/);
});
test('saldo calculado e interface segura',()=>{
 const budget={id,customer:'Cliente',title:'Obra',demo:false,pricing:{mode:'subcontract',taxPct:6,marginPct:30,companyName:'CIVOLTEN',capturedOn:'2026-12-18'},commercial:{laborOnly:true},items:[{id:'a',description:'Drywall',source:'manual',unit:'m²',quantity:473,laborHours:0,directCost:0,contractorRate:40,contractorExtra:0}]};
 assert.equal(eligibleItems([budget],[{budget_id:id,item_id:'a',quantity:100}])[0].remaining,373);
 assert.match(agreementDialog([item],[team]),/agreement-form/);assert.doesNotMatch(agreementsView([{project:'<script>',total_cents:1}]),/<script>/);
});
