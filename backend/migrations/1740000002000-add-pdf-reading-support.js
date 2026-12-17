export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE books ADD COLUMN pdf_url text;
    ALTER TABLE reading_entries
      ADD COLUMN current_page integer NOT NULL DEFAULT 1 CHECK (current_page >= 1);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    ALTER TABLE reading_entries DROP COLUMN current_page;
    ALTER TABLE books DROP COLUMN pdf_url;
  `);
};
