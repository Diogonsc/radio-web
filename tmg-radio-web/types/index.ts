// ─── Now Playing ──────────────────────────────────────────────────────────────
export interface NowPlayingSong {
  title: string;
  artist: string;
  album: string;
  art: string;
}

export interface NowPlayingData {
  song: NowPlayingSong;
  elapsed: number;
  duration: number;
  isLive: boolean;
  streamerName: string;
  listeners: number;
  streamUrl: string;
}

// ─── Schedule ─────────────────────────────────────────────────────────────────
export interface DJ {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface ScheduleEntry {
  id: string;
  title: string;
  description?: string;
  dj?: DJ;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  coverImageUrl?: string;
}

export interface ScheduleDay {
  dayOfWeek: number;
  dayName: string;
  programs: ScheduleEntry[];
}

// ─── Podcast / Episode ────────────────────────────────────────────────────────
export interface Episode {
  id: string;
  title: string;
  description?: string;
  showName: string;
  dj?: DJ;
  audioUrl: string;
  durationSeconds: number;
  fileSizeBytes: number;
  season?: number;
  episodeNumber?: number;
  coverImageUrl?: string;
  publishedAt: string;
}

export interface EpisodesResponse {
  data: Episode[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'DJ';
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
}

// ─── Track ───────────────────────────────────────────────────────────────────
export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  durationSeconds: number;
  artUrl?: string;
  azuracastFileId: number;
  createdAt: string;
}

// ─── Playlist ────────────────────────────────────────────────────────────────
export type PlaylistType = 'GENERAL' | 'JINGLES' | 'SPOTS' | 'SPECIAL';

export interface Playlist {
  id: string;
  name: string;
  type: PlaylistType;
  weight: number;
  isActive: boolean;
  playlistTracks: Array<{ id: string; order: number; track: Track }>;
}

// ─── Spot ────────────────────────────────────────────────────────────────────
export interface Spot {
  id: string;
  name: string;
  advertiser: string;
  audioUrl: string;
  intervalMinutes: number;
  startsAt?: string;
  endsAt?: string;
  isActive: boolean;
}

// ─── User / DJ ───────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'DJ';
  avatarUrl?: string;
  bio?: string;
  streamUsername?: string;
  isActive: boolean;
  createdAt: string;
}

export interface StreamCredentials {
  server: string;
  mountPoint: string;
  streamUsername: string;
  streamPassword: string;
  port: number;
  stationName: string;
}
