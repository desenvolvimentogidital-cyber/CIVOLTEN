import test from 'node:test';
import assert from 'node:assert/strict';
import {validateContractor,fetchContractors,saveContractor} from '../src/contractors.mjs';
import {contractorsView,contractorDialog} from '../src/contractors-ui.mjs';
const owner='00000000-0000-4000-8000-000000000001',id='00000000-0000-4000-8000-000000000002';
const row={id,name:'Equipe A',contact:'Responsável',phone:'',document:'',specialty:'Drywall',installers:1,helpers:1,unit:'m²',rate:'40,00',daily:'21,5',notes:'',active:'true'};
test('equipe por produção mantém valores opcionais e composição',()=>{
 const r=validateContractor(row);assert.equal(r.rate,40);assert.equal(r.daily,21.5);assert.equal(r.active,true);
 const s=validateContractor({...row,active:'false',rate:'',daily:''});assert.equal(s.rate,null);assert.equal(s.daily,null);assert.equal(s.active,false);
});
test('rejeita campos inválidos',()=>{
 for(const patch of [{name:''},{specialty:''},{unit:''},{rate:'0'},{daily:'-1'},{installers:0,helpers:0},{installers:1.5},{rate:'40.001'},{active:'x'},{id:'x'}])assert.throws(()=>validateContractor({...row,...patch}));
});
test('grava somente com sessão da conta e confirmação do banco',async()=>{
 let payload;const client={auth:{getUser:async()=>({data:{user:{id:owner}}})},from:table=>({upsert:value=>{assert.equal(table,'cv_subcontractors_v1');payload=value;return {select:()=>({single:async()=>({data:{id}})})}}})};
 await saveContractor(client,owner,row);assert.equal(payload.user_id,owner);assert.equal(payload.unit_rate,40);assert.equal(payload.daily_quantity,21.5);assert.equal(payload.salary,undefined);
 await assert.rejects(()=>saveContractor(client,id,row),/Sessão/);
});
test('leitura rejeita registros de outra conta e renderização escapa HTML',async()=>{
 const client={from:()=>({select:()=>({eq:()=>({order:()=>({range:async()=>({data:[{user_id:id}]})})})})})};
 await assert.rejects(()=>fetchContractors(client,owner),/outra conta/);
 const h=contractorsView([validateContractor({...row,name:'<script>alert(1)</script>'})]);assert.doesNotMatch(h,/<script>/);assert.match(contractorDialog({}),/name="installers"/);
});
