window.CD = window.CD || {};
CD.data = CD.data || {};

// Fase 3: Las 30 franquicias reales de la liga (6 divisiones x 5 equipos).
CD.data.teams = [
  // --- CONFERENCIA ESTE: ATLANTIC ---
  {
    id: "BOS", city: "Boston", name: "Celtics",
    conference: "East", division: "Atlantic", arena: "TD Garden",
    colors: { primary: "#007A33", secondary: "#BA9653" },
    strategy: "contend", market: 0.86, pace: 99
  },
  {
    id: "BKN", city: "Brooklyn", name: "Nets",
    conference: "East", division: "Atlantic", arena: "Barclays Center",
    colors: { primary: "#1C1F26", secondary: "#C4CED4" },
    strategy: "retool", market: 0.92, pace: 98
  },
  {
    id: "NYK", city: "New York", name: "Knicks",
    conference: "East", division: "Atlantic", arena: "Madison Square Garden",
    colors: { primary: "#006BB6", secondary: "#F58426" },
    strategy: "contend", market: 1.00, pace: 97
  },
  {
    id: "PHI", city: "Philadelphia", name: "76ers",
    conference: "East", division: "Atlantic", arena: "Wells Fargo Center",
    colors: { primary: "#006BB6", secondary: "#ED174C" },
    strategy: "contend", market: 0.82, pace: 99
  },
  {
    id: "TOR", city: "Toronto", name: "Raptors",
    conference: "East", division: "Atlantic", arena: "Scotiabank Arena",
    colors: { primary: "#CE1141", secondary: "#A1A1A4" },
    strategy: "retool", market: 0.84, pace: 99
  },

  // --- CONFERENCIA ESTE: CENTRAL ---
  {
    id: "CHI", city: "Chicago", name: "Bulls",
    conference: "East", division: "Central", arena: "United Center",
    colors: { primary: "#CE1141", secondary: "#1C1F26" },
    strategy: "rebuild", market: 0.90, pace: 100
  },
  {
    id: "CLE", city: "Cleveland", name: "Cavaliers",
    conference: "East", division: "Central", arena: "Rocket Mortgage FieldHouse",
    colors: { primary: "#860038", secondary: "#FDBB30" },
    strategy: "contend", market: 0.68, pace: 98
  },
  {
    id: "DET", city: "Detroit", name: "Pistons",
    conference: "East", division: "Central", arena: "Little Caesars Arena",
    colors: { primary: "#C8102E", secondary: "#1D42BA" },
    strategy: "retool", market: 0.66, pace: 99
  },
  {
    id: "IND", city: "Indiana", name: "Pacers",
    conference: "East", division: "Central", arena: "Gainbridge Fieldhouse",
    colors: { primary: "#002D62", secondary: "#FDBB30" },
    strategy: "contend", market: 0.62, pace: 102
  },
  {
    id: "MIL", city: "Milwaukee", name: "Bucks",
    conference: "East", division: "Central", arena: "Fiserv Forum",
    colors: { primary: "#00471B", secondary: "#EEE1C6" },
    strategy: "retool", market: 0.62, pace: 99
  },

  // --- CONFERENCIA ESTE: SOUTHEAST ---
  {
    id: "ATL", city: "Atlanta", name: "Hawks",
    conference: "East", division: "Southeast", arena: "State Farm Arena",
    colors: { primary: "#E03A3E", secondary: "#C1D32F" },
    strategy: "retool", market: 0.78, pace: 101
  },
  {
    id: "CHA", city: "Charlotte", name: "Hornets",
    conference: "East", division: "Southeast", arena: "Spectrum Center",
    colors: { primary: "#1D1160", secondary: "#00788C" },
    strategy: "rebuild", market: 0.60, pace: 100
  },
  {
    id: "MIA", city: "Miami", name: "Heat",
    conference: "East", division: "Southeast", arena: "Kaseya Center",
    colors: { primary: "#98002E", secondary: "#F9A01B" },
    strategy: "contend", market: 0.78, pace: 98
  },
  {
    id: "ORL", city: "Orlando", name: "Magic",
    conference: "East", division: "Southeast", arena: "Kia Center",
    colors: { primary: "#0077C0", secondary: "#C4CED4" },
    strategy: "contend", market: 0.68, pace: 97
  },
  {
    id: "WAS", city: "Washington", name: "Wizards",
    conference: "East", division: "Southeast", arena: "Capital One Arena",
    colors: { primary: "#002B5C", secondary: "#E31837" },
    strategy: "contend", market: 0.76, pace: 100
  },

  // --- CONFERENCIA OESTE: NORTHWEST ---
  {
    id: "DEN", city: "Denver", name: "Nuggets",
    conference: "West", division: "Northwest", arena: "Ball Arena",
    colors: { primary: "#0E2240", secondary: "#FEC524" },
    strategy: "contend", market: 0.72, pace: 98
  },
  {
    id: "MIN", city: "Minnesota", name: "Timberwolves",
    conference: "West", division: "Northwest", arena: "Target Center",
    colors: { primary: "#0C2340", secondary: "#78BE20" },
    strategy: "contend", market: 0.70, pace: 99
  },
  {
    id: "OKC", city: "Oklahoma City", name: "Thunder",
    conference: "West", division: "Northwest", arena: "Paycom Center",
    colors: { primary: "#007AC1", secondary: "#EF3B24" },
    strategy: "contend", market: 0.62, pace: 100
  },
  {
    id: "POR", city: "Portland", name: "Trail Blazers",
    conference: "West", division: "Northwest", arena: "Moda Center",
    colors: { primary: "#E03A3E", secondary: "#C4CED4" },
    strategy: "retool", market: 0.66, pace: 100
  },
  {
    id: "UTA", city: "Utah", name: "Jazz",
    conference: "West", division: "Northwest", arena: "Delta Center",
    colors: { primary: "#002B5C", secondary: "#F9A01B" },
    strategy: "retool", market: 0.60, pace: 99
  },

  // --- CONFERENCIA OESTE: PACIFIC ---
  {
    id: "GSW", city: "Golden State", name: "Warriors",
    conference: "West", division: "Pacific", arena: "Chase Center",
    colors: { primary: "#1D428A", secondary: "#FFC72C" },
    strategy: "contend", market: 0.96, pace: 100
  },
  {
    id: "LAC", city: "Los Angeles", name: "Clippers",
    conference: "West", division: "Pacific", arena: "Intuit Dome",
    colors: { primary: "#C8102E", secondary: "#1D428A" },
    strategy: "contend", market: 0.94, pace: 98
  },
  {
    id: "LAL", city: "Los Angeles", name: "Lakers",
    conference: "West", division: "Pacific", arena: "Crypto.com Arena",
    colors: { primary: "#552583", secondary: "#FDB927" },
    strategy: "contend", market: 1.00, pace: 100
  },
  {
    id: "PHX", city: "Phoenix", name: "Suns",
    conference: "West", division: "Pacific", arena: "Footprint Center",
    colors: { primary: "#1D1160", secondary: "#E56020" },
    strategy: "contend", market: 0.78, pace: 99
  },
  {
    id: "SAC", city: "Sacramento", name: "Kings",
    conference: "West", division: "Pacific", arena: "Golden 1 Center",
    colors: { primary: "#5A2D81", secondary: "#C4CED4" },
    strategy: "retool", market: 0.68, pace: 101
  },

  // --- CONFERENCIA OESTE: SOUTHWEST ---
  {
    id: "DAL", city: "Dallas", name: "Mavericks",
    conference: "West", division: "Southwest", arena: "American Airlines Center",
    colors: { primary: "#00538C", secondary: "#B8C4CA" },
    strategy: "contend", market: 0.84, pace: 99
  },
  {
    id: "HOU", city: "Houston", name: "Rockets",
    conference: "West", division: "Southwest", arena: "Toyota Center",
    colors: { primary: "#CE1141", secondary: "#C4CED4" },
    strategy: "contend", market: 0.84, pace: 100
  },
  {
    id: "MEM", city: "Memphis", name: "Grizzlies",
    conference: "West", division: "Southwest", arena: "FedExForum",
    colors: { primary: "#5D76A9", secondary: "#12173F" },
    strategy: "retool", market: 0.58, pace: 100
  },
  {
    id: "NOP", city: "New Orleans", name: "Pelicans",
    conference: "West", division: "Southwest", arena: "Smoothie King Center",
    colors: { primary: "#0C2340", secondary: "#C8102E" },
    strategy: "retool", market: 0.62, pace: 99
  },
  {
    id: "SAS", city: "San Antonio", name: "Spurs",
    conference: "West", division: "Southwest", arena: "Frost Bank Center",
    colors: { primary: "#1C1F26", secondary: "#C4CED4" },
    strategy: "contend", market: 0.70, pace: 99
  }
];
