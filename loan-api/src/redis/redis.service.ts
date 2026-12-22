import {
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client: Redis;

  constructor(
    private readonly configService: ConfigService,
  ) {
    const host =
      this.configService.get<string>('REDIS_HOST') ?? '127.0.0.1';

    const port =
      this.configService.get<number>('REDIS_PORT') ?? 6379;

    this.client = new Redis({
      host,
      port,
      maxRetriesPerRequest: 3,
    });

    this.client.on('connect', () => {
      console.log('Redis connected successfully');
    });

    this.client.on('error', (error) => {
      console.error('Redis connection error:', error.message);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }
}