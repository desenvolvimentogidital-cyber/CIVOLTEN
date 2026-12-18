import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateSubcontract} from '../src/subcontract.mjs';
import {subcontractView,subcontractResult} from '../src/subcontract-ui.mjs';
const input={teamRate:'40',teams:'2',days:'22',daily:'21.5',quantity:'',extras:'0',tax:'6',margin:'30',offered:''};
test('duas equipes de 473 m² sem duplicar folha',()=>{
 const r=calculateSubcontract(input);
 assert.equal(r.quantity,946);assert.equal(r.suggested,6250);
 assert.equal(r.sales,5912500);assert.equal(r.crew,3784000);
 assert.equal(r.taxes,354750);assert.equal(r.profit,1773750);
 assert.equal(r.effectiveMargin,30);assert.equal(r.belowTarget,false);
});
test('quantidade específica e despesas adicionais',()=>{
 const r=calculateSubcontract({...input,teams:1,quantity:'100',extras:'500'});
 assert.equal(r.projected,473);assert.equal(r.quantity,100);
 assert.equal(r.suggested,7032);assert.ok(r.effectiveMargin>=30);assert.equal(r.cost,450000);
});
test('preço negociado, margem real e prejuízo',()=>{
 const r=calculateSubcontract({...input,quantity:'1',offered:'40'});
 assert.equal(r.profit,-240);assert.equal(r.loss,true);assert.equal(r.belowTarget,true);
 const s=calculateSubcontract({...input,quantity:'1',offered:'60'});
 assert.equal(s.profit,1640);assert.equal(s.belowTarget,true);assert.equal(s.breakEven,4256);
});
test('quantidades fracionárias e decimal brasileiro',()=>{
 const r=calculateSubcontract({...input,quantity:'1,125',teamRate:'40,01'});
 assert.equal(r.crew,4502);assert.ok(r.profit>=0);
});
test('rejeita entradas e taxas inválidas',()=>{
 for(const patch of [{teamRate:''},{teamRate:'0'},{tax:80,margin:20},{days:0},{teams:1.5},{quantity:'0'},{daily:'NaN'},{extras:'-1'},{offered:'1e4'},{margin:'30.123'}]){
  assert.throws(()=>calculateSubcontract({...input,...patch}));
 }
});
test('tela usa motor e distingue projeção de contrato',()=>{
 assert.match(subcontractView({reviewed:true,taxPct:7,marginPct:25}),/name="tax"[^>]*value="7"/);
 assert.match(subcontractView({}),/Nenhum valor é gravado/);
 assert.match(subcontractResult({...input,offered:'40'}),/prejuízo estimado/);
});
