const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
export async function cancelRecord(client,owner,type,id,reason){
 const s=String(reason??'').trim();
 if(!uuid(owner)||!uuid(id)||!['contract','order'].includes(type)||!s||s.length>500)throw Error('Informe motivo válido.');
 const session=await client.auth.getUser();if(session.error||session.data?.user?.id!==owner)throw Error('Sessão inválida.');
 const contract=type==='contract',key=contract?'id':'budget_id';
 const patch=contract?{cancellation_reason:s}:{status:'cancelled',cancellation_reason:s};
 const {data,error}=await client.from(contract?'cv_subcontracts_v1':'cv_subcontract_orders_v1').update(patch).eq('user_id',owner).eq(key,id).select(key).single();
 if(error||data?.[key]!==id)throw Error(error?.message||'Banco não confirmou cancelamento.');
}
export function cancellationDialog(type){
 return '<div class="modal-inner"><div class="modal-heading"><h2>Cancelar '+(type==='contract'?'subempreitada':'ordem de serviço')+'</h2><button type="button" data-action="close-modal" class="small-square">×</button></div><form id="sub-cancel-form"><p>Cancelamento definitivo com histórico preservado. '+(type==='contract'?'Somente sem produção aprovada ou pendente. A metragem será liberada.':'Somente sem contratos ativos e sem lançamentos financeiros vinculados.')+'</p><label class="modal-field"><span>Motivo e referência do acordo</span><textarea name="reason" required maxlength="500"></textarea></label><label><input type="checkbox" name="confirmed" required> Confirmo que o cancelamento foi realmente acordado e não há valores a acertar.</label><p id="cancel-error" class="form-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" data-action="close-modal" class="outlined-button">Voltar</button><button type="submit" class="gold-button">Registrar cancelamento</button></div></form></div>';
}
