/**
 * @joborc/application-workers — HTTP Delivery Command
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.4, §27 and ADR-WR-P4-003
 */

import { IdGeneratorPort } from '@joborc/application-jobs';
import { HttpDeliverySigner } from '../ports/http-delivery-signer.port.js';
import { HttpDeliveryClient } from '../ports/http-delivery-client.port.js';
import { CompleteJobWorkerUseCase } from './complete-job.command.js';
import { FailJobWorkerUseCase } from './fail-job.command.js';
import { ClaimedJobItem } from '../dto/claim.dto.js';

export interface HttpDeliverJobInput {
  organizationId: string;
  projectId: string;
  destinationUrl: string;
  deliverySecret: string;
  leaseSecret: string;
  job: ClaimedJobItem;
  timeoutMs?: number;
}

export interface HttpDeliverJobResult {
  jobId: string;
  delivered: boolean;
  httpStatus: number;
  finalStatus: 'succeeded' | 'retrying' | 'failed';
}

export class HttpDeliverJobUseCase {
  constructor(
    private signer: HttpDeliverySigner,
    private httpClient: HttpDeliveryClient,
    private completeJobUseCase: CompleteJobWorkerUseCase,
    private failJobUseCase: FailJobWorkerUseCase,
    private idGenerator: IdGeneratorPort
  ) { }

  async execute(input: HttpDeliverJobInput): Promise<HttpDeliverJobResult> {
    const { organizationId, projectId, destinationUrl, deliverySecret, leaseSecret, job } = input;
    const deliveryId = this.idGenerator.generate();

    const bodyPayload = {
      id: job.id,
      jobType: job.jobType,
      attemptNumber: job.attemptNumber,
      payload: job.payload,
      traceparent: job.traceparent,
    };

    const bodyJson = JSON.stringify(bodyPayload);
    const signature = this.signer.sign(bodyJson, deliverySecret, deliveryId);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-JobOrc-Signature': signature.signatureHeader,
      'X-JobOrc-Timestamp': signature.timestampHeader,
      'X-JobOrc-Delivery-Id': signature.deliveryId,
    };
    if (job.traceparent) {
      headers['traceparent'] = job.traceparent;
    }

    try {
      const response = await this.httpClient.deliver({
        url: destinationUrl,
        headers,
        body: bodyPayload,
        timeoutMs: input.timeoutMs ?? 30000,
      });

      const statusCode = response.statusCode;

      if (statusCode >= 200 && statusCode < 300) {
        // Success 2xx
        await this.completeJobUseCase.execute({
          organizationId,
          projectId,
          request: { leaseToken: job.leaseToken },
          leaseSecret,
        });

        return {
          jobId: job.id,
          delivered: true,
          httpStatus: statusCode,
          finalStatus: 'succeeded',
        };
      }

      // 4xx errors (non-408/429) -> non-retryable
      const isRetryable = statusCode === 408 || statusCode === 429 || statusCode >= 500;

      const failRes = await this.failJobUseCase.execute({
        organizationId,
        projectId,
        request: {
          leaseToken: job.leaseToken,
          errorCode: `JOBORC-DELIVERY-HTTP_${statusCode}`,
          errorMessage: `HTTP delivery returned status code ${statusCode}`,
          retryable: isRetryable,
        },
        leaseSecret,
      });

      return {
        jobId: job.id,
        delivered: false,
        httpStatus: statusCode,
        finalStatus: failRes.status,
      };
    } catch (err: any) {
      const failRes = await this.failJobUseCase.execute({
        organizationId,
        projectId,
        request: {
          leaseToken: job.leaseToken,
          errorCode: 'JOBORC-DELIVERY-NETWORK_ERROR',
          errorMessage: err.message ?? 'HTTP delivery network error or timeout',
          retryable: true,
        },
        leaseSecret,
      });

      return {
        jobId: job.id,
        delivered: false,
        httpStatus: 0,
        finalStatus: failRes.status,
      };
    }
  }
}
