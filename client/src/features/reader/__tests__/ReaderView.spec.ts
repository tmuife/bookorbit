import { flushPromises, shallowMount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const lookupReaderDictionaryNote = vi.hoisted(() => vi.fn<(word: string) => Promise<string | null>>())
const toastMocks = vi.hoisted(() => ({
  loading: vi.fn<(message: string) => string | number>(),
  dismiss: vi.fn<(id: string | number) => void>(),
  info: vi.fn<(message: string) => void>(),
  error: vi.fn<(message: string) => void>(),
}))

let harness: ReturnType<typeof createHarness>

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { bookId: '9', fileId: '33' }, query: { format: 'epub' } }),
  useRouter: () => ({ back: () => undefined, replace: async () => undefined }),
}))
vi.mock('vue-sonner', () => ({ toast: toastMocks }))
vi.mock('../epub/api/reader-dictionary', () => ({ lookupReaderDictionaryNote }))
vi.mock('../epub/composables/useFoliate', () => ({ useFoliate: () => harness.foliate }))
vi.mock('../shared/composables/useReaderProgress', () => ({ useReaderProgress: () => harness.progress }))
vi.mock('../shared/composables/useReadingSession', () => ({ useReadingSession: () => harness.readingSession }))
vi.mock('../epub/composables/useReaderState', () => ({ useReaderState: () => harness.readerState }))
vi.mock('../shared/composables/useReaderSettings', () => ({ useReaderSettings: () => harness.bookSettings }))
vi.mock('../epub/composables/useCustomFonts', () => ({ useCustomFonts: () => harness.customFonts }))
vi.mock('../shared/composables/useVisibility', () => ({ useVisibility: () => harness.visibility }))
vi.mock('../shared/composables/useWakeLock', () => ({ useWakeLock: () => undefined }))
vi.mock('../shared/composables/useFullscreen', () => ({ useFullscreen: () => ({ toggleFullscreen: () => undefined }) }))
vi.mock('../epub/composables/useBookmarks', () => ({ useBookmarks: () => harness.bookmarks }))
vi.mock('../epub/composables/useAnnotations', () => ({ useAnnotations: () => harness.annotations }))
vi.mock('../epub/composables/useReaderSelection', () => ({ useReaderSelection: () => harness.selection }))
vi.mock('../epub/composables/useToc', () => ({ useToc: () => harness.toc }))
vi.mock('../epub/composables/useSearch', () => ({ useSearch: () => harness.search }))
vi.mock('../epub/composables/useReaderSidebarPin', () => ({
  useReaderSidebarPin: () => ({ isSidebarPinned: ref(false), toggleSidebarPinned: () => undefined, shouldCloseAfterNavigation: () => false }),
}))
vi.mock('../epub/composables/useReaderKeyboardShortcuts', () => ({
  useReaderKeyboardShortcuts: () => ({ showHelpModal: ref(false) }),
}))

import ReaderView from '../ReaderView.vue'

