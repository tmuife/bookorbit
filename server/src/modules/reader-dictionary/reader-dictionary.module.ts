import { Module } from '@nestjs/common';

import { ReaderDictionaryController } from './reader-dictionary.controller';
import { ReaderDictionaryService } from './reader-dictionary.service';

@Module({
  controllers: [ReaderDictionaryController],
  providers: [ReaderDictionaryService],
})
export class ReaderDictionaryModule {}
