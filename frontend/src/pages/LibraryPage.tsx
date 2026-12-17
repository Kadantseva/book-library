import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { ReviewEditor } from '../components/ReviewEditor';
import {
  useGetGenresQuery,
  useGetLibraryQuery,
  useRemoveLibraryEntryMutation,
  useUpdateLibraryEntryMutation,
  type ReadingStatus,
} from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

const pageSize = 8;
const statuses: Array<{ value: ReadingStatus; label: string }> = [
  { value: 'want_to_read', label: 'Хочу прочитать' },
  { value: 'reading', label: 'Читаю' },
  { value: 'read', label: 'Прочитано' },
];

export function LibraryPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReadingStatus | ''>('');
  const [genreId, setGenreId] = useState('');
  const [rating, setRating] = useState('');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const { data: genres = [] } = useGetGenresQuery();
  const { data, isLoading, isFetching, isError, error } = useGetLibraryQuery({
    q: search || undefined,
    status: status || undefined,
    genreId: genreId || undefined,
    rating: rating ? Number(rating) : undefined,
    page,
    pageSize,
  });
  const [updateEntry, updateState] = useUpdateLibraryEntryMutation();
  const [removeEntry, removeState] = useRemoveLibraryEntryMutation();

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setNotice('');
  }

  async function changeStatus(entryId: string, nextStatus: ReadingStatus) {
    setNotice('');
    try {
      await updateEntry({ entryId, status: nextStatus }).unwrap();
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
  }

  async function removeBook(entryId: string) {
    setNotice('');
    try {
      await removeEntry(entryId).unwrap();
      setNotice('Книга удалена из вашей библиотеки.');
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
  }

  return <main className="min-h-[640px] py-14 sm:py-20">
    <div className="text-[10px] font-bold tracking-[1.55px] text-[#77836d]">ВАША КОЛЛЕКЦИЯ</div>
    <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
      <div><h1 className="font-display text-5xl font-medium tracking-[-1.5px] sm:text-6xl">Моя библиотека</h1><p className="mt-3 text-sm text-[#777b72]">Ваши планы, текущие книги и прочитанные истории.</p></div>
      <Link className="text-sm font-semibold text-[#536849] no-underline hover:underline" to="/catalog">Добавить книгу →</Link>
    </div>

    <form className="mt-8 grid gap-3 rounded-xl border border-[#e8e9e3] bg-white/70 p-4 sm:grid-cols-[1fr_160px_160px_140px_auto]" onSubmit={submitSearch}>
      <label className="sr-only" htmlFor="library-search">Поиск по названию или автору</label>
      <input className="min-w-0 rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-4 py-3 text-sm outline-none focus:border-[#839474] focus:ring-2 focus:ring-[#839474]/15" id="library-search" maxLength={120} onChange={(event) => setSearchInput(event.target.value)} placeholder="Название книги или автор" value={searchInput} />
      <label className="sr-only" htmlFor="library-status">Фильтр по статусу</label>
      <select className="rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-3 text-sm text-[#50564c] outline-none focus:border-[#839474]" id="library-status" onChange={(event) => { setStatus(event.target.value as ReadingStatus | ''); setPage(1); }} value={status}>
        <option value="">Все статусы</option>
        {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <label className="sr-only" htmlFor="library-genre">Фильтр по жанру</label>
      <select className="rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-3 text-sm text-[#50564c] outline-none focus:border-[#839474]" id="library-genre" onChange={(event) => { setGenreId(event.target.value); setPage(1); }} value={genreId}>
        <option value="">Все жанры</option>
        {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
      </select>
      <label className="sr-only" htmlFor="library-rating">Минимальная оценка</label>
      <select className="rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-3 text-sm text-[#50564c] outline-none focus:border-[#839474]" id="library-rating" onChange={(event) => { setRating(event.target.value); setPage(1); }} value={rating}>
        <option value="">Любая оценка</option>
        {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>От {value} ★</option>)}
      </select>
      <button className="rounded-lg bg-[#455a3d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#35472f]" type="submit">Найти</button>
    </form>

    {notice && <p className={`mt-4 rounded-lg px-4 py-3 text-sm ${notice.includes('удалена') ? 'bg-[#edf2e8] text-[#465d3d]' : 'bg-red-50 text-red-700'}`} role="status">{notice}</p>}
    {isLoading && <p className="py-16 text-center text-sm text-[#777b72]" role="status">Загружаем вашу библиотеку…</p>}
    {isError && <p className="py-12 text-center text-sm text-red-700" role="alert">{apiErrorMessage(error)}</p>}
    {!isLoading && !isError && data?.items.length === 0 && <div className="py-16 text-center"><p className="text-sm text-[#777b72]">Здесь пока нет книг, подходящих под фильтры.</p><Link className="mt-3 inline-flex text-sm font-semibold text-[#536849] no-underline hover:underline" to="/catalog">Открыть каталог →</Link></div>}

    {data && data.items.length > 0 && <>
      <div className="mt-6 flex items-center justify-between text-xs text-[#858980]" aria-live="polite"><span>{data.total} {data.total === 1 ? 'книга' : 'книг'}</span>{isFetching && <span>Обновляем список…</span>}</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {data.items.map((entry) => <article className="flex gap-4 rounded-xl border border-[#e8e9e3] bg-white/75 p-4" key={entry.id}>
          {entry.book.coverUrl ? <img alt={`Обложка книги «${entry.book.title}»`} className="h-40 w-28 shrink-0 rounded-md object-cover" loading="lazy" src={entry.book.coverUrl} /> : <div className="grid h-40 w-28 shrink-0 place-items-center rounded-md bg-[#e8ecdf] font-display text-4xl text-[#839474]" aria-hidden="true">к</div>}
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="font-display text-xl leading-snug text-[#30372d]">{entry.book.title}</h2>
            <p className="mt-1 text-xs text-[#777b72]">{entry.book.authors.map((author) => author.name).join(', ') || 'Автор не указан'}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{entry.book.genres.map((genre) => <span className="rounded-full bg-[#f0f2ec] px-2.5 py-1 text-[10px] text-[#627257]" key={genre.id}>{genre.name}</span>)}</div>
            <label className="mt-4 text-[10px] font-bold tracking-wide text-[#858980]">СТАТУС
              <select className="mt-1 block w-full rounded-md border border-[#dfe2d9] bg-[#fbfbf9] px-2.5 py-2 text-xs text-[#46513e] outline-none focus:border-[#839474]" disabled={updateState.isLoading || removeState.isLoading} onChange={(event) => void changeStatus(entry.id, event.target.value as ReadingStatus)} value={entry.status}>
                {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            {(entry.startedAt || entry.completedAt) && <p className="mt-2 text-[10px] text-[#92958d]">{entry.startedAt && `Начало: ${entry.startedAt}`}{entry.startedAt && entry.completedAt && ' · '}{entry.completedAt && `Завершено: ${entry.completedAt}`}</p>}
            {entry.book.pdfUrl && <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold"><Link className="text-[#536849] no-underline hover:underline" to={`/reader/${entry.id}`}>Читать PDF · стр. {entry.currentPage}</Link><a className="text-[#777b72] no-underline hover:underline" download href={entry.book.pdfUrl}>Скачать PDF ↓</a></div>}
            {!entry.book.pdfUrl && <p className="mt-3 text-[10px] text-[#92958d]">PDF пока не загружен</p>}
            <ReviewEditor entry={entry} />
            <button className="mt-auto self-start pt-3 text-[11px] font-semibold text-[#9a6659] hover:underline disabled:opacity-50" disabled={removeState.isLoading || updateState.isLoading} onClick={() => void removeBook(entry.id)} type="button">Убрать из библиотеки</button>
          </div>
        </article>)}
      </div>
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
    </>}
  </main>;
}
