import { Controller, Get, Query } from '@nestjs/common';

import type { ReaderDictionaryNoteResponse } from '@bookorbit/types';
import { ReaderDictionaryLookupQueryDto } from './dto/reader-dictionary-lookup-query.dto';
import { ReaderDictionaryService } from './reader-dictionary.service';

@Controller('reader-dictionary')
export class ReaderDictionaryController {
  constructor(private readonly readerDictionaryService: ReaderDictionaryService) {}

  @Get('lookup')
  lookup(@Query() query: ReaderDictionaryLookupQueryDto): Promise<ReaderDictionaryNoteResponse> {
    return this.readerDictionaryService.lookup(query.word);
  }
}
