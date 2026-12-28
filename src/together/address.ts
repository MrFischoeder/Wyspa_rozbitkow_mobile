/** Adres serwera wspólnej wyspy na render.com. Pusty oznacza, że serwer nie działa. Lekka gra nie ma jeszcze swojego, a serwera dużej gry nie używa, bo gry się rozejdą. */
const SERVER = "";

/** Do prób na jednym komputerze: ?serwer=ws://localhost:4180. Innych adresów strona nie przyjmuje. */
export function serverAddress(params: URLSearchParams): string {
  const local = params.get("serwer") ?? "";
  return /^ws:\/\/(localhost|127\.0\.0\.1):\d+$/.test(local) ? local : SERVER;
}
