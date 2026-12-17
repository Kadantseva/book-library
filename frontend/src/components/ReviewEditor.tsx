import { useEffect, useState } from 'react';
import { useUpdateLibraryEntryMutation, type ReadingEntry } from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

interface ReviewEditorProps {
  entry: ReadingEntry;
}

export function ReviewEditor({ entry }: ReviewEditorProps) {
  const [rating, setRating] = useState(entry.rating?.toString() ?? '');
  const [review, setReview] = useState(entry.review ?? '');
  const [saveReview, saveState] = useUpdateLibraryEntryMutation();

  useEffect(() => {
    setRating(entry.rating?.toString() ?? '');
    setReview(entry.review ?? '');
  }, [entry.id, entry.rating, entry.review]);

  async function save() {
    await saveReview({
      entryId: entry.id,
      status: entry.status,
      rating: rating ? Number(rating) : null,
      review: review.trim() || null,
    }).unwrap();
  }

  return <div className="mt-4 border-t border-[#eceee8] pt-3">
    <label className="text-[10px] font-bold tracking-wide text-[#858980]">ВАША ОЦЕНКА
      <select className="mt-1 block w-full rounded-md border border-[#dfe2d9] bg-[#fbfbf9] px-2.5 py-2 text-xs text-[#46513e] outline-none focus:border-[#839474]" disabled={saveState.isLoading} onChange={(event) => setRating(event.target.value)} value={rating}>
        <option value="">Без оценки</option>
        {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{'★'.repeat(value)} {value} из 5</option>)}
      </select>
    </label>
    <label className="mt-3 block text-[10px] font-bold tracking-wide text-[#858980]">ОТЗЫВ
      <textarea className="mt-1 block min-h-20 w-full resize-y rounded-md border border-[#dfe2d9] bg-[#fbfbf9] px-2.5 py-2 text-xs font-normal text-[#46513e] outline-none focus:border-[#839474]" maxLength={5000} onChange={(event) => setReview(event.target.value)} placeholder="Поделитесь впечатлениями…" value={review} />
    </label>
    {saveState.error && <p className="mt-2 text-xs text-red-700" role="alert">{apiErrorMessage(saveState.error)}</p>}
    {saveState.isSuccess && <p className="mt-2 text-xs text-[#536849]" role="status">Сохранено</p>}
    <button className="mt-2 rounded-md border border-[#dfe2d9] px-3 py-2 text-xs font-semibold text-[#536849] transition hover:bg-[#f3f5ef] disabled:opacity-50" disabled={saveState.isLoading} onClick={() => void save().catch(() => undefined)} type="button">{saveState.isLoading ? 'Сохраняем…' : 'Сохранить оценку и отзыв'}</button>
  </div>;
}
