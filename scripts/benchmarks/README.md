# Isolated password benchmark

This is a synthetic, standalone Worker experiment, not an application endpoint or production password implementation. Fixtures are public test data, never user credentials.

Use a separate Wrangler configuration and temporary Worker name, no production bindings, and a unique `AUTH_SECRET` through Wrangler secrets. Call `/baseline`, `/bcrypt12`, `/web-pbkdf2-sha256`, `/web-pbkdf2-sha512`, `/node-pbkdf2-sha256`, or `/web-pbkdf2-sha256-100k` with an Authorization Bearer header. Read CPU time from Worker tail; HTTP wall time includes network latency. Delete the temporary Worker afterwards.

The 100k case is diagnostic only, below the chosen OWASP reference strength. Successful HTTP requests do not prove compliance with the Free CPU budget. The benchmark is not imported by the application.
