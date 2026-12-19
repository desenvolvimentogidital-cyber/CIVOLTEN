import {priceBudget} from './budget.mjs';
import {validDate,localToday} from './finance.mjs';
import {brl} from './calc.mjs';
import {e} from './views.mjs';
export function isOrderReceipt(x,id){return x?.kind==='income'&&(x.reference==='SUBREC:'+id||new RegExp('^SUBPAR:'+String(id).replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')+':[1-9][0-9]*$').test(String(x.reference||'')));}
export function splitCents(total,count){
 if(!Number.isSafeInteger(total)||!Number.isInteger(count)||count<2||count>24||total<count)throw Error('Quantidade de parcelas inválida.');
 const base=Math.floor(total/count),remainder=total%count;
 return Array.from({length:count},(_,i)=>base+(i<remainder?1:0));
}
export function installmentInput(b,o,raw){
 const p=priceBudget(b),count=Number(raw.count),date=String(raw.firstDue||'');
 if(!p||p.pricingMode!=='subcontract'||o.budget_id!==b.id||!['issued','in_progress','completed'].includes(o.status)||!validDate(date)||date<o.accepted_on||raw.confirmed!=='on')throw Error('Revise a ordem, vencimento e confirmação.');
 splitCents(p.totalSale,count);
 return {userBudget:b.id,count,firstDue:date};
}
export async function registerInstallments(client,owner,row){
 const s=await client.auth.getUser();if(s.error||s.data?.user?.id!==owner)throw Error('Sessão inválida.');
 const {data,error}=await client.rpc('cv_subparcel_create_v1',{p_budget_id:row.userBudget,p_count:row.count,p_first_due:row.firstDue});
 if(error||Number(data)!==row.count)throw Error(error?.message||'Banco não confirmou todas as parcelas.');
}
export function installmentDialog(b,o){
 const p=priceBudget(b);
 return '<div class="modal-inner"><div class="modal-heading"><h2>Programar parcelas mensais</h2><button type="button" data-action="close-modal" class="small-square">×</button></div><form id="sub-receivable-form"><p>'+e(b.project||b.title)+' · Total '+brl(p.totalSale)+'</p><label class="modal-field"><span>Quantidade de parcelas (2–24)</span><input name="count" type="number" min="2" max="24" step="1" value="2" required></label><label class="modal-field"><span>Primeiro vencimento</span><input name="firstDue" type="date" min="'+e(o.accepted_on)+'" value="'+localToday()+'" required></label><p>Parcelas mensais iguais em centavos, ajustando a diferença de arredondamento nas primeiras parcelas. Nos meses mais curtos, vence no último dia. Sem juros adicionais.</p><label><input type="checkbox" name="confirmed" required> Confirmo o parcelamento acordado pelo cliente, sem cobrança anterior deste contrato, inclusive fora do aplicativo.</label><p>Não envia cobrança nem movimenta dinheiro. Cada baixa é registrada separadamente.</p><p id="receivable-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Voltar</button><button type="submit" class="gold-button">Gerar parcelas</button></div></form></div>';
}
