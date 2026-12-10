-- 선수는 자기 대결에 투표할 수 없다
drop policy "vote as self" on public.votes;
create policy "vote as spectator" on public.votes for insert with check (
  voter = auth.uid()
  and not exists (
    select 1 from public.battles b
    where b.id = battle_id and auth.uid() in (b.player_a, b.player_b)
  )
);
