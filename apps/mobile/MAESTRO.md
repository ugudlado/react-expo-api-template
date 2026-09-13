# Mobile smoke flow

1. Start the API, set `EXPO_PUBLIC_API_BASE_URL` to its LAN address, then run `pnpm --filter @starter/mobile start`.
2. Sign in as the seeded user and confirm the announcement list or empty state appears.
3. Sign out, register a new account, and confirm it returns to the desk.
4. Sign in as the seeded admin, publish a notice, and confirm it appears in the list.
5. Turn off connectivity and confirm the desk displays its offline message; expire the access token and confirm the session refreshes once.
