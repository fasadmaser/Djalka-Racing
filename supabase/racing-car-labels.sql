-- Personal vehicle label; existing racing_players RLS policies remain unchanged.
alter table public.racing_players
  add column if not exists car_label text not null default '' check (char_length(car_label) <= 24),
  add column if not exists car_label_color text not null default '#ffffff' check (car_label_color ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists car_label_visible boolean not null default true;
