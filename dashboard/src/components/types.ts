export type NavTab =
  | 'overview'
  | 'mini-discord'
  | 'eclipser'
  | 'commands'
  | 'custom-commands'
  | 'embed-builder'
  | 'tickets-staff'
  | 'moderation-automod'
  | 'roblox'
  | 'self-roles'
  | 'scheduler'
  | 'logs'
  | 'settings';

export interface GuildInfo {
  id: string;
  name: string;
  icon: string | null;
  approximate_member_count?: number;
}

export interface ChannelInfo {
  id: string;
  name: string;
  type: number;
  position: number;
  parent_id?: string | null;
}

export interface EmojiInfo {
  id: string;
  name: string;
  animated?: boolean;
}

export interface RoleInfo {
  id: string;
  name: string;
  color: number;
  position: number;
}

export interface SlashCommandInfo {
  id: string;
  name: string;
  description: string;
  options?: Array<{ name: string; description: string; type: number; required?: boolean }>;
}

export interface AuditLogEntry {
  id: string;
  action_type: number;
  user_id?: string;
  target_id?: string;
  reason?: string;
}
