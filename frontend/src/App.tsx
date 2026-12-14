import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useGetHealthQuery } from './services/api';

const eyebrow = 'flex items-center gap-2.5 text-[10px] font-bold tracking-[1.55px] text-[#77836d]';
const pageTitle = 'mb-5 mt-7 max-w-[650px] font-display text-[clamp(54px,7vw,88px)] font-medium leading-[1.04] tracking-[-3px]';

function HomePage() {
  const { data, isLoading, isError } = useGetHealthQuery();
  return (
    <main className="relative min-h-[640px] overflow-hidden py-[106px]">
      <div className={eyebrow}><span className="size-[7px] rounded-full bg-[#91a783]" />ВАШЕ ПРОСТРАНСТВО ДЛЯ ЧТЕНИЯ</div>
      <h1 className={pageTitle}>Истории,<br /><em className="font-medium text-[#788a6a]">которые</em> остаются.</h1>
      <p className="mb-[30px] max-w-[410px] text-[15px] leading-[1.8] text-[#777b72]">Собирайте прочитанное, планируйте новые открытия и возвращайтесь к любимым страницам.</p>
      <Link className="inline-flex items-center gap-[30px] rounded-[5px] bg-[#455a3d] px-5 py-[15px] text-[13px] text-white no-underline transition-colors hover:bg-[#35472f]" to="/library">Открыть библиотеку <span aria-hidden="true" className="text-[17px]">↗</span></Link>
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

function LibraryPage() {
  return <main className="min-h-[640px] py-[100px]"><div className={eyebrow}>ВАША КОЛЛЕКЦИЯ</div><h1 className={`${pageTitle} text-[64px]`}>Библиотека</h1><p className="text-[#777b72]">Здесь появятся ваши книги и список чтения.</p><Link className="text-[#536849]" to="/">← На главную</Link></main>;
}

function NotFoundPage() {
  return <main className="min-h-[640px] py-[100px]"><h1 className={`${pageTitle} text-[64px]`}>Страница не найдена</h1><Link className="text-[#536849]" to="/">Вернуться на главную</Link></main>;
}

export function App() {
  return (
    <div className="mx-auto max-w-[1440px] px-[7.2%] max-[720px]:px-[6%]">
      <header className="flex h-[92px] items-center justify-between border-b border-[#e8e9e3] max-[720px]:h-[76px]">
        <Link className="flex items-center gap-[11px] text-base font-bold tracking-[-.4px] text-[#252923] no-underline" to="/"><span className="grid size-[30px] place-items-center rounded-full bg-[#dfe8d6] font-display text-xl text-[#41583a]">к</span>книжная полка</Link>
        <nav className="flex gap-[38px] max-[720px]:hidden" aria-label="Главная навигация"><NavLink className={({ isActive }) => `text-[13px] text-[#696d65] no-underline ${isActive ? 'text-[#333a30]' : ''}`} to="/library">Моя библиотека</NavLink><a className="text-[13px] text-[#696d65] no-underline" href="#about">О проекте</a></nav>
        <Link className="rounded-md border border-[#dfe1d9] px-4 py-[11px] text-[13px] text-[#30372d] no-underline" to="/library">Начать читать <span className="ml-2.5 text-[#6b865e]">↗</span></Link>
      </header>
      <Routes><Route path="/" element={<HomePage />} /><Route path="/library" element={<LibraryPage />} /><Route path="*" element={<NotFoundPage />} /></Routes>
      <footer id="about" className="flex h-[70px] items-center justify-between border-t border-[#e8e9e3] text-[11px] text-[#92958d]"><span>Место, где каждая прочитанная история находит свой дом</span><span className="text-lg text-[#839474]">✳</span></footer>
    </div>
  );
}
