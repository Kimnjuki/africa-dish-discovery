-- R3-5 wave 2–3 duplicate consolidation seeds for url_redirects.
-- Safe to re-run: ON CONFLICT DO NOTHING on old_path.

INSERT INTO public.url_redirects (old_path, new_path, status_code, notes)
VALUES
  ('/recipe/atti-k-c-te-d-ivoire', '/recipe/attieke-ci', 301, 'wave2 mangled attiéké slug'),
  ('/recipe/bissap-juice', '/recipe/bissap-senegal', 301, 'wave2 bissap juice duplicate'),
  ('/recipe/bissap-juice-senegal', '/recipe/bissap-senegal', 301, 'wave2 bissap juice senegal duplicate'),
  ('/recipe/bissap-sn', '/recipe/bissap-senegal', 301, 'wave2 bissap country shorthand'),
  ('/recipe/injera-et', '/recipe/injera', 301, 'wave2 injera country suffix'),
  ('/recipe/kachumbari-ke', '/recipe/kachumbari', 301, 'wave2 kachumbari country suffix'),
  ('/recipe/mkatra-foutra-comorien-comoros', '/recipe/mkatra-foutra-comoros', 301, 'wave2 demonym suffix duplicate')
ON CONFLICT (old_path) DO NOTHING;
