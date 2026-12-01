const routes={control:['/api/control',['GET','PUT']],dashboard:['/api/dashboard',['GET']],health:['/api/health',['GET']],refresh:['/api/refresh',['POST']]};
export async function handleUsinagemProxy(request,response,url,send,{fetcher=fetch}={}){
  const name=url.pathname.slice('/api/usinagem-tv/'.length),target=routes[name];
  if(!target)return send(response,404,{error:'Operação da Usinagem não encontrada.'});
  if(!target[1].includes(request.method))return send(response,405,{error:'Método não permitido.'});
  if(request.method!=='GET'&&request.headers.origin&&request.headers.origin!==`http://${request.headers.host}`)return send(response,403,{error:'Salve pela página da Central.'});
  let body;
  if(request.method==='PUT'){const chunks=[];let size=0;for await(const part of request){size+=part.length;if(size>16384)return send(response,413,{error:'Programação grande demais.'});chunks.push(part);}body=Buffer.concat(chunks);}
  try{
    const upstream=await fetcher(`http://127.0.0.1:8788${target[0]}`,{method:request.method,headers:body?{'Content-Type':'application/json'}:{},body,signal:AbortSignal.timeout(10000)});
    const text=await upstream.text();if(text.length>9*1024*1024)throw new Error('Resposta grande demais.');
    return send(response,upstream.status,JSON.parse(text));
  }catch{return send(response,503,{error:'O serviço exclusivo da Usinagem não respondeu. Inicie Iniciar_Usinagem_TV.cmd na pasta usinagem-tv.'});}
}
