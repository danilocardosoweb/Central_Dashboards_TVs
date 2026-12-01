import {patchViewGroups} from './roku-group-patch.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT,configuration} from '../server.mjs';
const config=await configuration();
const source=path.resolve(ROOT,'..','central-tvs-local','roku');
const dist=path.join(ROOT,'dist');await fs.mkdir(dist,{recursive:true});
const stage=await fs.mkdtemp(path.join(dist,'roku-stage-'));
try{
  await fs.cp(source,stage,{recursive:true});
  const sceneFile=path.join(stage,'components','MainScene.brs');
  let scene=(await fs.readFile(sceneFile,'utf8')).replaceAll('\r\n','\n');
  scene=patchViewGroups(scene);
  scene=scene.replaceAll('__CENTRAL_URL_RESERVA__',config.reserveUrl).replaceAll('__CENTRAL_URL__',config.primaryUrl).replaceAll('__ESTACAO_PADRAO__','TV Usinagem').replaceAll('CentralDashboardsTVs','TecnoperfilUsinagemTV');
  // Bind this build to Usinagem even if the generic dev channel left a registry selection.
  const bind='    buildStationChoices()';
  if(!scene.includes(bind))throw new Error('Não foi encontrado o vínculo de estação no player.');
  scene=scene.replace(bind,`${bind}\n    exclusiveIndex = findStationChoiceIndexByName("TV Usinagem")\n    if exclusiveIndex >= 0\n        activateStationChoice(exclusiveIndex)\n        return\n    end if`);
  if(/__CENTRAL_URL|__ESTACAO_PADRAO__/.test(scene))throw new Error('Marcador de configuração pendente.');
  await fs.writeFile(sceneFile,scene);
  const fetchFile=path.join(stage,'components','FetchStateTask.brs');
  await fs.writeFile(fetchFile,(await fs.readFile(fetchFile,'utf8')).replaceAll('central-dashboard-state.json','usinagem-tv-state-v1.json'));
  const manifestFile=path.join(stage,'manifest');
  let manifest=await fs.readFile(manifestFile,'utf8');
  manifest=manifest.replace(/^title=.*$/m,'title=Tecnoperfil Usinagem TV').replace(/^subtitle=.*$/m,'subtitle=Producao, turnos e paletes - TV 192.168.0.148').replace(/^build_version=\d+/m,'build_version=70');
  await fs.writeFile(manifestFile,manifest);
  const xml=path.join(stage,'components','MainScene.xml');
  let markup=(await fs.readFile(xml,'utf8')).replaceAll('CENTRAL DE DASHBOARDS','INDICADORES DA USINAGEM');
  const overlay=/<Group id="countdownOverlay"[\s\S]*?<\/Group>/;
  if(!overlay.test(markup))throw new Error('Contador original não encontrado.');
  markup=markup.replace(overlay,`<Group id="countdownOverlay" translation="[58,1008]" visible="false">
      <Rectangle width="284" height="48" color="0xE7EFF8FF" />
      <Label translation="[15,9]" width="140" height="32" text="Troca em" color="0x315573FF" font="font:SmallSystemFont" />
      <Label id="countdownLabel" translation="[164,6]" width="105" height="36" text="00:25" horizAlign="right" color="0x104D88FF" font="font:MediumBoldSystemFont" />
    </Group>`);
  markup=markup.replace('<Timer id="syncTimer" duration="60"','<Timer id="syncTimer" duration="15"');
  await fs.writeFile(xml,markup);
  for(const file of ['README.md','bsconfig.json'])await fs.rm(path.join(stage,file),{force:true});
  const compiler=path.join(ROOT,'node_modules','brighterscript','dist','cli.js');
  execFileSync(process.execPath,[compiler,'--root-dir',stage,'--create-package','false','--copy-to-staging','false','--diagnostic-level','warn'],{cwd:ROOT,windowsHide:true,stdio:'inherit'});
  const output=path.join(dist,'Usinagem_TV_Roku_V_70.zip');
  // Literal PowerShell single-quoted paths; no command-string interpolation from external data.
  const quote=s=>`'${s.replaceAll("'","''")}'`;
  const cmd=`$ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    if(Test-Path -LiteralPath ${quote(output)}) { throw 'O pacote já existe. Preserve a versão anterior antes de gerar novamente.' }
    $taskStage = ${quote(stage)}
    $taskArchive = [System.IO.Compression.ZipFile]::Open(${quote(output)}, [System.IO.Compression.ZipArchiveMode]::Create)
    try { foreach($taskFile in Get-ChildItem -LiteralPath $taskStage -Recurse -File) {
      $taskEntry = $taskFile.FullName.Substring($taskStage.Length).TrimStart([char[]]@('\\','/')).Replace('\\','/')
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($taskArchive, $taskFile.FullName, $taskEntry, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    } } finally { $taskArchive.Dispose() }`;
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',cmd],{windowsHide:true,stdio:'inherit'});
  console.log(output);
  await fs.writeFile(path.join(dist,'PACOTE.txt'),`Usinagem TV V70\nTV: ${config.tvIp}\nPrincipal: ${config.primaryUrl}/api/state\nReserva: ${config.reserveUrl}/api/state\nZIP com caminhos POSIX corrigidos; contador inferior esquerdo; sincronização a cada 15 s; grupos aguardam o fim da tela atual.\nInstalar o ZIP substitui o canal de desenvolvimento desta TV.\nA chave Supabase permanece apenas no serviço local.\n`);
}finally{
  const resolved=path.resolve(stage);
  if(path.dirname(resolved)!==path.resolve(dist)||!path.basename(resolved).startsWith('roku-stage-'))throw new Error('Pasta temporária fora do destino esperado.');
  await fs.rm(resolved,{recursive:true,force:true});
}
