-- Fitness: arms as an eighth muscle group. Widens the three checks; no existing row changes.
alter table public.weight_logs drop constraint if exists weight_logs_muscles_known;
alter table public.weight_logs add constraint weight_logs_muscles_known
  check (muscles <@ array['chest', 'back', 'shoulders', 'biceps', 'triceps', 'arms', 'legs', 'abs']::text[]);

alter table public.workout_sets drop constraint if exists workout_sets_muscle_check;
alter table public.workout_sets add constraint workout_sets_muscle_check
  check (muscle in ('chest', 'back', 'shoulders', 'biceps', 'triceps', 'arms', 'legs', 'abs'));

alter table public.custom_exercises drop constraint if exists custom_exercises_muscle_check;
alter table public.custom_exercises add constraint custom_exercises_muscle_check
  check (muscle in ('chest', 'back', 'shoulders', 'biceps', 'triceps', 'arms', 'legs', 'abs'));
