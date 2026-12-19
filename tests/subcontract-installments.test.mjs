import test from 'node:test';
import assert from 'node:assert/strict';
import {splitCents,isOrderReceipt,installmentInput} from '../src/subcontract-installments.mjs';
import {projectCashSummary,availableCashEntries} from '../src/project-cash.mjs';
const id='00000000-0000-4000-8000-000000000001';
const b={id,customer:'Cliente',title:'Obra',demo:false,pricing:{mode:'subcontract',taxPct:6,marginPct:30,companyName:'CIVOLTEN',capturedOn:'2026-12-19'},commercial:{laborOnly:true},items:[{id:'a',description:'Drywall',source:'manual',unit:'m²',quantity:473,laborHours:0,directCost:0,contractorRate:40,contractorExtra:0}]};
test('divide centavos sem perda',()=>{assert.deepEqual(splitCents(2956250,3),[985417,985417,985416]);assert.throws(()=>splitCents(100,25));});
test('valida ordem e confirmação',()=>{const o={budget_id:id,status:'issued',accepted_on:'2026-12-19'},raw={count:'3',firstDue:'2027-01-31',confirmed:'on'};assert.equal(installmentInput(b,o,raw).count,3);assert.throws(()=>installmentInput(b,o,{...raw,count:'1'}));assert.throws(()=>installmentInput(b,o,{...raw,confirmed:''}));});
test('parcelas entram no caixa uma única vez',()=>{const rows=[{id:'p1',kind:'income',reference:'SUBPAR:'+id+':1',amount:9854.17,paidDate:'2027-01-31'},{id:'p2',kind:'income',reference:'SUBPAR:'+id+':2',amount:9854.17}];assert.equal(projectCashSummary(id,[],rows).received,985417);assert.equal(projectCashSummary(id,[],rows).receivable,985417);assert.equal(availableCashEntries(rows).length,0);assert.equal(isOrderReceipt(rows[0],id+'x'),false);});
