export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE reading_entries DROP CONSTRAINT reading_entries_book_id_fkey;
    ALTER TABLE reading_entries
      ADD CONSTRAINT reading_entries_book_id_fkey
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    ALTER TABLE reading_entries DROP CONSTRAINT reading_entries_book_id_fkey;
    ALTER TABLE reading_entries
      ADD CONSTRAINT reading_entries_book_id_fkey
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE;
  `);
};
