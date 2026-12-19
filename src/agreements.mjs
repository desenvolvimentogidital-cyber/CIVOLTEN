// Subempreitada registrada por item de orçamento. Não cria contas a pagar.
import {priceBudget} from './budget.mjs';
import {validDate} from './finance.mjs';
const TABLE='cv_subcontracts_v1';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
const txt=(v,n,label)=>{const s=String(v??'').trim();if(!s||s.length>n)throw Error('Revise '+label+'.');return s;};
function fixed(v,places,max,label){
 const s=String(v??'').trim().replace(',','.');
 if(!/^\d+(\.\d+)?$/.test(s)||(s.split('.')[1]||'').length>places)throw Error('Revise '+label+'.');
 const x=Number(s);if(!Number.isFinite(x)||x<=0||x>max)throw Error('Revise '+label+'.');
 return Math.round(x*10**places);
}
export function agreementCents(quantity,rate){
 const q=fixed(quantity,3,100000,'quantidade'),r=fixed(rate,2,999999999,'preço');
 const cents=(BigInt(q)*BigInt(r)+500n)/1000n;
 if(cents<=0n||cents>99999999999999n)throw Error('Valor total fora do limite.');
 return Number(cents);
}
export function eligibleItems(budgets=[],agreements=[]){
 const out=[];
 for(const b of budgets||[]){
  if(!uuid(b.id)||b.demo!==false||b.pricing?.mode!=='subcontract'||b.commercial?.laborOnly!==true)continue;
  let p;try{p=priceBudget(b);}catch{continue;}if(!p)continue;
  for(const item of p.rows){
   const reserved=agreements.filter(a=>!a.cancelled_at&&a.budget_id===b.id&&a.item_id===item.id).reduce((s,a)=>s+Math.round(Number(a.quantity)*1000),0);
   const remaining=(Math.round(item.quantity*1000)-reserved)/1000;
   if(remaining>0)out.push({key:b.id+'|'+item.id,budgetId:b.id,itemId:item.id,project:b.project||b.title,customer:b.customer,description:item.description,unit:item.unit,remaining,plannedRate:item.contractorRate});
  }
 }
 return out;
}
export function agreementInput(raw,items,teams,id){
 if(!uuid(id))throw Error('Identificador inválido.');
 const item=items.find(x=>x.key===raw.itemKey),team=teams.find(x=>x.id===raw.teamId&&x.active);
 if(!item||!team)throw Error('Selecione serviço e equipe ativa.');
 if(item.unit!==team.unit)throw Error('Unidade da equipe deve corresponder à unidade do serviço.');
 const quantity=fixed(raw.quantity,3,100000,'quantidade')/1000,rate=fixed(raw.rate,2,999999999,'preço negociado')/100;
 if(Math.round(quantity*1000)>Math.round(item.remaining*1000))throw Error('Quantidade supera o saldo disponível.');
 const start=String(raw.start||''),end=String(raw.end||'');
 if(!validDate(start)||!validDate(end)||end<start)throw Error('Revise o período de execução.');
 return {id,budget_id:item.budgetId,item_id:item.itemId,contractor_id:team.id,quantity,unit_rate:rate,start_on:start,end_on:end,acceptance_ref:txt(raw.acceptance,240,'referência do aceite'),scope:txt(raw.scope,1000,'escopo e condições'),total_cents:agreementCents(quantity,rate)};
}
export async function fetchAgreements(client,owner){
 if(!uuid(owner))throw Error('Conta inválida.');
 const rows=[];
 for(let offset=0;;offset+=200){
  const {data,error}=await client.from(TABLE).select('*').eq('user_id',owner).order('id',{ascending:true}).range(offset,offset+199);
  if(error)throw Error('Falha ao carregar contratos: '+error.message);
  if(!Array.isArray(data)||data.some(x=>x.user_id!==owner))throw Error('Resposta inválida do banco.');
  rows.push(...data);if(data.length<200)break;
 }
 return rows.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
}
export async function registerAgreement(client,owner,row){
 const session=await client.auth.getUser();
 if(!uuid(owner)||session.error||session.data?.user?.id!==owner)throw Error('Sessão inválida.');
 const {total_cents,...input}=row;
 const {data,error}=await client.from(TABLE).insert({...input,user_id:owner}).select('id').single();
 if(error)throw Error('Falha ao registrar: '+error.message);
 if(data?.id!==row.id)throw Error('Banco não confirmou o contrato.');
}
