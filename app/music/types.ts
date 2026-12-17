export type Track = {
  spotify: string;
  track: string;
  artist: string;
  cover: string;
  apple?: number;
  playedAt?: number;
};
export type Activity = {
  now: Track | null;
  recent: Track[];
  top: Track[];
  unavailable?: boolean;
};
