
import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();

        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        const status =
            exception instanceof HttpException
                ? exception.getStatus()
                : HttpStatus.INTERNAL_SERVER_ERROR;

        const exceptionResponse =
            exception instanceof HttpException
                ? exception.getResponse()
                : null;

        let message: string;

        if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
            const responseMessage = (exceptionResponse as any).message;

            message = Array.isArray(responseMessage)
                ? responseMessage.join(', ')
                : responseMessage || 'Request failed';
        } else if (typeof exceptionResponse === 'string') {
            message = exceptionResponse;
        } else {
            message = 'Internal server error';
        }

        const errorCode =
            status === HttpStatus.BAD_REQUEST
                ? 'VALIDATION_ERROR'
                : status === HttpStatus.NOT_FOUND
                    ? 'RESOURCE_NOT_FOUND'
                    : status >= 500
                        ? 'INTERNAL_SERVER_ERROR'
                        : 'REQUEST_ERROR';

        const correlationId =
            request.headers['x-correlation-id']?.toString() || randomUUID();

        response.status(status).json({
            errorCode,
            message,
            correlationId,
        });
    }
}
