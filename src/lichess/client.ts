import { parseNdjsonStream } from "./ndjson-stream.js";
import type {
  CreateChallengeInput,
  LichessAccount,
  LichessGameStreamEvent,
  LichessIncomingEvent
} from "./types.js";

export class LichessHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: string
  ) {
    super(message);
  }
}

export class LichessClient {
  constructor(
    private readonly token: string,
    private readonly baseUrl = "https://lichess.org"
  ) {}

  async getAccount(): Promise<LichessAccount> {
    return this.requestJson<LichessAccount>("/api/account");
  }

  async upgradeBotAccount(): Promise<unknown> {
    return this.requestJson("/api/bot/account/upgrade", { method: "POST" });
  }

  async *streamIncomingEvents(): AsyncGenerator<LichessIncomingEvent> {
    yield* await this.requestNdjson<LichessIncomingEvent>("/api/stream/event");
  }

  async acceptChallenge(challengeId: string): Promise<void> {
    await this.requestJson(`/api/challenge/${encodeURIComponent(challengeId)}/accept`, { method: "POST" });
  }

  async declineChallenge(challengeId: string, reason = "generic"): Promise<void> {
    const body = new URLSearchParams({ reason });
    await this.requestJson(`/api/challenge/${encodeURIComponent(challengeId)}/decline`, {
      method: "POST",
      body
    });
  }

  async createChallenge(input: CreateChallengeInput): Promise<unknown> {
    const body = new URLSearchParams({
      rated: String(input.rated),
      clock_limit: String(input.clockLimitSeconds),
      clock_increment: String(input.clockIncrementSeconds),
      variant: input.variant,
      color: input.color
    });

    return this.requestJson(`/api/challenge/${encodeURIComponent(input.opponent)}`, {
      method: "POST",
      body
    });
  }

  async *streamBotGame(gameId: string): AsyncGenerator<LichessGameStreamEvent> {
    yield* await this.requestNdjson<LichessGameStreamEvent>(`/api/bot/game/stream/${encodeURIComponent(gameId)}`);
  }

  async submitMove(gameId: string, move: string, offeringDraw = false): Promise<void> {
    const query = offeringDraw ? "?offeringDraw=true" : "";
    await this.requestJson(`/api/bot/game/${encodeURIComponent(gameId)}/move/${encodeURIComponent(move)}${query}`, {
      method: "POST"
    });
  }

  async resignGame(gameId: string): Promise<void> {
    await this.requestJson(`/api/bot/game/${encodeURIComponent(gameId)}/resign`, { method: "POST" });
  }

  private async requestJson<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await this.request(path, init);
    const text = await response.text();
    if (!text) {
      return undefined as T;
    }
    return JSON.parse(text) as T;
  }

  private async requestNdjson<T>(path: string): Promise<AsyncGenerator<T>> {
    const response = await this.request(path, {
      headers: {
        Accept: "application/x-ndjson"
      }
    });

    if (!response.body) {
      throw new Error(`Lichess response for ${path} did not include a body`);
    }

    return parseNdjsonStream<T>(response.body);
  }

  private async request(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${this.token}`);
    headers.set("User-Agent", "agent-chess/0.1.0");

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers
    });

    if (!response.ok) {
      const body = await response.text();
      throw new LichessHttpError(`Lichess request failed with ${response.status}`, response.status, body);
    }

    return response;
  }
}
