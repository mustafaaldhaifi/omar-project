-- Run this in the application database configured by DATABASE_URL.
CREATE TABLE public.activities (
  id text COLLATE "C" PRIMARY KEY,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT activities_id_format CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*-[0-9a-f]{10}$'),
  CONSTRAINT activities_name_ar_not_blank CHECK (length(btrim(name_ar)) > 0),
  CONSTRAINT activities_name_en_not_blank CHECK (length(btrim(name_en)) > 0)
);
