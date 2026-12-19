import test from 'node:test';
import assert from 'node:assert/strict';
import {projectProfitability} from '../src/profitability.mjs';
import {profitabilityView} from '../src/profitability-ui.mjs';
const budget={id:'b',customer:'Cliente',title:'Obra',demo:false,pricing:{mode:'subcontract',taxPct:6,marginPct:30,companyName:'CIVOLTEN',capturedOn:'2026-12-19'},commercial:{laborOnly:true},items:[{id:'a',description:'Drywall',source:'manual',unit:'m²',quantity:473,laborHours:0,directCost:0,contractorRate:40,contractorExtra:0}]};
const c={id:'c',budget_id:'b',item_id:'a',quantity:100,unit:'m²',total_cents:450000};
test('custo negociado parcial substitui previsão e não duplica pagamento',()=>{
 const m={id:'m',contract_id:'c',quantity:100,status:'approved',amount_cents:450000};
 const l={id:'m',reference:'SUBMED:m',amount:4500,paidDate:'2026-12-19'};
 const p=projectProfitability([budget],[c],[m],[l]).totals;
 assert.equal(p.sale,2956250);assert.equal(p.expectedCrew,1942000);assert.equal(p.forecast,836875);assert.equal(p.paid,450000);assert.equal(p.open,0);
});
test('não soma propostas sem equipes no consolidado',()=>{
 const r=projectProfitability([budget]);assert.equal(r.projects[0].forecast,886875);assert.equal(r.totals.sale,0);
});
test('sinaliza dados inválidos e não mistura unidades',()=>{
 const r=projectProfitability([budget],[{...c,quantity:474}]);assert.equal(r.projects.length,0);assert.ok(r.warnings.length);
});
test('interface distingue previsão de caixa e escapa HTML',()=>{
 const h=profitabilityView([{...budget,title:'<script>'}],[c],[],[]);assert.doesNotMatch(h,/<script>/);assert.match(h,/Não é lucro realizado/);
});

test('rentabilidade exibe consumo de estoque separado do caixa e da projeção',()=>{
 const inventory={materials:[{id:'mat',name:'Cabo',unit:'m'}],materialMovements:[{materialId:'mat',workOrderId:'b',workOrderKind:'subcontract',type:'exit',quantity:-3,unitCost:10,workCostTotal:'30.00'}]};
 const h=profitabilityView([budget],[c],[],[],false,'',[],[],inventory);
 assert.match(h,/Custo de consumo líquido/);assert.match(h,/Cabo/);assert.match(h,/Custo de estoque separado do caixa/);
 const before=projectProfitability([budget],[c]).totals.forecast;
 assert.equal(before,836875);
});
