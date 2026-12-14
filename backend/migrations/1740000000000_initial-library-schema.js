export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      email text NOT NULL,
      password_hash text NOT NULL,
      display_name text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));

    CREATE TABLE authors (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL CHECK (length(trim(name)) > 0),
      biography text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX authors_name_lower_idx ON authors (lower(name));

    CREATE TABLE genres (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL CHECK (length(trim(name)) > 0),
      slug text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX genres_name_lower_unique ON genres (lower(name));

    CREATE TABLE books (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title text NOT NULL CHECK (length(trim(title)) > 0),
      description text,
      isbn text UNIQUE,
      publication_year integer CHECK (publication_year IS NULL OR publication_year BETWEEN 1 AND 9999),
      cover_url text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX books_title_lower_idx ON books (lower(title));

    CREATE TABLE book_authors (
      book_id uuid NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      author_id uuid NOT NULL REFERENCES authors(id) ON DELETE RESTRICT,
      PRIMARY KEY (book_id, author_id)
    );
    CREATE INDEX book_authors_author_id_idx ON book_authors (author_id);

    CREATE TABLE book_genres (
      book_id uuid NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      genre_id uuid NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
      PRIMARY KEY (book_id, genre_id)
    );
    CREATE INDEX book_genres_genre_id_idx ON book_genres (genre_id);

    CREATE TABLE reading_entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id uuid NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      status text NOT NULL DEFAULT 'want_to_read'
        CHECK (status IN ('want_to_read', 'reading', 'read')),
      started_at date,
      completed_at date,
      rating smallint CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
      review text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT reading_entries_user_book_unique UNIQUE (user_id, book_id),
      CONSTRAINT reading_entries_dates_order CHECK (
        started_at IS NULL OR completed_at IS NULL OR completed_at >= started_at
      )
    );
    CREATE INDEX reading_entries_user_status_idx ON reading_entries (user_id, status);
    CREATE INDEX reading_entries_book_id_idx ON reading_entries (book_id);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS reading_entries;
    DROP TABLE IF EXISTS book_genres;
    DROP TABLE IF EXISTS book_authors;
    DROP TABLE IF EXISTS books;
    DROP TABLE IF EXISTS genres;
    DROP TABLE IF EXISTS authors;
    DROP TABLE IF EXISTS users;
  `);
};
