import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import path from 'path';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore - types come with the package at runtime
// Lazy-load systeminformation to avoid hard dependency at compile time
let siModule: any = null;
async function loadSi(): Promise<any> {
  if (siModule) return siModule;
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    siModule = await import('systeminformation');
    // some bundlers expose default export
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    siModule = (siModule as any).default || siModule;
    return siModule;
  } catch (e) {
    console.error('systeminformation module not available. Falling back to zeros.');
    siModule = null;
    return null;
  }
}
import { getExecutablePath } from './config';

const execAsync = promisify(exec);

export interface ProcessInfo {
  pid: number;
  name: string;
  cpu: number;
  memory: number;
  status: 'running' | 'stopped' | 'error';
}

export interface SystemStats {
  totalMemory: number;
  freeMemory: number;
  usedMemory: number;
  cpuUsage: number;
  diskUsage: {
    total: number;
    used: number;
    free: number;
  };
}

export class SystemMonitor {
  private static instance: SystemMonitor;

  private constructor() {}

  public static getInstance(): SystemMonitor {
    if (!SystemMonitor.instance) {
      SystemMonitor.instance = new SystemMonitor();
    }
    return SystemMonitor.instance;
  }

  public async getProcessInfo(processName: string): Promise<ProcessInfo | null> {
    try {
      const isWindows = process.platform === 'win32';
      const si = await loadSi();
      if (si) {
        const procs = await si.processes();
        const targetNames = isWindows
          ? [processName.toLowerCase(), `${processName}.exe`.toLowerCase()]
          : [processName.toLowerCase()];
        const match = (procs.list || []).find((p: any) => targetNames.includes(String(p.name || '').toLowerCase()));
        if (match) {
          return {
            pid: Number(match.pid) || 0,
            name: match.name || processName,
            cpu: Number(match.cpu) || 0,
            memory: Number(match.mem || match.mem_rss || 0),
            status: 'running'
          };
        }
      } else if (!isWindows) {
        const { stdout } = await execAsync(`pgrep -f ${processName}`);
        const pids = stdout.trim().split('\n').filter(pid => pid);
        if (pids.length > 0) {
          const pid = parseInt(pids[0]);
          const { stdout: psOutput } = await execAsync(`ps -p ${pid} -o pid,comm,%cpu,%mem --no-headers`);
          const [pidStr, name, cpu, memory] = psOutput.trim().split(/\s+/);
          return {
            pid: parseInt(pidStr),
            name: name,
            cpu: parseFloat(cpu),
            memory: parseFloat(memory),
            status: 'running'
          };
        }
      }
      
      return {
        pid: 0,
        name: processName,
        cpu: 0,
        memory: 0,
        status: 'stopped'
      };
    } catch (error) {
      console.error(`Error getting process info for ${processName}:`, error);
      return {
        pid: 0,
        name: processName,
        cpu: 0,
        memory: 0,
        status: 'error'
      };
    }
  }

  public async getSystemStats(): Promise<SystemStats> {
    try {
      const si = await loadSi();
      if (!si) {
        return {
          totalMemory: 0,
          freeMemory: 0,
          usedMemory: 0,
          cpuUsage: 0,
          diskUsage: { total: 0, used: 0, free: 0 },
        };
      }

      const [mem, cpu, disks] = await Promise.all([
        si.mem(),
        si.currentLoad(),
        si.fsSize()
      ]);

      const totalMemory = mem.total;
      const freeMemory = mem.available;
      const cpuUsage = cpu.currentload;
      const systemDisk = (disks as Array<{ mount?: string; size: number; used: number }>).find((d) => d.mount === 'C:' || d.mount === '/') || (disks as any[])[0];
      const diskTotal = systemDisk ? systemDisk.size : 0;
      const diskUsed = systemDisk ? systemDisk.used : 0;
      const diskFree = Math.max(diskTotal - diskUsed, 0);

      return {
        totalMemory,
        freeMemory,
        usedMemory: Math.max(totalMemory - freeMemory, 0),
        cpuUsage: Math.min(Math.max(cpuUsage, 0), 100),
        diskUsage: {
          total: diskTotal,
          used: diskUsed,
          free: diskFree
        }
      };
    } catch (error) {
      console.error('Error getting system stats:', error);
      return {
        totalMemory: 0,
        freeMemory: 0,
        usedMemory: 0,
        cpuUsage: 0,
        diskUsage: {
          total: 0,
          used: 0,
          free: 0
        }
      };
    }
  }

  private async sleep(ms: number): Promise<void> { return new Promise(r => setTimeout(r, ms)); }

  public async restartService(serviceName: string): Promise<boolean> {
    try {
      const isWindows = process.platform === 'win32';
      
      if (isWindows) {
        await this.stopService(serviceName);
        await this.sleep(1000);
        await this.startService(serviceName);
      } else {
        await execAsync(`sudo systemctl restart ${serviceName}`);
      }
      
      return true;
    } catch (error) {
      console.error(`Error restarting service ${serviceName}:`, error);
      return false;
    }
  }

  public async startService(serviceName: string): Promise<boolean> {
    try {
      const isWindows = process.platform === 'win32';
      
      if (isWindows) {
        const exePath = getExecutablePath(serviceName as 'mangosd' | 'realmd');
        if (!exePath) throw new Error(`Executable path for ${serviceName} not configured`);
        const workDir = path.dirname(exePath);
        const cmd = `cmd.exe /c start "" /D "${workDir}" "${exePath}"`;
        await execAsync(cmd);
      } else {
        await execAsync(`sudo systemctl start ${serviceName}`);
      }
      
      return true;
    } catch (error) {
      console.error(`Error starting service ${serviceName}:`, error);
      return false;
    }
  }

  public async stopService(serviceName: string): Promise<boolean> {
    try {
      const isWindows = process.platform === 'win32';
      
      if (isWindows) {
        const si = await loadSi();
        const names = [serviceName.toLowerCase(), `${serviceName}.exe`.toLowerCase()];
        let pids: number[] = [];
        if (si) {
          const procs = await si.processes();
          pids = (procs.list || [])
            .filter((p: any) => names.includes(String(p.name || '').toLowerCase()))
            .map((p: any) => Number(p.pid))
            .filter((pid: number) => Number.isFinite(pid));
        }
        if (pids.length === 0) {
          try {
            await execAsync(`taskkill /IM ${serviceName}.exe /F`);
          } catch (e: any) {
            const msg = String(e?.stderr || e?.message || '');
            if (!/not found/i.test(msg)) {
              try { await execAsync(`taskkill /IM ${serviceName} /F`); } catch {}
            }
          }
        } else {
          for (const pid of pids) {
            try {
              await execAsync(`taskkill /PID ${pid} /F`);
            } catch (e: any) {
            }
          }
        }
      } else {
        await execAsync(`sudo systemctl stop ${serviceName}`);
      }
      
      return true;
    } catch (error) {
      console.error(`Error stopping service ${serviceName}:`, error);
      return false;
    }
  }
}

export const systemMonitor = SystemMonitor.getInstance();
