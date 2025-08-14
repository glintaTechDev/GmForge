import fs from 'fs';
import path from 'path';

export type ServerConfig = {
  mangosdPath: string;
  realmdPath: string;
};

const DATA_DIR = path.join(process.cwd(), 'data');
const CONFIG_PATH = path.join(DATA_DIR, 'server-config.json');

const defaultConfig: ServerConfig = {
  mangosdPath: process.env.MANGOSD_PATH || '',
  realmdPath: process.env.REALMD_PATH || '',
};

export function ensureConfigFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(CONFIG_PATH)) {
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(defaultConfig, null, 2), 'utf-8');
    }
  } catch {
    // ignore – running in readonly env
  }
}

export function getConfig(): ServerConfig {
  ensureConfigFile();
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ServerConfig>;
    return { ...defaultConfig, ...parsed } as ServerConfig;
  } catch {
    return { ...defaultConfig };
  }
}

export function updateConfig(update: Partial<ServerConfig>): ServerConfig {
  const next = { ...getConfig(), ...update } as ServerConfig;
  try {
    ensureConfigFile();
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // ignore
  }
  return next;
}

export function validateExecutable(exePath: string): boolean {
  try {
    if (!exePath) return false;
    const stat = fs.statSync(exePath);
    if (!stat.isFile()) return false;
    const ext = path.extname(exePath).toLowerCase();
    if (process.platform === 'win32') {
      return ext === '.exe';
    }
    return true;
  } catch {
    return false;
  }
}

export function getExecutablePath(serviceName: 'mangosd' | 'realmd'): string {
  const cfg = getConfig();
  if (serviceName === 'mangosd') return cfg.mangosdPath;
  return cfg.realmdPath;
}