function createHarness() {
  const selection = {
    visible: ref(true),
    position: ref({ x: 10, y: 20 }),
    showBelow: ref(false),
    text: ref(' world '),
    cfi: ref<string | null>('epubcfi(/6/2)'),
    overlappingAnnotationId: ref<number | null>(42),
    showNoteDialog: ref(false),
    noteText: ref(''),
    show: () => undefined,
    dismiss: vi.fn<() => void>(() => {
      selection.visible.value = false
    }),
    openNoteDialog: vi.fn<(initialNote?: string) => void>((initialNote = '') => {
      selection.noteText.value = initialNote
      selection.showNoteDialog.value = true
      selection.visible.value = false
    }),
  }

  const existingAnnotation = {
    id: 42,
    bookId: 9,
    cfi: 'epubcfi(/6/2)',
    text: 'world',
    color: '#FACC15',
    style: 'highlight',
    note: 'persisted existing note',
    chapterTitle: 'Chapter 1',
  }

  return {
    selection,
    existingAnnotation,
    annotations: {
      annotations: ref([existingAnnotation]),
      load: async () => undefined,
      create: vi.fn<() => Promise<null>>().mockResolvedValue(null),
      update: vi.fn<() => Promise<null>>().mockResolvedValue(null),
      remove: () => undefined,
    },
    bookmarks: {
      bookmarks: ref([]),
      isCurrentCfiBookmarked: ref(false),
      setCfi: () => undefined,
      toggle: () => undefined,
      load: async () => undefined,
      remove: () => undefined,
    },
    progress: {
      cfi: ref<string | null>(null),
      chapterTitle: ref<string | null>('Chapter 1'),
      sectionIndex: ref(0),
      totalSections: ref(1),
      fraction: ref(0),
      locationTotal: ref(1),
      footerMode: ref('location'),
      percentage: ref(0),
      pageNumber: ref<number | null>(null),
      cycleFooterMode: () => undefined,
      updateHeadsFeet: () => undefined,
      onRelocate: () => undefined,
      load: async () => undefined,
      save: async () => undefined,
    },
    readingSession: { onActivity: () => undefined, elapsedMinutes: ref(0) },
    readerState: {
      state: ref({ fixedLayoutSpread: 'auto' }),
      activeMode: ref({ bg: 'var(--background)' }),
      isDark: ref(false),
      applyToRenderer: () => undefined,
      setFontSize: () => undefined,
      setLineHeight: () => undefined,
      setFontFamily: () => undefined,
      setMaxColumnCount: () => undefined,
      setGap: () => undefined,
      setMaxInlineSize: () => undefined,
      setMaxBlockSize: () => undefined,
      setJustify: () => undefined,
      setHyphenate: () => undefined,
      setIsDark: () => undefined,
      setThemeName: () => undefined,
      setFlow: () => undefined,
      setFixedLayoutSpread: () => undefined,
      setFontFaceCSS: () => undefined,
    },
    bookSettings: {
      load: async () => undefined,
      effective: ref({ overrideBookFormatting: false }),
      isCustomized: ref(false),
      bookDelta: ref({}),
      updateBookSettings: () => undefined,
    },
    customFonts: {
      fonts: ref([]),
      fetchFonts: async () => undefined,
      generateFontFaceCSS: () => '',
    },
    visibility: {
      headerVisible: ref(true),
      footerVisible: ref(true),
      handleMiddleTap: () => undefined,
      setVisibilityLock: () => undefined,
    },
    toc: {
      chapters: ref([]),
      expandedHrefs: ref(new Set<string>()),
      activeHref: ref(''),
      setChapters: () => undefined,
      toggleExpand: () => undefined,
      setActiveHref: () => undefined,
    },
    search: {
      results: ref([]),
      isSearching: ref(false),
      search: () => undefined,
      clear: () => undefined,
    },
    foliate: {
      loading: ref(false),
      error: ref<string | null>(null),
      view: ref(null),
      bookLanguage: ref('en'),
      isFixedLayout: ref(false),
      open: async () => undefined,
      goTo: async () => undefined,
      goToFraction: () => undefined,
      goToSection: () => undefined,
      getSectionFractions: () => [],
      getChapters: () => [],
      getLocationContext: async () => ({ chapterTitle: null, fraction: null }),
      getRenderer: () => null,
      addAnnotation: () => undefined,
      addAnnotations: () => undefined,
      deleteAnnotation: () => undefined,
      redrawAnnotation: () => undefined,
      setTextSelectedHandler: () => undefined,
      setAnnotationClickHandler: () => undefined,
    },
  }
}

const SelectionPopupStub = defineComponent({
  name: 'SelectionPopup',
  emits: ['note'],
  setup(_, { emit }) {
    return () => h('button', { 'data-test': 'add-note', onClick: () => emit('note') })
  },
})

const NoteDialogStub = defineComponent({
  name: 'NoteDialog',
  props: { modelValue: { type: String, required: true } },
  emits: ['cancel'],
  setup(_, { emit }) {
    return () => h('button', { 'data-test': 'cancel-note', onClick: () => emit('cancel') })
  },
})

