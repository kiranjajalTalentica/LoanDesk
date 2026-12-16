
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap, mergeMap } from 'rxjs';
import { AuditService } from '../audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
    constructor(private readonly auditService: AuditService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const request = context.switchToHttp().getRequest();

    const actor = request.user?.sub ?? 'anonymous';
    const method = request.method;
    const url = request.originalUrl;
    const correlationId = request.headers['x-correlation-id'];

    console.log('Audit - Request:', {
      actor,
      method,
      url,
      correlationId,
    });

    return next.handle().pipe(
      mergeMap(async (response) => {
          const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

          if (isMutation && !url.includes('/auth/login')) {
            await this.auditService.createAuditLog({
                actor,
                action: `${method} ${url}`.slice(0, 100),
                entityType: 'HTTP_REQUEST',
                entityId:
                request.params?.loanApplicationId ??
                response?.loanApplicationId ??
                response?.id ??
                correlationId,
                details: {
                method,
                url,
                correlationId,
                statusCode: context.switchToHttp().getResponse().statusCode,
                },
            });
          }
        return response;
      }),
    );
  }
}
