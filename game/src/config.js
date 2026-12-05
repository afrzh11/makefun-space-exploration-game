// Vela Survey — tuning constants and the fiction's numbers.
// One place for every magic number the other modules share.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1800;

export const SHIP_THRUST = 260; // px per second squared
export const SHIP_DRAG = 0.45; // velocity damping per second
export const SHIP_MAX_SPEED = 340;
export const SHIP_RADIUS = 14;

export const FUEL_MAX = 100;
export const FUEL_BURN_THRUST = 5; // per second of manual thrust
export const FUEL_BURN_AUTO = 2.5; // per second of autopilot thrust
export const FUEL_POD_GAIN = 25;

export const HULL_MAX = 100;
export const ASTEROID_HIT_DAMAGE = 8;

export const CARGO_MAX = 40; // ore the hold can carry
export const ORE_SELL_PRICE = 3; // credits per ore at a station
export const FUEL_PRICE = 2; // credits per 10 fuel at a station
export const REPAIR_PRICE = 1; // credits per 5 hull at a station

export const SCAN_RANGE = 170;
export const SCAN_TIME = 3.0; // seconds of steady scanning
export const SURVEY_PER_PLANET = 100;

// The pilot's helpers: how far from the frame's edge the compass arrow
// is allowed to sit when the next world is off-screen.
export const COMPASS_MARGIN = 30;

export const MINE_RANGE = 70;
export const MINE_RATE = 2; // ore per second while mining

export const PLANET_COUNT = 8;
