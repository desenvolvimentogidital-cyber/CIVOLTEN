import test from 'node:test';
import assert from 'node:assert/strict';
import {reverseSettlement,reversalDialog} from '../src/settlement-reversal.mjs';
const id='00000000-0000-4000-8000-000000000001';
const item={id,paidDate:'2026-12-19',reference:'SUBREC:'+id,amount:100,title:'Receita'};
test('corrige apenas baixa protegida com motivo e sessão',async()=>{let row;const client={auth:{getUser:async()=>({data:{user:{id}}})},from:()=>({insert:r=>{row=r;return {select:()=>({single:async()=>({data:{id}})})}}})};await reverseSettlement(client,id,item,'Baixa lançada por engano');assert.equal(row.prior_paid_date,item.paidDate);assert.equal(row.reason,'Baixa lançada por engano');await assert.rejects(()=>reverseSettlement(client,id,{...item,paidDate:null},'Teste'));await assert.rejects(()=>reverseSettlement(client,id,item,''));});
test('histórico e confirmação são explícitos',()=>{const html=reversalDialog(item,[{prior_paid_date:item.paidDate,created_at:'2026-12-19T00:00:00Z',reason:'<script>'}]);assert.doesNotMatch(html,/<script>/);assert.match(html,/Reabrir conta/);assert.match(html,/Não movimenta dinheiro/);});
