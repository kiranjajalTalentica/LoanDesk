import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BorrowerModule } from './borrower/borrower.module.js';
import { LoanModule } from './loan/loan.module.js';
import { KycModule } from './kyc/kyc.module.js';
import { MandateModule } from './mandate/mandate.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import Joi from 'joi';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth/jwt-auth.guard'
import { RolesGuard } from './auth/guards/roles/roles.guard';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id/correlation-id.middleware';
import { AuditModule } from './audit/audit.module.js';
import { WebhookModule } from './webhook/webhook.module.js';
import { RedisModule } from './redis/redis.module.js';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { EmiModule } from './emi/emi.module';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import basicAuth from 'express-basic-auth';
import { Request, Response, NextFunction } from 'express';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().required(),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_DATABASE: Joi.string().required(),
      })
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),

    ScheduleModule.forRoot(),

    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('REDIS_HOST') ?? '127.0.0.1',
          port: configService.get<number>('REDIS_PORT') ?? 6379,
        },
      }),
    }),

    BullBoardModule.forRoot({
      route: '/admin/queues',
      adapter: ExpressAdapter,
      middleware: (
        req: Request,
        res: Response,
        next: NextFunction,
      ) => {
        const username = process.env.BULL_BOARD_USER;
        const password = process.env.BULL_BOARD_PASSWORD;

        if (!username || !password) {
          res.status(503).send('Bull Board credentials are not configured');
          return;
        }

        return basicAuth({
          challenge: true,
          users: {
            [username]: password,
          },
        })(req, res, next);
      },
    }),
    BorrowerModule,
    LoanModule,
    KycModule,
    MandateModule,
    AuthModule,
    AuditModule,
    WebhookModule,
    RedisModule,
    EmiModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule{
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes({path: '*', method: RequestMethod.ALL})
  }
}
