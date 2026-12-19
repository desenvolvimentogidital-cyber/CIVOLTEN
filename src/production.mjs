import {validDate,localToday} from './finance.mjs';
const table='cv_subcontract_measurements_v1';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
export function productionSummary(contract,rows=[],ledger=[]){
 const items=rows.filter(x=>x.contract_id===contract.id);
 const q=x=>Math.round(Number(x.quantity)*1000);
 const reserved=items.filter(x=>x.status!=='rejected').reduce((s,x)=>s+q(x),0);
 const approved=items.filter(x=>x.status==='approved');
 const approvedQty=approved.reduce((s,x)=>s+q(x),0);
 const due=approved.reduce((s,x)=>s+Number(x.amount_cents),0);
 const paid=approved.filter(x=>ledger.some(l=>l.id===x.id&&l.reference==='SUBMED:'+x.id&&l.paidDate&&Math.round(l.amount*100)===Number(x.amount_cents))).reduce((s,x)=>s+Number(x.amount_cents),0);
 return {items,reserved:reserved/1000,approved:approvedQty/1000,remaining:(q(contract)-reserved)/1000,due,paid,open:due-paid};
}
export function productionInput(raw,contract,rows,id){
 if(!uuid(id)||!uuid(contract.id))throw Error('Identificador inválido.');
 const s=String(raw.quantity??'').trim().replace(',','.');
 if(!/^\d+(\.\d{1,3})?$/.test(s))throw Error('Quantidade inválida.');
 const quantity=Number(s);
 if(quantity<=0||quantity>productionSummary(contract,rows).remaining)throw Error('Quantidade supera o saldo ou é inválida.');
 const date=String(raw.workDate||'');
 if(!validDate(date)||date>localToday())throw Error('Informe a data real da execução.');
 const evidence=String(raw.evidence??'').trim();
 if(!evidence||evidence.length>1000)throw Error('Informe descrição ou referência de conferência.');
 return {id,contract_id:contract.id,quantity,work_date:date,evidence};
}
async function session(client,owner){const r=await client.auth.getUser();if(!uuid(owner)||r.error||r.data?.user?.id!==owner)throw Error('Sessão inválida.');}
export async function fetchProduction(client,owner){
 if(!uuid(owner))throw Error('Conta inválida.');
 const rows=[];
 for(let offset=0;;offset+=200){
  const {data,error}=await client.from(table).select('*').eq('user_id',owner).order('id',{ascending:true}).range(offset,offset+199);
  if(error||!Array.isArray(data)||data.some(x=>x.user_id!==owner))throw Error(error?.message||'Resposta inválida do banco.');
  rows.push(...data);if(data.length<200)break;
 }
 return rows.sort((a,b)=>String(b.work_date).localeCompare(String(a.work_date)));
}
export async function registerProduction(client,owner,row){
 await session(client,owner);
 const {data,error}=await client.from(table).insert({...row,user_id:owner}).select('id').single();
 if(error||data?.id!==row.id)throw Error(error?.message||'Banco não confirmou medição.');
}
export async function decideProduction(client,owner,id,status,dueDate,reason){
 await session(client,owner);
 if(!uuid(id)||!['approved','rejected'].includes(status))throw Error('Decisão inválida.');
 const patch={status};
 if(status==='approved'){if(!validDate(dueDate))throw Error('Informe vencimento válido.');patch.due_date=dueDate;}
 else{const s=String(reason??'').trim();if(!s||s.length>500)throw Error('Informe motivo da rejeição.');patch.rejection_reason=s;}
 const {data,error}=await client.from(table).update(patch).eq('id',id).eq('user_id',owner).eq('status','draft').select('id').single();
 if(error||data?.id!==id)throw Error(error?.message||'Medição já decidida ou indisponível. Atualize a lista.');
}
