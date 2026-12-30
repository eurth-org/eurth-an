// In the browser: the username of whoever is logged in, for display. The server decides on its own signed cookie.
export function username(): string | null {
  const m = document.cookie.match(/(?:^|;\s*)an-user=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
