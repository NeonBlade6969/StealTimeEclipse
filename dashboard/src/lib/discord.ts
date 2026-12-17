const DISCORD_API = 'https://discord.com/api/v10';

export interface GuildChannel {
  id: string;
  name: string;
  type: number;
  position: number;
}

export interface GuildEmoji {
  id: string;
  name: string;
  animated?: boolean;
}

export async function discordFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    throw new Error('DISCORD_TOKEN is not configured');
  }

  const res = await fetch(`${DISCORD_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    },
    cache: 'no-store'
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Discord API error (${res.status}): ${text}`);
  }

  return res.json() as Promise<T>;
}

export function resolveEmojis(text: string, emojis: GuildEmoji[]): string {
  if (!text) return text;
  return text.replace(/(?<!<a?):([a-zA-Z0-9_]+):(?!\d+>)/g, (match, name) => {
    const found = emojis.find((e) => e.name.toLowerCase() === name.toLowerCase());
    if (!found) return match;
    return found.animated ? `<a:${found.name}:${found.id}>` : `<:${found.name}:${found.id}>`;
  });
}
