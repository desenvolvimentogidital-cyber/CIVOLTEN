import {isOrderReceipt} from './subcontract-installments.mjs';
const table='cv_project_cash_links_v1';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
const manual=x=>x&&['income','expense'].includes(x.kind)&&! /^(SUBMED:|MED:|SUBREC:|SUBPAR:)/.test(String(x.reference||''));
export function availableCashEntries(ledger=[],links=[]){const used=new Set(links.map(x=>x.ledger_id));return ledger.filter(x=>manual(x)&&!used.has(x.id));}
export function projectCashSummary(id,links=[],ledger=[],teamPaid=0){
 const ids=new Set(links.filter(x=>x.budget_id===id).map(x=>x.ledger_id));
 const entries=ledger.filter(x=>(ids.has(x.id)&&manual(x))||isOrderReceipt(x,id));
 const sum=(kind,paid)=>entries.filter(x=>x.kind===kind&&!!x.paidDate===paid).reduce((s,x)=>s+Math.round(Number(x.amount)*100),0);
 const receivable=sum('income',false),received=sum('income',true),otherDue=sum('expense',false),otherPaid=sum('expense',true);
 return {entries,receivable,received,otherDue,otherPaid,teamPaid,cashBalance:received-otherPaid-teamPaid};
}
async function session(client,owner){const r=await client.auth.getUser();if(!uuid(owner)||r.error||r.data?.user?.id!==owner)throw Error('Sessão inválida.');}
export async function fetchCashLinks(client,owner){
 if(!uuid(owner))throw Error('Conta inválida.');
 const rows=[];
 for(let offset=0;;offset+=200){const {data,error}=await client.from(table).select('*').eq('user_id',owner).order('ledger_id',{ascending:true}).range(offset,offset+199);
 if(error||!Array.isArray(data)||data.some(x=>x.user_id!==owner))throw Error(error?.message||'Resposta inválida do banco.');
 rows.push(...data);if(data.length<200)break;}
 return rows;
}
export async function linkCash(client,owner,budget,ledger){
 await session(client,owner);if(!uuid(budget)||!uuid(ledger))throw Error('Identificador inválido.');
 const {data,error}=await client.from(table).insert({user_id:owner,budget_id:budget,ledger_id:ledger}).select('ledger_id').single();
 if(error||data?.ledger_id!==ledger)throw Error(error?.message||'Banco não confirmou vínculo.');
}
export async function unlinkCash(client,owner,ledger){
 await session(client,owner);if(!uuid(ledger))throw Error('Identificador inválido.');
 const {data,error}=await client.from(table).delete().eq('user_id',owner).eq('ledger_id',ledger).select('ledger_id').single();
 if(error||data?.ledger_id!==ledger)throw Error(error?.message||'Banco não confirmou desvínculo.');
}