function mountReader() {
  return shallowMount(ReaderView, {
    global: {
      stubs: {
        SelectionPopup: SelectionPopupStub,
        NoteDialog: NoteDialogStub,
      },
    },
  })
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

describe('ReaderView dictionary note prefill', () => {
  beforeEach(() => {
    harness = createHarness()
    lookupReaderDictionaryNote.mockReset()
    Object.values(toastMocks).forEach((mock) => mock.mockReset())
    let toastId = 0
    toastMocks.loading.mockImplementation(() => `loading-${++toastId}`)
  })

  it('replaces an existing annotation draft on a match without persisting automatically', async () => {
    lookupReaderDictionaryNote.mockResolvedValue('world /wɜːld/ [n.]\nthe earth\n世界')
    const wrapper = mountReader()
    await flushPromises()

    await wrapper.get('[data-test="add-note"]').trigger('click')
    await flushPromises()

    expect(lookupReaderDictionaryNote).toHaveBeenCalledWith('world')
    expect(harness.selection.dismiss).toHaveBeenCalled()
    expect(harness.selection.openNoteDialog).toHaveBeenCalledWith('world /wɜːld/ [n.]\nthe earth\n世界')
    expect(harness.selection.noteText.value).toBe('world /wɜːld/ [n.]\nthe earth\n世界')
    expect(harness.annotations.create).not.toHaveBeenCalled()
    expect(harness.annotations.update).not.toHaveBeenCalled()
    expect(toastMocks.dismiss).toHaveBeenCalledWith('loading-1')
  })

  it('keeps the persisted existing note unchanged when the prefilled dialog is canceled', async () => {
    lookupReaderDictionaryNote.mockResolvedValue('replacement draft')
    const wrapper = mountReader()
    await flushPromises()
    await wrapper.get('[data-test="add-note"]').trigger('click')
    await flushPromises()

    await wrapper.get('[data-test="cancel-note"]').trigger('click')

    expect(harness.selection.showNoteDialog.value).toBe(false)
    expect(harness.existingAnnotation.note).toBe('persisted existing note')
    expect(harness.annotations.update).not.toHaveBeenCalled()
  })

  it('shows no-definition feedback and opens the existing manual note flow on a miss', async () => {
    lookupReaderDictionaryNote.mockResolvedValue(null)
    const wrapper = mountReader()
    await flushPromises()
    await wrapper.get('[data-test="add-note"]').trigger('click')
    await flushPromises()

    expect(toastMocks.info).toHaveBeenCalledWith('reader.dictionary.noDefinition')
    expect(harness.selection.openNoteDialog).toHaveBeenCalledWith('persisted existing note')
    expect(toastMocks.dismiss).toHaveBeenCalledWith('loading-1')
  })

  it('shows load-error feedback and opens the existing manual note flow on failure', async () => {
    lookupReaderDictionaryNote.mockRejectedValue(new Error('lookup failed'))
    const wrapper = mountReader()
    await flushPromises()
    await wrapper.get('[data-test="add-note"]').trigger('click')
    await flushPromises()

    expect(toastMocks.error).toHaveBeenCalledWith('reader.dictionary.loadError')
    expect(harness.selection.openNoteDialog).toHaveBeenCalledWith('persisted existing note')
    expect(toastMocks.dismiss).toHaveBeenCalledWith('loading-1')
  })

  it('suppresses stale results and dismisses only each request own loading toast', async () => {
    const first = deferred<string | null>()
    const second = deferred<string | null>()
    lookupReaderDictionaryNote.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const wrapper = mountReader()
    await flushPromises()

    await wrapper.get('[data-test="add-note"]').trigger('click')
    harness.selection.text.value = 'new word'
    harness.selection.cfi.value = 'epubcfi(/6/4)'
    await wrapper.get('[data-test="add-note"]').trigger('click')

    first.resolve('stale note')
    await flushPromises()
    expect(harness.selection.openNoteDialog).not.toHaveBeenCalled()
    expect(toastMocks.dismiss).toHaveBeenCalledWith('loading-1')
    expect(toastMocks.dismiss).not.toHaveBeenCalledWith('loading-2')

    second.resolve('current note')
    await flushPromises()
    expect(harness.selection.openNoteDialog).toHaveBeenCalledWith('current note')
    expect(toastMocks.dismiss).toHaveBeenCalledWith('loading-2')
  })
})
