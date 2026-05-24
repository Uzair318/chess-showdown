export type LichessAccount = {
  id: string;
  username: string;
  title?: string;
};

export type LichessChallengeEvent = {
  type: "challenge";
  challenge: {
    id: string;
    rated?: boolean;
    variant?: {
      key?: string;
    };
    challenger: {
      id?: string;
      name?: string;
    };
  };
};

export type LichessGameStartEvent = {
  type: "gameStart";
  game: {
    id: string;
  };
};

export type LichessIncomingEvent = LichessChallengeEvent | LichessGameStartEvent | { type: string; [key: string]: unknown };

export type LichessGameFullEvent = {
  type: "gameFull";
  id: string;
  initialFen?: string;
  white: {
    id?: string;
    name?: string;
  };
  black: {
    id?: string;
    name?: string;
  };
  state: {
    moves: string;
    wtime?: number;
    btime?: number;
    status?: string;
    winner?: "white" | "black";
  };
};

export type LichessGameStateEvent = {
  type: "gameState";
  moves: string;
  wtime?: number;
  btime?: number;
  status?: string;
  winner?: "white" | "black";
};

export type LichessGameStreamEvent = LichessGameFullEvent | LichessGameStateEvent | { type: string; [key: string]: unknown };

export type CreateChallengeInput = {
  opponent: string;
  clockLimitSeconds: number;
  clockIncrementSeconds: number;
  rated: boolean;
  variant: "standard";
  color: "white" | "black" | "random";
};

export function isChallengeEvent(event: LichessIncomingEvent): event is LichessChallengeEvent {
  return event.type === "challenge" && "challenge" in event;
}

export function isGameStartEvent(event: LichessIncomingEvent): event is LichessGameStartEvent {
  return event.type === "gameStart" && "game" in event;
}

export function isGameFullEvent(event: LichessGameStreamEvent): event is LichessGameFullEvent {
  return event.type === "gameFull" && "state" in event && "white" in event && "black" in event;
}

export function isGameStateEvent(event: LichessGameStreamEvent): event is LichessGameStateEvent {
  return event.type === "gameState" && "moves" in event;
}
