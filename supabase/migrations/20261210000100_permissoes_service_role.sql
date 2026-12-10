-- O papel service_role (Edge Functions e scripts administrativos) também passa pelos
-- gatilhos de profiles, que consultam funções do schema private.
grant usage on schema private to service_role;
grant execute on function private.current_role(), private.is_admin(), private.is_staff()
  to service_role;
