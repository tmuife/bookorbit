import 'reflect-metadata';

import { ReaderDictionaryController } from './reader-dictionary.controller';
import { ReaderDictionaryModule } from './reader-dictionary.module';
import { ReaderDictionaryService } from './reader-dictionary.service';

describe('ReaderDictionaryModule', () => {
  it('registers its controller and service', () => {
    expect(Reflect.getMetadata('controllers', ReaderDictionaryModule)).toEqual([ReaderDictionaryController]);
    expect(Reflect.getMetadata('providers', ReaderDictionaryModule)).toEqual([ReaderDictionaryService]);
  });
});
