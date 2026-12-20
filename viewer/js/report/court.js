// Where the watch owner stood: positions folded to one half of the court, the share of time in each zone, and
// a smoothed density for the picture. Positions are in meters, across and along the court, center at zero.

export const HALF_COURT_LENGTH = 23.77 / 2;
export const HALF_DOUBLES_WIDTH = 10.97 / 2;
export const HALF_SINGLES_WIDTH = 8.23 / 2;
export const SERVICE_LINE = 6.4;
// The picture shows the court and the run back around it.
export const VIEW_HALF_WIDTH = 8.5;
export const VIEW_HALF_LENGTH = 17.5;
export const ZONES = Object.freeze(['behindBaseline', 'backCourt', 'nearNet', 'otherHalf']);

const CELL_M = 0.5;
const BANDWIDTH_M = 1.1;
const REACH = 3;
const LEVELS = 12;

function median(values) {
  const ordered = [...values].sort((first, second) => first - second);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 === 1 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
}

/** The index of the game a moment belongs to: the first game that ends at or after it, or the last game. */
export function gameAt(games, time) {
  const index = games.findIndex((game) => time <= game.endTime);
  return index < 0 ? games.length - 1 : index;
}

/**
 * Players change ends during a match. Each game is turned to the end where the player spent most of it, so the
 * whole match shows on the bottom half. Without games the track is kept as recorded.
 */
export function foldedTrack(track, games) {
  const groups = games.map(() => []);
  track.forEach((position) => groups[gameAt(games, position.time)]?.push(position.along));
  const flips = groups.map((alongs) => alongs.length > 0 && median(alongs) > 0);
  return track.map((position) => {
    const flip = flips[gameAt(games, position.time)] ?? false;
    return flip ? { ...position, across: -position.across, along: -position.along } : position;
  });
}

function zoneOf(along) {
  if (along > 0) {
    return 'otherHalf';
  }
  if (-along > HALF_COURT_LENGTH) {
    return 'behindBaseline';
  }
  return -along > SERVICE_LINE ? 'backCourt' : 'nearNet';
}

/** The share of the positions in each zone of the bottom half (the folded track). */
export function zoneShares(folded) {
  const counts = Object.fromEntries(ZONES.map((zone) => [zone, 0]));
  folded.forEach((position) => (counts[zoneOf(position.along)] += 1));
  return ZONES.map((zone) => ({ zone, share: folded.length === 0 ? 0 : counts[zone] / folded.length }));
}

function emptyGrid() {
  const columns = Math.round((2 * VIEW_HALF_WIDTH) / CELL_M);
  const rows = Math.round((2 * VIEW_HALF_LENGTH) / CELL_M);
  return { columns, rows, values: new Float64Array(columns * rows) };
}

function cellCenter(index, half) {
  return -half + (index + 0.5) * CELL_M;
}

function spread(grid, position) {
  const column = Math.floor((position.across + VIEW_HALF_WIDTH) / CELL_M);
  const row = Math.floor((position.along + VIEW_HALF_LENGTH) / CELL_M);
  const reach = Math.ceil((REACH * BANDWIDTH_M) / CELL_M);
  for (let y = Math.max(0, row - reach); y < Math.min(grid.rows, row + reach + 1); y += 1) {
    for (let x = Math.max(0, column - reach); x < Math.min(grid.columns, column + reach + 1); x += 1) {
      const distance = Math.hypot(cellCenter(x, VIEW_HALF_WIDTH) - position.across, cellCenter(y, VIEW_HALF_LENGTH) - position.along);
      grid.values[y * grid.columns + x] += Math.exp(-(distance ** 2) / (2 * BANDWIDTH_M ** 2));
    }
  }
}

/** One cell of the density as a level from 1 (rare) to LEVELS (busiest); cells under level 1 are left out. */
function levelOf(value, busiest) {
  return Math.min(LEVELS, Math.floor((value / busiest) * LEVELS) + (value > 0 ? 1 : 0));
}

function runsOfRow(grid, row, busiest) {
  const runs = [];
  for (let x = 0; x < grid.columns; x += 1) {
    const level = levelOf(grid.values[row * grid.columns + x], busiest);
    const last = runs.at(-1);
    if (last && last.level === level && last.to === x) {
      last.to = x + 1;
    } else if (level > 1) {
      runs.push({ level, from: x, to: x + 1 });
    }
  }
  return runs;
}

/**
 * The density of the positions (a Gaussian kernel of about a meter, the size of GPS noise), as rectangles in
 * meters: horizontal runs of cells with the same level, so the picture needs few shapes.
 */
export function densityCells(positions) {
  const grid = emptyGrid();
  positions.forEach((position) => spread(grid, position));
  const busiest = Math.max(...grid.values);
  if (!(busiest > 0)) {
    return [];
  }
  return Array.from({ length: grid.rows }, (_, row) => runsOfRow(grid, row, busiest).map((run) => cellRect(run, row))).flat();
}

function cellRect(run, row) {
  return {
    level: run.level,
    across: -VIEW_HALF_WIDTH + run.from * CELL_M,
    along: -VIEW_HALF_LENGTH + row * CELL_M,
    width: (run.to - run.from) * CELL_M,
    height: CELL_M,
  };
}
