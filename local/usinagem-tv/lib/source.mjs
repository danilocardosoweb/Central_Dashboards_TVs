import { calendar, midnight } from './model.mjs';
const COLUMNS={
  apontamentos:'id,tipo,maquina,operador,inicio,fim,quantidade,qtd_refugo,unidade,pedido_id,pedido_seq,ordem_trabalho,produto,comprimento_acabado_mm,comprimento_acabado,rack_acabado,rack_finalizado,exp_fluxo_id,exp_stage,exp_unidade,etapa_embalagem,created_at',
  paletes:'id,tipo,maquina,operador,inicio,fim,rack_acabado,rack_finalizado,exp_fluxo_id,exp_stage,exp_unidade,etapa_embalagem',
  paradas:'id,maquina,motivo_parada,tipo_parada,inicio,fim,created_at',
  maquinas:'id,nome,status,tipo',
  pedidos:'id,pedido_seq,pedido_cliente,cliente,produto,item_perfil,unidade,qtd_pedido,saldo_a_prod,dt_fatura,status,created_at',
  sucata:'id,apontamento_id,unidade,quantidade_sucateada,status,created_at',
  ferramentas:'id,ferramenta,codigo,peso_linear,comprimento_mm,ativo,teorico_produtividade_pcs_hora,updated_at',
  instrucoes:'id,codigo_item,codigo_perfil,comprimento_acabado_mm,produtividade_padrao_pcs_hora,ativo,status,updated_at'
};
export async function readTable(config, name, filters={}, {fetcher=fetch,pageSize=500,maxRows=100000}={}) {
  const table=name==='sucata'?'apontamentos_sucata':name==='ferramentas'?'ferramentas_cfg':name==='paletes'?'apontamentos':name==='instrucoes'?'it_digitais':name;
  if(!COLUMNS[name])throw new Error('Tabela não autorizada.');
  const url=new URL(`/rest/v1/${table}`,config.supabaseUrl);
  url.searchParams.set('select',COLUMNS[name]); url.searchParams.set('order','id.asc');
  for(const [key,value] of Object.entries(filters))url.searchParams.set(key,value);
  const rows=[]; let expected=null;
  while(true) {
    const query=new URL(url);query.searchParams.set('offset',String(rows.length));query.searchParams.set('limit',String(pageSize));
    const response=await fetcher(query,{headers:{apikey:config.publishableKey,Accept:'application/json',Prefer:'count=exact'},signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error(`Leitura de ${table}: HTTP ${response.status}. Verifique a chave e as permissões de SELECT.`);
    const total=response.headers.get('content-range')?.match(/\/(\d+)$/)?.[1];
    if(total!==undefined) { const count=Number(total);if(expected!==null&&count!==expected)throw new Error(`A base mudou durante a leitura de ${table}; nova tentativa no próximo ciclo.`); expected=count; }
    const text=await response.text();if(text.length>16*1024*1024)throw new Error('Resposta da base excede o limite de leitura.');
    const page=JSON.parse(text);if(!Array.isArray(page))throw new Error(`Resposta inválida de ${table}.`);
    rows.push(...page);
    if(rows.length>maxRows)throw new Error(`Limite de ${maxRows} registros excedido em ${table}; atualização cancelada para evitar totais incompletos.`);
    if(expected!==null ? rows.length>=expected : page.length<pageSize)break;
    if(!page.length)throw new Error(`Paginação incompleta de ${table}.`);
  }
  if(new Set(rows.map(r=>r.id)).size!==rows.length)throw new Error(`Registros repetidos durante a paginação de ${table}.`);
  return rows;
}
export async function loadSource(config, now=new Date(),options={}) {
  const from=new Date(midnight(calendar(now).history)).toISOString();
  const entries=await Promise.all([
    readTable(config,'apontamentos',{tipo:'eq.usinagem'},options),
    // Include stops beginning before the reporting range and still overlapping it.
    readTable(config,'paradas',{or:`(fim.gte.${from},fim.is.null)`},options),
    readTable(config,'maquinas',{},options),readTable(config,'pedidos',{},options),
    readTable(config,'sucata',{status:'eq.ativo'},options),
    readTable(config,'ferramentas',{},options),readTable(config,'instrucoes',{ativo:'eq.true'},options)
  ]);
  const data=Object.fromEntries(['apontamentos','paradas','maquinas','pedidos','sucata','ferramentas','instrucoes'].map((name,i)=>[name,entries[i]]));
  data.paletes=data.apontamentos;
  return data;
}
