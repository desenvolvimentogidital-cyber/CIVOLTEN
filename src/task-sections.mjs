import {e,icon} from './views.mjs';
export const taskSections={
 budget:[['details','Dados','user'],['services','Serviços','clipboard'],['terms','Condições','file'],['schedule','Cronograma','calendar'],['price','Preço','coins'],['documents','Documentos','file']],
 work:[['summary','Resumo','home'],['services','Serviços','clipboard'],['field','Produção','hardhat'],['materials','Materiais','briefcase'],['measurements','Medições','file'],['hours','Equipe e horas','users'],['finance','Financeiro','coins'],['documents','Documentos','file']],
 sub:[['summary','Resumo','home'],['production','Produção e equipes','users'],['materials','Materiais','briefcase'],['finance','Financeiro','coins']]
};
export function selectedSection(type,value){const rows=taskSections[type]||[];return rows.some(([key])=>key===value)?value:rows[0]?.[0];}
export function taskMenu(type,value){
 const active=selectedSection(type,value);
 return '<nav class="cv11-task-menu" aria-label="Seções">'+taskSections[type].map(([key,label,ic],index)=>'<button type="button" data-action="task-section" data-section="'+key+'" aria-pressed="'+(active===key)+'" class="'+(active===key?'active':'')+'">'+(type==='budget'?'<span class="cv12-step-index">'+(index+1)+'</span>':icon(ic,19))+'<span>'+e(label)+'</span></button>').join('')+'</nav>';
}
export function taskPanel(key,active){return '<div class="cv11-task-panel" data-task-panel="'+key+'"'+(key===active?'':' hidden')+'>';}
