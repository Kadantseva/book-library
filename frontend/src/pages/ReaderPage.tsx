import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
  type RenderTask,
} from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useGetLibraryEntryQuery, useUpdateLibraryEntryMutation } from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function ReaderPage() {
  const { entryId = '' } = useParams();
  const { data: entry, isLoading, isError, error } = useGetLibraryEntryQuery(entryId, { skip: !entryId });
  const [updateEntry, updateState] = useUpdateLibraryEntryMutation();
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [rendering, setRendering] = useState(false);
  const [readerError, setReaderError] = useState('');
  const [useBrowserViewer, setUseBrowserViewer] = useState(false);
  const [viewerNotice, setViewerNotice] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setPage(entry?.currentPage ?? 1);
  }, [entry?.id]);

  useEffect(() => {
    setPdf(null);
    setReaderError('');
    if (!entry?.book.pdfUrl) return;
    let active = true;
    const loadingTask = getDocument({ url: entry.book.pdfUrl });
    loadingTask.promise.then((document) => {
      if (active) {
        setPdf(document);
        setPage((currentPage) => Math.min(currentPage, document.numPages));
      }
    }).catch((loadError: unknown) => {
      if (active) setReaderError(loadError instanceof Error ? loadError.message : 'Не удалось открыть PDF-файл.');
    });
    return () => {
      active = false;
      void loadingTask.destroy();
    };
  }, [entry?.book.pdfUrl]);

  useEffect(() => {
    if (!pdf || !canvasRef.current || useBrowserViewer) return;
    let active = true;
    let renderTask: RenderTask | undefined;
    setRendering(true);
    pdf.getPage(page).then((pdfPage) => {
      if (!active || !canvasRef.current) return;
      const viewport = pdfPage.getViewport({ scale: 1.25 });
      const pixelRatio = window.devicePixelRatio || 1;
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width * pixelRatio);
      canvas.height = Math.floor(viewport.height * pixelRatio);
      canvas.style.width = `${viewport.width}px`;
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('Браузер не смог подготовить область для страницы PDF.');
      const renderParameters: Parameters<typeof pdfPage.render>[0] = {
        canvas: null,
        canvasContext: context,
        viewport,
      };
      if (pixelRatio !== 1) renderParameters.transform = [pixelRatio, 0, 0, pixelRatio, 0, 0];
      renderTask = pdfPage.render(renderParameters);
      return renderTask.promise;
    }).then(() => {
      if (active) {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        const pixels = canvas && context ? context.getImageData(0, 0, canvas.width, canvas.height).data : null;
        let hasInk = false;
        if (pixels) {
          for (let index = 0; index < pixels.length; index += 32) {
            if (pixels[index]! < 245 || pixels[index + 1]! < 245 || pixels[index + 2]! < 245) {
              hasInk = true;
              break;
            }
          }
        }
        if (!hasInk) {
          setUseBrowserViewer(true);
          setViewerNotice('Страница не отобразилась на холсте. Открыли PDF в просмотрщике браузера.');
        }
        setRendering(false);
        setReaderError('');
      }
    }).catch((renderError: unknown) => {
      if (active) {
        setRendering(false);
        setUseBrowserViewer(true);
        setViewerNotice('Переключили PDF в просмотрщик браузера.');
        setReaderError(renderError instanceof Error ? renderError.message : 'Не удалось отобразить страницу.');
      }
    });
    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [pdf, page, useBrowserViewer]);

  useEffect(() => {
    if (!entry || !pdf || page === entry.currentPage) return;
    const timer = window.setTimeout(() => {
      void updateEntry({
        entryId: entry.id,
        status: entry.status === 'want_to_read' ? 'reading' : entry.status,
        currentPage: page,
      }).unwrap().catch((saveError: unknown) => setReaderError(apiErrorMessage(saveError)));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [entry, page, pdf, updateEntry]);

  if (isLoading) return <main className="min-h-[640px] py-20 text-sm text-[#777b72]" role="status">Открываем книгу…</main>;
  if (isError || !entry) return <main className="min-h-[640px] py-20 text-sm text-red-700" role="alert">{apiErrorMessage(error)}</main>;
  if (!entry.book.pdfUrl) return <main className="min-h-[640px] py-20"><p className="text-sm text-[#777b72]">Для этой книги PDF-файл ещё не загружен.</p><Link className="mt-3 inline-flex text-sm text-[#536849]" to="/catalog">Вернуться в каталог</Link></main>;

  return <main className="min-h-[640px] py-10 sm:py-14">
    <Link className="text-xs text-[#536849] no-underline hover:underline" to="/library">← Назад в библиотеку</Link>
    <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-[10px] font-bold tracking-[1.4px] text-[#77836d]">ЧТЕНИЕ PDF</p><h1 className="mt-2 font-display text-3xl sm:text-4xl">{entry.book.title}</h1></div>
      <a className="rounded-lg border border-[#dfe2d9] px-4 py-2.5 text-xs font-semibold text-[#536849] no-underline hover:bg-white" download href={entry.book.pdfUrl}>Скачать PDF ↓</a>
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8e9e3] bg-white/80 p-3">
      <div className="flex items-center gap-3"><button aria-label="Предыдущая страница" className="rounded-md border border-[#dfe2d9] px-3 py-2 text-sm disabled:opacity-40" disabled={page <= 1 || rendering} onClick={() => setPage((current) => Math.max(1, current - 1))} type="button">←</button><span className="text-sm text-[#50564c]">Страница <strong>{page}</strong>{pdf ? ` из ${pdf.numPages}` : ''}</span><button aria-label="Следующая страница" className="rounded-md border border-[#dfe2d9] px-3 py-2 text-sm disabled:opacity-40" disabled={!pdf || page >= pdf.numPages || rendering} onClick={() => setPage((current) => Math.min(pdf?.numPages ?? current, current + 1))} type="button">→</button></div>
      <p className="text-xs text-[#858980]" aria-live="polite">{rendering ? 'Загружаем страницу…' : updateState.isLoading ? 'Сохраняем место чтения…' : `Место чтения сохранено · стр. ${entry.currentPage === page ? page : entry.currentPage}`}</p>
    </div>
    {readerError && <p className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{readerError} <span>Проверьте, что загруженный файл не повреждён.</span></p>}
    {viewerNotice && <p className="mt-3 rounded-lg bg-[#edf2e8] px-4 py-3 text-sm text-[#465d3d]" role="status">{viewerNotice}</p>}
    <div className="mt-5 flex min-h-[65vh] justify-center overflow-auto rounded-xl bg-[#e8e9e3] p-3 sm:p-6">
      {!pdf && !readerError && <p className="py-16 text-sm text-[#777b72]" role="status">Открываем PDF…</p>}
      {useBrowserViewer
        ? <iframe className="h-[75vh] min-h-[65vh] w-full rounded-lg bg-white" key={`${entry.book.pdfUrl}-${page}`} src={`${entry.book.pdfUrl}#page=${page}`} title={`Страница ${page} книги ${entry.book.title}`} />
        : <canvas aria-label={`Страница ${page} книги ${entry.book.title}`} className="h-fit max-w-full bg-white shadow-lg" ref={canvasRef} />}
    </div>
    <p className="mt-3 text-center text-xs text-[#858980]">Позиция сохраняется автоматически и откроется здесь при следующем чтении.</p>
  </main>;
}
