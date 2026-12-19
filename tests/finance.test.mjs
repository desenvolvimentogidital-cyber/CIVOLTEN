import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEntry,validDate,monthSummary,expenseCategories,flowMonths,reportCsv,entryStatus,dueAgenda} from '../src/finance.mjs';
const income=(over={})=>({kind:'income',title:'Medição da obra',party:'Cliente',amount:1500,
 dueDate:'2026-11-11',paidDate:null,...over});
const expense=(over={})=>({kind:'expense',title:'Fornecedor',amount:350,
 dueDate:'2026-11-15',paidDate:null,...over});
test('validação de receita, vencimento, centavos e datas',()=>{
 const x=validateEntry({...income(),paidDate:'2026-11-07'});
 assert.equal(x.amount,1500);assert.equal(x.paidDate,'2026-11-07');
 assert.throws(()=>validateEntry(income({amount:-10})),/valor positivo/);
 assert.throws(()=>validateEntry(income({amount:1.001})),/casas decimais/);
 assert.throws(()=>validateEntry(income({dueDate:'2026-02-30'})),/vencimento/);
 assert.equal(validDate('2028-02-29'),true);
 assert.equal(validDate('2027-02-29'),false);
});
test('competência de vencimento separada do fluxo efetivo de pagamentos',()=>{
 const data={ledger:[
  income({amount:1500,paidDate:'2026-12-01'}),
  income({title:'Outro',amount:400,dueDate:'2026-11-20',paidDate:null}),
  expense({amount:300,paidDate:'2026-11-06',category:'Material'}),
  expense({amount:200,dueDate:'2026-10-27',paidDate:'2026-11-03',category:'Material'}),
  expense({amount:100,dueDate:'2026-11-25',paidDate:null})
 ],fixed:[],variable:[],employees:[]};
 const nov=monthSummary(data,'2026-11','2026-11-20');
 assert.equal(nov.billed,190000);
 assert.equal(nov.received,0,'recebimento em dezembro não pertence a novembro');
 assert.equal(nov.spent,50000,'pagamento de outubro é caixa de novembro');
 assert.equal(nov.openReceivable,40000);
 assert.equal(nov.openPayable,10000);
 assert.equal(nov.overdueReceivable,0);
 assert.equal(nov.balance,-50000);
 assert.equal(monthSummary(data,'2026-12').received,150000);
 assert.deepEqual(expenseCategories(data,'2026-11'),[{name:'Material',amount:50000}]);
 assert.equal(flowMonths(data,'2026-11',3).length,3);
 assert.equal(entryStatus(income({dueDate:'2026-10-01'}),'2026-11-07'),'late');
});
test('previsão de custos não vira despesa realizada automaticamente',()=>{
 const data={ledger:[],fixed:[{name:'Aluguel',amount:1000,frequency:'monthly'}],
  variable:[],employees:[]};
 const nov=monthSummary(data,'2026-11');
 assert.equal(nov.expectedCosts,100000);
 assert.equal(nov.spent,0);assert.equal(nov.balance,0);
 const csv=reportCsv(data,'2026-11');
 assert.match(csv,/Previsão/);assert.match(csv,/Aluguel/);
});
test('exportação CSV não executa fórmula inserida em descrição',()=>{
 const csv=reportCsv({ledger:[income({title:'=2+2'})],fixed:[],variable:[],employees:[]},'2026-11');
 assert.match(csv,/'=2\+2/);
});

test('relatório CSV inclui dias trabalhados e custo diário da equipe',()=>{
 const csv=reportCsv({ledger:[],fixed:[],variable:[],payroll:{},employees:[
  {name:'Ana',role:'Eletricista',contractType:'clt',salary:2800,quantity:22,hours:176,active:true}
 ]},'2026-11');
 assert.match(csv,/Dias trabalhados\/mês/);
 assert.match(csv,/Custo médio\/dia/);
 assert.match(csv,/Ana/);
 assert.match(csv,/22/);
 assert.match(csv,/197,63/);
});

test('agenda separa vencimentos sem incluir baixas nem duplicar atrasados na previsão',()=>{
 const data={ledger:[
  income({id:'a',amount:100.01,dueDate:'2026-12-18'}),
  income({id:'b',amount:200.02,dueDate:'2026-12-19'}),
  expense({id:'c',amount:75.01,dueDate:'2026-12-19'}),
  income({id:'d',amount:300.03,dueDate:'2027-01-31'}),
  expense({id:'e',amount:50.04,dueDate:'2027-01-01'}),
  income({id:'f',amount:900,dueDate:'2027-01-01',paidDate:'2026-12-18'}),
  expense({id:'g',amount:5,dueDate:'2027-02-30'})
 ]};
 const a=dueAgenda(data,'2026-12-19');
 assert.equal(a.overdue.income,10001);assert.equal(a.today.income,20002);assert.equal(a.today.expense,7501);
 assert.deepEqual(a.upcoming.rows.map(x=>x.id),['e','d']);
 assert.deepEqual(a.months,[{month:'2026-12',income:20002,expense:7501,count:2,balance:12501},{month:'2027-01',income:30003,expense:5004,count:2,balance:24999}]);
 assert.equal(a.invalidCount,1);assert.equal(data.ledger.length,7);
});
test('agenda vazia é válida e data de referência inválida é rejeitada',()=>{
 const a=dueAgenda({},'2026-12-19');assert.equal(a.overdue.rows.length,0);assert.deepEqual(a.months,[]);assert.throws(()=>dueAgenda({},'2026-02-30'));
});
