import { useGetReadingStatsQuery } from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

const card = 'rounded-xl border border-[#e8e9e3] bg-white/75 p-5';

export function StatsPage() {
  const { data, isLoading, isError, error } = useGetReadingStatsQuery();
  if (isLoading) return <main className="min-h-[640px] py-20 text-sm text-[#777b72]" role="status">Собираем статистику…</main>;
  if (isError) return <main className="min-h-[640px] py-20 text-sm text-red-700" role="alert">{apiErrorMessage(error)}</main>;
  if (!data) return null;
  const maxYear = Math.max(1, ...data.completedByYear.map((item) => item.count));
  const maxRating = Math.max(1, ...data.ratings.map((item) => item.count));
  const stats = [
    ['Всего книг', data.summary.totalEntries],
    ['Прочитано', data.summary.read],
    ['Читаю сейчас', data.summary.reading],
    ['Средняя оценка', data.summary.averageRating ? `${data.summary.averageRating.toFixed(1)} ★` : '—'],
  ];
  return <main className="min-h-[640px] py-14 sm:py-20">
    <div className="text-[10px] font-bold tracking-[1.55px] text-[#77836d]">ВАШ ЧИТАТЕЛЬСКИЙ ПУТЬ</div>
    <h1 className="mt-4 font-display text-5xl font-medium tracking-[-1.5px] sm:text-6xl">Статистика</h1>
    <p className="mt-3 text-sm text-[#777b72]">Как менялись ваши привычки и впечатления от книг.</p>
    <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([label, value]) => <section className={card} key={label}><p className="text-xs text-[#858980]">{label}</p><p className="mt-3 font-display text-3xl text-[#465d3d]">{value}</p></section>)}</div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <section className={card}><h2 className="font-display text-2xl">Прочитано по годам</h2>{data.completedByYear.every((item) => item.count === 0) ? <p className="mt-5 text-sm text-[#858980]">Пока нет завершённых книг.</p> : <div className="mt-5 space-y-3">{data.completedByYear.map((item) => <div className="grid grid-cols-[48px_1fr_28px] items-center gap-3 text-xs" key={item.year}><span>{item.year}</span><div className="h-2 overflow-hidden rounded-full bg-[#edf0e9]"><div className="h-full rounded-full bg-[#839474]" style={{ width: `${item.count / maxYear * 100}%` }} /></div><span className="text-right">{item.count}</span></div>)}</div>}</section>
      <section className={card}><h2 className="font-display text-2xl">Распределение оценок</h2>{data.ratings.every((item) => item.count === 0) ? <p className="mt-5 text-sm text-[#858980]">Добавьте оценки в библиотеке, чтобы увидеть распределение.</p> : <div className="mt-5 space-y-3">{[...data.ratings].reverse().map((item) => <div className="grid grid-cols-[48px_1fr_28px] items-center gap-3 text-xs" key={item.rating}><span>{item.rating} ★</span><div className="h-2 overflow-hidden rounded-full bg-[#edf0e9]"><div className="h-full rounded-full bg-[#c4a37c]" style={{ width: `${item.count / maxRating * 100}%` }} /></div><span className="text-right">{item.count}</span></div>)}</div>}</section>
    </div>
    <section className={`${card} mt-5`}><h2 className="font-display text-2xl">Статусы</h2><p className="mt-3 text-sm text-[#777b72]">В планах: {data.summary.wantToRead} · Читаю: {data.summary.reading} · Прочитано: {data.summary.read}</p></section>
  </main>;
}
