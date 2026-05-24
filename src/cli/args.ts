export function getFlagValue(args: string[], name: string): string | undefined {
  const long = `--${name}`;
  const index = args.indexOf(long);
  if (index !== -1) {
    return args[index + 1];
  }

  const prefix = `${long}=`;
  const match = args.find((arg) => arg.startsWith(prefix));
  return match?.slice(prefix.length);
}

export function hasFlag(args: string[], name: string): boolean {
  return args.includes(`--${name}`);
}

export function parseClock(clock: string | undefined, fallback: { limit: number; increment: number }): {
  limit: number;
  increment: number;
} {
  if (!clock) {
    return fallback;
  }

  const match = /^(\d+)\+(\d+)$/.exec(clock);
  if (!match) {
    throw new Error(`Clock must use seconds+increment format, for example 300+3. Received: ${clock}`);
  }

  return {
    limit: Number(match[1]),
    increment: Number(match[2])
  };
}
