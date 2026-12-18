// Cadastro independente da folha. Valores de referência não criam obrigações financeiras.
const TABLE='cv_subcontractors_v1';
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
const str=(v,max,label,required=false)=>{
 const s=String(v??'').trim();
 if((required&&!s)||s.length>max)throw Error('Revise '+label+'.');
 return s;
};
const num=(v,max,places,label,optional=false)=>{
 const s=String(v??'').trim().replace(',','.');
 if(optional&&!s)return null;
 if(!/^\d+(?:\.\d+)?$/.test(s)||(s.split('.')[1]||'').length>places)throw Error('Revise '+label+'.');
 const n=Number(s);
 if(!Number.isFinite(n)||n<0||n>max)throw Error('Revise '+label+'.');
 return n;
};
export function validateContractor(row){
 if(!uuid(row.id))throw Error('Identificador inválido.');
 const installers=num(row.installers,1000,0,'quantidade de instaladores');
 const helpers=num(row.helpers,1000,0,'quantidade de ajudantes');
 if(installers+helpers<1)throw Error('Informe pelo menos um profissional.');
 const active=row.active===true||row.active==='true';
 if(!active&&row.active!==false&&row.active!=='false')throw Error('Informe a situação da equipe.');
 const rate=num(row.rate,999999999,2,'valor de referência',true);
 const daily=num(row.daily,100000,3,'produção diária',true);
 if(rate!==null&&rate<=0||daily!==null&&daily<=0)throw Error('Valor e produção devem ser positivos ou ficar em branco.');
 return {id:row.id,name:str(row.name,160,'nome da equipe',true),contact:str(row.contact,160,'responsável'),phone:str(row.phone,40,'telefone'),document:str(row.document,40,'documento'),specialty:str(row.specialty,180,'especialidade',true),installers,helpers,unit:str(row.unit,20,'unidade de medição',true),rate,daily,notes:str(row.notes,1000,'observações'),active};
}
function fromDb(r){return validateContractor({id:r.id,name:r.name,contact:r.contact,phone:r.phone,document:r.document,specialty:r.specialty,installers:r.installers,helpers:r.helpers,unit:r.unit,rate:r.unit_rate,daily:r.daily_quantity,notes:r.notes,active:r.active});}
export async function fetchContractors(client,owner){
 if(!uuid(owner))throw Error('Conta inválida.');
 const rows=[];
 for(let offset=0;;offset+=200){
  const {data,error}=await client.from(TABLE).select('*').eq('user_id',owner).order('id',{ascending:true}).range(offset,offset+199);
  if(error)throw Error('Não foi possível carregar equipes: '+error.message);
  if(!Array.isArray(data))throw Error('Resposta inválida do banco.');
  if(data.some(x=>x.user_id!==owner))throw Error('Registro de outra conta rejeitado.');
  rows.push(...data.map(fromDb));
  if(data.length<200)break;
 }
 return rows.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}
export async function saveContractor(client,owner,raw){
 if(!uuid(owner))throw Error('Conta inválida.');
 const session=await client.auth.getUser();
 if(session.error||session.data?.user?.id!==owner)throw Error('Sessão inválida.');
 const r=validateContractor(raw);
 const {data,error}=await client.from(TABLE).upsert({id:r.id,user_id:owner,name:r.name,contact:r.contact,phone:r.phone,document:r.document,specialty:r.specialty,installers:r.installers,helpers:r.helpers,unit:r.unit,unit_rate:r.rate,daily_quantity:r.daily,notes:r.notes,active:r.active,updated_at:new Date().toISOString()},{onConflict:'id'}).select('id').single();
 if(error)throw Error('Não foi possível salvar equipe: '+error.message);
 if(data?.id!==r.id)throw Error('Banco não confirmou o cadastro.');
 return r;
}
