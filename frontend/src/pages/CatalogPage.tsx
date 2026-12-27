import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { useAppSelector } from '../hooks';
import {
  useAddBookToLibraryMutation,
  useGetBooksQuery,
  useLazyGetBooksQuery,
  useGetAuthorsQuery,
  useGetGenresQuery,
  useUploadBookCoverMutation,
  useUploadBookPdfMutation,
  useCreateAuthorMutation,
  useCreateGenreMutation,
  useCreateBookMutation,
  type CatalogSort,
  type Book,
} from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

const pageSize = 9;

export function CatalogPage() {
  const isLoggedIn = Boolean(useAppSelector((state) => state.auth.token));
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sort, setSort] = useState<CatalogSort>('title_asc');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const [randomBook, setRandomBook] = useState<Book | null>(null);
  const [findBooks, randomState] = useLazyGetBooksQuery();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newYear, setNewYear] = useState('');
  const [selectedAuthors, setSelectedAuthors] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [genreName, setGenreName] = useState('');
  const { data: authors = [] } = useGetAuthorsQuery();
  const { data: genres = [], isLoading: genresLoading } = useGetGenresQuery();
  const { data, isLoading, isFetching, isError, error } = useGetBooksQuery({
    q: search || undefined,
    genreId: genreId || undefined,
    sort,
    page,
    pageSize,
  });
  const [addBook, addBookState] = useAddBookToLibraryMutation();
  const [uploadCover, uploadState] = useUploadBookCoverMutation();
  const [uploadPdf, pdfUploadState] = useUploadBookPdfMutation();
  const [createBook, createBookState] = useCreateBookMutation();
  const [createAuthor, createAuthorState] = useCreateAuthorMutation();
  const [createGenre, createGenreState] = useCreateGenreMutation();

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setNotice('');
    setRandomBook(null);
  }

  async function pickRandomBook() {
    if (!data?.total) return;
    setNotice('');
    try {
      const result = await findBooks({
        q: search || undefined,
        genreId: genreId || undefined,
        sort,
        page: Math.floor(Math.random() * data.total) + 1,
        pageSize: 1,
      }).unwrap();
      setRandomBook(result.items[0] ?? null);
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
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

  async function changeCover(bookId: string, file?: File) {
    if (!file) return;
    setNotice('');
    try {
      await uploadCover({ bookId, file }).unwrap();
      setNotice('Обложка обновлена.');
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
  }

  async function changePdf(bookId: string, file?: File) {
    if (!file) return;
    setNotice('');
    try {
      await uploadPdf({ bookId, file }).unwrap();
      setNotice('PDF-файл книги загружен. Теперь её можно читать из личной библиотеки.');
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
  }

  async function submitNewBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice('');
    try {
      await createBook({
        title: newTitle.trim(),
        description: newDescription.trim() || null,
        publicationYear: newYear ? Number(newYear) : null,
        authorIds: selectedAuthors,
        genreIds: selectedGenres,
      }).unwrap();
      setNewTitle(''); setNewDescription(''); setNewYear('');
      setSelectedAuthors([]); setSelectedGenres([]); setShowCreateForm(false); setPage(1); setSearch(''); setSearchInput('');
      setNotice('Книга добавлена в каталог.');
    } catch (requestError) {
      setNotice(apiErrorMessage(requestError));
    }
  }

  async function submitNewAuthor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const author = await createAuthor({ name: authorName.trim() }).unwrap();
      setSelectedAuthors((current) => [...new Set([...current, author.id])]);
      setAuthorName(''); setNotice(`Автор «${author.name}» создан.`);
    } catch (requestError) { setNotice(apiErrorMessage(requestError)); }
  }

  async function submitNewGenre(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = genreName.trim().toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    try {
      const genre = await createGenre({ name: genreName.trim(), slug }).unwrap();
      setSelectedGenres((current) => [...new Set([...current, genre.id])]);
      setGenreName(''); setNotice(`Жанр «${genre.name}» создан.`);
    } catch (requestError) { setNotice(apiErrorMessage(requestError)); }
  }

  return <main className="min-h-[640px] py-14 sm:py-20">
    <div className="text-[10px] font-bold tracking-[1.55px] text-[#77836d]">ОБЩАЯ КОЛЛЕКЦИЯ</div>
    <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
      <div><h1 className="font-display text-5xl font-medium tracking-[-1.5px] sm:text-6xl">Каталог книг</h1><p className="mt-3 text-sm text-[#777b72]">Найдите следующую историю для своей полки.</p></div>
      {isLoggedIn && <Link className="text-sm font-semibold text-[#536849] no-underline hover:underline" to="/library">Моя библиотека →</Link>}
    </div>

    {isLoggedIn && <section className="mt-6 rounded-xl border border-[#e8e9e3] bg-white/70 p-4">
      <button aria-expanded={showCreateForm} className="text-sm font-semibold text-[#536849] hover:underline" onClick={() => setShowCreateForm((shown) => !shown)} type="button">{showCreateForm ? '− Скрыть форму' : '＋ Добавить книгу в каталог'}</button>
      {showCreateForm && <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_260px]">
        <form className="grid content-start gap-3" onSubmit={(event) => void submitNewBook(event)}>
          <label className="text-xs text-[#777b72]">Название книги<input className="mt-1 block w-full rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-2.5 text-sm text-[#30372d]" maxLength={300} onChange={(event) => setNewTitle(event.target.value)} required value={newTitle} /></label>
          <label className="text-xs text-[#777b72]">Описание<textarea className="mt-1 block min-h-20 w-full rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-2.5 text-sm text-[#30372d]" maxLength={10000} onChange={(event) => setNewDescription(event.target.value)} value={newDescription} /></label>
          <label className="text-xs text-[#777b72]">Год издания<input className="mt-1 block w-full rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-2.5 text-sm text-[#30372d]" max={9999} min={1} onChange={(event) => setNewYear(event.target.value)} type="number" value={newYear} /></label>
          <fieldset className="rounded-lg border border-[#e8e9e3] p-3"><legend className="px-1 text-xs text-[#777b72]">Авторы</legend>{authors.length ? <div className="flex flex-wrap gap-3">{authors.map((author) => <label className="flex items-center gap-1.5 text-xs text-[#50564c]" key={author.id}><input checked={selectedAuthors.includes(author.id)} onChange={(event) => setSelectedAuthors((current) => event.target.checked ? [...current, author.id] : current.filter((id) => id !== author.id))} type="checkbox" />{author.name}</label>)}</div> : <p className="text-xs text-[#858980]">Создайте автора в соседней форме.</p>}</fieldset>
          <fieldset className="rounded-lg border border-[#e8e9e3] p-3"><legend className="px-1 text-xs text-[#777b72]">Жанры</legend>{genres.length ? <div className="flex flex-wrap gap-3">{genres.map((genre) => <label className="flex items-center gap-1.5 text-xs text-[#50564c]" key={genre.id}><input checked={selectedGenres.includes(genre.id)} onChange={(event) => setSelectedGenres((current) => event.target.checked ? [...current, genre.id] : current.filter((id) => id !== genre.id))} type="checkbox" />{genre.name}</label>)}</div> : <p className="text-xs text-[#858980]">Создайте жанр в соседней форме.</p>}</fieldset>
          <button className="justify-self-start rounded-lg bg-[#455a3d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50" disabled={createBookState.isLoading || selectedAuthors.length === 0 || selectedGenres.length === 0} type="submit">{createBookState.isLoading ? 'Сохраняем…' : 'Создать книгу'}</button>
          {(selectedAuthors.length === 0 || selectedGenres.length === 0) && <p className="text-xs text-[#858980]">Чтобы создать книгу, выберите хотя бы одного автора и один жанр.</p>}
        </form>
        <div className="space-y-4 rounded-lg bg-[#f7f8f4] p-4">
          <form className="space-y-2" onSubmit={(event) => void submitNewAuthor(event)}><h3 className="font-display text-lg">Новый автор</h3><input aria-label="Имя автора" className="w-full rounded-lg border border-[#dfe2d9] bg-white px-3 py-2 text-sm" maxLength={160} onChange={(event) => setAuthorName(event.target.value)} placeholder="Имя и фамилия" required value={authorName} /><button className="text-xs font-semibold text-[#536849] hover:underline disabled:opacity-50" disabled={createAuthorState.isLoading} type="submit">{createAuthorState.isLoading ? 'Создаём…' : 'Создать автора'}</button></form>
          <form className="space-y-2 border-t border-[#e4e7de] pt-4" onSubmit={(event) => void submitNewGenre(event)}><h3 className="font-display text-lg">Новый жанр</h3><input aria-label="Название жанра" className="w-full rounded-lg border border-[#dfe2d9] bg-white px-3 py-2 text-sm" maxLength={100} onChange={(event) => setGenreName(event.target.value)} placeholder="Например, фантастика" required value={genreName} /><button className="text-xs font-semibold text-[#536849] hover:underline disabled:opacity-50" disabled={createGenreState.isLoading} type="submit">{createGenreState.isLoading ? 'Создаём…' : 'Создать жанр'}</button></form>
        </div>
      </div>}
    </section>}

    <form className="mt-8 grid gap-3 rounded-xl border border-[#e8e9e3] bg-white/70 p-4 lg:grid-cols-[1fr_190px_200px_auto]" onSubmit={submitSearch}>
      <label className="sr-only" htmlFor="catalog-search">Поиск по названию или автору</label>
      <input className="min-w-0 rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-4 py-3 text-sm outline-none focus:border-[#839474] focus:ring-2 focus:ring-[#839474]/15" id="catalog-search" maxLength={120} onChange={(event) => setSearchInput(event.target.value)} placeholder="Название книги или автор" value={searchInput} />
      <label className="sr-only" htmlFor="genre-filter">Фильтр по жанру</label>
      <select className="rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-3 text-sm text-[#50564c] outline-none focus:border-[#839474]" disabled={genresLoading} id="genre-filter" onChange={(event) => { setGenreId(event.target.value); setPage(1); setRandomBook(null); }} value={genreId}>
        <option value="">Все жанры</option>
        {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
      </select>
      <label className="sr-only" htmlFor="catalog-sort">Сортировка книг</label>
      <select className="rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3 py-3 text-sm text-[#50564c]" id="catalog-sort" onChange={(event) => { setSort(event.target.value as CatalogSort); setPage(1); setRandomBook(null); }} value={sort}>
        <option value="title_asc">Название: А–Я</option>
        <option value="title_desc">Название: Я–А</option>
        <option value="year_desc">Сначала новые</option>
        <option value="year_asc">Сначала старые</option>
      </select>
      <button className="rounded-lg bg-[#455a3d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#35472f]" type="submit">Найти</button>
    </form>

    <button className="mt-4 rounded-lg border border-[#dfe2d9] px-4 py-2 text-sm font-semibold text-[#536849] hover:bg-white disabled:opacity-50" disabled={!data?.total || isFetching || randomState.isFetching} onClick={() => void pickRandomBook()} type="button">{randomState.isFetching ? 'Выбираем…' : 'Случайная книга'}</button>
    {randomBook && <section className="mt-4 flex flex-wrap items-start gap-4 rounded-xl border border-[#dfe2d9] bg-white/80 p-4" aria-label="Случайная книга" aria-live="polite">
      {randomBook.coverUrl && <img alt={`Обложка книги «${randomBook.title}»`} className="h-28 w-20 rounded-md object-cover" src={randomBook.coverUrl} />}
      <div className="min-w-0 flex-1"><p className="text-[10px] font-bold tracking-wide text-[#77836d]">СЛУЧАЙНЫЙ ВЫБОР</p><h2 className="mt-1 font-display text-2xl">{randomBook.title}</h2><p className="text-sm text-[#777b72]">{randomBook.authors.map((author) => author.name).join(', ') || 'Автор не указан'}</p>{randomBook.description && <p className="mt-2 text-sm text-[#50564c]">{randomBook.description}</p>}
        {isLoggedIn && <button className="mt-2 text-sm font-semibold text-[#536849] hover:underline" disabled={addBookState.isLoading} onClick={() => void addToLibrary(randomBook.id)} type="button">＋ В мою библиотеку</button>}
      </div>
      <button aria-label="Закрыть рекомендацию" className="text-sm text-[#777b72] hover:underline" onClick={() => setRandomBook(null)} type="button">Закрыть</button>
    </section>}

    {notice && <p className={`mt-4 rounded-lg px-4 py-3 text-sm ${notice.includes('добавлена') || notice.includes('Обложка') || notice.includes('создан') || notice.includes('загружен') ? 'bg-[#edf2e8] text-[#465d3d]' : 'bg-red-50 text-red-700'}`} role="status">{notice}</p>}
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
            <div className="mt-auto flex flex-col items-start gap-2 pt-4">{isLoggedIn ? <><button className="text-left text-xs font-semibold text-[#536849] hover:underline disabled:opacity-50" disabled={addBookState.isLoading} onClick={() => void addToLibrary(book.id)} type="button">＋ В мою библиотеку</button><label className="cursor-pointer text-xs text-[#777b72] hover:text-[#536849]">{uploadState.isLoading ? 'Загрузка обложки…' : 'Загрузить обложку'}<input accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploadState.isLoading} onChange={(event) => { void changeCover(book.id, event.target.files?.[0]); event.currentTarget.value = ''; }} type="file" /></label><label className="cursor-pointer text-xs text-[#777b72] hover:text-[#536849]">{pdfUploadState.isLoading ? 'Загрузка PDF…' : book.pdfUrl ? 'Заменить PDF книги' : 'Загрузить PDF книги'}<input accept="application/pdf,.pdf" className="sr-only" disabled={pdfUploadState.isLoading} onChange={(event) => { void changePdf(book.id, event.target.files?.[0]); event.currentTarget.value = ''; }} type="file" /></label>{book.pdfUrl && <span className="text-[10px] text-[#839474]">PDF доступен для чтения</span>}</> : <Link className="text-xs font-semibold text-[#536849] no-underline hover:underline" to="/login">Войдите, чтобы добавить</Link>}</div>
          </div>
        </article>)}
      </div>
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
    </>}
  </main>;
}
