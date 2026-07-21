import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ReaderDictionaryLookupQueryDto } from './reader-dictionary-lookup-query.dto';

async function validateQuery(word: unknown) {
  const dto = plainToInstance(ReaderDictionaryLookupQueryDto, { word });
  return { dto, errors: await validate(dto) };
}

describe('ReaderDictionaryLookupQueryDto', () => {
  it('trims a valid selected word', async () => {
    const { dto, errors } = await validateQuery('  world  ');

    expect(errors).toHaveLength(0);
    expect(dto.word).toBe('world');
  });

  it.each([undefined, null, '', '   ', 42])('rejects missing or invalid word %s', async (word) => {
    expect((await validateQuery(word)).errors.length).toBeGreaterThan(0);
  });

  it('accepts 64 characters and rejects 65 characters after trimming', async () => {
    expect((await validateQuery(` ${'a'.repeat(64)} `)).errors).toHaveLength(0);
    expect((await validateQuery(` ${'a'.repeat(65)} `)).errors.length).toBeGreaterThan(0);
  });
});
