import { BadGatewayException, BadRequestException, GatewayTimeoutException, Logger, ServiceUnavailableException } from '@nestjs/common';

import { ReaderDictionaryService } from './reader-dictionary.service';

const configured = {
  baseUrl: 'http://backend:8000',
  apiKey: 'shared-secret',
  timeoutMs: 5000,
};

function providerResponse(data: unknown): Response {
  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeService(overrides: Partial<typeof configured> = {}) {
  return new ReaderDictionaryService({ ...configured, ...overrides });
}

describe('ReaderDictionaryService', () => {
  const fetchMock = vi.fn<typeof fetch>();
  let logSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('constructs the provider URL, query, header, timeout signal, and one GET attempt', async () => {
    fetchMock.mockResolvedValue(providerResponse(null));

    await expect(makeService().lookup('ice cream')).resolves.toEqual({ note: null });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBeInstanceOf(URL);
    expect((url as URL).toString()).toBe('http://backend:8000/reader/dictionary/lookup?word=ice+cream');
    expect(init).toMatchObject({ method: 'GET', headers: { 'X-API-Key': 'shared-secret' } });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('preserves an optional provider base path', async () => {
    fetchMock.mockResolvedValue(providerResponse(null));

    await makeService({ baseUrl: 'https://dictionary.example/api/' }).lookup('world');

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect((url as URL).toString()).toBe('https://dictionary.example/api/reader/dictionary/lookup?word=world');
  });

  it('formats a complete provider match in the required order', async () => {
    fetchMock.mockResolvedValue(
      providerResponse({
        matchedWord: ' world ',
        phonetic: ' wɜːld ',
        partOfSpeech: ' n. ',
        definition: ' the earth and all its people ',
        translation: ' 世界 ',
      }),
    );

    await expect(makeService().lookup('world')).resolves.toEqual({
      note: 'world /wɜːld/ [n.]\nthe earth and all its people\n世界',
    });
  });

  it('omits null, missing, and blank optional metadata without blank lines', async () => {
    fetchMock.mockResolvedValue(
      providerResponse({
        matchedWord: 'world',
        phonetic: null,
        partOfSpeech: '   ',
        translation: '世界',
      }),
    );

    await expect(makeService().lookup('world')).resolves.toEqual({ note: 'world\n世界' });
  });

  it('normalizes a provider miss to a nullable note', async () => {
    fetchMock.mockResolvedValue(providerResponse(null));

    await expect(makeService().lookup('unknown')).resolves.toEqual({ note: null });
  });

  it.each([
    [401, ServiceUnavailableException],
    [422, BadRequestException],
    [503, ServiceUnavailableException],
    [429, BadGatewayException],
    [500, BadGatewayException],
  ])('maps provider status %s to %s without retrying', async (status, exceptionType) => {
    fetchMock.mockResolvedValue(new Response('upstream details', { status }));

    await expect(makeService().lookup('world')).rejects.toBeInstanceOf(exceptionType);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each([
    {},
    { data: undefined },
    { data: [] },
    { data: { matchedWord: '', translation: '世界' } },
    { data: { matchedWord: 'world', translation: '   ' } },
    { data: { matchedWord: 'world', translation: '世界', phonetic: 42 } },
    { data: { matchedWord: 'world', translation: '世界', partOfSpeech: false } },
    { data: { matchedWord: 'world', translation: '世界', definition: {} } },
  ])('maps malformed success payload %j to Bad Gateway', async (payload) => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(makeService().lookup('world')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('maps invalid JSON to Bad Gateway', async () => {
    fetchMock.mockResolvedValue(new Response('not json', { status: 200 }));

    await expect(makeService().lookup('world')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('maps request timeout errors to Gateway Timeout without retrying', async () => {
    const timeoutError = new Error('The operation was aborted due to timeout');
    timeoutError.name = 'TimeoutError';
    fetchMock.mockRejectedValue(timeoutError);

    await expect(makeService().lookup('world')).rejects.toBeInstanceOf(GatewayTimeoutException);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each([{ baseUrl: undefined }, { apiKey: undefined }])(
    'returns Service Unavailable when required configuration is missing',
    async (overrides) => {
      await expect(makeService(overrides).lookup('world')).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('uses stable logs without selected content, dictionary content, credentials, headers, or raw response details', async () => {
    fetchMock.mockResolvedValueOnce(
      providerResponse({
        matchedWord: 'private-word',
        phonetic: null,
        partOfSpeech: null,
        definition: 'private-definition',
        translation: 'private-translation',
      }),
    );
    await makeService({ apiKey: 'private-key' }).lookup('private-word');

    fetchMock.mockResolvedValueOnce(new Response('private-upstream-body', { status: 500 }));
    await expect(makeService({ apiKey: 'private-key' }).lookup('private-word')).rejects.toBeInstanceOf(BadGatewayException);

    const logOutput = [...logSpy.mock.calls, ...warnSpy.mock.calls].flat().join('\n');
    expect(logOutput).toContain('[reader_dictionary.lookup] [start]');
    expect(logOutput).toContain('[reader_dictionary.lookup] [end]');
    expect(logOutput).toContain('[reader_dictionary.lookup] [fail]');
    expect(logOutput).not.toContain('private-word');
    expect(logOutput).not.toContain('private-definition');
    expect(logOutput).not.toContain('private-translation');
    expect(logOutput).not.toContain('private-key');
    expect(logOutput).not.toContain('X-API-Key');
    expect(logOutput).not.toContain('private-upstream-body');
  });
});
