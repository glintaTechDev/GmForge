import mysql from 'mysql2/promise';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface ConnectionPoolStats {
  totalConnections: number;
  activeConnections: number;
  idleConnections: number;
  queuedRequests: number;
  database: string;
}

class DatabaseManager {
  private pools: Map<string, mysql.Pool> = new Map();
  private static instance: DatabaseManager;

  private constructor() {}

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  private createPool(name: string, config: DatabaseConfig): mysql.Pool {
    const existing = this.pools.get(name);
    if (existing) return existing;

    const pool = mysql.createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
      waitForConnections: true,
      connectionLimit: parseInt(process.env.DB_POOL_LIMIT || '5', 10),
      queueLimit: 0,
      multipleStatements: false,
      connectTimeout: 10000,
    });

    this.pools.set(name, pool);
    return pool;
  }

  public getPool(name: string): mysql.Pool {
    const pool = this.pools.get(name);
    if (!pool) {
      throw new Error(`Database pool '${name}' not found. Make sure to initialize it first.`);
    }
    return pool;
  }

  private initialized = false;

  public initializePools() {
    if (this.initialized) return;
    const baseConfig = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || '',
    };

    this.createPool('realmd', {
      ...baseConfig,
      database: process.env.LOGIN_DB_NAME || 'realmd',
    });

    this.createPool('mangos0', {
      ...baseConfig,
      database: process.env.WORLD_DB_NAME || 'mangos0',
    });

    this.createPool('character0', {
      ...baseConfig,
      database: process.env.CHAR_DB_NAME || 'character0',
    });

    this.initialized = true;
  }

  public async getPoolStats(poolName: string): Promise<ConnectionPoolStats> {
    const pool = this.getPool(poolName);
    
    const config = pool.config;
    const poolCluster = (pool as any)._allConnections || [];
    const acquiringConnections = (pool as any)._acquiringConnections || [];
    const freeConnections = (pool as any)._freeConnections || [];

    return {
      totalConnections: poolCluster.length || 0,
      activeConnections: poolCluster.length - freeConnections.length || 0,
      idleConnections: freeConnections.length || 0,
      queuedRequests: acquiringConnections.length || 0,
      database: poolName,
    };
  }

  public async testConnection(poolName: string): Promise<boolean> {
    let connection: mysql.PoolConnection | null = null;
    try {
      const pool = this.getPool(poolName);
      connection = await pool.getConnection();
      await connection.ping();
      return true;
    } catch (error) {
      console.error(`Connection test failed for ${poolName}:`, error);
      return false;
    } finally {
      try { connection?.release(); } catch { /* ignore */ }
    }
  }

  public async executeQuery<T = any>(
    poolName: string, 
    query: string, 
    params: any[] = []
  ): Promise<T[]> {
    const startTime = Date.now();
    try {
      const pool = this.getPool(poolName);
      const [rows] = await pool.execute(query, params);
      const duration = Date.now() - startTime;
      
      console.log(`Query executed on ${poolName} in ${duration}ms`);
      
      return rows as T[];
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`Query failed on ${poolName} after ${duration}ms:`, error);
      throw error;
    }
  }

  public async closeAll(): Promise<void> {
    const closePromises = Array.from(this.pools.values()).map(pool => pool.end());
    await Promise.all(closePromises);
    this.pools.clear();
    this.initialized = false;
  }

  public async query<T = any>(poolName: string, sql: string, params: any[] = []): Promise<T[]> {
    return this.executeQuery<T>(poolName, sql, params);
  }
}

export const dbManager = DatabaseManager.getInstance();

export async function getPlayerCount(): Promise<number> {
  try {
    const result = await dbManager.executeQuery<{ count: number }>(
      'character0',
      'SELECT COUNT(*) as count FROM characters WHERE online = 1'
    );
    return result[0]?.count || 0;
  } catch {
    return 0;
  }
}

export async function getAccountCount(): Promise<number> {
  try {
    const result = await dbManager.executeQuery<{ count: number }>(
      'realmd',
      'SELECT COUNT(*) as count FROM account'
    );
    return result[0]?.count || 0;
  } catch {
    return 0;
  }
}

export async function getServerUptime(): Promise<string> {
  try {
    const result = await dbManager.executeQuery<{ uptime: string }>(
      'mangos0',
      'SELECT SEC_TO_TIME(UNIX_TIMESTAMP() - UNIX_TIMESTAMP((SELECT starttime FROM uptime ORDER BY starttime DESC LIMIT 1))) as uptime'
    );
    return result[0]?.uptime || '00:00:00';
  } catch {
    return '00:00:00';
  }
}
