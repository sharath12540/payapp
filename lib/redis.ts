import Redis from 'ioredis';

declare global {
  var __redis: Redis | undefined;
}

let redis: Redis;

try {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  redis = global.__redis ?? new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
  });

  redis.on('error', (err) => {
    console.error('[Redis] Connection error:', err);
  });

  redis.on('connect', () => {
    console.log('[Redis] Connected successfully');
  });

  if (process.env.NODE_ENV !== 'production') {
    global.__redis = redis;
  }
} catch (error) {
  console.warn('[Redis] Failed to initialize:', error);
  // Create mock Redis for development without Redis server
  redis = {
    get: async () => null,
    set: async () => 'OK',
    del: async () => 1,
    incr: async () => 1,
    expire: async () => 1,
    ttl: async () => -1,
    keys: async () => [],
    setex: async () => 'OK',
  } as any;
}

export { redis };

// Cache helper functions
export class Cache {
  /**
   * Get value from cache
   */
  static async get<T = string>(key: string): Promise<T | null> {
    try {
      const value = await redis.get(key);
      if (!value) return null;
      
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as T;
      }
    } catch (error) {
      console.error(`[Cache] Error getting key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set value in cache with optional TTL (in seconds)
   */
  static async set(key: string, value: any, ttl?: number): Promise<boolean> {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      
      if (ttl) {
        await redis.setex(key, ttl, serialized);
      } else {
        await redis.set(key, serialized);
      }
      
      return true;
    } catch (error) {
      console.error(`[Cache] Error setting key ${key}:`, error);
      return false;
    }
  }

  /**
   * Delete key from cache
   */
  static async del(key: string): Promise<boolean> {
    try {
      await redis.del(key);
      return true;
    } catch (error) {
      console.error(`[Cache] Error deleting key ${key}:`, error);
      return false;
    }
  }

  /**
   * Check if key exists
   */
  static async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`[Cache] Error checking key ${key}:`, error);
      return false;
    }
  }

  /**
   * Increment counter
   */
  static async incr(key: string): Promise<number> {
    try {
      return await redis.incr(key);
    } catch (error) {
      console.error(`[Cache] Error incrementing key ${key}:`, error);
      return 0;
    }
  }

  /**
   * Set expiry on existing key
   */
  static async expire(key: string, seconds: number): Promise<boolean> {
    try {
      await redis.expire(key, seconds);
      return true;
    } catch (error) {
      console.error(`[Cache] Error setting expiry on ${key}:`, error);
      return false;
    }
  }

  /**
   * Get multiple keys
   */
  static async mget<T = string>(keys: string[]): Promise<(T | null)[]> {
    try {
      const values = await redis.mget(...keys);
      return values.map(v => {
        if (!v) return null;
        try {
          return JSON.parse(v) as T;
        } catch {
          return v as T;
        }
      });
    } catch (error) {
      console.error('[Cache] Error getting multiple keys:', error);
      return keys.map(() => null);
    }
  }

  /**
   * Delete keys matching pattern
   */
  static async delPattern(pattern: string): Promise<number> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length === 0) return 0;
      
      return await redis.del(...keys);
    } catch (error) {
      console.error(`[Cache] Error deleting pattern ${pattern}:`, error);
      return 0;
    }
  }
}
