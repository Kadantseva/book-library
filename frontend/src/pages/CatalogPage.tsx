import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { useAppSelector } from '../hooks';
import {
  useAddBookToLibraryMutation,
  useGetBooksQuery,
  useGetGenresQuery,
} from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

const pageSize = 9;

export function CatalogPage() {
  const isLoggedIn = Boolean(useAppSelector((state) => state.auth.token));
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const { data: genres = [], isLoading: genresLoading } = useGetGenresQuery();
  const { data, isLoading, isFetching, isError, error } = useGetBooksQuery({
    q: search || undefined,
    genreId: genreId || undefined,
    page,
    pageSize,
  });
  const [addBook, addBookState] = useAddBookToLibraryMutation();

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setNotice('');
  }

  async function addToLibrary(bookId: string) {
    setNotice('');
    try {
      await addBook({ bookId }).unwrap();
      setNotice('Книга добавлена в вашу библиотеку.');
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
  }

  return <main className="min-h-[640px] py-14 sm:py-20">
    <div className="text-[10px] font-bold tracking-[1.55px] text-[#77836d]">ОБЩАЯ КОЛЛЕКЦИЯ</div>
    <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
      <div><h1 className="font-display text-5xl font-medium tracking-[-1.5px] sm:text-6xl">Каталог книг</h1><p className="mt-3 text-sm text-[#777b72]">Найдите следующую историю для своей полки.</p></div>
      {isLoggedIn && <Link className="text-sm font-semibold text-[#536849] no-underline hover:underline" to="/library">Моя библиотека →</Link>}
    </div>

    <form className="mt-8 grid gap-3 rounded-xl border border-[#e8e9e3] bg-white/70 p-4 sm:grid-cols-[1fr_220px_auto]" onSubmit={submitSearch}>
      <label className="sr-only" htmlFor="catalog-search">Поиск по названию или автору</label>
      <input className="min-w-0 rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-4 py-3 text-sm outline-none focus:border-[#839474] focus:ring-2 focus:ring-[#839474]/15" id="catalog-search" maxLength={120} onChange={(event) => setSearchInput(event.target.value)} placeholder="Название книги или автор" value={searchInput} />
      <label className="sr-only" htmlFor="genre-filter">Фильтр по жанру</label>
      <select className="rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-3 text-sm text-[#50564c] outline-none focus:border-[#839474]" disabled={genresLoading} id="genre-filter" onChange={(event) => { setGenreId(event.target.value); setPage(1); }} value={genreId}>
        <option value="">Все жанры</option>
        {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
      </select>
      <button className="rounded-lg bg-[#455a3d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#35472f]" type="submit">Найти</button>
    </form>

    {notice && <p className={`mt-4 rounded-lg px-4 py-3 text-sm ${notice.includes('добавлена') ? 'bg-[#edf2e8] text-[#465d3d]' : 'bg-red-50 text-red-700'}`} role="status">{notice}</p>}
    {isLoading && <p className="py-16 text-center text-sm text-[#777b72]" role="status">Загружаем каталог…</p>}
    {isError && <p className="py-12 text-center text-sm text-red-700" role="alert">{apiErrorMessage(error)}</p>}
    {!isLoading && !isError && data?.items.length === 0 && <p className="py-16 text-center text-sm text-[#777b72]">Книги не найдены. Измените запрос или выберите другой жанр.</p>}

    {data && data.items.length > 0 && <>
      <div className="mt-6 flex items-center justify-between text-xs text-[#858980]" aria-live="polite"><span>{data.total} {data.total === 1 ? 'книга' : 'книг'}</span>{isFetching && <span>Обновляем список…</span>}</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((book) => <article className="flex min-h-[220px] gap-4 rounded-xl border border-[#e8e9e3] bg-white/75 p-4" key={book.id}>
          {book.coverUrl ? <img alt={`Обложка книги «${book.title}»`} className="h-36 w-24 shrink-0 rounded-md object-cover" loading="lazy" src={book.coverUrl} /> : <div className="grid h-36 w-24 shrink-0 place-items-center rounded-md bg-[#e8ecdf] font-display text-4xl text-[#839474]" aria-hidden="true">к</div>}
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="font-display text-xl leading-snug text-[#30372d]">{book.title}</h2>
            <p className="mt-1 text-xs text-[#777b72]">{book.authors.map((author) => author.name).join(', ') || 'Автор не указан'}</p>
            {book.publicationYear && <p className="mt-1 text-xs text-[#92958d]">{book.publicationYear}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">{book.genres.map((genre) => <span className="rounded-full bg-[#f0f2ec] px-2.5 py-1 text-[10px] text-[#627257]" key={genre.id}>{genre.name}</span>)}</div>
            <div className="mt-auto pt-4">{isLoggedIn ? <button className="text-left text-xs font-semibold text-[#536849] hover:underline disabled:opacity-50" disabled={addBookState.isLoading} onClick={() => void addToLibrary(book.id)} type="button">＋ В мою библиотеку</button> : <Link className="text-xs font-semibold text-[#536849] no-underline hover:underline" to="/login">Войдите, чтобы добавить</Link>}</div>
          </div>
        </article>)}
      </div>
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
    </>}
  </main>;
}
