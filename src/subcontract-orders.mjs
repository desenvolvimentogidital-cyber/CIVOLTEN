import {priceBudget} from './budget.mjs';
import {validDate,localToday} from './finance.mjs';
const table='cv_subcontract_orders_v1';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
export function orderInput(budget,raw){
 if(!uuid(budget.id)||budget.demo!==false||budget.pricing?.mode!=='subcontract'||budget.commercial?.laborOnly!==true||!priceBudget(budget))throw Error('Orçamento terceirizado inválido.');
 const date=String(raw.acceptedDate||''),ref=String(raw.reference??'').trim(),start=String(raw.startDate||''),end=String(raw.endDate||'');
 if(!validDate(date)||date>localToday()||!ref||ref.length>500||raw.confirmed!=='on')throw Error('Confirme o aceite real, com data e referência.');
 if(!validDate(start)||!validDate(end)||end<start||start<date)throw Error('Revise o prazo da obra.');
 return {budget_id:budget.id,accepted_on:date,acceptance_ref:ref,planned_start:start,planned_end:end};
}
export function orderProgress(budget,agreements=[],measurements=[]){
 const rows=priceBudget(budget)?.rows||[];
 const q=x=>Math.round(Number(x)*1000);
 const contracts=agreements.filter(x=>!x.cancelled_at&&x.budget_id===budget.id);
 const items=rows.map(r=>{
  const c=contracts.filter(a=>a.item_id===r.id),ids=new Set(c.map(a=>a.id));
  const m=measurements.filter(x=>ids.has(x.contract_id));
  return {description:r.description,unit:r.unit,target:r.quantity,assigned:c.reduce((s,a)=>s+q(a.quantity),0)/1000,approved:m.filter(x=>x.status==='approved').reduce((s,a)=>s+q(a.quantity),0)/1000,pending:m.some(x=>x.status==='draft')};
 });
 return {items,complete:items.length>0&&items.every(i=>q(i.target)===q(i.assigned)&&q(i.target)===q(i.approved)&&!i.pending)};
}
async function session(client,owner){const r=await client.auth.getUser();if(!uuid(owner)||r.error||r.data?.user?.id!==owner)throw Error('Sessão inválida.');}
export async function fetchOrders(client,owner){
 if(!uuid(owner))throw Error('Conta inválida.');
 const rows=[];for(let offset=0;;offset+=200){
 const {data,error}=await client.from(table).select('*').eq('user_id',owner).order('budget_id',{ascending:true}).range(offset,offset+199);
 if(error||!Array.isArray(data)||data.some(x=>x.user_id!==owner))throw Error(error?.message||'Resposta inválida do banco.');
 rows.push(...data);if(data.length<200)break;
 }return rows;
}
export async function registerOrder(client,owner,row){
 await session(client,owner);const {data,error}=await client.from(table).insert({...row,user_id:owner}).select('budget_id').single();
 if(error||data?.budget_id!==row.budget_id)throw Error(error?.message||'Banco não confirmou a ordem.');
}
export async function transitionOrder(client,owner,id,previous,next){
 await session(client,owner);
 if(!uuid(id)||!((previous==='issued'&&next==='in_progress')||(previous==='in_progress'&&next==='completed')))throw Error('Transição inválida.');
 const {data,error}=await client.from(table).update({status:next}).eq('budget_id',id).eq('user_id',owner).eq('status',previous).select('budget_id').single();
 if(error||data?.budget_id!==id)throw Error(error?.message||'Banco não confirmou a transição; atualize.');
}
