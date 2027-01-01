-- Made-up logs for Google's reviewer account. Run it in Supabase's SQL editor after creating the user
-- reviewer@progresshub.space (Authentication → Users). It touches only that account, and replaces its logs each time,
-- so run it again before a review to have the days end yesterday.
begin;
create temp table me on commit drop as select id from auth.users where email = 'reviewer@progresshub.space';
do $$ begin if (select count(*) from me) <> 1 then raise exception 'Create reviewer@progresshub.space first'; end if; end $$;

-- Off the public leaderboard: these numbers aren't real.
insert into public.profiles (id, display_name) select id, 'Play reviewer' from me on conflict (id) do nothing;
update public.profiles set display_name = 'Play reviewer', handle = coalesce(handle, 'play_reviewer'), is_public = false where id in (select id from me);

delete from public.progress_entries where user_id in (select id from me);
insert into public.progress_entries (user_id, entry_date, total)
select me.id, current_date - 61 + n, 42000 + sum(2600 + (n * 1237) % 3900) over (order by n) from me, generate_series(1, 60) n;

insert into public.fit_profiles (user_id, sex, birth_year, height_cm, activity, goal, target_kg, weekly_rate_kg, diet, gym_days_target)
select id, 'male', 1998, 176, 'moderate', 'lose', 72, 0.5, 'nonveg', 4 from me on conflict (user_id) do nothing;

delete from public.weight_logs where user_id in (select id from me);
insert into public.weight_logs (user_id, day, kg, gym, muscles)
select me.id, d, round((79.5 - n * 0.05 + ((n * 7) % 5 - 2) * 0.12)::numeric, 1), m <> '{}', m
from me, generate_series(1, 60) n, lateral (select current_date - 61 + n as d) x,
lateral (select case extract(isodow from d)::int when 1 then array['chest', 'triceps'] when 2 then array['back', 'biceps'] when 4 then array['legs'] when 5 then array['shoulders'] else '{}'::text[] end as m) y;

delete from public.workout_sets where user_id in (select id from me);
insert into public.workout_sets (user_id, day, exercise_key, muscle, set_no, reps, weight_kg)
select w.user_id, w.day, e.key, e.muscle, s, 13 - s * 2, e.kg + (w.day - (current_date - 61)) / 14 * 2.5
from public.weight_logs w
join (values ('bench-press', 'chest', 50), ('pushdown', 'triceps', 20), ('lat-pulldown', 'back', 45), ('barbell-curl', 'biceps', 20), ('squat', 'legs', 60), ('leg-press', 'legs', 100), ('ohp', 'shoulders', 30)) e(key, muscle, kg) on e.muscle = any (w.muscles)
cross join generate_series(1, 3) s where w.user_id in (select id from me);

delete from public.food_logs where user_id in (select id from me);
insert into public.food_logs (user_id, day, meal, source, food_key, name, serving_label, servings, kcal, protein_g, carbs_g, fat_g, fiber_g)
select me.id, current_date - n, f.meal, 'builtin', f.key, f.name, f.label, f.servings, f.kcal * f.servings, f.p * f.servings, f.c * f.servings, f.fat * f.servings, f.fib * f.servings
from me, generate_series(1, 14) n, (values
  ('breakfast', 'oats-milk', 'Oats with milk', '1 bowl', 1, 270, 11, 40, 7, 4),
  ('breakfast', 'egg-boiled', 'Boiled egg', '1 pc', 2, 78, 6.3, 0.6, 5.3, 0),
  ('snack', 'banana', 'Banana', '1 pc (medium)', 1, 105, 1.3, 27, 0.4, 3.1),
  ('lunch', 'poha', 'Poha', '1 plate', 2, 270, 5, 45, 7.5, 2),
  ('dinner', 'omelette-2', 'Omelette (2 eggs)', '1 pc', 1, 190, 13, 2, 14, 0.3)
) f(meal, key, name, label, servings, kcal, p, c, fat, fib);

select (select count(*) from public.progress_entries where user_id in (select id from me)) as impressions, (select count(*) from public.weight_logs where user_id in (select id from me)) as weights,
  (select count(*) from public.workout_sets where user_id in (select id from me)) as sets, (select count(*) from public.food_logs where user_id in (select id from me)) as foods;
commit;
