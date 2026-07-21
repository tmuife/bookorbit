import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';

import type { ReaderDictionaryNoteResponse } from '@bookorbit/types';
import { sanitizeLogValue } from '../../common/utils/log-sanitize.utils';
import { readerDictionaryConfig } from '../../config/config';

const LOOKUP_EVENT = 'reader_dictionary.lookup';
const LOOKUP_PATH = 'reader/dictionary/lookup';

interface ProviderDictionaryMatch {
  matchedWord: string;
  phonetic: string | null;
  partOfSpeech: string | null;
  definition: string | null;
  translation: string;
}

@Injectable()
export class ReaderDictionaryService {
  private readonly logger = new Logger(ReaderDictionaryService.name);

  constructor(@Inject(readerDictionaryConfig.KEY) private readonly config: ConfigType<typeof readerDictionaryConfig>) {}

  async lookup(word: string): Promise<ReaderDictionaryNoteResponse> {
    const startedAt = Date.now();
    this.logger.log(`[${LOOKUP_EVENT}] [start] selectedLength=${word.length} timeoutMs=${this.config.timeoutMs} - dictionary lookup started`);

    try {
      const response = await this.requestProvider(word);
      const result = await this.normalizeResponse(response);
      this.logger.log(
        `[${LOOKUP_EVENT}] [end] durationMs=${Date.now() - startedAt} statusClass=2xx matched=${result.note !== null} - dictionary lookup completed`,
      );
      return result;
    } catch (error) {
      const exception = this.mapException(error);
      this.logger.warn(
        `[${LOOKUP_EVENT}] [fail] durationMs=${Date.now() - startedAt} errorClass=${exception.constructor.name} error="${sanitizeLogValue(exception.message)}" - dictionary lookup failed`,
      );
      throw exception;
    }
  }

  private async requestProvider(word: string): Promise<Response> {
    if (!this.config.baseUrl || !this.config.apiKey) {
      throw new ServiceUnavailableException('Reader Dictionary is not configured');
    }

    const url = this.buildLookupUrl(this.config.baseUrl, word);
    return fetch(url, {
      method: 'GET',
      headers: { 'X-API-Key': this.config.apiKey },
      signal: AbortSignal.timeout(this.config.timeoutMs),
    });
  }

  private buildLookupUrl(baseUrl: string, word: string): URL {
    const url = new URL(baseUrl);
    url.pathname = `${url.pathname.replace(/\/$/, '')}/${LOOKUP_PATH}`;
    url.search = '';
    url.hash = '';
    url.searchParams.set('word', word);
    return url;
  }

  private async normalizeResponse(response: Response): Promise<ReaderDictionaryNoteResponse> {
    if (!response.ok) {
      this.throwForProviderStatus(response.status);
    }

    const payload: unknown = await response.json();
    if (!this.isRecord(payload) || !Object.hasOwn(payload, 'data')) {
      throw new BadGatewayException('Reader Dictionary returned an invalid response');
    }

    if (payload.data === null) {
      return { note: null };
    }

    const match = this.parseMatch(payload.data);
    return { note: this.formatNote(match) };
  }

  private parseMatch(value: unknown): ProviderDictionaryMatch {
    if (!this.isRecord(value)) {
      throw new BadGatewayException('Reader Dictionary returned an invalid response');
    }

    return {
      matchedWord: this.readRequiredString(value.matchedWord),
      phonetic: this.readOptionalString(value.phonetic),
      partOfSpeech: this.readOptionalString(value.partOfSpeech),
      definition: this.readOptionalString(value.definition),
      translation: this.readRequiredString(value.translation),
    };
  }

  private formatNote(match: ProviderDictionaryMatch): string {
    let heading = match.matchedWord;
    if (match.phonetic) heading += ` /${match.phonetic}/`;
    if (match.partOfSpeech) heading += ` [${match.partOfSpeech}]`;

    return [heading, match.definition, match.translation].filter((line): line is string => line !== null).join('\n');
  }

  private readRequiredString(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadGatewayException('Reader Dictionary returned an invalid response');
    }
    return value.trim();
  }

  private readOptionalString(value: unknown): string | null {
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string') {
      throw new BadGatewayException('Reader Dictionary returned an invalid response');
    }
    return value.trim() || null;
  }

  private throwForProviderStatus(status: number): never {
    if (status === 401) throw new ServiceUnavailableException('Reader Dictionary credentials were rejected');
    if (status === 422) throw new BadRequestException('The selected word is invalid');
    if (status === 503) throw new ServiceUnavailableException('Reader Dictionary is unavailable');
    throw new BadGatewayException('Reader Dictionary request failed');
  }

  private mapException(error: unknown): HttpException {
    if (error instanceof HttpException) return error;
    if (this.isTimeoutError(error)) {
      return new GatewayTimeoutException('Reader Dictionary request timed out');
    }
    return new BadGatewayException('Reader Dictionary request failed');
  }

  private isTimeoutError(error: unknown): boolean {
    return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
