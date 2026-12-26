-- Stage 2: after the app deployment uses the server-only service client, remove public RPC access.
revoke execute on function public.track_event(text, public.view_event, public.access_origin, text, text)
  from public, anon, authenticated;
revoke execute on function public.submit_lead(text, public.lead_request_type, text, text, date, public.visit_period, public.access_origin, boolean, text)
  from public, anon, authenticated;
