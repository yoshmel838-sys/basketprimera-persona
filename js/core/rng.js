window.CD = window.CD || {};

CD.rng = (function () {
  var seed = 123456789;

  function setSeed(s) {
    seed = (s >>> 0) || 1;
  }

  function getSeed() {
    return seed >>> 0;
  }

  // Mulberry32 PRNG
  function next() {
    seed = (seed + 0x6d2b79f5) >>> 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + next() * (max - min);
  }

  function int(min, max) {
    return Math.floor(range(min, max + 1));
  }

  function chance(prob) {
    return next() < prob;
  }

  function pick(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(next() * arr.length)];
  }

  return {
    setSeed: setSeed,
    getSeed: getSeed,
    next: next,
    range: range,
    int: int,
    chance: chance,
    pick: pick
  };
})();
