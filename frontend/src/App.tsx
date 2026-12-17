import { lazy, Suspense } from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { useGetHealthQuery, api } from './services/api';
import { authLoggedOut } from './features/auth/authSlice';
import { useAppDispatch, useAppSelector } from './hooks';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { CatalogPage } from './pages/CatalogPage';
import { LibraryPage } from './pages/LibraryPage';
import { StatsPage } from './pages/StatsPage';
const ReaderPage = lazy(() => import('./pages/ReaderPage').then((module) => ({ default: module.ReaderPage })));

const eyebrow = 'flex items-center gap-2.5 text-[10px] font-bold tracking-[1.55px] text-[#77836d]';
const pageTitle = 'mb-5 mt-7 max-w-[650px] font-display text-[clamp(54px,7vw,88px)] font-medium leading-[1.04] tracking-[-3px]';
const navLink = ({ isActive }: { isActive: boolean }) => `text-[13px] no-underline transition-colors ${isActive ? 'text-[#35472f]' : 'text-[#696d65] hover:text-[#35472f]'}`;

function HomePage() {
  const { data, isLoading, isError } = useGetHealthQuery();
  const token = useAppSelector((state) => state.auth.token);
  return (
    <main className="relative min-h-[640px] overflow-hidden py-[106px]">
      <div className={eyebrow}><span className="size-[7px] rounded-full bg-[#91a783]" />ВАШЕ ПРОСТРАНСТВО ДЛЯ ЧТЕНИЯ</div>
      <h1 className={pageTitle}>Истории,<br /><em className="font-medium text-[#788a6a]">которые</em> остаются.</h1>
      <p className="mb-[30px] max-w-[410px] text-[15px] leading-[1.8] text-[#777b72]">Собирайте прочитанное, планируйте новые открытия и возвращайтесь к любимым страницам.</p>
      <Link className="inline-flex items-center gap-[30px] rounded-[5px] bg-[#455a3d] px-5 py-[15px] text-[13px] text-white no-underline transition-colors hover:bg-[#35472f]" to={token ? '/library' : '/register'}>{token ? 'Открыть библиотеку' : 'Создать свою библиотеку'} <span aria-hidden="true" className="text-[17px]">↗</span></Link>
      <div className="mt-6 text-[11px] text-[#969a91]" role="status">
        {isLoading ? 'Подключаемся к серверу…' : isError ? 'Сервер пока недоступен' : `Сервер работает · ${data?.service}`}
      </div>
      <div className="absolute right-[5%] top-[150px] h-[360px] w-[340px] max-[720px]:bottom-[14px] max-[720px]:right-0 max-[720px]:top-auto max-[720px]:scale-75 max-[720px]:origin-bottom-right" aria-hidden="true">
        <div className="absolute right-5 top-[15px] size-[245px] rounded-full bg-[#e8ecdf]" />
        <div className="absolute bottom-[22px] right-[125px] h-[255px] w-[145px] rotate-[-9deg] rounded-[5px_10px_10px_5px] bg-[#c9d2bc] shadow-[15px_20px_35px_#39392a18] after:absolute after:bottom-0 after:left-3 after:top-0 after:w-0.5 after:bg-white/25" />
        <div className="absolute bottom-[22px] right-6 h-[290px] w-[154px] rotate-[8deg] rounded-[5px_10px_10px_5px] bg-[#586b4c] shadow-[15px_20px_35px_#39392a18] after:absolute after:bottom-0 after:left-3 after:top-0 after:w-0.5 after:bg-white/25" />
        <div className="absolute bottom-[10px] right-[185px] h-[225px] w-[135px] rotate-[-17deg] rounded-[5px_10px_10px_5px] bg-[#d9b99a] shadow-[15px_20px_35px_#39392a18] after:absolute after:bottom-0 after:left-3 after:top-0 after:w-0.5 after:bg-white/25" />
      </div>
    </main>
  );
}

function RequireAuth() {
  const token = useAppSelector((state) => state.auth.token);
  return token ? <Outlet /> : <Navigate replace to="/login" />;
}

function NotFoundPage() {
  return <main className="min-h-[640px] py-[100px]"><h1 className={`${pageTitle} text-[64px]`}>Страница не найдена</h1><Link className="text-[#536849]" to="/">Вернуться на главную</Link></main>;
}

function AppHeader() {
  const token = useAppSelector((state) => state.auth.token);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  function signOut() {
    dispatch(authLoggedOut());
    dispatch(api.util.resetApiState());
    navigate('/', { replace: true });
  }

  return <header className="flex h-[92px] items-center justify-between border-b border-[#e8e9e3] max-[720px]:h-[76px]">
    <Link className="flex shrink-0 items-center gap-[11px] text-base font-bold tracking-[-.4px] text-[#252923] no-underline" to="/"><span className="grid size-[30px] place-items-center rounded-full bg-[#dfe8d6] font-display text-xl text-[#41583a]">к</span><span className="max-[420px]:hidden">книжная полка</span></Link>
    <nav className="flex items-center gap-6 max-[720px]:gap-3" aria-label="Главная навигация">
      <NavLink className={navLink} to="/catalog">Каталог</NavLink>
      {token && <NavLink className={navLink} to="/library">Моя библиотека</NavLink>}
      {token && <NavLink className={navLink} to="/stats">Статистика</NavLink>}
      {token ? <><NavLink className={navLink} to="/profile">Профиль</NavLink><button className="text-[13px] text-[#696d65] hover:text-[#35472f]" onClick={signOut} type="button">Выйти</button></> : <Link className="rounded-md border border-[#dfe1d9] px-4 py-[11px] text-[13px] text-[#30372d] no-underline" to="/login">Войти</Link>}
    </nav>
  </header>;
}

export function App() {
  return (
    <div className="mx-auto max-w-[1440px] px-[7.2%] max-[720px]:px-[6%]">
      <AppHeader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/reader/:entryId" element={<Suspense fallback={<main className="min-h-[640px] py-20 text-sm text-[#777b72]" role="status">Загружаем PDF-читалку…</main>}><ReaderPage /></Suspense>} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <footer id="about" className="flex h-[70px] items-center justify-between border-t border-[#e8e9e3] text-[11px] text-[#92958d]"><span>Место, где каждая прочитанная история находит свой дом</span><span className="text-lg text-[#839474]">✳</span></footer>
    </div>
  );
}
