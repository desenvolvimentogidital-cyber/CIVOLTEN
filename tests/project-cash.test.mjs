import test from 'node:test';
import assert from 'node:assert/strict';
import {availableCashEntries,projectCashSummary} from '../src/project-cash.mjs';
const entries=[{id:'a',kind:'income',amount:6250,paidDate:'2026-12-19'},{id:'b',kind:'expense',amount:400,paidDate:'2026-12-19'},{id:'c',kind:'expense',amount:200,paidDate:null},{id:'d',kind:'expense',amount:4000,paidDate:'2026-12-19',reference:'SUBMED:d'},{id:'e',kind:'income',amount:500,paidDate:null}];
const links=[{ledger_id:'a',budget_id:'one'},{ledger_id:'b',budget_id:'one'},{ledger_id:'c',budget_id:'one'},{ledger_id:'d',budget_id:'one'},{ledger_id:'e',budget_id:'two'}];
test('caixa vinculado separa baixas, em aberto e custo da equipe sem duplicar',()=>{const r=projectCashSummary('one',links,entries,400000);assert.equal(r.received,625000);assert.equal(r.otherPaid,40000);assert.equal(r.otherDue,20000);assert.equal(r.cashBalance,185000);assert.equal(r.receivable,0);});
test('somente lançamentos manuais ainda não vinculados',()=>{assert.deepEqual(availableCashEntries(entries,links.slice(0,2)).map(x=>x.id),['c','e']);});
