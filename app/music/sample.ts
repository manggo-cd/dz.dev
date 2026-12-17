import { picks } from "../data/portfolio";
import type { Activity } from "./types";

// The design prototype's fixture. Never use this in the Spotify API.
const [snow, balcony, tonight] = picks;
const landslide = {
  track: "Landslide",
  artist: "Fleetwood Mac",
  spotify: "5ihS6UUlyQAfmp48eSkxuQ",
  cover:
    "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e024fb043195e8d07e72edc7226",
};
const blonde = {
  track: "The Blonde",
  artist: "TV Girl",
  spotify: "72cGBEqu7RitIOoACXYjfR",
  cover:
    "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02e1bc1af856b42dd7fdba9f84",
};
const perfect = {
  track: "Perfect",
  artist: "The Smashing Pumpkins",
  spotify: "0GvC9hj6rWx7O1jinbhjty",
  cover:
    "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e022ed6a15181caa09db82d1f75",
};
export const sample: Activity = {
  now: snow,
  recent: [blonde, balcony, perfect, landslide, tonight],
  top: [tonight, landslide, snow, blonde, balcony, perfect],
};
