import { sql } from 'slonik';
import { z } from 'zod';
import { getPool } from '../db/pool.js';
import type { ReadingStats } from '../types/catalog.js';

const summarySchema = z.object({
  total_entries: z.number().int().nonnegative(),
  want_to_read: z.number().int().nonnegative(),
  reading: z.number().int().nonnegative(),
  read: z.number().int().nonnegative(),
  average_rating: z.number().min(0).max(5),
});
const yearlyCountSchema = z.object({ year: z.number().int(), count: z.number().int().nonnegative() });
const ratingCountSchema = z.object({ rating: z.number().int().min(1).max(5), count: z.number().int().nonnegative() });

export async function getReadingStats(userId: string): Promise<ReadingStats> {
  const pool = await getPool();
  const summary = await pool.one(sql.type(summarySchema)`
    SELECT
      count(*)::int AS total_entries,
      count(*) FILTER (WHERE status = 'want_to_read')::int AS want_to_read,
      count(*) FILTER (WHERE status = 'reading')::int AS reading,
      count(*) FILTER (WHERE status = 'read')::int AS read,
      COALESCE(round(avg(rating)::numeric, 1), 0)::float8 AS average_rating
    FROM reading_entries
    WHERE user_id = ${userId}::uuid
  `);
  const completedByYear = await pool.any(sql.type(yearlyCountSchema)`
    SELECT extract(year FROM completed_at)::int AS year, count(*)::int AS count
    FROM reading_entries
    WHERE user_id = ${userId}::uuid AND status = 'read' AND completed_at IS NOT NULL
    GROUP BY extract(year FROM completed_at)
    ORDER BY year DESC
    LIMIT 10
  `);
  const ratings = await pool.any(sql.type(ratingCountSchema)`
    SELECT rating, count(*)::int AS count
    FROM reading_entries
    WHERE user_id = ${userId}::uuid AND rating IS NOT NULL
    GROUP BY rating
    ORDER BY rating
  `);

  return {
    summary: {
      totalEntries: summary.total_entries,
      wantToRead: summary.want_to_read,
      reading: summary.reading,
      read: summary.read,
      averageRating: summary.average_rating,
    },
    completedByYear: [...completedByYear].reverse(),
    ratings: [...ratings],
  };
}
