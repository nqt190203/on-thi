-- Migration bổ sung RPC cho phép người dùng tự đổi tên hiển thị (không đụng role / is_active)
create or replace function public.update_my_profile_name(p_full_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_full_name, ''));
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if length(v_name) < 2 then
    raise exception 'Full name must be at least 2 characters';
  end if;

  update public.profiles
  set full_name = v_name
  where id = v_uid;
end;
$$;

grant execute on function public.update_my_profile_name(text) to authenticated;
