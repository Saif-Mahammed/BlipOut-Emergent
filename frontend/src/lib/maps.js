import { loadScript } from "@/lib/api";

export const MAPS_KEY = process.env.REACT_APP_GOOGLE_MAPS_KEY;

export const loadMaps = () =>
  MAPS_KEY
    ? loadScript(`https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&libraries=places`).then(() => window.google)
    : Promise.reject(new Error("Google Maps key missing"));

export const staticMap = (lat, lng, { zoom = 15, w = 640, h = 320 } = {}) =>
  MAPS_KEY && lat != null && lng != null
    ? `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=${zoom}&size=${w}x${h}&scale=2&markers=color:0x0F172A%7C${lat},${lng}&style=saturation:-100&key=${MAPS_KEY}`
    : null;
