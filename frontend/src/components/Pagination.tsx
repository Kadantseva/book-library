interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;

  return <nav className="mt-8 flex items-center justify-center gap-5" aria-label="Страницы каталога">
    <button className="rounded-lg border border-[#dfe2d9] px-4 py-2 text-sm text-[#455a3d] disabled:cursor-not-allowed disabled:opacity-40" disabled={page <= 1} onClick={() => onChange(page - 1)} type="button">← Назад</button>
    <span className="text-xs text-[#777b72]" aria-live="polite">Страница {page} из {pages}</span>
    <button className="rounded-lg border border-[#dfe2d9] px-4 py-2 text-sm text-[#455a3d] disabled:cursor-not-allowed disabled:opacity-40" disabled={page >= pages} onClick={() => onChange(page + 1)} type="button">Дальше →</button>
  </nav>;
}
