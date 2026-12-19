import {e} from './views.mjs';
import {brl} from './calc.mjs';
const table='cv_subsettlement_reversals_v1';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
async function session(client,owner){const s=await client.auth.getUser();if(!uuid(owner)||s.error||s.data?.user?.id!==owner)throw Error('Sessão inválida.');}
export async function reverseSettlement(client,owner,item,reason){
 await session(client,owner);const s=String(reason??'').trim();
 if(!uuid(item.id)||!item.paidDate||! /^(SUBMED:|SUBREC:|SUBPAR:)/.test(String(item.reference||''))||!s||s.length>500)throw Error('Informe uma baixa e motivo válidos.');
 const {data,error}=await client.from(table).insert({user_id:owner,ledger_id:item.id,prior_paid_date:item.paidDate,reason:s}).select('id').single();
 if(error||!data?.id)throw Error(error?.message||'Banco não confirmou a correção.');
}
export async function settlementHistory(client,owner,id){
 await session(client,owner);if(!uuid(id))throw Error('Lançamento inválido.');
 const rows=[];for(let offset=0;;offset+=100){
 const {data,error}=await client.from(table).select('*').eq('user_id',owner).eq('ledger_id',id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+99);
 if(error||!Array.isArray(data)||data.some(x=>x.user_id!==owner||x.ledger_id!==id))throw Error(error?.message||'Histórico inválido.');
 rows.push(...data);if(data.length<100)break;}return rows;
}
export function reversalDialog(item,history=[]){
 return '<div class="modal-inner"><div class="modal-heading"><h2>Correções de baixa</h2><button type="button" data-action="close-modal" class="small-square">×</button></div><p>'+e(item.title)+' · '+brl(Math.round(Number(item.amount)*100))+'</p>'+
 (history.length?history.map(x=>'<div class="budget-item"><p>Baixa anterior: '+e(x.prior_paid_date)+' · Correção registrada: '+e(x.created_at.slice(0,10))+'</p><p>'+e(x.reason)+'</p></div>').join(''):'<p>Nenhuma correção registrada.</p>')+
 (item.paidDate?'<form id="settlement-reversal-form"><p>Reabre a obrigação original e preserva a medição, o contrato e o histórico. Use somente para baixa indevida ou pagamento/recebimento efetivamente revertido. Não movimenta dinheiro.</p><label class="modal-field"><span>Motivo e referência do comprovante</span><textarea name="reason" required maxlength="500"></textarea></label><label><input type="checkbox" name="confirmed" required> Confirmo que a baixa está incorreta ou foi realmente revertida.</label><p id="reversal-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Voltar</button><button type="submit" class="gold-button">Reabrir conta</button></div></form>':'<button type="button" class="outlined-button" data-action="close-modal">Fechar</button>')+'</div>';
}
