import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import { ReaderDictionaryController } from './reader-dictionary.controller';
import { ReaderDictionaryService } from './reader-dictionary.service';

describe('ReaderDictionaryController', () => {
  it('registers the authenticated GET lookup route', () => {
    expect(Reflect.getMetadata(PATH_METADATA, ReaderDictionaryController)).toBe('reader-dictionary');
    expect(Reflect.getMetadata(PATH_METADATA, ReaderDictionaryController.prototype.lookup)).toBe('lookup');
    expect(Reflect.getMetadata(METHOD_METADATA, ReaderDictionaryController.prototype.lookup)).toBe(RequestMethod.GET);
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, ReaderDictionaryController)).toBeUndefined();
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, ReaderDictionaryController.prototype.lookup)).toBeUndefined();
  });

  it('delegates the trimmed query value to the service', async () => {
    const lookup = vi.fn().mockResolvedValue({ note: 'world\n世界' });
    const service = { lookup } as unknown as ReaderDictionaryService;
    const controller = new ReaderDictionaryController(service);

    await expect(controller.lookup({ word: 'world' })).resolves.toEqual({ note: 'world\n世界' });
    expect(lookup).toHaveBeenCalledWith('world');
  });
});
