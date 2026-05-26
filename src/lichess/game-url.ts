export function lichessGameUrl(gameId: string, baseUrl = "https://lichess.org"): string {
  return `${baseUrl.replace(/\/$/, "")}/${encodeURIComponent(gameId)}`;
}
