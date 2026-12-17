import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../hooks';
import { api, useLoginMutation, useRegisterMutation } from '../services/api';
import { authLoggedIn } from '../features/auth/authSlice';

interface AuthPageProps {
  mode: 'login' | 'register';
}

function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'object' && data !== null && 'error' in data) {
      const apiError = data.error;
      if (typeof apiError === 'object' && apiError !== null && 'message' in apiError && typeof apiError.message === 'string') {
        return apiError.message;
      }
    }
  }
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return 'Не удалось выполнить запрос. Попробуйте ещё раз.';
}

export function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [register, registerState] = useRegisterMutation();
  const [login, loginState] = useLoginMutation();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const activeError = isRegister ? registerState.error : loginState.error;
  const isLoading = registerState.isLoading || loginState.isLoading;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const response = isRegister
        ? await register({ displayName, email, password }).unwrap()
        : await login({ email, password }).unwrap();
      dispatch(api.util.resetApiState());
      dispatch(authLoggedIn(response));
      navigate('/library', { replace: true });
    } catch {
      // RTK Query stores the details shown by the form below.
    }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-163px)] max-w-[1060px] items-center gap-12 py-16 md:grid-cols-[1fr_420px]">
      <section className="hidden md:block">
        <div className="text-[10px] font-bold tracking-[1.55px] text-[#77836d]">ВАША КНИЖНАЯ ИСТОРИЯ</div>
        <h1 className="mt-6 max-w-lg font-display text-6xl font-medium leading-[1.05] tracking-[-2px]">Чтение — это путь, который <em className="text-[#788a6a]">вы выбираете.</em></h1>
        <p className="mt-6 max-w-sm text-sm leading-7 text-[#777b72]">Создайте аккаунт, чтобы сохранять книги и возвращаться к своим впечатлениям.</p>
      </section>

      <section className="rounded-2xl border border-[#e8e9e3] bg-white/70 p-7 shadow-[0_20px_70px_#303a2010] sm:p-10">
        <Link className="text-xs text-[#687d5c] no-underline hover:underline" to="/">← На главную</Link>
        <h2 className="mt-7 font-display text-3xl font-medium text-[#2e352b]">{isRegister ? 'Создать аккаунт' : 'С возвращением'}</h2>
        <p className="mt-2 text-sm text-[#858980]">{isRegister ? 'Соберите свою личную библиотеку.' : 'Войдите, чтобы продолжить чтение.'}</p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {isRegister && <label className="block text-xs font-semibold text-[#50564c]">Как к вам обращаться
            <input autoComplete="name" className="mt-2 block w-full rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3.5 py-3 text-sm font-normal outline-none transition focus:border-[#839474] focus:ring-2 focus:ring-[#839474]/15" maxLength={80} minLength={1} onChange={(event) => setDisplayName(event.target.value)} placeholder="Ваше имя" required value={displayName} />
          </label>}
          <label className="block text-xs font-semibold text-[#50564c]">Электронная почта
            <input autoComplete="email" className="mt-2 block w-full rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3.5 py-3 text-sm font-normal outline-none transition focus:border-[#839474] focus:ring-2 focus:ring-[#839474]/15" maxLength={254} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required type="email" value={email} />
          </label>
          <label className="block text-xs font-semibold text-[#50564c]">Пароль
            <input autoComplete={isRegister ? 'new-password' : 'current-password'} className="mt-2 block w-full rounded-lg border border-[#dfe2d9] bg-[#fbfbf9] px-3.5 py-3 text-sm font-normal outline-none transition focus:border-[#839474] focus:ring-2 focus:ring-[#839474]/15" maxLength={72} minLength={8} onChange={(event) => setPassword(event.target.value)} placeholder="Не менее 8 символов" required type="password" value={password} />
          </label>
          {activeError && <p className="rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">{errorMessage(activeError)}</p>}
          <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#455a3d] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#35472f] disabled:cursor-not-allowed disabled:opacity-60" disabled={isLoading} type="submit">
            {isLoading ? 'Подождите…' : isRegister ? 'Зарегистрироваться' : 'Войти'}
            {!isLoading && <span aria-hidden="true">↗</span>}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-[#777b72]">
          {isRegister ? 'Уже есть аккаунт?' : 'Впервые здесь?'}{' '}
          <Link className="font-semibold text-[#536849] no-underline hover:underline" to={isRegister ? '/login' : '/register'}>{isRegister ? 'Войти' : 'Создать аккаунт'}</Link>
        </p>
      </section>
    </main>
  );
}
