// Regras puras do estoque CIVOLTEN. Valores monetários em reais; quantidades em unidade-base.
const clean=(v)=>String(v??'').trim();
const number=(v)=>{if(v===null||v===undefined||String(v).trim()==='')return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null;};
export function validateMaterial(input){
 const name=clean(input.name),unit=clean(input.unit)||'un',category=clean(input.category);
 const minStock=number(input.minStock??0);
 if(!name)throw Error('Informe o nome do material.');
 if(name.length>180)throw Error('O nome do material deve ter até 180 caracteres.');
 if(unit.length>24)throw Error('A unidade deve ter até 24 caracteres.');
 if(minStock===null||minStock<0)throw Error('O estoque mínimo não pode ser negativo.');
 return {id:input.id||null,name,category,unit,minStock,active:input.active!=='false'&&input.active!==false};
}
function validCpf(value){
 if(value.split('').every(ch=>ch===value[0]))return false;
 const digit=(base,factors)=>{const sum=[...base].reduce((n,d,i)=>n+Number(d)*factors[i],0);const r=(sum*10)%11;return r===10?0:r;};
 return digit(value.slice(0,9),[10,9,8,7,6,5,4,3,2])===Number(value[9])&&
  digit(value.slice(0,10),[11,10,9,8,7,6,5,4,3,2])===Number(value[10]);
}
function validCnpj(value){
 if(value.split('').every(ch=>ch===value[0]))return false;
 const digit=(base,factors)=>{const sum=[...base].reduce((n,d,i)=>n+Number(d)*factors[i],0);const r=sum%11;return r<2?0:11-r;};
 return digit(value.slice(0,12),[5,4,3,2,9,8,7,6,5,4,3,2])===Number(value[12])&&
  digit(value.slice(0,13),[6,5,4,3,2,9,8,7,6,5,4,3,2])===Number(value[13]);
}
export function validateSupplier(input){
 const name=clean(input.name),rawDocument=clean(input.document);
 if([...rawDocument].some(ch=>!('0123456789./- '.includes(ch))))throw Error('CPF/CNPJ do fornecedor inválido.');
 const document=rawDocument.replace(/[^0-9]/g,'');
 if(!name)throw Error('Informe o nome do fornecedor.');
 if(name.length>180)throw Error('O nome do fornecedor deve ter até 180 caracteres.');
 if(document&&![11,14].includes(document.length))throw Error('CPF/CNPJ do fornecedor inválido.');
 if(document&&document.length===11&&!validCpf(document))throw Error('CPF do fornecedor inválido.');
 if(document&&document.length===14&&!validCnpj(document))throw Error('CNPJ do fornecedor inválido.');
 return {id:input.id||null,name,document,phone:clean(input.phone),email:clean(input.email),notes:clean(input.notes)};
}
export function validateMovement(input,material){
 const type=clean(input.type),quantity=number(input.quantity),unitCost=number(input.unitCost);
 if(!material?.id)throw Error('Selecione um material cadastrado.');
 if(!['purchase','entry','exit','loss','return','adjustment'].includes(type))throw Error('Tipo de movimentação inválido.');
 if(quantity===null||quantity<=0)throw Error('Informe uma quantidade maior que zero.');
 if(['purchase','entry'].includes(type)&&(unitCost===null||unitCost<0))throw Error('Informe o custo unitário da entrada.');
 if(unitCost!==null&&unitCost<0)throw Error('O custo unitário não pode ser negativo.');
 if(input.workOrderId||input.workOrderKind){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.workOrderId||'')||!['standard','subcontract'].includes(input.workOrderKind)||!['exit','return'].includes(type))throw Error('Selecione uma obra válida somente para saída ou devolução.');
 }
 if(quantity>9999999999.9999||Math.abs(quantity*10000-Math.round(quantity*10000))>0.0001)throw Error('Quantidade com até quatro casas decimais.');
 const current=number(material.stock)||0;
 const delta=['purchase','entry','return'].includes(type)?quantity:
  ['exit','loss'].includes(type)?-quantity:quantity-current;
 if(delta===0)throw Error('O saldo já corresponde à quantidade informada.');
 if(current+delta<0)throw Error('Estoque insuficiente para esta movimentação.');
 return {materialId:material.id,type,quantity:Math.abs(delta),inputQuantity:quantity,delta,
  unitCost:['purchase','entry'].includes(type)?unitCost:(unitCost??number(material.averageCost)),
  supplierId:input.supplierId||null,workOrderId:input.workOrderId||null,workOrderKind:input.workOrderKind||null,
  reference:clean(input.reference),notes:clean(input.notes)};
}
export function stockStatus(material){
 const stock=number(material.stock)||0,min=number(material.minStock)||0;
 return {stock,min,belowMinimum:stock<min,empty:stock<=0,
  inventoryValue:Math.round(stock*(number(material.averageCost)||0)*100)/100};
}
export function applyMovement(material,movement){
 const current=number(material.stock)||0,delta=number(movement.delta);
 if(delta===null||current+delta<0)throw Error('Movimentação deixaria o estoque negativo.');
 const nextStock=current+delta;
 let average=number(material.averageCost)||0;
 if(delta>0&&['purchase','entry'].includes(movement.type)&&movement.unitCost!==null&&movement.unitCost!==undefined){
  const incoming=number(movement.unitCost);
  if(incoming===null||incoming<0)throw Error('Custo unitário inválido.');
  average=nextStock===0?0:Math.round(((current*average)+(delta*incoming))*10000/nextStock)/10000;
 }
 return {...material,stock:nextStock,averageCost:average};
}

export function workMaterialSummary(movements=[],id,kind='standard'){
 const rows=movements.filter(x=>x.workOrderId===id&&x.workOrderKind===kind);
 let total=0n,invalidCount=0;
 const items=new Map();
 for(const x of rows){
  const q=Number(x.quantity),c=Number(x.unitCost);
  if(!Number.isSafeInteger(Math.round(q*10000))||!Number.isSafeInteger(Math.round(c*10000))||x.unitCost==null||c<0||!((x.type==='exit'&&q<0)||(x.type==='return'&&q>0))){invalidCount++;continue;}
  const quantity=BigInt(Math.round(q*10000)),cost=BigInt(Math.round(c*10000));
  let value=-quantity*cost;
  if(x.workCostTotal!=null){const raw=String(x.workCostTotal),match=/^(-?)(\d+)(?:\.(\d{1,8}))?$/.exec(raw);if(!match){invalidCount++;continue;}value=(match[1]?-1n:1n)*(BigInt(match[2])*100000000n+BigInt((match[3]||'').padEnd(8,'0')));if((q<0&&value<0n)||(q>0&&value>0n)){invalidCount++;continue;}}
  total+=value;
  const row=items.get(x.materialId)||{materialId:x.materialId,quantity:0n,value:0n};
  row.quantity-=quantity;row.value+=value;items.set(x.materialId,row);
 }
 const cents=v=>{const n=Number(v>=0n?(v+500000n)/1000000n:-((-v+500000n)/1000000n));if(!Number.isSafeInteger(n))throw Error('Custo de material excede limite de cálculo.');return n;};
 return {rows,invalidCount,costCents:cents(total),items:[...items.values()].map(x=>({materialId:x.materialId,quantity:Number(x.quantity)/10000,costCents:cents(x.value)}))};
}
