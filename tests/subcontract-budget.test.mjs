import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBudget,priceBudget,createSubcontractSnapshot,budgetCsv} from '../src/budget.mjs';
import {auditBudgetFinancials} from '../src/financial-audit.mjs';
import {budgetServiceDialog} from '../src/budget-ui.mjs';
import {createWorkOrder} from '../src/operations.mjs';
const snapshot=createSubcontractSnapshot({companyName:'CIVOLTEN'},6,30);
const item={id:'a',description:'Divisória drywall',source:'manual',unit:'m²',quantity:473,laborHours:0,directCost:0,contractorRate:40,contractorExtra:0};
const raw={title:'Proposta',customer:'Cliente',demo:false,commercial:{laborOnly:true},pricing:snapshot,items:[item]};
test('orçamento por empreitada sem funcionários, HH ou custo mensal',()=>{
 const b=validateBudget(raw),p=priceBudget(b);
 assert.equal(p.totalSale,2956250);assert.equal(p.totalCost,1892000);assert.equal(p.totalTax,177375);assert.equal(p.profit,886875);assert.equal(p.totalHours,0);assert.ok(auditBudgetFinancials(b).ok);
 assert.equal(priceBudget(JSON.parse(JSON.stringify(b))).totalSale,p.totalSale);assert.match(budgetCsv(b),/empreitada/);
});
test('outras despesas somadas uma única vez e múltiplos itens',()=>{
 const p=priceBudget({...raw,items:[{...item,quantity:100,contractorExtra:500},{...item,id:'b',quantity:100}]});
 assert.equal(p.totalCost,850000);assert.equal(p.rows[0].selling,703200);assert.equal(p.rows[1].selling,625000);
});
test('bloqueios de segurança para modalidades incompatíveis',()=>{
 assert.throws(()=>priceBudget({...raw,items:[{...item,contractorRate:0}]}));
 assert.throws(()=>priceBudget({...raw,commercial:{laborOnly:false}}));
 assert.throws(()=>priceBudget({...raw,pricing:{monthlyCostCents:100000,productiveHours:100,taxPct:6,marginPct:30}}));
 assert.throws(()=>createWorkOrder(raw,{},'00000000-0000-4000-8000-000000000001'),/empreitada/);
 assert.throws(()=>createSubcontractSnapshot({},'',30));assert.throws(()=>createSubcontractSnapshot({},70,30));
});
test('formulário por unidade não exige HH e preserva os campos de custo',()=>{
 const h=budgetServiceDialog(item,true,snapshot,'hours',true);
 assert.match(h,/name="contractorRate"/);assert.match(h,/name="contractorExtra"/);assert.match(h,/type="hidden" name="laborHours" value="0"/);
});
