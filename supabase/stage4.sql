-- Additive, compatible with previous clients. No row rewrites or RLS changes.
set local lock_timeout = '3s';
alter table public.racing_players
 add column walker jsonb,
 add constraint racing_walker_size check (walker is null or
 (jsonb_typeof(walker)='object' and octet_length(walker::text)<=512)),
 add constraint racing_speed_bounds check (speed between -7.1 and
 case car when 'excavator' then 4.1 when 'dozer' then 10.1 when 'tank' then 12.1 else 61.22 end);
revoke truncate,trigger,references on public.racing_players, public.racing_map_admins,
 public.racing_map_publication, public.products, public.businesses, public.profiles,
 public.seller_requests, public.partner_requests, public.djalka_market_settings,
 public.catalog_stats, public.djalka_market_messages, public.djalka_story_stats,
 public.djalka_couriers, public.djalka_delivery_partners, public.djalka_deliveries
 from anon, authenticated;
