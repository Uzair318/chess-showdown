import { CommandAgent } from "../agent/command-agent.js";
import type { ChessAgent } from "../agent/schemas.js";
import type { AppConfig } from "../config/schemas.js";
import { JsonlGameLogger, type GameLogger } from "../logging/game-log.js";
import { isGameFullEvent, isGameStateEvent, type LichessGameStreamEvent } from "../lichess/types.js";
import {
  identityFromGameFull,
  playTurnIfNeeded,
  turnStateFromGameFull,
  turnStateFromGameState,
  type GameIdentity,
  type MoveSubmitClient,
  type TurnState
} from "./turn-controller.js";

export interface BotGameClient extends MoveSubmitClient {
  streamBotGame(gameId: string): AsyncGenerator<LichessGameStreamEvent>;
}

export async function runLiveGame(input: {
  client: BotGameClient;
  gameId: string;
  botUsername: string;
  config: AppConfig;
}): Promise<void> {
  const logger = new JsonlGameLogger(input.config.logging.directory, input.gameId);
  const agent = new CommandAgent(input.config.agent);
  await runGameStream({ ...input, agent, logger });
}

export async function runGameStream(input: {
  client: BotGameClient;
  gameId: string;
  botUsername: string;
  config: AppConfig;
  agent: ChessAgent;
  logger: GameLogger;
}): Promise<void> {
  let identity: GameIdentity | undefined;
  let lastHandledMoves: string | undefined;

  for await (const event of input.client.streamBotGame(input.gameId)) {
    let state: TurnState | undefined;

    if (isGameFullEvent(event)) {
      identity = identityFromGameFull(event, input.botUsername);
      state = turnStateFromGameFull(event);
      await input.logger.log({ type: "game.full", gameId: input.gameId, event });
    } else if (isGameStateEvent(event)) {
      state = turnStateFromGameState(event);
      await input.logger.log({ type: "game.state", gameId: input.gameId, event });
    }

    if (!identity || !state || state.moves === lastHandledMoves) {
      continue;
    }

    lastHandledMoves = state.moves;
    const result = await playTurnIfNeeded({
      client: input.client,
      agent: input.agent,
      config: input.config,
      identity,
      state,
      logger: input.logger
    });

    if (result === "game-over") {
      return;
    }
  }
}
