import net from 'net';

export interface RaConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  timeoutMs?: number;
}

export class RaClient {
  private cfg: RaConfig;

  constructor(cfg?: Partial<RaConfig>) {
    this.cfg = {
      host: process.env.MANGOS_RA_HOST || '127.0.0.1',
      port: parseInt(process.env.MANGOS_RA_PORT || '3443', 10),
      user: process.env.MANGOS_RA_USER || 'admin',
      pass: process.env.MANGOS_RA_PASS || 'admin',
      timeoutMs: 10000,
      ...cfg,
    } as RaConfig;
  }

  public async exec(command: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      let buffer = '';
      let stage: 'connect' | 'user' | 'pass' | 'cmd' = 'connect';
      const timeout = setTimeout(() => {
        socket.destroy();
        reject(new Error('RA timeout'));
      }, this.cfg.timeoutMs);

      const cleanup = () => { clearTimeout(timeout); try { socket.end(); } catch {} };

      socket.on('data', (data) => {
        buffer += data.toString('utf8');
        if (stage === 'connect' && /Username:/i.test(buffer)) {
          stage = 'user';
          socket.write(this.cfg.user + '\n');
          buffer = '';
        } else if (stage === 'user' && /Password:/i.test(buffer)) {
          stage = 'pass';
          socket.write(this.cfg.pass + '\n');
          buffer = '';
        } else if ((stage === 'pass' || stage === 'cmd') && />\s*$/.test(buffer)) {
          if (stage === 'pass') {
            stage = 'cmd';
            socket.write(command + '\n');
            buffer = '';
          } else {
            cleanup();
            resolve(buffer.trim());
          }
        }
      });

      socket.on('error', (err) => { cleanup(); reject(err); });
      socket.connect(this.cfg.port, this.cfg.host);
    });
  }
}

export const raClient = new RaClient();


