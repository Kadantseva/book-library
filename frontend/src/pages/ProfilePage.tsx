import { useGetMeQuery } from '../services/api';

export function ProfilePage() {
  const { data: user, isLoading, isError } = useGetMeQuery();
  return (
    <main className="mx-auto min-h-[640px] max-w-3xl py-20">
      <div className="text-[10px] font-bold tracking-[1.55px] text-[#77836d]">ЛИЧНЫЙ КАБИНЕТ</div>
      <h1 className="mt-5 font-display text-5xl font-medium tracking-[-1.5px]">Профиль</h1>
      {isLoading && <p className="mt-6 text-sm text-[#777b72]" role="status">Загружаем профиль…</p>}
      {isError && <p className="mt-6 text-sm text-red-700" role="alert">Не удалось загрузить профиль. Попробуйте войти снова.</p>}
      {user && <dl className="mt-10 grid gap-5 rounded-xl border border-[#e8e9e3] bg-white/70 p-6 sm:grid-cols-2">
        <div><dt className="text-xs text-[#858980]">Имя</dt><dd className="mt-1 text-sm font-semibold">{user.displayName}</dd></div>
        <div><dt className="text-xs text-[#858980]">Электронная почта</dt><dd className="mt-1 text-sm font-semibold">{user.email}</dd></div>
      </dl>}
    </main>
  );
}
