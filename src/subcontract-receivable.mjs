import {priceBudget} from './budget.mjs';
import {validDate,localToday} from './finance.mjs';
import {brl} from './calc.mjs';
import {e} from './views.mjs';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
export function receivableInput(b,o,raw){
 const p=priceBudget(b);if(!uuid(b.id)||o.budget_id!==b.id||!['issued','in_progress','completed'].includes(o.status)||!p||p.pricingMode!=='subcontract'||p.totalSale<=0)throw Error('Ordem inválida.');
 const due=String(raw.dueDate||'');if(!validDate(due)||due<o.accepted_on||raw.confirmed!=='on')throw Error('Confirme o valor e o vencimento.');
 return {kind:'income',title:'Recebimento de obra terceirizada',party:b.customer,project:b.project||b.title,category:'Obra terceirizada',amount:p.totalSale/100,due_date:due,reference:'SUBREC:'+b.id,notes:'Conta integral da proposta aceita.'};
}
export async function registerReceivable(client,owner,row){
 const s=await client.auth.getUser();if(!uuid(owner)||s.error||s.data?.user?.id!==owner)throw Error('Sessão inválida.');
 const {data,error}=await client.from('cv_financial_entries_v1').insert({...row,user_id:owner}).select('id').single();
 if(error||!data?.id)throw Error(error?.message||'Banco não confirmou a conta a receber.');
}
export function receivableDialog(b){
 return '<div class="modal-inner"><div class="modal-heading"><h2>Conta a receber integral</h2><button type="button" data-action="close-modal" class="small-square">×</button></div><form id="sub-receivable-form"><p>'+e(b.project||b.title)+' · '+brl(priceBudget(b).totalSale)+'</p><label class="modal-field"><span>Vencimento acordado</span><input name="dueDate" type="date" required value="'+localToday()+'"></label><label><input type="checkbox" name="confirmed" required> Confirmo que o cliente aceitou este valor integral e não existe cobrança ou recebimento anterior deste contrato, inclusive fora do sistema.</label><p>Não transfere dinheiro nem emite nota fiscal. Parcela única protegida; correção da baixa disponível no Financeiro. Registre a baixa apenas após receber.</p><p id="receivable-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" data-action="close-modal" class="outlined-button">Voltar</button><button type="submit" class="gold-button">Gerar conta a receber</button></div></form></div>';
}
