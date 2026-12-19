import {priceBudget} from './budget.mjs';
import {productionSummary} from './production.mjs';
import {projectCashSummary} from './project-cash.mjs';
const q=v=>Math.round(Number(v)*1000);
const sum=(rows,key)=>rows.reduce((s,r)=>s+r[key],0);
const cents=v=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<0)throw Error('Valor monetário inválido.');return n;};
const estimate=(qty,rate)=>Number((BigInt(qty)*BigInt(Math.round(Number(rate)*100))+999n)/1000n);
export function projectProfitability(budgets=[],agreements=[],production=[],ledger=[],links=[],orders=[]){
 const projects=[],warnings=[];
 for(const b of budgets){
  if(!b.id||b.demo!==false||b.pricing?.mode!=='subcontract')continue;
  try{
   const p=priceBudget(b);if(!p)continue;
   const cancelled=orders.some(o=>o.budget_id===b.id&&o.status==='cancelled');
   const contracts=agreements.filter(a=>!a.cancelled_at&&a.budget_id===b.id);
   const items=p.rows.map(r=>{
    const linked=contracts.filter(a=>a.item_id===r.id);
    const assigned=linked.reduce((s,a)=>s+q(a.quantity),0);
    const target=q(r.quantity);
    if(assigned>target||linked.some(a=>a.unit!==r.unit))throw Error('Distribuição incompatível com orçamento.');
    const contracted=linked.reduce((s,a)=>s+cents(a.total_cents),0);
    const remaining=target-assigned;
    const unassignedEstimate=estimate(remaining,r.contractorRate);
    const summaries=linked.map(a=>productionSummary(a,production,ledger));
    return {id:r.id,description:r.description,unit:r.unit,target:target/1000,assigned:assigned/1000,approved:sum(summaries,'approved'),unassigned:remaining/1000,contracted,unassignedEstimate,approvedCost:sum(summaries,'due'),paid:sum(summaries,'paid'),expectedCrew:contracted+unassignedEstimate,plannedCrew:cents(r.labor),otherExpenses:cents(r.cost-r.labor)};
   });
   if(contracts.some(a=>!items.some(i=>i.id===a.item_id)))throw Error('Contrato sem item de orçamento.');
   const expectedCrew=sum(items,'expectedCrew'),otherExpenses=sum(items,'otherExpenses'),sale=cents(p.totalSale),tax=cents(p.totalTax);
   const forecast=sale-tax-otherExpenses-expectedCrew;
   const approvedCost=sum(items,'approvedCost'),paid=sum(items,'paid');
   const cash=projectCashSummary(b.id,links,ledger,paid);
   projects.push({id:b.id,project:b.project||b.title,customer:b.customer,items,cash,cancelled,contracts:contracts.length,sale,tax,otherExpenses,expectedCrew,plannedCrew:sum(items,'plannedCrew'),contracted:sum(items,'contracted'),unassignedEstimate:sum(items,'unassignedEstimate'),approvedCost,paid,open:approvedCost-paid,forecast,originalForecast:p.profit,margin:sale?forecast/sale*100:0});
  }catch(err){warnings.push({id:b.id,label:b.project||b.title,reason:String(err.message||err)});}
 }
 const included=new Set(projects.map(p=>p.id));
 const missing=agreements.filter(a=>!included.has(a.budget_id));
 if(missing.length)warnings.push({label:'Contratos sem orçamento válido no painel',reason:missing.length+' registro(s) fora dos totais.'});
 const committed=projects.filter(p=>!p.cancelled&&p.contracts>0);
 const totals=Object.fromEntries(['sale','tax','otherExpenses','expectedCrew','plannedCrew','contracted','unassignedEstimate','approvedCost','paid','open','forecast','originalForecast'].map(k=>[k,sum(committed,k)]));
 const cashTotals=Object.fromEntries(['receivable','received','otherDue','otherPaid','teamPaid','cashBalance'].map(k=>[k,sum(projects.map(p=>p.cash),k)]));
 return {projects,committed,totals,cashTotals,warnings};
}
