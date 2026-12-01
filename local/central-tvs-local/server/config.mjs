// Configuração da Central local. Tudo pode ser ajustado no arquivo config.json (na pasta do projeto).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULTS = {
  // Porta do servidor (os Roku usam este número no endereço).
  porta: 8787,
  // Endereço fixo desta máquina, ex.: "http://192.168.0.122:8787". Vazio = detectado a cada acesso.
  enderecoPublico: '',
  // Pasta onde ficam estado, imagens, avisos e backups. Pode ser uma pasta de rede (ex.: "\\servidor\tvs\central").
  pastaDados: './dados',
  captura: {
    // 0 = só captura quando alguém clica em "Atualizar agora". Ex.: 30 = atualiza sozinho a cada 30 minutos.
    intervaloAutomaticoMinutos: 0,
    // true = o navegador de captura roda escondido
    ocultarNavegador: true,
    esperaAposCarregarMs: 18000,
    zoomPowerBi: 89,
    margemInferiorPowerBi: 90,
    largura: 1920,
    altura: 1080,
    tempoLimiteNavegacaoMs: 120000,
    tempoLimiteDeteccaoMs: 45000
  }
};

function merge(base, extra) {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra || {})) {
    out[key] = value && typeof value === 'object' && !Array.isArray(value) && base[key] && typeof base[key] === 'object'
      ? merge(base[key], value)
      : value;
  }
  return out;
}

export function lanAddress() {
  const candidates = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const item of list || []) {
      if (item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254.')) candidates.push(item.address);
    }
  }
  return candidates.find(a => a.startsWith('192.168.')) || candidates.find(a => a.startsWith('10.')) || candidates[0] || '127.0.0.1';
}

export function loadConfig(env = process.env, file = path.join(PROJECT_ROOT, 'config.json')) {
  let user = {};
  try {
    user = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn(`[config] config.json inválido (${error.message}); usando os valores padrão.`);
  }
  const merged = merge(DEFAULTS, user);
  if (env.CENTRAL_PORT) merged.porta = Number(env.CENTRAL_PORT) || merged.porta;
  if (env.CENTRAL_DATA_DIR) merged.pastaDados = env.CENTRAL_DATA_DIR;
  if (env.CENTRAL_PUBLIC_URL) merged.enderecoPublico = env.CENTRAL_PUBLIC_URL;
  merged.pastaDadosAbsoluta = path.resolve(PROJECT_ROOT, merged.pastaDados);
  merged.enderecoPublico = String(merged.enderecoPublico || '').replace(/\/+$/, '');
  return merged;
}

/** Endereço base que as TVs e navegadores devem usar para voltar a este servidor. */
export function publicOrigin(config, request) {
  if (config.enderecoPublico) return config.enderecoPublico;
  const host = request?.headers?.host;
  if (host && !/^(localhost|127\.0\.0\.1)(:|$)/i.test(host)) return `http://${host}`;
  return `http://${lanAddress()}:${config.porta}`;
}

export function writeDefaultConfig(file = path.join(PROJECT_ROOT, 'config.json')) {
  if (fs.existsSync(file)) return false;
  fs.writeFileSync(file, JSON.stringify(DEFAULTS, null, 2) + '\n', 'utf8');
  return true;
}
