import test from 'node:test';
import assert from 'node:assert/strict';
import {receivableInput} from '../src/subcontract-receivable.mjs';
import {projectCashSummary,availableCashEntries} from '../src/project-cash.mjs';
const id='00000000-0000-4000-8000-000000000001';
const b={id,customer:'Cliente',title:'Obra',demo:false,pricing:{mode:'subcontract',taxPct:6,marginPct:30,companyName:'CIVOLTEN',capturedOn:'2026-12-19'},commercial:{laborOnly:true},items:[{id:'a',description:'Drywall',source:'manual',unit:'m²',quantity:473,laborHours:0,directCost:0,contractorRate:40,contractorExtra:0}]};
test('cobrança integral exige ordem aceita e confirmação',()=>{const o={budget_id:id,status:'issued',accepted_on:'2026-12-19'},raw={dueDate:'2027-01-19',confirmed:'on'};assert.equal(receivableInput(b,o,raw).amount,29562.5);assert.throws(()=>receivableInput(b,{...o,status:'cancelled'},raw));assert.throws(()=>receivableInput(b,o,{...raw,confirmed:''}));});
test('receita automática entra no caixa uma única vez e não pode ser vinculada manualmente',()=>{const r={id:'r',kind:'income',amount:29562.5,reference:'SUBREC:'+id,paidDate:'2027-01-19'};assert.equal(projectCashSummary(id,[{ledger_id:'r',budget_id:id}],[r]).received,2956250);assert.equal(availableCashEntries([r]).length,0);});
