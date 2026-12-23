const KEY = "courtDestinySave";

export const freshState = () => ({
  player: null,
  vc: 500,
  xp: 0,
  energy: 100,
  record: { w: 0, l: 0 },
  relations: { coach: 50, fans: 50, teammates: 50, chemistry: 50 },
  seasonStats: { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fga: 0, fgm: 0, tpa: 0, tpm: 0, fta: 0, ftm: 0 },
  decisionDone: false,
  badges: [],
  schedule: [],
  standings: [],
  seasonGame: 0,
  season: 1,
  careerTotals: { gp:0, pts:0, reb:0, ast:0, stl:0, blk:0, fga:0, fgm:0, tpa:0, tpm:0 },
  playoffPhase: null,
  seasonComplete: false,
  muted: false
});

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    const base = freshState();
    return {
      ...base,
      ...saved,
      relations: { ...base.relations, ...(saved.relations || {}) },
      seasonStats: { ...base.seasonStats, ...(saved.seasonStats || {}) },
      record: { ...base.record, ...(saved.record || {}) },
      careerTotals: { ...base.careerTotals, ...(saved.careerTotals || {}) }
    };
  }
  catch { return freshState(); }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(KEY);
  return freshState();
}
