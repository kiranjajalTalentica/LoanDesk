
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  UnprocessableEntityException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { Observable, of, from } from 'rxjs';
import { concatMap, catchError } from 'rxjs/operators';

import { createHash, randomUUID } from 'node:crypto';
import { Request, Response } from 'express';

import { RedisService } from '../../redis/redis.service.js';

interface IdempotencyRecord {
  requestHash: string;
  status: 'PROCESSING' | 'COMPLETED';
  owner?: string;
  response?: unknown;
  statusCode?: number;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly processingTtl = 120_000;
  private readonly completedTtl = 86_400_000;
  private readonly waitInterval = 100;
  private readonly maxWaitAttempts = 300;

  constructor(private readonly redisService: RedisService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const httpContext = context.switchToHttp();

    const request = httpContext.getRequest<Request>();
    const response = httpContext.getResponse<Response>();

    const idempotencyKey = request.headers['idempotency-key'];

    if (
      typeof idempotencyKey !== 'string' ||
      !idempotencyKey.trim()
    ) {
      throw new BadRequestException(
        'Idempotency-Key header is required',
      );
    }

    const requestHash = createHash('sha256')
      .update(JSON.stringify(request.body ?? {}))
      .digest('hex');

    const redisKey = [
      'idempotency',
      request.method,
      request.path,
      idempotencyKey,
    ].join(':');

    const owner = randomUUID();

    const record: IdempotencyRecord = {
      requestHash,
      status: 'PROCESSING',
      owner,
    };

    // SET NX is atomic: only one request can claim this key.
    const claimed = await this.redisService.client.set(
      redisKey,
      JSON.stringify(record),
      'PX',
      this.processingTtl,
      'NX',
    );

    if (!claimed) {
      return this.handleDuplicate(
        redisKey,
        requestHash,
        response,
      );
    }

    return next.handle().pipe(
      concatMap((result) =>
        from(
          this.saveCompletedResponse(
            redisKey,
            owner,
            requestHash,
            result,
            response.statusCode,
          ),
        ).pipe(
          concatMap(() => of(result)),
        ),
      ),
      catchError((error) =>
        from(this.releaseKey(redisKey, owner)).pipe(
          concatMap(() => {
            throw error;
          }),
        ),
      ),
    );
  }

  private async handleDuplicate(
    redisKey: string,
    requestHash: string,
    response: Response,
  ): Promise<Observable<unknown>> {
    for (
      let attempt = 0;
      attempt < this.maxWaitAttempts;
      attempt++
    ) {
      const storedValue =
        await this.redisService.client.get(redisKey);

      if (!storedValue) {
        throw new ConflictException(
          'Original request expired. Please retry.',
        );
      }

      const record: IdempotencyRecord =
        JSON.parse(storedValue);

      if (record.requestHash !== requestHash) {
        throw new UnprocessableEntityException(
          'Idempotency key was already used with a different request body',
        );
      }

      if (record.status === 'COMPLETED') {
        response.statusCode = record.statusCode ?? 200;

        return of(record.response);
      }

      await new Promise((resolve) =>
        setTimeout(resolve, this.waitInterval),
      );
    }

    throw new ServiceUnavailableException(
      'Original request is still processing. Please retry.',
    );
  }

  private async saveCompletedResponse(
    redisKey: string,
    owner: string,
    requestHash: string,
    result: unknown,
    statusCode: number,
  ): Promise<void> {
    const completedRecord: IdempotencyRecord = {
      requestHash,
      status: 'COMPLETED',
      response: result,
      statusCode,
    };

    const script = `
      local current = redis.call('GET', KEYS[1])

      if not current then
        return 0
      end

      local record = cjson.decode(current)

      if record.owner ~= ARGV[1] then
        return 0
      end

      redis.call('SET', KEYS[1], ARGV[2], 'PX', ARGV[3])

      return 1
    `;

    const saved = await this.redisService.client.eval(
      script,
      1,
      redisKey,
      owner,
      JSON.stringify(completedRecord),
      String(this.completedTtl),
    );

    if (saved !== 1) {
      throw new ConflictException(
        'Could not store idempotency response',
      );
    }
  }

  private async releaseKey(
    redisKey: string,
    owner: string,
  ): Promise<void> {
    const script = `
      local current = redis.call('GET', KEYS[1])

      if not current then
        return 0
      end

      local record = cjson.decode(current)

      if record.owner == ARGV[1] then
        return redis.call('DEL', KEYS[1])
      end

      return 0
    `;

    await this.redisService.client.eval(
      script,
      1,
      redisKey,
      owner,
    );
  }
}
