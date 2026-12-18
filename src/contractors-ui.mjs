import {icon,e} from './views.mjs';
import {brl} from './calc.mjs';
const num=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:3});
const field=(label,name,value='',attrs='')=>'<label class="modal-field"><span>'+e(label)+'</span><input name="'+name+'" value="'+e(value??'')+'" '+attrs+'></label>';
export function contractorsView(rows,loading=false,err=''){
 const active=rows.filter(r=>r.active).length;
 return '<section class="fin-screen company-screen"><div class="page-heading"><button type="button" class="small-square" data-go="more" aria-label="Voltar">'+icon('back',23)+'</button><h1>Equipes terceirizadas</h1><span class="small-square is-empty"></span></div>'+
 '<p class="fin-intro">Cadastre empreiteiros e equipes de produção. Estes registros não entram na folha de pagamento e não geram despesas automaticamente.</p>'+
 '<div class="fin-kpi-grid"><div class="fin-kpi"><span>Equipes ativas</span><strong>'+active+'</strong></div><div class="fin-kpi"><span>Inativas</span><strong>'+(rows.length-active)+'</strong></div></div>'+
 '<button type="button" class="gold-button" data-action="contractor-new"'+(loading||err?' disabled':'')+'>Nova equipe terceirizada</button>'+
 '<button type="button" class="outlined-button" data-action="contractor-refresh"'+(loading?' disabled':'')+'>Atualizar lista</button>'+
 (loading?'<p class="fin-helper" role="status">Carregando equipes...</p>':err?'<p class="form-error" role="alert">'+e(err)+'</p>':
 rows.length?'<div class="budget-items">'+rows.map(r=>'<article class="budget-item"><h3>'+e(r.name)+'</h3><p>'+e(r.specialty)+' · '+(r.active?'Ativa':'Inativa')+'</p><p>'+r.installers+' instalador(es) · '+r.helpers+' ajudante(s)</p>'+
 '<p>Valor de referência: '+(r.rate===null?'A negociar':brl(Math.round(r.rate*100))+'/'+e(r.unit))+' · Produção diária: '+(r.daily===null?'A definir':num(r.daily)+' '+e(r.unit))+'</p>'+
 (r.contact?'<p>Responsável: '+e(r.contact)+'</p>':'')+(r.phone?'<p>Telefone: '+e(r.phone)+'</p>':'')+
 '<button type="button" class="outlined-button" data-action="contractor-edit" data-id="'+e(r.id)+'">Editar / alterar situação</button></article>').join('')+'</div>':'<p class="fin-empty">Nenhuma equipe cadastrada.</p>')+
 '<p class="fin-helper">Valores de referência não substituem o preço negociado por obra. Vinculação a contratos, medições e pagamentos será feita no próximo módulo. Inative equipes para preservar o cadastro.</p></section>';
}
export function contractorDialog(r={}){
 return '<div class="modal-inner"><div class="modal-heading"><h2>'+(r.id?'Editar equipe':'Nova equipe terceirizada')+'</h2><button type="button" data-action="close-modal" class="small-square" aria-label="Fechar">×</button></div>'+
 '<form id="contractor-form"><div class="modal-fields">'+
 field('Nome da equipe / empresa','name',r.name,'required maxlength="160"')+
 field('Responsável','contact',r.contact,'maxlength="160"')+field('Telefone','phone',r.phone,'type="tel" maxlength="40"')+
 field('Documento (CPF/CNPJ, opcional)','document',r.document,'maxlength="40"')+
 field('Especialidade','specialty',r.specialty,'required maxlength="180"')+
 field('Instaladores / profissionais','installers',r.installers??1,'type="number" min="0" max="1000" step="1" required')+
 field('Ajudantes','helpers',r.helpers??1,'type="number" min="0" max="1000" step="1" required')+
 field('Unidade (m², m, un etc.)','unit',r.unit??'m²','required maxlength="20"')+
 field('Valor de referência por unidade (R$, opcional)','rate',r.rate,'type="number" min="0.01" max="999999999" step="0.01"')+
 field('Produção diária de referência (opcional)','daily',r.daily,'type="number" min="0.001" max="100000" step="0.001"')+
 '<label class="modal-field"><span>Observações</span><textarea name="notes" maxlength="1000" rows="3">'+e(r.notes??'')+'</textarea></label>'+
 '<label class="modal-field"><span>Situação</span><select name="active"><option value="true"'+(r.active!==false?' selected':'')+'>Ativa</option><option value="false"'+(r.active===false?' selected':'')+'>Inativa</option></select></label>'+
 '</div><p class="form-error" id="contractor-error" hidden role="alert"></p><div class="modal-buttons"><button type="button" class="outlined-button" data-action="close-modal">Cancelar</button><button type="submit" class="gold-button">Salvar equipe</button></div></form></div>';
}
