-- Visely: what kind of sport the user does and their exact goal in their own words.
-- sport_type:      gym, endurance (running, cycling, swimming, triathlon), hybrid (gym + endurance),
--                  team (team / ball sports) or general (general fitness)
-- sport_goal:      e.g. "In 3 Monaten 50 km am Stück laufen"
-- sport_goal_date: optional target date (race day, deadline)
-- sport_note:      extra details for Claude (training days, current level, injuries, equipment …)
-- Run once in the Supabase SQL Editor after the earlier migrations. Safe to run again.

alter table public.profiles
  add column if not exists sport_type text
    check (sport_type is null or sport_type in ('gym', 'endurance', 'hybrid', 'team', 'general')),
  add column if not exists sport_goal text
    check (sport_goal is null or char_length(sport_goal) <= 300),
  add column if not exists sport_goal_date date,
  add column if not exists sport_note text
    check (sport_note is null or char_length(sport_note) <= 2000);
