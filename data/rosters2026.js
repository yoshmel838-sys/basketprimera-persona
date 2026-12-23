window.CD = window.CD || {};
CD.data = CD.data || {};

(function () {
  function mkAttr(base, overrides) {
    var a = {
      closeShot: base, layup: base, dunk: base - 4, post: base - 8,
      mid: base - 2, three: base - 4, ft: base,
      handle: base - 2, pass: base - 4, offBall: base,
      offReb: base - 10, defReb: base - 4,
      perimeterD: base - 2, interiorD: base - 6, steal: base - 4, block: base - 10,
      speed: base, strength: base - 4, vertical: base - 4, stamina: base + 2,
      durability: 80, clutch: base, iq: base
    };
    if (overrides) {
      for (var k in overrides) {
        if (Object.prototype.hasOwnProperty.call(overrides, k)) {
          a[k] = overrides[k];
        }
      }
    }
    for (var key in a) {
      if (a[key] < 25) a[key] = 25;
      if (a[key] > 99) a[key] = 99;
    }
    return a;
  }

  function mkPlayer(id, name, teamId, pos, pos2, age, h, w, ovr, pot, arch, salary, attrOv, tend, badges, verified) {
    return {
      id: id,
      name: name,
      teamId: teamId,
      pos: pos,
      pos2: pos2,
      age: age,
      heightCm: h,
      weightKg: w,
      number: null,
      ovr: ovr,
      potential: pot,
      archetype: arch,
      attr: mkAttr(Math.max(55, Math.min(86, ovr - 4)), attrOv),
      tendencies: tend || { drive: 50, three: 40, mid: 40, post: 25, pass: 50, foul: 30, gamble: 30 },
      badges: badges || [],
      contract: {
        salaries: { "2026-27": salary },
        option: null,
        guaranteed: true,
        birdYears: 1,
        noTrade: false,
        tradeEligibleFrom: "2026-12-15"
      },
      verified: !!verified
    };
  }

  CD.data.players = [
    // --- MIAMI HEAT (MIA) ---
    mkPlayer("p_antetokounmpo", "Giannis Antetokounmpo", "MIA", "PF", "C", 32, 211, 110, 96, 96, "Fuerza interior", 54.1, {
      closeShot: 95, layup: 94, dunk: 97, post: 89, mid: 72, three: 58, ft: 66,
      handle: 82, pass: 80, offReb: 82, defReb: 92, perimeterD: 82, interiorD: 90,
      steal: 76, block: 90, speed: 88, strength: 96, vertical: 92, stamina: 94, clutch: 88, iq: 90
    }, { drive: 85, three: 15, mid: 30, post: 75, pass: 55, foul: 35, gamble: 35 }, [{ id: "posterizer", tier: 4 }], false),
    mkPlayer("p_adebayo", "Bam Adebayo", "MIA", "C", "PF", 29, 206, 116, 87, 88, "Fuerza interior", 37.1, {
      closeShot: 84, layup: 82, dunk: 86, post: 80, mid: 78, three: 60, ft: 78,
      handle: 70, pass: 78, offReb: 78, defReb: 88, perimeterD: 84, interiorD: 88,
      steal: 78, block: 84, speed: 78, strength: 88, vertical: 80, stamina: 90, iq: 88
    }, { drive: 55, three: 15, mid: 55, post: 60, pass: 65, foul: 30, gamble: 25 }, [], false),
    mkPlayer("p_herro", "Tyler Herro", "MIA", "SG", "PG", 26, 196, 88, 84, 86, "Anotador puro", 31.0, {
      closeShot: 78, layup: 82, dunk: 66, mid: 86, three: 88, ft: 89,
      handle: 84, pass: 78, perimeterD: 70, interiorD: 54, steal: 68, block: 48,
      speed: 82, strength: 66, vertical: 72, stamina: 88, clutch: 84, iq: 82
    }, { drive: 55, three: 72, mid: 65, post: 15, pass: 55, foul: 25, gamble: 30 }, [], false),
    mkPlayer("p_jacquez", "Jaime Jaquez Jr.", "MIA", "SF", "SG", 25, 198, 102, 79, 83, "Dos vías", 3.9, {
      layup: 82, post: 76, mid: 78, three: 74, perimeterD: 78, defReb: 74, iq: 82
    }, null, [], false),
    mkPlayer("p_jovic", "Nikola Jović", "MIA", "PF", "SF", 23, 208, 93, 76, 84, "Anotador puro", 4.4, {
      three: 79, mid: 76, pass: 75, defReb: 72, handle: 72
    }, null, [], false),
    mkPlayer("p_mia_pg1", "Davion Mitchell", "MIA", "PG", "SG", 28, 183, 92, 76, 77, "Dos vías", 6.5, {
      perimeterD: 86, steal: 82, handle: 78, pass: 78, three: 74, speed: 86
    }, null, [], false),
    mkPlayer("p_mia_c2", "Kel'el Ware", "MIA", "C", "PF", 22, 213, 104, 75, 85, "Fuerza interior", 4.4, {
      dunk: 84, block: 84, interiorD: 80, offReb: 78, defReb: 80, three: 72
    }, null, [], false),
    mkPlayer("p_mia_sf2", "Haywood Highsmith", "MIA", "SF", "PF", 29, 196, 100, 74, 75, "Dos vías", 5.6, {
      perimeterD: 82, three: 76, steal: 76
    }, null, [], false),
    mkPlayer("p_mia_sg2", "Duncan Robinson", "MIA", "SG", "SF", 32, 201, 98, 74, 74, "Anotador puro", 19.9, {
      three: 88, offBall: 88, ft: 88, perimeterD: 62
    }, null, [], false),
    mkPlayer("p_mia_pg2", "Dru Smith", "MIA", "PG", "SG", 28, 188, 92, 71, 73, "Dos vías", 2.2, {
      perimeterD: 76, handle: 72, pass: 72, three: 70
    }, null, [], false),
    mkPlayer("p_mia_sf3", "Pelle Larsson", "MIA", "SG", "SF", 25, 196, 98, 71, 77, "Dos vías", 2.0, {
      three: 75, perimeterD: 74, offBall: 74
    }, null, [], false),
    mkPlayer("p_mia_pf3", "Keshad Johnson", "MIA", "PF", "SF", 25, 201, 102, 70, 76, "Finalizador explosivo", 1.9, {
      dunk: 78, vertical: 82, defReb: 72, perimeterD: 72
    }, null, [], false),

    // --- PHILADELPHIA 76ERS (PHI) ---
    mkPlayer("p_brown", "Jaylen Brown", "PHI", "SG", "SF", 30, 198, 101, 91, 91, "Dos vías", 53.1, {
      closeShot: 86, layup: 88, dunk: 92, mid: 86, three: 82, ft: 78,
      handle: 84, pass: 76, defReb: 76, perimeterD: 86, steal: 80, speed: 88, vertical: 90, stamina: 90, clutch: 84
    }, { drive: 72, three: 52, mid: 60, post: 35, pass: 45, foul: 30, gamble: 35 }, [], false),
    mkPlayer("p_james", "LeBron James", "PHI", "SF", "PF", 41, 206, 113, 90, 90, "Creador de juego", 52.6, {
      closeShot: 88, layup: 90, dunk: 86, post: 84, mid: 82, three: 82, ft: 76,
      handle: 88, pass: 94, offReb: 68, defReb: 84, perimeterD: 76, interiorD: 76,
      steal: 76, block: 72, speed: 78, strength: 88, vertical: 80, stamina: 82, clutch: 94, iq: 99
    }, { drive: 68, three: 48, mid: 45, post: 55, pass: 85, foul: 22, gamble: 28 }, [], false),
    mkPlayer("p_embiid", "Joel Embiid", "PHI", "C", "PF", 32, 213, 127, 92, 92, "Fuerza interior", 55.2, {
      closeShot: 92, layup: 84, dunk: 86, post: 94, mid: 88, three: 78, ft: 86,
      defReb: 90, interiorD: 90, block: 88, strength: 94, durability: 58, clutch: 88, iq: 88
    }, { drive: 48, three: 32, mid: 72, post: 85, pass: 48, foul: 36, gamble: 24 }, [], false),
    mkPlayer("p_maxey", "Tyrese Maxey", "PHI", "PG", "SG", 26, 188, 91, 88, 91, "Anotador puro", 37.9, {
      layup: 88, dunk: 78, mid: 84, three: 86, ft: 88,
      handle: 88, pass: 84, speed: 96, stamina: 94, clutch: 86, iq: 84
    }, { drive: 75, three: 68, mid: 55, post: 10, pass: 65, foul: 22, gamble: 30 }, [], false),
    mkPlayer("p_mccain", "Jared McCain", "PHI", "SG", "PG", 22, 191, 90, 77, 86, "Anotador puro", 4.2, {
      three: 84, mid: 80, ft: 88, handle: 78, pass: 74
    }, null, [], false),
    mkPlayer("p_oubre", "Kelly Oubre Jr.", "PHI", "SF", "SG", 30, 201, 92, 77, 77, "Finalizador explosivo", 8.4, {
      dunk: 84, layup: 80, three: 74, perimeterD: 76, vertical: 84
    }, null, [], false),
    mkPlayer("p_phi_pf2", "Caleb Martin", "PHI", "PF", "SF", 31, 196, 93, 75, 75, "Dos vías", 8.6, {
      three: 76, perimeterD: 78, defReb: 72
    }, null, [], false),
    mkPlayer("p_phi_c2", "Andre Drummond", "PHI", "C", "PF", 33, 211, 127, 74, 74, "Fuerza interior", 5.0, {
      offReb: 92, defReb: 90, interiorD: 76, strength: 92, three: 35, ft: 52
    }, null, [], false),
    mkPlayer("p_phi_sg2", "Eric Gordon", "PHI", "SG", "PG", 37, 191, 98, 72, 72, "Anotador puro", 3.4, {
      three: 82, ft: 80, iq: 80
    }, null, [], false),
    mkPlayer("p_phi_pg2", "Kyle Lowry", "PHI", "PG", "SG", 40, 183, 89, 71, 71, "Creador de juego", 3.3, {
      pass: 80, three: 78, iq: 88, speed: 64
    }, null, [], false),
    mkPlayer("p_phi_pf3", "Guerschon Yabusele", "PHI", "PF", "C", 30, 203, 120, 74, 76, "Fuerza interior", 2.1, {
      strength: 86, three: 74, post: 74, defReb: 74
    }, null, [], false),
    mkPlayer("p_phi_sf3", "Justin Edwards", "PHI", "SF", "SG", 22, 201, 92, 70, 79, "Dos vías", 1.9, {
      three: 72, perimeterD: 72, vertical: 78
    }, null, [], false),

    // --- BOSTON CELTICS (BOS) ---
    mkPlayer("p_tatum", "Jayson Tatum", "BOS", "SF", "PF", 28, 203, 95, 95, 96, "Anotador puro", 54.1, {
      closeShot: 88, layup: 88, dunk: 88, post: 82, mid: 88, three: 87, ft: 86,
      handle: 86, pass: 84, defReb: 84, perimeterD: 86, interiorD: 76, steal: 78, block: 74,
      speed: 84, strength: 82, vertical: 84, stamina: 94, clutch: 90, iq: 90
    }, { drive: 66, three: 68, mid: 65, post: 45, pass: 62, foul: 24, gamble: 26 }, [], false),
    mkPlayer("p_george", "Paul George", "BOS", "SF", "SG", 36, 203, 100, 86, 86, "Dos vías", 51.6, {
      closeShot: 80, layup: 80, dunk: 78, mid: 86, three: 86, ft: 88,
      handle: 84, pass: 78, defReb: 76, perimeterD: 84, steal: 84, block: 66,
      speed: 78, strength: 78, vertical: 78, stamina: 82, durability: 66, clutch: 84, iq: 88
    }, { drive: 50, three: 68, mid: 66, post: 30, pass: 55, foul: 28, gamble: 40 }, [], false),
    mkPlayer("p_white", "Derrick White", "BOS", "SG", "PG", 32, 193, 86, 85, 85, "Dos vías", 28.1, {
      layup: 80, mid: 80, three: 85, ft: 88, handle: 82, pass: 84,
      perimeterD: 90, steal: 80, block: 78, iq: 92, stamina: 90
    }, { drive: 48, three: 68, mid: 45, post: 15, pass: 72, foul: 24, gamble: 25 }, [], false),
    mkPlayer("p_porzingis", "Kristaps Porziņģis", "BOS", "C", "PF", 31, 218, 109, 85, 85, "Fuerza interior", 30.7, {
      post: 84, mid: 84, three: 84, ft: 84, defReb: 80, interiorD: 82, block: 88, durability: 60
    }, null, [], false),
    mkPlayer("p_holiday", "Jrue Holiday", "BOS", "PG", "SG", 36, 193, 93, 82, 82, "Dos vías", 32.4, {
      perimeterD: 90, steal: 82, pass: 82, three: 80, handle: 80, iq: 90
    }, null, [], false),
    mkPlayer("p_pritchard", "Payton Pritchard", "BOS", "PG", "SG", 28, 185, 88, 79, 81, "Anotador puro", 7.2, {
      three: 86, handle: 82, pass: 76, ft: 88, stamina: 88
    }, null, [], false),
    mkPlayer("p_hauser", "Sam Hauser", "BOS", "SF", "PF", 28, 203, 98, 77, 78, "Anotador puro", 10.0, {
      three: 88, offBall: 86, perimeterD: 74, defReb: 70
    }, null, [], false),
    mkPlayer("p_horford", "Al Horford", "BOS", "C", "PF", 40, 206, 109, 76, 76, "Fuerza interior", 9.5, {
      three: 80, pass: 78, interiorD: 78, iq: 92, speed: 58
    }, null, [], false),
    mkPlayer("p_kornet", "Luke Kornet", "BOS", "C", "PF", 31, 216, 113, 73, 73, "Fuerza interior", 2.1, {
      offReb: 78, defReb: 76, block: 80, interiorD: 76, three: 50
    }, null, [], false),
    mkPlayer("p_bos_pf2", "Xavier Tillman", "BOS", "PF", "C", 27, 201, 111, 72, 74, "Fuerza interior", 2.2, {
      interiorD: 76, defReb: 74, strength: 82
    }, null, [], false),
    mkPlayer("p_bos_sg2", "Baylor Scheierman", "BOS", "SG", "SF", 26, 201, 93, 71, 77, "Anotador puro", 2.6, {
      three: 78, pass: 72, defReb: 70
    }, null, [], false),
    mkPlayer("p_bos_sf3", "Jordan Walsh", "BOS", "SF", "PF", 22, 198, 93, 70, 78, "Dos vías", 1.9, {
      perimeterD: 76, speed: 80, vertical: 80
    }, null, [], false),

    // --- LOS ANGELES LAKERS (LAL) ---
    mkPlayer("p_doncic", "Luka Dončić", "LAL", "PG", "SF", 27, 198, 104, 96, 97, "Creador de juego", 46.0, {
      closeShot: 90, layup: 90, dunk: 74, post: 86, mid: 90, three: 88, ft: 80,
      handle: 96, pass: 97, offReb: 60, defReb: 84, perimeterD: 72, interiorD: 66,
      steal: 76, block: 52, speed: 78, strength: 86, vertical: 74, stamina: 90, clutch: 95, iq: 97
    }, { drive: 72, three: 72, mid: 70, post: 62, pass: 88, foul: 28, gamble: 32 }, [{ id: "dimer", tier: 4 }], false),
    mkPlayer("p_reaves", "Austin Reaves", "LAL", "SG", "PG", 28, 196, 89, 83, 85, "Creador de juego", 13.9, {
      layup: 84, mid: 82, three: 82, ft: 88, handle: 84, pass: 84, iq: 86, clutch: 82
    }, { drive: 60, three: 60, mid: 55, post: 15, pass: 72, foul: 26, gamble: 26 }, [], false),
    mkPlayer("p_hachimura", "Rui Hachimura", "LAL", "PF", "SF", 28, 203, 104, 79, 81, "Anotador puro", 18.3, {
      mid: 82, three: 80, dunk: 82, post: 76, strength: 82, defReb: 74
    }, null, [], false),
    mkPlayer("p_lal_sg2", "Dalton Knecht", "LAL", "SG", "SF", 25, 198, 98, 77, 83, "Anotador puro", 4.0, {
      three: 84, offBall: 82, dunk: 78, mid: 78
    }, null, [], false),
    mkPlayer("p_lal_pf2", "Jarred Vanderbilt", "LAL", "PF", "SF", 27, 203, 97, 76, 78, "Dos vías", 11.6, {
      perimeterD: 86, offReb: 80, defReb: 82, steal: 80, three: 56
    }, null, [], false),
    mkPlayer("p_lal_pg2", "Gabe Vincent", "LAL", "PG", "SG", 30, 188, 91, 75, 76, "Dos vías", 11.5, {
      perimeterD: 80, three: 76, handle: 76, pass: 74
    }, null, [], false),
    mkPlayer("p_lal_c1", "Jaxson Hayes", "LAL", "C", "PF", 26, 213, 100, 75, 79, "Finalizador explosivo", 2.5, {
      dunk: 88, vertical: 88, block: 80, offReb: 78, defReb: 78, three: 40
    }, null, [], false),
    mkPlayer("p_lal_sf2", "Dorian Finney-Smith", "LAL", "SF", "PF", 33, 201, 100, 76, 76, "Dos vías", 15.4, {
      three: 79, perimeterD: 82, defReb: 72
    }, null, [], false),
    mkPlayer("p_lal_sg3", "Max Christie", "LAL", "SG", "SF", 23, 196, 86, 74, 81, "Dos vías", 7.7, {
      three: 76, perimeterD: 78, vertical: 78
    }, null, [], false),
    mkPlayer("p_lal_c2", "Christian Koloko", "LAL", "C", "PF", 26, 213, 104, 71, 77, "Fuerza interior", 2.0, {
      block: 80, interiorD: 76, defReb: 76, three: 40
    }, null, [], false),
    mkPlayer("p_lal_pg3", "Shake Milton", "LAL", "PG", "SG", 30, 196, 93, 72, 72, "Anotador puro", 3.0, {
      mid: 76, three: 74, handle: 76, pass: 72
    }, null, [], false),
    mkPlayer("p_lal_sf3", "Cam Reddish", "LAL", "SF", "SG", 27, 201, 98, 71, 74, "Dos vías", 2.5, {
      perimeterD: 76, speed: 78, vertical: 80, three: 70
    }, null, [], false),

    // --- BROOKLYN NETS (BKN) — Atlántico ---
    mkPlayer("p_murphy", "Trey Murphy III", "BKN", "SF", "SG", 26, 203, 93, 84, 88, "Anotador puro", 25.0, {
      three: 87, dunk: 86, mid: 80, layup: 82, ft: 86, perimeterD: 78, vertical: 86, speed: 82
    }, { drive: 52, three: 72, mid: 42, post: 18, pass: 46, foul: 25, gamble: 26 }, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_randle", "Julius Randle", "BKN", "PF", "C", 32, 203, 113, 85, 85, "Fuerza interior", 30.9, {
      post: 86, closeShot: 84, layup: 84, mid: 80, three: 76, ft: 78,
      handle: 78, pass: 80, defReb: 86, strength: 90, interiorD: 76
    }, { drive: 66, three: 38, mid: 56, post: 68, pass: 62, foul: 34, gamble: 24 }, [{ id: "post_spin", tier: 3 }], false),
    mkPlayer("p_poole", "Jordan Poole", "BKN", "PG", "SG", 27, 193, 88, 81, 83, "Anotador puro", 34.0, {
      three: 83, mid: 82, handle: 86, layup: 82, ft: 88, speed: 84, pass: 76, perimeterD: 64
    }, { drive: 58, three: 70, mid: 58, post: 12, pass: 55, foul: 28, gamble: 34 }, [{ id: "ankle_breaker", tier: 2 }], false),
    mkPlayer("p_claxton", "Nic Claxton", "BKN", "C", "PF", 27, 211, 98, 81, 83, "Fuerza interior", 23.1, {
      dunk: 86, block: 88, interiorD: 86, perimeterD: 78, defReb: 84, offReb: 80, ft: 58, three: 35
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_cam_thomas", "Cam Thomas", "BKN", "SG", "PG", 25, 191, 95, 81, 85, "Anotador puro", 16.0, {
      mid: 86, three: 82, layup: 82, ft: 86, handle: 84, clutch: 82, perimeterD: 62
    }, { drive: 62, three: 62, mid: 72, post: 18, pass: 38, foul: 26, gamble: 26 }, [{ id: "mid_magician", tier: 3 }], false),
    mkPlayer("p_cam_johnson", "Cameron Johnson", "BKN", "SF", "PF", 30, 203, 95, 80, 80, "Anotador puro", 22.5, {
      three: 86, offBall: 86, ft: 88, perimeterD: 76, iq: 84
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_bkn_pf2", "Noah Clowney", "BKN", "PF", "C", 22, 206, 95, 75, 84, "Fuerza interior", 3.4, {
      block: 80, three: 75, defReb: 76, vertical: 82
    }, null, [], false),
    mkPlayer("p_bkn_c2", "Day'Ron Sharpe", "BKN", "C", "PF", 25, 206, 120, 75, 79, "Fuerza interior", 6.2, {
      offReb: 86, defReb: 82, strength: 88, interiorD: 76, three: 48
    }, null, [], false),
    mkPlayer("p_bkn_sf2", "Ziaire Williams", "BKN", "SF", "SG", 25, 206, 84, 74, 79, "Dos vías", 6.5, {
      perimeterD: 78, three: 74, vertical: 82, speed: 82
    }, null, [], false),
    mkPlayer("p_bkn_sf3", "Jalen Wilson", "BKN", "SF", "PF", 26, 198, 100, 73, 77, "Dos vías", 2.2, {
      three: 75, defReb: 74, strength: 78, iq: 78
    }, null, [], false),
    mkPlayer("p_bkn_sg2", "Keon Johnson", "BKN", "SG", "PG", 24, 196, 84, 72, 78, "Finalizador explosivo", 2.3, {
      vertical: 90, dunk: 82, perimeterD: 76, speed: 84
    }, null, [], false),
    mkPlayer("p_bkn_pg2", "Trendon Watford", "BKN", "PF", "PG", 26, 203, 108, 73, 76, "Creador de juego", 2.8, {
      pass: 78, handle: 76, layup: 78, strength: 80
    }, null, [], false),

    // --- NEW YORK KNICKS (NYK) — Atlántico ---
    mkPlayer("p_brunson", "Jalen Brunson", "NYK", "PG", "SG", 30, 188, 86, 93, 93, "Anotador puro", 37.8, {
      closeShot: 90, layup: 90, mid: 92, three: 87, ft: 86,
      handle: 92, pass: 88, clutch: 94, iq: 94, strength: 80, stamina: 92, perimeterD: 72
    }, { drive: 72, three: 58, mid: 72, post: 42, pass: 68, foul: 24, gamble: 26 }, [{ id: "clutch_shooter", tier: 4 }, { id: "mid_magician", tier: 3 }], false),
    mkPlayer("p_towns", "Karl-Anthony Towns", "NYK", "C", "PF", 31, 213, 112, 90, 90, "Anotador puro", 57.1, {
      closeShot: 88, post: 88, mid: 86, three: 88, ft: 87,
      defReb: 88, offReb: 78, interiorD: 76, strength: 88, iq: 84
    }, { drive: 54, three: 60, mid: 56, post: 68, pass: 48, foul: 38, gamble: 22 }, [{ id: "sharpshooter", tier: 4 }], false),
    mkPlayer("p_anunoby", "OG Anunoby", "NYK", "SF", "PF", 29, 201, 105, 85, 86, "Dos vías", 42.5, {
      perimeterD: 93, interiorD: 84, steal: 86, three: 82, dunk: 82, strength: 86, stamina: 86
    }, { drive: 48, three: 62, mid: 34, post: 28, pass: 40, foul: 28, gamble: 34 }, [{ id: "clamps", tier: 4 }], false),
    mkPlayer("p_bridges", "Mikal Bridges", "NYK", "SG", "SF", 30, 198, 95, 84, 84, "Dos vías", 35.0, {
      perimeterD: 88, mid: 86, three: 83, ft: 86, durability: 99, stamina: 95, steal: 80
    }, { drive: 48, three: 60, mid: 62, post: 20, pass: 48, foul: 22, gamble: 28 }, [{ id: "tireless", tier: 4 }], false),
    mkPlayer("p_hart", "Josh Hart", "NYK", "SF", "SG", 31, 193, 98, 82, 82, "Dos vías", 20.9, {
      defReb: 86, offReb: 82, stamina: 98, perimeterD: 84, pass: 78, layup: 82, three: 74, iq: 88
    }, null, [{ id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_mrob", "Mitchell Robinson", "NYK", "C", "PF", 28, 213, 109, 79, 80, "Fuerza interior", 14.3, {
      offReb: 94, defReb: 84, block: 88, interiorD: 88, dunk: 86, ft: 46, three: 28, durability: 58
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_mcbride", "Miles McBride", "NYK", "PG", "SG", 26, 185, 88, 78, 82, "Dos vías", 4.0, {
      perimeterD: 86, three: 82, steal: 80, speed: 84, handle: 78
    }, null, [], false),
    mkPlayer("p_nyk_pf2", "Precious Achiuwa", "NYK", "PF", "C", 27, 203, 102, 76, 78, "Fuerza interior", 6.5, {
      defReb: 80, offReb: 78, interiorD: 80, dunk: 82, vertical: 84
    }, null, [], false),
    mkPlayer("p_nyk_pg2", "Cameron Payne", "NYK", "PG", "SG", 32, 191, 83, 75, 75, "Creador de juego", 3.3, {
      three: 79, pass: 78, speed: 84, handle: 78
    }, null, [], false),
    mkPlayer("p_nyk_sg2", "Landry Shamet", "NYK", "SG", "PG", 29, 193, 86, 74, 74, "Anotador puro", 2.8, {
      three: 82, offBall: 82, ft: 84
    }, null, [], false),
    mkPlayer("p_nyk_pg3", "Tyler Kolek", "NYK", "PG", "SG", 25, 191, 88, 72, 79, "Creador de juego", 2.2, {
      pass: 82, iq: 82, three: 76, handle: 78
    }, null, [], false),
    mkPlayer("p_nyk_sf3", "Pacôme Dadiet", "NYK", "SF", "SG", 21, 203, 95, 71, 82, "Dos vías", 2.8, {
      three: 74, speed: 78, vertical: 80, perimeterD: 74
    }, null, [], false),

    // --- TORONTO RAPTORS (TOR) — Atlántico ---
    mkPlayer("p_leonard", "Kawhi Leonard", "TOR", "SF", "PF", 35, 201, 102, 91, 91, "Dos vías", 50.0, {
      closeShot: 88, layup: 86, dunk: 82, post: 86, mid: 94, three: 85, ft: 88,
      handle: 84, pass: 78, defReb: 80, perimeterD: 92, interiorD: 82, steal: 88,
      strength: 88, durability: 58, clutch: 92, iq: 94
    }, { drive: 54, three: 50, mid: 82, post: 62, pass: 46, foul: 22, gamble: 36 }, [{ id: "clamps", tier: 4 }, { id: "mid_magician", tier: 4 }], false),
    mkPlayer("p_scottie", "Scottie Barnes", "TOR", "PF", "SF", 25, 201, 103, 87, 92, "Dos vías", 38.6, {
      closeShot: 84, layup: 84, dunk: 86, post: 82, mid: 78, three: 76, ft: 78,
      handle: 82, pass: 85, offReb: 80, defReb: 84, perimeterD: 86, interiorD: 84,
      steal: 82, block: 82, strength: 86, stamina: 90, iq: 88
    }, { drive: 62, three: 38, mid: 48, post: 56, pass: 72, foul: 30, gamble: 30 }, [{ id: "floor_general", tier: 3 }], false),
    mkPlayer("p_barrett", "RJ Barrett", "TOR", "SG", "SF", 26, 198, 97, 83, 86, "Finalizador explosivo", 29.6, {
      layup: 86, dunk: 82, mid: 78, three: 79, ft: 75, handle: 80, pass: 78, strength: 82
    }, { drive: 72, three: 48, mid: 42, post: 30, pass: 52, foul: 28, gamble: 24 }, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_quickley", "Immanuel Quickley", "TOR", "PG", "SG", 27, 188, 86, 82, 85, "Anotador puro", 32.5, {
      three: 84, mid: 82, closeShot: 82, ft: 86, handle: 84, pass: 82, speed: 86, perimeterD: 78
    }, { drive: 56, three: 68, mid: 56, post: 10, pass: 66, foul: 26, gamble: 28 }, [], false),
    mkPlayer("p_poeltl", "Jakob Poeltl", "TOR", "C", "PF", 31, 213, 111, 81, 81, "Fuerza interior", 19.5, {
      closeShot: 86, offReb: 86, defReb: 84, interiorD: 86, block: 84, pass: 76, ft: 62, three: 30
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_dick", "Gradey Dick", "TOR", "SG", "SF", 23, 198, 91, 79, 85, "Anotador puro", 5.0, {
      three: 84, offBall: 86, mid: 80, ft: 86, layup: 78
    }, null, [{ id: "sharpshooter", tier: 2 }], false),
    mkPlayer("p_tor_sf2", "Ochai Agbaji", "TOR", "SF", "SG", 26, 196, 98, 76, 79, "Dos vías", 6.4, {
      perimeterD: 82, three: 78, dunk: 80, speed: 82
    }, null, [], false),
    mkPlayer("p_tor_c2", "Kelly Olynyk", "TOR", "C", "PF", 35, 211, 109, 75, 75, "Creador de juego", 13.4, {
      three: 80, pass: 80, iq: 86, ft: 82, speed: 60
    }, null, [], false),
    mkPlayer("p_tor_pf2", "Chris Boucher", "TOR", "PF", "C", 33, 206, 91, 75, 75, "Fuerza interior", 5.5, {
      block: 82, offReb: 80, three: 75, vertical: 82
    }, null, [], false),
    mkPlayer("p_tor_sg2", "Ja'Kobe Walter", "TOR", "SG", "SF", 22, 196, 88, 74, 83, "Dos vías", 3.6, {
      three: 78, perimeterD: 78, ft: 82
    }, null, [], false),
    mkPlayer("p_tor_pg2", "Jamal Shead", "TOR", "PG", "SG", 24, 185, 91, 73, 80, "Dos vías", 2.0, {
      perimeterD: 84, steal: 80, pass: 78, speed: 82
    }, null, [], false),
    mkPlayer("p_tor_pf3", "Jonathan Mogbo", "TOR", "PF", "C", 25, 201, 102, 72, 79, "Dos vías", 2.0, {
      defReb: 78, interiorD: 78, pass: 74, vertical: 82
    }, null, [], false),

    // --- CHICAGO BULLS (CHI) — Central ---
    mkPlayer("p_caleb_wilson", "Caleb Wilson", "CHI", "PF", "SF", 20, 206, 98, 81, 91, "Dos vías", 10.5, {
      dunk: 86, layup: 82, block: 84, perimeterD: 82, interiorD: 82, defReb: 82,
      vertical: 88, speed: 84, three: 74, mid: 76, iq: 80
    }, { drive: 62, three: 38, mid: 42, post: 48, pass: 46, foul: 30, gamble: 30 }, [{ id: "rim_protector", tier: 2 }], false),
    mkPlayer("p_coby_white", "Coby White", "CHI", "PG", "SG", 26, 196, 88, 82, 85, "Anotador puro", 24.0, {
      three: 85, mid: 82, layup: 82, handle: 84, pass: 80, speed: 86, ft: 86
    }, { drive: 58, three: 66, mid: 52, post: 12, pass: 62, foul: 24, gamble: 26 }, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_giddey", "Josh Giddey", "CHI", "PG", "SF", 24, 203, 98, 81, 86, "Creador de juego", 25.0, {
      pass: 89, handle: 84, defReb: 84, offReb: 76, layup: 82, iq: 88, three: 75
    }, { drive: 58, three: 36, mid: 40, post: 26, pass: 84, foul: 26, gamble: 26 }, [{ id: "dimer", tier: 3 }], false),
    mkPlayer("p_buzelis", "Matas Buzelis", "CHI", "SF", "PF", 22, 208, 95, 79, 88, "Finalizador explosivo", 5.7, {
      dunk: 86, block: 80, three: 78, vertical: 86, speed: 82, layup: 80
    }, null, [{ id: "posterizer", tier: 2 }], false),
    mkPlayer("p_vucevic", "Nikola Vučević", "CHI", "C", "PF", 36, 208, 118, 79, 79, "Fuerza interior", 18.0, {
      post: 84, mid: 82, three: 79, defReb: 86, pass: 78, ft: 82, speed: 58
    }, null, [], false),
    mkPlayer("p_dosunmu", "Ayo Dosunmu", "CHI", "SG", "PG", 26, 196, 91, 78, 81, "Dos vías", 11.0, {
      perimeterD: 84, speed: 86, layup: 82, three: 78, pass: 78
    }, null, [], false),
    mkPlayer("p_pat_williams", "Patrick Williams", "CHI", "PF", "SF", 25, 201, 98, 76, 80, "Dos vías", 18.0, {
      perimeterD: 82, interiorD: 78, three: 78, strength: 82
    }, null, [], false),
    mkPlayer("p_chi_c2", "Jalen Smith", "CHI", "C", "PF", 26, 206, 98, 76, 79, "Fuerza interior", 9.0, {
      three: 78, defReb: 80, block: 80, dunk: 80
    }, null, [], false),
    mkPlayer("p_chi_pg2", "Lonzo Ball", "CHI", "PG", "SG", 29, 198, 86, 76, 76, "Dos vías", 10.0, {
      pass: 86, perimeterD: 84, steal: 84, three: 79, iq: 88, durability: 54
    }, null, [], false),
    mkPlayer("p_chi_sg2", "Kevin Huerter", "CHI", "SG", "SF", 28, 201, 90, 75, 76, "Anotador puro", 16.0, {
      three: 82, offBall: 82, mid: 78, pass: 74
    }, null, [], false),
    mkPlayer("p_chi_sf2", "Dalen Terry", "CHI", "SF", "SG", 24, 201, 88, 72, 78, "Dos vías", 5.4, {
      perimeterD: 80, speed: 82, pass: 74, three: 68
    }, null, [], false),
    mkPlayer("p_chi_pf2", "Julian Phillips", "CHI", "SF", "PF", 23, 203, 90, 72, 79, "Finalizador explosivo", 2.2, {
      vertical: 88, dunk: 82, perimeterD: 76, three: 72
    }, null, [], false),

    // --- CLEVELAND CAVALIERS (CLE) — Central ---
    mkPlayer("p_mitchell", "Donovan Mitchell", "CLE", "SG", "PG", 30, 191, 98, 93, 93, "Anotador puro", 49.8, {
      closeShot: 88, layup: 90, dunk: 90, mid: 88, three: 87, ft: 86,
      handle: 90, pass: 84, perimeterD: 82, steal: 84, speed: 92, vertical: 92, clutch: 90, iq: 88
    }, { drive: 72, three: 66, mid: 56, post: 16, pass: 60, foul: 24, gamble: 32 }, [{ id: "finisher", tier: 4 }, { id: "clutch_shooter", tier: 3 }], false),
    mkPlayer("p_mobley", "Evan Mobley", "CLE", "PF", "C", 25, 211, 98, 89, 93, "Fuerza interior", 41.0, {
      closeShot: 86, layup: 84, dunk: 88, post: 82, mid: 78, three: 76, ft: 76,
      defReb: 88, offReb: 82, perimeterD: 86, interiorD: 93, block: 92, speed: 82, iq: 90
    }, { drive: 54, three: 32, mid: 42, post: 62, pass: 56, foul: 26, gamble: 22 }, [{ id: "rim_protector", tier: 4 }], false),
    mkPlayer("p_jarrett_allen", "Jarrett Allen", "CLE", "C", "PF", 28, 206, 110, 85, 86, "Fuerza interior", 28.0, {
      closeShot: 88, dunk: 88, offReb: 86, defReb: 88, interiorD: 88, block: 86, ft: 74, three: 32
    }, null, [{ id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_strus", "Max Strus", "CLE", "SF", "SG", 30, 196, 98, 79, 79, "Anotador puro", 16.7, {
      three: 84, offBall: 86, pass: 78, perimeterD: 78, stamina: 88
    }, null, [{ id: "sharpshooter", tier: 2 }], false),
    mkPlayer("p_levert", "Caris LeVert", "CLE", "SG", "PG", 32, 198, 93, 79, 79, "Creador de juego", 14.5, {
      handle: 84, pass: 80, layup: 82, mid: 80, three: 77, perimeterD: 78
    }, null, [], false),
    mkPlayer("p_ty_jerome", "Ty Jerome", "CLE", "PG", "SG", 29, 196, 88, 79, 80, "Anotador puro", 12.0, {
      three: 85, closeShot: 86, mid: 82, pass: 82, iq: 88, ft: 88
    }, null, [], false),
    mkPlayer("p_okoro", "Isaac Okoro", "CLE", "SF", "SG", 25, 196, 102, 77, 80, "Dos vías", 11.8, {
      perimeterD: 88, speed: 86, strength: 82, three: 77, steal: 78
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_cle_pf2", "Dean Wade", "CLE", "PF", "SF", 30, 206, 103, 76, 76, "Dos vías", 6.6, {
      perimeterD: 82, interiorD: 80, three: 79, defReb: 76
    }, null, [], false),
    mkPlayer("p_cle_sg2", "Sam Merrill", "CLE", "SG", "PG", 30, 193, 93, 75, 75, "Anotador puro", 5.5, {
      three: 88, offBall: 86, ft: 88
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_cle_pf3", "Georges Niang", "CLE", "PF", "SF", 33, 201, 104, 74, 74, "Anotador puro", 8.2, {
      three: 82, iq: 82, strength: 80, speed: 62
    }, null, [], false),
    mkPlayer("p_cle_pg2", "Craig Porter Jr.", "CLE", "PG", "SG", 26, 188, 84, 73, 78, "Creador de juego", 2.3, {
      layup: 78, pass: 78, handle: 78, vertical: 84
    }, null, [], false),
    mkPlayer("p_cle_sf2", "Jaylon Tyson", "CLE", "SF", "SG", 24, 198, 98, 73, 81, "Dos vías", 3.5, {
      defReb: 76, three: 76, layup: 76, pass: 74
    }, null, [], false),

    // --- DETROIT PISTONS (DET) — Central ---
    mkPlayer("p_cunningham", "Cade Cunningham", "DET", "PG", "SG", 25, 198, 100, 89, 94, "Creador de juego", 41.2, {
      closeShot: 86, layup: 86, mid: 86, three: 83, ft: 86,
      handle: 90, pass: 91, defReb: 80, perimeterD: 82, steal: 78, clutch: 88, iq: 92, stamina: 90
    }, { drive: 66, three: 54, mid: 60, post: 30, pass: 80, foul: 28, gamble: 28 }, [{ id: "dimer", tier: 4 }, { id: "floor_general", tier: 3 }], false),
    mkPlayer("p_ivey", "Jaden Ivey", "DET", "SG", "PG", 24, 193, 88, 82, 87, "Finalizador explosivo", 24.0, {
      speed: 95, layup: 86, dunk: 86, three: 80, handle: 84, pass: 78, vertical: 88
    }, { drive: 74, three: 52, mid: 36, post: 10, pass: 55, foul: 28, gamble: 30 }, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_duren", "Jalen Duren", "DET", "C", "PF", 23, 208, 113, 83, 89, "Fuerza interior", 26.0, {
      dunk: 90, offReb: 90, defReb: 90, strength: 92, vertical: 88, interiorD: 82, block: 82, three: 30
    }, null, [{ id: "rebound_chaser", tier: 3 }, { id: "lob_city", tier: 3 }], false),
    mkPlayer("p_ausar", "Ausar Thompson", "DET", "SF", "SG", 23, 198, 93, 81, 89, "Dos vías", 11.1, {
      perimeterD: 92, steal: 88, block: 82, offReb: 82, defReb: 82, speed: 90, vertical: 92, dunk: 86, three: 64
    }, null, [{ id: "clamps", tier: 4 }], false),
    mkPlayer("p_tobias", "Tobias Harris", "DET", "PF", "SF", 34, 203, 103, 79, 79, "Anotador puro", 24.0, {
      mid: 84, three: 79, post: 80, defReb: 78, ft: 84, iq: 84
    }, null, [], false),
    mkPlayer("p_beasley", "Malik Beasley", "DET", "SG", "SF", 30, 193, 85, 79, 79, "Anotador puro", 14.0, {
      three: 88, offBall: 86, speed: 82, ft: 82
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_stewart", "Isaiah Stewart", "DET", "C", "PF", 25, 203, 113, 78, 81, "Fuerza interior", 15.0, {
      interiorD: 88, block: 86, strength: 90, defReb: 80, three: 74
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_ron_holland", "Ron Holland II", "DET", "SF", "SG", 21, 201, 93, 77, 87, "Finalizador explosivo", 9.1, {
      speed: 88, dunk: 84, perimeterD: 82, steal: 80, layup: 80, three: 70
    }, null, [], false),
    mkPlayer("p_det_sg2", "Tim Hardaway Jr.", "DET", "SG", "SF", 34, 196, 93, 75, 75, "Anotador puro", 8.0, {
      three: 82, offBall: 80, ft: 84
    }, null, [], false),
    mkPlayer("p_det_sf2", "Simone Fontecchio", "DET", "SF", "PF", 31, 201, 95, 75, 76, "Anotador puro", 8.3, {
      three: 82, offBall: 80, perimeterD: 74
    }, null, [], false),
    mkPlayer("p_det_pg2", "Marcus Sasser", "DET", "PG", "SG", 26, 188, 88, 74, 78, "Anotador puro", 5.2, {
      three: 80, handle: 80, perimeterD: 78, speed: 82
    }, null, [], false),
    mkPlayer("p_det_c2", "Paul Reed", "DET", "C", "PF", 27, 206, 95, 74, 76, "Fuerza interior", 4.5, {
      offReb: 82, block: 80, steal: 78, vertical: 82
    }, null, [], false),

    // --- INDIANA PACERS (IND) — Central ---
    mkPlayer("p_haliburton", "Tyrese Haliburton", "IND", "PG", "SG", 26, 196, 84, 90, 93, "Creador de juego", 45.6, {
      pass: 97, handle: 90, three: 88, mid: 82, layup: 84, ft: 86,
      iq: 96, speed: 86, steal: 80, clutch: 90, stamina: 90
    }, { drive: 50, three: 68, mid: 34, post: 10, pass: 92, foul: 20, gamble: 32 }, [{ id: "dimer", tier: 4 }, { id: "floor_general", tier: 4 }], false),
    mkPlayer("p_siakam", "Pascal Siakam", "IND", "PF", "SF", 32, 203, 104, 87, 87, "Dos vías", 45.6, {
      closeShot: 86, layup: 88, post: 88, mid: 84, three: 79, ft: 78,
      handle: 82, pass: 80, defReb: 82, perimeterD: 82, speed: 84, stamina: 90
    }, { drive: 68, three: 38, mid: 58, post: 72, pass: 58, foul: 28, gamble: 24 }, [{ id: "post_spin", tier: 3 }], false),
    mkPlayer("p_myles_turner", "Myles Turner", "IND", "C", "PF", 30, 211, 113, 83, 83, "Fuerza interior", 26.0, {
      block: 90, interiorD: 86, three: 82, dunk: 84, defReb: 80, ft: 78
    }, null, [{ id: "rim_protector", tier: 4 }], false),
    mkPlayer("p_nembhard", "Andrew Nembhard", "IND", "SG", "PG", 26, 193, 87, 81, 84, "Dos vías", 18.1, {
      perimeterD: 88, handle: 84, pass: 84, mid: 82, three: 79, iq: 88, clutch: 84
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_mathurin", "Bennedict Mathurin", "IND", "SG", "SF", 24, 196, 95, 81, 86, "Finalizador explosivo", 20.0, {
      layup: 85, dunk: 84, three: 80, ft: 84, strength: 80, speed: 84
    }, { drive: 72, three: 48, mid: 46, post: 20, pass: 42, foul: 28, gamble: 24 }, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_nesmith", "Aaron Nesmith", "IND", "SF", "SG", 27, 196, 98, 79, 81, "Dos vías", 11.0, {
      three: 84, perimeterD: 84, offBall: 82, vertical: 82
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_mcconnell", "T.J. McConnell", "IND", "PG", "SG", 34, 185, 86, 79, 79, "Creador de juego", 10.2, {
      mid: 86, pass: 86, steal: 86, handle: 86, speed: 86, iq: 92, three: 60
    }, null, [{ id: "interceptor", tier: 3 }], false),
    mkPlayer("p_toppin", "Obi Toppin", "IND", "PF", "C", 28, 206, 100, 78, 79, "Finalizador explosivo", 14.0, {
      dunk: 92, vertical: 92, three: 79, speed: 84
    }, null, [{ id: "posterizer", tier: 3 }], false),
    mkPlayer("p_ind_pf2", "Jarace Walker", "IND", "PF", "SF", 23, 201, 107, 76, 84, "Dos vías", 8.5, {
      interiorD: 80, perimeterD: 80, strength: 84, pass: 76, three: 76
    }, null, [], false),
    mkPlayer("p_ind_sg2", "Ben Sheppard", "IND", "SG", "SF", 25, 198, 86, 75, 79, "Dos vías", 4.8, {
      three: 80, perimeterD: 78, stamina: 86
    }, null, [], false),
    mkPlayer("p_ind_c2", "Thomas Bryant", "IND", "C", "PF", 29, 208, 112, 74, 74, "Fuerza interior", 3.2, {
      closeShot: 80, three: 75, offReb: 78, dunk: 78
    }, null, [], false),
    mkPlayer("p_ind_sf2", "Johnny Furphy", "IND", "SF", "SG", 22, 206, 91, 72, 81, "Anotador puro", 2.1, {
      three: 78, vertical: 80, offBall: 76
    }, null, [], false),

    // --- MILWAUKEE BUCKS (MIL) — Central ---
    mkPlayer("p_lillard", "Damian Lillard", "MIL", "PG", "SG", 36, 188, 88, 88, 88, "Anotador puro", 58.5, {
      three: 91, mid: 86, layup: 84, ft: 92, handle: 90, pass: 86,
      clutch: 95, iq: 90, speed: 82, perimeterD: 68
    }, { drive: 56, three: 78, mid: 52, post: 10, pass: 72, foul: 22, gamble: 26 }, [{ id: "sharpshooter", tier: 4 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_middleton", "Khris Middleton", "MIL", "SF", "SG", 35, 201, 101, 81, 81, "Anotador puro", 28.0, {
      mid: 90, three: 83, ft: 88, pass: 80, iq: 88, clutch: 86, durability: 60
    }, { drive: 42, three: 54, mid: 78, post: 36, pass: 58, foul: 26, gamble: 22 }, [{ id: "mid_magician", tier: 4 }], false),
    mkPlayer("p_portis", "Bobby Portis", "MIL", "PF", "C", 31, 208, 113, 81, 81, "Fuerza interior", 14.5, {
      post: 84, mid: 82, three: 80, defReb: 86, offReb: 80, strength: 86
    }, null, [{ id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_brook_lopez", "Brook Lopez", "MIL", "C", "PF", 38, 216, 128, 79, 79, "Fuerza interior", 16.0, {
      block: 88, interiorD: 86, three: 80, strength: 90, speed: 52
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_trent_jr", "Gary Trent Jr.", "MIL", "SG", "SF", 27, 196, 95, 78, 80, "Anotador puro", 12.0, {
      three: 84, steal: 80, mid: 78, ft: 84
    }, null, [{ id: "sharpshooter", tier: 2 }], false),
    mkPlayer("p_prince", "Taurean Prince", "MIL", "SF", "PF", 32, 198, 99, 76, 76, "Dos vías", 6.5, {
      three: 82, perimeterD: 78, strength: 78
    }, null, [], false),
    mkPlayer("p_aj_green", "AJ Green", "MIL", "SG", "PG", 27, 193, 86, 76, 79, "Anotador puro", 4.5, {
      three: 88, offBall: 86, ft: 88, perimeterD: 74
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_mil_sg2", "Pat Connaughton", "MIL", "SG", "SF", 33, 196, 95, 74, 74, "Dos vías", 6.0, {
      three: 77, vertical: 80, defReb: 74, iq: 80
    }, null, [], false),
    mkPlayer("p_mil_pg2", "Delon Wright", "MIL", "PG", "SG", 34, 196, 84, 74, 74, "Dos vías", 3.5, {
      steal: 84, perimeterD: 82, pass: 78, iq: 84
    }, null, [], false),
    mkPlayer("p_mil_sf2", "Andre Jackson Jr.", "MIL", "SF", "SG", 25, 198, 95, 75, 81, "Dos vías", 2.4, {
      perimeterD: 84, vertical: 90, dunk: 84, offReb: 80, pass: 76, three: 66
    }, null, [], false),
    mkPlayer("p_mil_pg3", "Ryan Rollins", "MIL", "PG", "SG", 24, 191, 82, 73, 79, "Anotador puro", 2.2, {
      handle: 78, mid: 78, three: 76, steal: 78
    }, null, [], false),
    mkPlayer("p_mil_pf2", "Tyler Smith", "MIL", "PF", "C", 22, 206, 102, 72, 81, "Anotador puro", 2.1, {
      three: 79, dunk: 78, vertical: 80
    }, null, [], false),

    // --- ATLANTA HAWKS (ATL) — Sureste ---
    mkPlayer("p_jalen_johnson", "Jalen Johnson", "ATL", "PF", "SF", 24, 203, 99, 87, 92, "Finalizador explosivo", 30.0, {
      dunk: 92, layup: 88, closeShot: 84, mid: 78, three: 78, ft: 78,
      handle: 82, pass: 84, defReb: 88, offReb: 80, perimeterD: 82, interiorD: 80,
      steal: 82, block: 80, speed: 88, vertical: 92, stamina: 90
    }, { drive: 72, three: 38, mid: 40, post: 42, pass: 68, foul: 26, gamble: 30 }, [{ id: "posterizer", tier: 3 }, { id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_dyson_daniels", "Dyson Daniels", "ATL", "SG", "PG", 23, 201, 90, 83, 88, "Dos vías", 22.0, {
      perimeterD: 94, steal: 95, layup: 82, pass: 80, handle: 80, speed: 86, three: 75, iq: 86
    }, { drive: 56, three: 40, mid: 34, post: 16, pass: 62, foul: 28, gamble: 42 }, [{ id: "interceptor", tier: 4 }, { id: "clamps", tier: 4 }], false),
    mkPlayer("p_risacher", "Zaccharie Risacher", "ATL", "SF", "PF", 21, 206, 93, 80, 89, "Dos vías", 13.8, {
      three: 81, perimeterD: 82, offBall: 82, layup: 80, vertical: 82, speed: 82
    }, null, [{ id: "corner_spec", tier: 2 }], false),
    mkPlayer("p_okongwu", "Onyeka Okongwu", "ATL", "C", "PF", 25, 206, 109, 81, 85, "Fuerza interior", 16.0, {
      closeShot: 84, dunk: 86, offReb: 84, defReb: 82, interiorD: 84, block: 84, three: 74
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_deandre_hunter", "De'Andre Hunter", "ATL", "SF", "PF", 29, 203, 100, 81, 82, "Dos vías", 24.9, {
      three: 84, mid: 82, perimeterD: 82, ft: 84, strength: 82
    }, null, [{ id: "sharpshooter", tier: 2 }], false),
    mkPlayer("p_bogdanovic", "Bogdan Bogdanović", "ATL", "SG", "SF", 34, 196, 102, 79, 79, "Anotador puro", 16.0, {
      three: 86, mid: 82, pass: 78, ft: 88, iq: 86
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_capela", "Clint Capela", "ATL", "C", "PF", 32, 208, 116, 78, 78, "Fuerza interior", 14.0, {
      offReb: 90, defReb: 86, dunk: 84, interiorD: 82, block: 82, ft: 58, three: 28
    }, null, [{ id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_bufkin", "Kobe Bufkin", "ATL", "PG", "SG", 23, 193, 88, 76, 84, "Creador de juego", 4.7, {
      handle: 80, pass: 78, perimeterD: 78, mid: 78, three: 76
    }, null, [], false),
    mkPlayer("p_atl_pf2", "Larry Nance Jr.", "ATL", "PF", "C", 33, 203, 111, 76, 76, "Dos vías", 8.5, {
      dunk: 82, defReb: 78, pass: 76, three: 76, iq: 84
    }, null, [], false),
    mkPlayer("p_atl_pg2", "Vít Krejčí", "ATL", "PG", "SF", 26, 203, 88, 74, 78, "Creador de juego", 2.6, {
      three: 80, pass: 78, iq: 80, perimeterD: 74
    }, null, [], false),
    mkPlayer("p_atl_sg2", "Garrison Mathews", "ATL", "SG", "SF", 30, 196, 98, 73, 73, "Anotador puro", 2.5, {
      three: 84, offBall: 82, ft: 86
    }, null, [], false),
    mkPlayer("p_atl_pf3", "Mouhamed Gueye", "ATL", "PF", "C", 24, 211, 95, 72, 80, "Fuerza interior", 2.2, {
      block: 80, vertical: 84, defReb: 76, dunk: 78
    }, null, [], false),

    // --- CHARLOTTE HORNETS (CHA) — Sureste ---
    mkPlayer("p_brandon_miller", "Brandon Miller", "CHA", "SF", "SG", 24, 201, 91, 86, 92, "Anotador puro", 15.1, {
      three: 87, mid: 84, layup: 84, dunk: 84, ft: 86, handle: 82, pass: 78,
      perimeterD: 80, speed: 84, vertical: 84, clutch: 84
    }, { drive: 58, three: 70, mid: 52, post: 20, pass: 52, foul: 26, gamble: 26 }, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_miles_bridges", "Miles Bridges", "CHA", "PF", "SF", 28, 201, 102, 83, 84, "Finalizador explosivo", 22.8, {
      dunk: 90, layup: 84, mid: 80, three: 79, defReb: 82, strength: 86, vertical: 90
    }, { drive: 66, three: 48, mid: 48, post: 42, pass: 48, foul: 28, gamble: 26 }, [{ id: "posterizer", tier: 3 }], false),
    mkPlayer("p_mark_williams", "Mark Williams", "CHA", "C", "PF", 25, 213, 109, 82, 87, "Fuerza interior", 18.0, {
      closeShot: 86, dunk: 88, offReb: 86, defReb: 86, interiorD: 86, block: 86, durability: 64, three: 32
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_tre_mann", "Tre Mann", "CHA", "PG", "SG", 25, 191, 81, 79, 83, "Anotador puro", 11.0, {
      handle: 86, three: 82, mid: 82, pass: 78, speed: 86
    }, null, [{ id: "ankle_breaker", tier: 2 }], false),
    mkPlayer("p_grant_williams", "Grant Williams", "CHA", "PF", "C", 28, 198, 107, 78, 78, "Dos vías", 13.6, {
      strength: 88, interiorD: 82, perimeterD: 80, three: 80, iq: 84
    }, null, [], false),
    mkPlayer("p_josh_green", "Josh Green", "CHA", "SG", "SF", 26, 196, 91, 77, 80, "Dos vías", 14.7, {
      perimeterD: 84, speed: 88, three: 80, steal: 80, dunk: 80
    }, null, [], false),
    mkPlayer("p_salaun", "Tidjane Salaün", "CHA", "PF", "SF", 21, 206, 94, 76, 86, "Dos vías", 8.2, {
      three: 76, defReb: 78, vertical: 84, speed: 82, perimeterD: 76
    }, null, [], false),
    mkPlayer("p_cha_c2", "Nick Richards", "CHA", "C", "PF", 29, 213, 111, 76, 77, "Fuerza interior", 6.5, {
      dunk: 84, offReb: 82, defReb: 80, block: 80, three: 30
    }, null, [], false),
    mkPlayer("p_cha_sf2", "Cody Martin", "CHA", "SF", "SG", 31, 196, 93, 75, 75, "Dos vías", 8.7, {
      perimeterD: 82, steal: 80, pass: 76, three: 74
    }, null, [], false),
    mkPlayer("p_cha_pg2", "Vasilije Micić", "CHA", "PG", "SG", 32, 196, 92, 75, 75, "Creador de juego", 8.1, {
      pass: 84, iq: 86, handle: 80, mid: 78, three: 75
    }, null, [], false),
    mkPlayer("p_cha_sg2", "Nick Smith Jr.", "CHA", "SG", "PG", 22, 188, 84, 74, 82, "Anotador puro", 4.9, {
      three: 80, mid: 78, handle: 78, speed: 82
    }, null, [], false),
    mkPlayer("p_cha_c3", "Moussa Diabaté", "CHA", "C", "PF", 24, 208, 95, 74, 80, "Fuerza interior", 2.5, {
      offReb: 88, defReb: 82, vertical: 86, interiorD: 78, three: 35
    }, null, [], false),

    // --- ORLANDO MAGIC (ORL) — Sureste ---
    mkPlayer("p_banchero", "Paolo Banchero", "ORL", "PF", "SF", 24, 208, 113, 90, 95, "Anotador puro", 41.5, {
      closeShot: 88, layup: 88, dunk: 88, post: 86, mid: 86, three: 80, ft: 78,
      handle: 86, pass: 84, defReb: 82, strength: 90, clutch: 88, stamina: 90, iq: 86
    }, { drive: 72, three: 46, mid: 66, post: 62, pass: 64, foul: 28, gamble: 24 }, [{ id: "mid_magician", tier: 3 }, { id: "finisher", tier: 3 }], false),
    mkPlayer("p_franz", "Franz Wagner", "ORL", "SF", "PF", 25, 208, 100, 89, 93, "Dos vías", 41.0, {
      closeShot: 88, layup: 90, dunk: 84, mid: 82, three: 79, ft: 86,
      handle: 86, pass: 84, perimeterD: 88, interiorD: 80, steal: 82, iq: 90, stamina: 92
    }, { drive: 76, three: 44, mid: 48, post: 36, pass: 68, foul: 24, gamble: 26 }, [{ id: "finisher", tier: 4 }, { id: "clamps", tier: 3 }], false),
    mkPlayer("p_suggs", "Jalen Suggs", "ORL", "PG", "SG", 25, 196, 93, 84, 88, "Dos vías", 32.4, {
      perimeterD: 94, steal: 88, three: 82, handle: 82, pass: 80, speed: 88, strength: 82, stamina: 90
    }, { drive: 54, three: 64, mid: 36, post: 12, pass: 62, foul: 34, gamble: 38 }, [{ id: "clamps", tier: 4 }, { id: "interceptor", tier: 3 }], false),
    mkPlayer("p_kcp", "Kentavious Caldwell-Pope", "ORL", "SG", "SF", 33, 196, 93, 79, 79, "Dos vías", 21.6, {
      perimeterD: 86, three: 83, steal: 82, offBall: 82, ft: 86, iq: 86
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_wcj", "Wendell Carter Jr.", "ORL", "C", "PF", 27, 208, 122, 80, 82, "Fuerza interior", 18.1, {
      defReb: 84, offReb: 82, interiorD: 84, strength: 88, three: 76, pass: 76
    }, null, [], false),
    mkPlayer("p_isaac", "Jonathan Isaac", "ORL", "PF", "C", 29, 208, 104, 80, 81, "Dos vías", 14.5, {
      perimeterD: 90, interiorD: 92, block: 92, steal: 88, defReb: 80, durability: 56, three: 74
    }, null, [{ id: "rim_protector", tier: 4 }], false),
    mkPlayer("p_mo_wagner", "Moritz Wagner", "ORL", "C", "PF", 29, 211, 111, 79, 79, "Anotador puro", 11.0, {
      closeShot: 86, layup: 82, three: 78, ft: 82, offReb: 78
    }, null, [], false),
    mkPlayer("p_anthony_black", "Anthony Black", "ORL", "PG", "SG", 22, 201, 91, 78, 86, "Dos vías", 10.1, {
      perimeterD: 86, pass: 80, handle: 80, speed: 84, three: 75
    }, null, [], false),
    mkPlayer("p_orl_c2", "Goga Bitadze", "ORL", "C", "PF", 27, 211, 113, 78, 80, "Fuerza interior", 7.6, {
      block: 88, interiorD: 86, offReb: 84, defReb: 84, three: 40
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_orl_pg2", "Cole Anthony", "ORL", "PG", "SG", 26, 188, 84, 77, 79, "Anotador puro", 13.1, {
      mid: 82, three: 78, handle: 82, defReb: 76, ft: 84
    }, null, [], false),
    mkPlayer("p_orl_sf2", "Tristan da Silva", "ORL", "SF", "PF", 25, 203, 98, 76, 82, "Dos vías", 3.9, {
      three: 80, iq: 84, perimeterD: 78, pass: 76
    }, null, [], false),
    mkPlayer("p_orl_sg2", "Gary Harris", "ORL", "SG", "SF", 32, 193, 95, 74, 74, "Dos vías", 5.5, {
      perimeterD: 80, three: 79, iq: 82
    }, null, [], false),

    // --- WASHINGTON WIZARDS (WAS) — Sureste ---
    mkPlayer("p_davis", "Anthony Davis", "WAS", "C", "PF", 33, 208, 115, 94, 94, "Fuerza interior", 58.5, {
      closeShot: 92, layup: 88, dunk: 90, post: 88, mid: 84, three: 68, ft: 81,
      offReb: 86, defReb: 94, perimeterD: 84, interiorD: 96, steal: 80, block: 96,
      strength: 88, vertical: 86, durability: 68, clutch: 88, iq: 92
    }, { drive: 54, three: 18, mid: 56, post: 78, pass: 46, foul: 28, gamble: 24 }, [{ id: "rim_protector", tier: 4 }, { id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_trae_young", "Trae Young", "WAS", "PG", "SG", 28, 185, 74, 89, 90, "Creador de juego", 48.9, {
      closeShot: 84, layup: 84, mid: 82, three: 87, ft: 88,
      handle: 94, pass: 96, speed: 88, clutch: 90, iq: 90, perimeterD: 60
    }, { drive: 62, three: 74, mid: 46, post: 8, pass: 90, foul: 24, gamble: 30 }, [{ id: "dimer", tier: 4 }, { id: "ankle_breaker", tier: 3 }], false),
    mkPlayer("p_dybantsa", "AJ Dybantsa", "WAS", "SF", "SG", 19, 206, 95, 84, 97, "Anotador puro", 14.2, {
      closeShot: 84, layup: 86, dunk: 90, mid: 84, three: 81, ft: 82,
      handle: 84, pass: 78, perimeterD: 82, speed: 88, vertical: 92, clutch: 84, iq: 84
    }, { drive: 72, three: 52, mid: 58, post: 28, pass: 52, foul: 26, gamble: 28 }, [{ id: "posterizer", tier: 3 }, { id: "finisher", tier: 3 }], false),
    mkPlayer("p_alex_sarr", "Alex Sarr", "WAS", "PF", "C", 21, 213, 98, 80, 90, "Fuerza interior", 12.4, {
      block: 88, interiorD: 86, perimeterD: 80, defReb: 80, three: 76, dunk: 84, vertical: 86
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_coulibaly", "Bilal Coulibaly", "WAS", "SG", "SF", 22, 203, 88, 80, 88, "Dos vías", 9.2, {
      perimeterD: 88, steal: 84, speed: 88, vertical: 88, dunk: 84, three: 76
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_carrington", "Bub Carrington", "WAS", "PG", "SG", 21, 193, 86, 77, 85, "Creador de juego", 4.9, {
      mid: 82, three: 78, pass: 80, handle: 80, defReb: 76
    }, null, [], false),
    mkPlayer("p_kispert", "Corey Kispert", "WAS", "SF", "SG", 27, 198, 102, 77, 79, "Anotador puro", 14.0, {
      three: 85, offBall: 86, layup: 78, ft: 84
    }, null, [{ id: "sharpshooter", tier: 2 }], false),
    mkPlayer("p_kyshawn", "Kyshawn George", "WAS", "SF", "PF", 23, 203, 95, 76, 84, "Dos vías", 3.1, {
      three: 80, perimeterD: 80, pass: 76, iq: 80
    }, null, [], false),
    mkPlayer("p_was_c2", "Jonas Valančiūnas", "WAS", "C", "PF", 34, 211, 120, 77, 77, "Fuerza interior", 10.0, {
      post: 84, offReb: 86, defReb: 86, strength: 92, ft: 80, speed: 54
    }, null, [], false),
    mkPlayer("p_was_pg2", "Malcolm Brogdon", "WAS", "PG", "SG", 34, 193, 104, 77, 77, "Creador de juego", 11.5, {
      three: 82, pass: 82, iq: 88, ft: 86, durability: 62
    }, null, [], false),
    mkPlayer("p_was_sg2", "Marcus Smart", "WAS", "SG", "PG", 32, 191, 100, 77, 77, "Dos vías", 16.0, {
      perimeterD: 88, steal: 84, pass: 80, strength: 86, iq: 88
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_was_pf2", "Marvin Bagley III", "WAS", "PF", "C", 27, 208, 107, 74, 76, "Fuerza interior", 5.5, {
      closeShot: 80, offReb: 82, defReb: 78, dunk: 82
    }, null, [], false),

    // --- DENVER NUGGETS (DEN) — Noroeste ---
    mkPlayer("p_jokic", "Nikola Jokić", "DEN", "C", "PF", 31, 211, 129, 98, 98, "Creador de juego", 59.0, {
      closeShot: 98, layup: 90, dunk: 76, post: 97, mid: 92, three: 85, ft: 84,
      handle: 88, pass: 99, offReb: 90, defReb: 95, perimeterD: 74, interiorD: 84,
      steal: 84, block: 76, speed: 68, strength: 96, vertical: 64, stamina: 94, clutch: 96, iq: 99
    }, { drive: 54, three: 38, mid: 62, post: 84, pass: 96, foul: 24, gamble: 26 }, [{ id: "dimer", tier: 4 }, { id: "post_spin", tier: 4 }, { id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_jamal_murray", "Jamal Murray", "DEN", "PG", "SG", 29, 193, 98, 86, 87, "Anotador puro", 50.1, {
      closeShot: 84, layup: 84, mid: 88, three: 86, ft: 88,
      handle: 88, pass: 84, clutch: 92, iq: 88, perimeterD: 76
    }, { drive: 56, three: 64, mid: 68, post: 20, pass: 68, foul: 24, gamble: 26 }, [{ id: "clutch_shooter", tier: 4 }, { id: "mid_magician", tier: 3 }], false),
    mkPlayer("p_aaron_gordon", "Aaron Gordon", "DEN", "PF", "SF", 31, 203, 107, 83, 83, "Finalizador explosivo", 31.9, {
      dunk: 94, vertical: 92, strength: 90, interiorD: 86, perimeterD: 84, offReb: 82, defReb: 80, three: 77
    }, null, [{ id: "posterizer", tier: 4 }, { id: "lob_city", tier: 4 }], false),
    mkPlayer("p_braun", "Christian Braun", "DEN", "SG", "SF", 25, 198, 100, 81, 85, "Dos vías", 18.0, {
      perimeterD: 86, speed: 88, dunk: 86, layup: 84, three: 80, stamina: 90
    }, null, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_watson", "Peyton Watson", "DEN", "SF", "PF", 24, 203, 91, 78, 84, "Dos vías", 14.0, {
      block: 86, perimeterD: 86, vertical: 88, speed: 86, three: 76
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_westbrook", "Russell Westbrook", "DEN", "PG", "SG", 38, 193, 91, 78, 78, "Creador de juego", 4.0, {
      pass: 86, defReb: 82, layup: 82, speed: 84, strength: 84, stamina: 88, three: 70
    }, null, [{ id: "dimer", tier: 2 }], false),
    mkPlayer("p_strawther", "Julian Strawther", "DEN", "SG", "SF", 24, 198, 93, 77, 83, "Anotador puro", 4.8, {
      three: 82, closeShot: 82, offBall: 80, ft: 82
    }, null, [], false),
    mkPlayer("p_holmes2", "DaRon Holmes II", "DEN", "PF", "C", 24, 208, 107, 76, 84, "Fuerza interior", 3.4, {
      dunk: 82, block: 82, defReb: 78, three: 76, vertical: 82
    }, null, [], false),
    mkPlayer("p_den_c2", "Dario Šarić", "DEN", "C", "PF", 32, 208, 102, 74, 74, "Creador de juego", 5.4, {
      pass: 78, three: 78, iq: 84, defReb: 74
    }, null, [], false),
    mkPlayer("p_den_pf2", "Zeke Nnaji", "DEN", "PF", "C", 25, 206, 109, 73, 76, "Fuerza interior", 7.5, {
      interiorD: 78, block: 78, defReb: 74, three: 70
    }, null, [], false),
    mkPlayer("p_den_pg2", "Jalen Pickett", "DEN", "PG", "SG", 27, 193, 92, 72, 76, "Creador de juego", 2.4, {
      post: 78, pass: 78, iq: 82, three: 75
    }, null, [], false),
    mkPlayer("p_den_sf2", "Hunter Tyson", "DEN", "SF", "PF", 26, 203, 98, 71, 75, "Anotador puro", 2.4, {
      three: 78, offBall: 76, defReb: 72
    }, null, [], false),

    // --- MINNESOTA TIMBERWOLVES (MIN) — Noroeste ---
    mkPlayer("p_edwards", "Anthony Edwards", "MIN", "SG", "SF", 25, 193, 102, 94, 97, "Finalizador explosivo", 48.9, {
      closeShot: 88, layup: 90, dunk: 96, mid: 86, three: 87, ft: 84,
      handle: 88, pass: 82, perimeterD: 88, steal: 84, speed: 94, strength: 86, vertical: 97, stamina: 94, clutch: 90, iq: 86
    }, { drive: 76, three: 68, mid: 56, post: 22, pass: 58, foul: 26, gamble: 32 }, [{ id: "posterizer", tier: 4 }, { id: "sharpshooter", tier: 3 }, { id: "clutch_shooter", tier: 3 }], false),
    mkPlayer("p_lamelo", "LaMelo Ball", "MIN", "PG", "SG", 25, 201, 82, 88, 92, "Creador de juego", 40.7, {
      closeShot: 84, layup: 84, mid: 82, three: 86, ft: 85,
      handle: 93, pass: 94, defReb: 80, steal: 82, speed: 86, clutch: 86, iq: 88, durability: 66
    }, { drive: 60, three: 74, mid: 44, post: 12, pass: 88, foul: 30, gamble: 38 }, [{ id: "dimer", tier: 4 }, { id: "ankle_breaker", tier: 3 }], false),
    mkPlayer("p_gobert", "Rudy Gobert", "MIN", "C", "PF", 34, 216, 117, 84, 84, "Fuerza interior", 36.5, {
      dunk: 88, offReb: 88, defReb: 92, interiorD: 96, block: 94, strength: 90, ft: 64, three: 25
    }, null, [{ id: "rim_protector", tier: 4 }, { id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_naz_reid", "Naz Reid", "MIN", "PF", "C", 27, 206, 120, 83, 85, "Anotador puro", 24.0, {
      three: 86, closeShot: 84, layup: 84, dunk: 84, defReb: 80, interiorD: 80, handle: 78
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_jaden_mcdaniels", "Jaden McDaniels", "MIN", "SF", "PF", 26, 206, 84, 82, 85, "Dos vías", 26.2, {
      perimeterD: 94, block: 84, steal: 82, three: 79, speed: 86, dunk: 82
    }, null, [{ id: "clamps", tier: 4 }], false),
    mkPlayer("p_divincenzo", "Donte DiVincenzo", "MIN", "SG", "PG", 29, 193, 92, 80, 80, "Dos vías", 12.6, {
      three: 86, steal: 84, perimeterD: 84, offBall: 86, pass: 78, stamina: 90
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_naw", "Nickeil Alexander-Walker", "MIN", "SG", "SF", 28, 196, 93, 79, 80, "Dos vías", 14.0, {
      perimeterD: 88, three: 82, steal: 80, pass: 76
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_conley", "Mike Conley", "MIN", "PG", "SG", 39, 183, 79, 77, 77, "Creador de juego", 6.5, {
      three: 84, pass: 86, iq: 94, ft: 88, speed: 70
    }, null, [{ id: "floor_general", tier: 3 }], false),
    mkPlayer("p_dillingham", "Rob Dillingham", "MIN", "PG", "SG", 21, 185, 79, 77, 87, "Anotador puro", 6.9, {
      handle: 88, three: 82, speed: 90, pass: 80, perimeterD: 68
    }, null, [], false),
    mkPlayer("p_min_sg2", "Terrence Shannon Jr.", "MIN", "SG", "SF", 26, 198, 98, 75, 81, "Finalizador explosivo", 2.8, {
      speed: 88, dunk: 84, layup: 80, three: 76
    }, null, [], false),
    mkPlayer("p_min_sf2", "Joe Ingles", "MIN", "SF", "PF", 39, 203, 100, 72, 72, "Creador de juego", 3.3, {
      three: 82, pass: 82, iq: 90, speed: 54
    }, null, [], false),
    mkPlayer("p_min_c2", "Luka Garza", "MIN", "C", "PF", 28, 208, 110, 73, 75, "Anotador puro", 2.5, {
      post: 82, closeShot: 82, three: 76, offReb: 78, speed: 58
    }, null, [], false),

    // --- OKLAHOMA CITY THUNDER (OKC) — Noroeste ---
    mkPlayer("p_sga", "Shai Gilgeous-Alexander", "OKC", "PG", "SG", 28, 198, 88, 97, 98, "Anotador puro", 40.8, {
      closeShot: 94, layup: 96, dunk: 84, mid: 96, three: 84, ft: 90,
      handle: 95, pass: 88, perimeterD: 90, steal: 92, block: 78, speed: 90, stamina: 94, clutch: 95, iq: 95
    }, { drive: 82, three: 44, mid: 82, post: 36, pass: 72, foul: 22, gamble: 34 }, [{ id: "mid_magician", tier: 4 }, { id: "finisher", tier: 4 }, { id: "interceptor", tier: 3 }], false),
    mkPlayer("p_jdub", "Jalen Williams", "OKC", "SF", "SG", 25, 196, 96, 89, 93, "Dos vías", 41.0, {
      closeShot: 86, layup: 88, dunk: 88, mid: 86, three: 84, ft: 84,
      handle: 86, pass: 84, perimeterD: 90, interiorD: 80, steal: 86, speed: 88, clutch: 88, iq: 90
    }, { drive: 66, three: 54, mid: 62, post: 24, pass: 64, foul: 26, gamble: 30 }, [{ id: "clamps", tier: 4 }, { id: "finisher", tier: 3 }], false),
    mkPlayer("p_holmgren", "Chet Holmgren", "OKC", "C", "PF", 24, 216, 94, 88, 94, "Fuerza interior", 41.0, {
      closeShot: 86, dunk: 88, mid: 82, three: 83, ft: 82,
      defReb: 86, interiorD: 94, block: 95, perimeterD: 82, iq: 90
    }, { drive: 50, three: 54, mid: 44, post: 48, pass: 48, foul: 26, gamble: 20 }, [{ id: "rim_protector", tier: 4 }], false),
    mkPlayer("p_hartenstein", "Isaiah Hartenstein", "OKC", "C", "PF", 28, 213, 113, 83, 84, "Fuerza interior", 28.5, {
      closeShot: 86, offReb: 88, defReb: 88, interiorD: 88, block: 84, pass: 84, strength: 90, three: 40
    }, null, [{ id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_dort", "Luguentz Dort", "OKC", "SG", "SF", 27, 193, 100, 81, 82, "Dos vías", 18.2, {
      perimeterD: 94, strength: 90, three: 83, steal: 82, stamina: 90
    }, null, [{ id: "clamps", tier: 4 }], false),
    mkPlayer("p_caruso", "Alex Caruso", "OKC", "SG", "PG", 32, 196, 84, 81, 81, "Dos vías", 20.0, {
      perimeterD: 95, steal: 92, three: 81, iq: 94, block: 76, pass: 78
    }, null, [{ id: "clamps", tier: 4 }, { id: "interceptor", tier: 4 }], false),
    mkPlayer("p_cason", "Cason Wallace", "OKC", "PG", "SG", 23, 191, 88, 80, 86, "Dos vías", 7.4, {
      perimeterD: 90, steal: 88, three: 82, speed: 86, iq: 86
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_isaiah_joe", "Isaiah Joe", "OKC", "SG", "PG", 27, 191, 75, 78, 80, "Anotador puro", 11.3, {
      three: 88, offBall: 88, ft: 86, perimeterD: 76
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_aaron_wiggins", "Aaron Wiggins", "OKC", "SF", "SG", 27, 196, 86, 79, 81, "Dos vías", 9.6, {
      three: 83, layup: 82, offBall: 82, perimeterD: 80, iq: 86
    }, null, [], false),
    mkPlayer("p_topic", "Nikola Topić", "OKC", "PG", "SG", 21, 198, 91, 77, 88, "Creador de juego", 5.4, {
      pass: 86, handle: 84, layup: 84, iq: 88, three: 74
    }, null, [], false),
    mkPlayer("p_okc_pf2", "Kenrich Williams", "OKC", "PF", "SF", 32, 198, 95, 75, 75, "Dos vías", 7.2, {
      perimeterD: 80, interiorD: 78, iq: 86, three: 78
    }, null, [], false),
    mkPlayer("p_okc_pg2", "Ajay Mitchell", "OKC", "PG", "SG", 24, 196, 86, 75, 82, "Creador de juego", 3.0, {
      handle: 80, layup: 80, pass: 78, iq: 84, three: 77
    }, null, [], false),

    // --- PORTLAND TRAIL BLAZERS (POR) — Noroeste ---
    mkPlayer("p_morant", "Ja Morant", "POR", "PG", "SG", 27, 188, 79, 91, 93, "Finalizador explosivo", 42.2, {
      closeShot: 90, layup: 94, dunk: 95, mid: 82, three: 78, ft: 80,
      handle: 93, pass: 90, speed: 96, vertical: 97, clutch: 90, iq: 86, perimeterD: 76
    }, { drive: 88, three: 42, mid: 48, post: 12, pass: 78, foul: 26, gamble: 32 }, [{ id: "posterizer", tier: 4 }, { id: "finisher", tier: 4 }, { id: "dimer", tier: 3 }], false),
    mkPlayer("p_sharpe", "Shaedon Sharpe", "POR", "SG", "SF", 23, 196, 91, 83, 90, "Finalizador explosivo", 25.0, {
      dunk: 95, vertical: 97, layup: 84, mid: 82, three: 80, speed: 88, handle: 82
    }, { drive: 68, three: 54, mid: 56, post: 16, pass: 46, foul: 24, gamble: 26 }, [{ id: "posterizer", tier: 4 }], false),
    mkPlayer("p_avdija", "Deni Avdija", "POR", "SF", "PF", 25, 206, 95, 82, 86, "Dos vías", 13.1, {
      layup: 84, pass: 82, defReb: 84, perimeterD: 84, speed: 84, three: 79, strength: 84
    }, null, [], false),
    mkPlayer("p_camara", "Toumani Camara", "POR", "PF", "SF", 26, 201, 100, 81, 85, "Dos vías", 16.0, {
      perimeterD: 92, steal: 84, interiorD: 82, offReb: 82, defReb: 80, three: 79, stamina: 90
    }, null, [{ id: "clamps", tier: 4 }], false),
    mkPlayer("p_clingan", "Donovan Clingan", "POR", "C", "PF", 22, 218, 127, 81, 88, "Fuerza interior", 7.9, {
      block: 92, interiorD: 90, offReb: 88, defReb: 86, strength: 92, speed: 58, three: 50
    }, null, [{ id: "rim_protector", tier: 4 }], false),
    mkPlayer("p_scoot", "Scoot Henderson", "POR", "PG", "SG", 22, 191, 88, 80, 88, "Creador de juego", 13.6, {
      speed: 90, handle: 84, pass: 84, layup: 82, strength: 82, three: 77
    }, null, [], false),
    mkPlayer("p_simons", "Anfernee Simons", "POR", "SG", "PG", 27, 191, 82, 81, 83, "Anotador puro", 24.0, {
      three: 86, mid: 82, handle: 84, ft: 90, speed: 86, perimeterD: 66
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_jerami_grant", "Jerami Grant", "POR", "PF", "SF", 32, 201, 95, 79, 79, "Dos vías", 34.2, {
      three: 82, mid: 80, perimeterD: 80, block: 76, ft: 82
    }, null, [], false),
    mkPlayer("p_ayton", "Deandre Ayton", "POR", "C", "PF", 28, 213, 113, 80, 81, "Fuerza interior", 22.0, {
      mid: 86, closeShot: 86, defReb: 88, offReb: 84, interiorD: 80, three: 40
    }, null, [], false),
    mkPlayer("p_por_c2", "Robert Williams III", "POR", "C", "PF", 29, 206, 108, 78, 79, "Fuerza interior", 11.0, {
      block: 90, interiorD: 88, vertical: 90, offReb: 86, durability: 50, three: 28
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_por_sf2", "Kris Murray", "POR", "SF", "PF", 26, 203, 98, 73, 77, "Dos vías", 5.3, {
      perimeterD: 78, three: 74, defReb: 74
    }, null, [], false),
    mkPlayer("p_por_sg2", "Rayan Rupert", "POR", "SG", "SF", 22, 198, 87, 72, 80, "Dos vías", 2.4, {
      perimeterD: 80, three: 74, speed: 82
    }, null, [], false),

    // --- UTAH JAZZ (UTA) — Noroeste ---
    mkPlayer("p_jjj", "Jaren Jackson Jr.", "UTA", "PF", "C", 27, 208, 110, 89, 91, "Fuerza interior", 48.0, {
      closeShot: 88, layup: 84, dunk: 86, post: 86, mid: 80, three: 82, ft: 81,
      interiorD: 94, perimeterD: 84, block: 95, steal: 80, defReb: 78, strength: 86, iq: 86
    }, { drive: 62, three: 54, mid: 44, post: 68, pass: 42, foul: 38, gamble: 26 }, [{ id: "rim_protector", tier: 4 }, { id: "post_spin", tier: 3 }], false),
    mkPlayer("p_darryn_peterson", "Darryn Peterson", "UTA", "SG", "PG", 19, 196, 88, 83, 96, "Anotador puro", 12.8, {
      closeShot: 84, layup: 86, dunk: 86, mid: 86, three: 84, ft: 85,
      handle: 86, pass: 82, perimeterD: 84, steal: 82, speed: 88, vertical: 88, clutch: 86, iq: 86
    }, { drive: 68, three: 60, mid: 62, post: 18, pass: 62, foul: 24, gamble: 28 }, [{ id: "mid_magician", tier: 3 }, { id: "finisher", tier: 3 }], false),
    mkPlayer("p_markkanen", "Lauri Markkanen", "UTA", "PF", "SF", 29, 213, 109, 86, 87, "Anotador puro", 46.4, {
      three: 87, mid: 84, dunk: 86, offBall: 88, ft: 88, defReb: 82, closeShot: 84
    }, { drive: 54, three: 72, mid: 50, post: 36, pass: 42, foul: 24, gamble: 20 }, [{ id: "sharpshooter", tier: 4 }], false),
    mkPlayer("p_kessler", "Walker Kessler", "UTA", "C", "PF", 25, 213, 111, 82, 86, "Fuerza interior", 20.0, {
      block: 94, interiorD: 90, offReb: 90, defReb: 88, dunk: 86, ft: 58, three: 35
    }, null, [{ id: "rim_protector", tier: 4 }, { id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_keyonte", "Keyonte George", "UTA", "PG", "SG", 23, 193, 84, 80, 86, "Anotador puro", 6.6, {
      three: 82, handle: 84, pass: 82, mid: 80, ft: 84, speed: 84
    }, null, [], false),
    mkPlayer("p_sexton", "Collin Sexton", "UTA", "SG", "PG", 27, 191, 86, 80, 81, "Finalizador explosivo", 18.0, {
      speed: 90, layup: 86, three: 82, mid: 82, ft: 86, stamina: 90
    }, null, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_john_collins", "John Collins", "UTA", "PF", "C", 29, 206, 103, 80, 80, "Finalizador explosivo", 24.0, {
      dunk: 90, vertical: 90, defReb: 82, three: 80, closeShot: 84
    }, null, [{ id: "lob_city", tier: 3 }], false),
    mkPlayer("p_hendricks", "Taylor Hendricks", "UTA", "PF", "SF", 23, 206, 98, 77, 85, "Dos vías", 7.8, {
      three: 80, block: 82, perimeterD: 80, interiorD: 80, vertical: 84
    }, null, [], false),
    mkPlayer("p_uta_pg2", "Isaiah Collier", "UTA", "PG", "SG", 22, 193, 95, 76, 85, "Creador de juego", 2.8, {
      pass: 84, speed: 88, strength: 84, layup: 80, three: 70
    }, null, [], false),
    mkPlayer("p_uta_c2", "Kyle Filipowski", "UTA", "C", "PF", 23, 211, 113, 76, 84, "Anotador puro", 3.0, {
      three: 79, pass: 78, defReb: 78, post: 78
    }, null, [], false),
    mkPlayer("p_uta_sf2", "Cody Williams", "UTA", "SF", "SG", 22, 201, 86, 74, 84, "Dos vías", 6.0, {
      perimeterD: 78, layup: 78, three: 75, speed: 82
    }, null, [], false),
    mkPlayer("p_uta_sg2", "Brice Sensabaugh", "UTA", "SF", "SG", 23, 196, 107, 75, 82, "Anotador puro", 4.9, {
      three: 83, mid: 80, strength: 82
    }, null, [], false),

    // --- GOLDEN STATE WARRIORS (GSW) — Pacífico ---
    mkPlayer("p_curry", "Stephen Curry", "GSW", "PG", "SG", 38, 188, 84, 93, 93, "Anotador puro", 62.6, {
      closeShot: 88, layup: 90, dunk: 48, mid: 92, three: 99, ft: 95,
      handle: 95, pass: 88, offBall: 99, speed: 84, stamina: 94, clutch: 96, iq: 96, perimeterD: 76
    }, { drive: 48, three: 88, mid: 56, post: 8, pass: 74, foul: 20, gamble: 28 }, [{ id: "sharpshooter", tier: 4 }, { id: "clutch_shooter", tier: 4 }, { id: "green_machine", tier: 4 }], false),
    mkPlayer("p_jimmy_butler", "Jimmy Butler", "GSW", "SF", "PF", 37, 201, 104, 86, 86, "Dos vías", 54.1, {
      closeShot: 88, layup: 88, mid: 86, three: 74, ft: 86,
      handle: 84, pass: 84, perimeterD: 88, steal: 86, strength: 86, clutch: 92, iq: 94
    }, { drive: 74, three: 26, mid: 66, post: 52, pass: 68, foul: 22, gamble: 34 }, [{ id: "clamps", tier: 3 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_draymond", "Draymond Green", "GSW", "PF", "C", 36, 198, 104, 81, 81, "Dos vías", 27.7, {
      interiorD: 92, perimeterD: 88, block: 84, steal: 84, pass: 88, defReb: 82, strength: 88, iq: 97, three: 75
    }, null, [{ id: "rim_protector", tier: 4 }, { id: "floor_general", tier: 3 }], false),
    mkPlayer("p_kuminga", "Jonathan Kuminga", "GSW", "PF", "SF", 24, 201, 102, 82, 88, "Finalizador explosivo", 28.0, {
      dunk: 92, layup: 86, vertical: 94, speed: 90, strength: 86, perimeterD: 80, three: 75
    }, { drive: 78, three: 34, mid: 46, post: 44, pass: 44, foul: 28, gamble: 26 }, [{ id: "posterizer", tier: 3 }], false),
    mkPlayer("p_podziemski", "Brandin Podziemski", "GSW", "SG", "PG", 23, 193, 93, 79, 85, "Creador de juego", 5.7, {
      defReb: 82, pass: 82, three: 80, iq: 88, handle: 80, perimeterD: 78
    }, null, [], false),
    mkPlayer("p_hield", "Buddy Hield", "GSW", "SG", "SF", 34, 193, 100, 78, 78, "Anotador puro", 9.7, {
      three: 88, offBall: 88, ft: 86, stamina: 88
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_moody", "Moses Moody", "GSW", "SG", "SF", 24, 196, 96, 78, 82, "Dos vías", 12.5, {
      three: 82, perimeterD: 82, offBall: 80, ft: 82
    }, null, [], false),
    mkPlayer("p_tjd", "Trayce Jackson-Davis", "GSW", "C", "PF", 26, 206, 111, 77, 81, "Fuerza interior", 2.4, {
      dunk: 86, block: 84, offReb: 84, defReb: 80, interiorD: 82, three: 30
    }, null, [], false),
    mkPlayer("p_gsw_c2", "Kevon Looney", "GSW", "C", "PF", 30, 206, 101, 76, 76, "Fuerza interior", 6.5, {
      offReb: 88, defReb: 84, interiorD: 82, iq: 88, three: 30
    }, null, [{ id: "rebound_chaser", tier: 3 }], false),
    mkPlayer("p_gsw_sg2", "Gary Payton II", "GSW", "SG", "PG", 34, 188, 88, 76, 76, "Dos vías", 6.0, {
      perimeterD: 90, steal: 88, dunk: 86, vertical: 88, three: 72
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_gsw_c3", "Quinten Post", "GSW", "C", "PF", 26, 213, 111, 75, 80, "Anotador puro", 2.2, {
      three: 82, defReb: 76, pass: 76, closeShot: 78
    }, null, [], false),
    mkPlayer("p_gsw_sf2", "Gui Santos", "GSW", "SF", "PF", 24, 198, 84, 73, 78, "Dos vías", 2.2, {
      offReb: 78, three: 76, stamina: 86, perimeterD: 76
    }, null, [], false),

    // --- LOS ANGELES CLIPPERS (LAC) — Pacífico ---
    mkPlayer("p_garland", "Darius Garland", "LAC", "PG", "SG", 26, 185, 87, 88, 90, "Creador de juego", 42.2, {
      closeShot: 84, layup: 86, mid: 86, three: 88, ft: 88,
      handle: 93, pass: 91, speed: 90, clutch: 88, iq: 90, perimeterD: 74
    }, { drive: 62, three: 68, mid: 56, post: 8, pass: 84, foul: 24, gamble: 28 }, [{ id: "dimer", tier: 4 }, { id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_ingram", "Brandon Ingram", "LAC", "SF", "PF", 29, 203, 86, 86, 87, "Anotador puro", 40.0, {
      closeShot: 84, layup: 84, mid: 92, three: 81, ft: 85,
      handle: 84, pass: 82, perimeterD: 78, clutch: 86, iq: 86
    }, { drive: 56, three: 46, mid: 84, post: 42, pass: 62, foul: 26, gamble: 24 }, [{ id: "mid_magician", tier: 4 }], false),
    mkPlayer("p_harden", "James Harden", "LAC", "PG", "SG", 37, 196, 100, 86, 86, "Creador de juego", 38.0, {
      three: 85, mid: 82, layup: 82, ft: 88, handle: 92, pass: 94,
      strength: 86, iq: 95, clutch: 86, speed: 74
    }, { drive: 56, three: 74, mid: 34, post: 24, pass: 90, foul: 24, gamble: 28 }, [{ id: "dimer", tier: 4 }, { id: "ankle_breaker", tier: 3 }], false),
    mkPlayer("p_zubac", "Ivica Zubac", "LAC", "C", "PF", 29, 213, 109, 85, 85, "Fuerza interior", 19.5, {
      closeShot: 90, post: 86, offReb: 90, defReb: 90, interiorD: 90, block: 86, strength: 94, three: 28
    }, null, [{ id: "rim_protector", tier: 3 }, { id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_norman_powell", "Norman Powell", "LAC", "SG", "SF", 33, 193, 98, 83, 83, "Anotador puro", 22.0, {
      three: 88, layup: 84, dunk: 82, ft: 84, speed: 84, offBall: 86
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_djj", "Derrick Jones Jr.", "LAC", "SF", "PF", 29, 198, 95, 79, 79, "Dos vías", 10.5, {
      perimeterD: 88, dunk: 92, vertical: 95, block: 82, three: 77
    }, null, [{ id: "clamps", tier: 3 }, { id: "lob_city", tier: 3 }], false),
    mkPlayer("p_kris_dunn", "Kris Dunn", "LAC", "PG", "SG", 32, 191, 93, 78, 78, "Dos vías", 5.7, {
      perimeterD: 92, steal: 90, pass: 78, three: 75, strength: 82
    }, null, [{ id: "clamps", tier: 4 }, { id: "interceptor", tier: 3 }], false),
    mkPlayer("p_tm_mann", "Terance Mann", "LAC", "SG", "SF", 30, 196, 98, 77, 77, "Dos vías", 15.5, {
      perimeterD: 82, layup: 80, three: 78, stamina: 88
    }, null, [], false),
    mkPlayer("p_lac_sf2", "Amir Coffey", "LAC", "SF", "SG", 29, 201, 95, 76, 76, "Dos vías", 6.0, {
      three: 82, layup: 78, perimeterD: 78, ft: 84
    }, null, [], false),
    mkPlayer("p_lac_pf2", "Nicolas Batum", "LAC", "PF", "SF", 38, 203, 104, 75, 75, "Dos vías", 5.0, {
      three: 82, pass: 80, iq: 92, perimeterD: 80, speed: 62
    }, null, [], false),
    mkPlayer("p_lac_pf3", "Kobe Brown", "LAC", "PF", "SF", 26, 201, 113, 73, 78, "Fuerza interior", 4.8, {
      strength: 86, defReb: 76, three: 74, pass: 74
    }, null, [], false),
    mkPlayer("p_lac_c2", "Mo Bamba", "LAC", "C", "PF", 28, 213, 105, 73, 75, "Fuerza interior", 3.0, {
      block: 84, three: 76, defReb: 78, interiorD: 78
    }, null, [], false),

    // --- PHOENIX SUNS (PHX) — Pacífico ---
    mkPlayer("p_booker", "Devin Booker", "PHX", "SG", "PG", 30, 198, 93, 92, 92, "Anotador puro", 57.1, {
      closeShot: 88, layup: 86, mid: 96, three: 86, ft: 89,
      handle: 88, pass: 86, perimeterD: 78, clutch: 92, iq: 90, stamina: 92
    }, { drive: 58, three: 58, mid: 84, post: 32, pass: 72, foul: 26, gamble: 24 }, [{ id: "mid_magician", tier: 4 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_dejounte", "Dejounte Murray", "PHX", "PG", "SG", 30, 196, 82, 84, 84, "Dos vías", 31.6, {
      closeShot: 82, layup: 82, mid: 86, three: 79, ft: 82,
      handle: 86, pass: 86, defReb: 80, perimeterD: 86, steal: 88, speed: 86, clutch: 86
    }, { drive: 62, three: 48, mid: 68, post: 16, pass: 76, foul: 24, gamble: 36 }, [{ id: "interceptor", tier: 3 }, { id: "mid_magician", tier: 3 }], false),
    mkPlayer("p_beal", "Bradley Beal", "PHX", "SG", "PG", 33, 193, 94, 82, 82, "Anotador puro", 57.1, {
      mid: 86, three: 84, layup: 84, ft: 84, handle: 84, pass: 78, durability: 62
    }, { drive: 62, three: 56, mid: 66, post: 16, pass: 56, foul: 26, gamble: 26 }, [], false),
    mkPlayer("p_grayson_allen", "Grayson Allen", "PHX", "SG", "SF", 31, 193, 90, 79, 79, "Anotador puro", 18.1, {
      three: 90, offBall: 86, ft: 88, perimeterD: 78, pass: 76
    }, null, [{ id: "sharpshooter", tier: 4 }], false),
    mkPlayer("p_ryan_dunn", "Ryan Dunn", "PHX", "SF", "PF", 23, 203, 98, 79, 86, "Dos vías", 2.8, {
      perimeterD: 90, block: 84, interiorD: 84, steal: 82, three: 76, vertical: 86
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_royce_oneale", "Royce O'Neale", "PHX", "PF", "SF", 33, 198, 103, 77, 77, "Dos vías", 10.9, {
      three: 82, perimeterD: 82, defReb: 78, pass: 76, iq: 86
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_tyus_jones", "Tyus Jones", "PHX", "PG", "SG", 30, 185, 89, 78, 78, "Creador de juego", 11.0, {
      pass: 88, iq: 94, three: 83, handle: 84, ft: 84
    }, null, [{ id: "floor_general", tier: 3 }], false),
    mkPlayer("p_nurkic", "Jusuf Nurkić", "PHX", "C", "PF", 32, 213, 132, 77, 77, "Fuerza interior", 19.4, {
      defReb: 88, offReb: 84, strength: 94, pass: 80, interiorD: 80, speed: 52
    }, null, [], false),
    mkPlayer("p_ighodaro", "Oso Ighodaro", "PHX", "C", "PF", 24, 211, 107, 75, 82, "Fuerza interior", 2.1, {
      pass: 80, closeShot: 80, defReb: 78, speed: 78, interiorD: 80
    }, null, [], false),
    mkPlayer("p_phx_c2", "Mason Plumlee", "PHX", "C", "PF", 36, 208, 115, 74, 74, "Fuerza interior", 3.3, {
      pass: 78, defReb: 80, offReb: 80, dunk: 78, ft: 58
    }, null, [], false),
    mkPlayer("p_phx_pf2", "Bol Bol", "PHX", "PF", "C", 27, 221, 100, 75, 80, "Anotador puro", 3.0, {
      block: 84, three: 79, handle: 76, dunk: 82, strength: 58
    }, null, [], false),
    mkPlayer("p_phx_pg2", "Monte Morris", "PHX", "PG", "SG", 31, 188, 83, 74, 74, "Creador de juego", 3.3, {
      pass: 82, iq: 88, three: 80, mid: 78
    }, null, [], false),

    // --- SACRAMENTO KINGS (SAC) — Pacífico ---
    mkPlayer("p_sabonis", "Domantas Sabonis", "SAC", "C", "PF", 30, 208, 109, 90, 90, "Fuerza interior", 45.5, {
      closeShot: 90, layup: 88, post: 88, mid: 80, three: 79, ft: 76,
      pass: 90, offReb: 92, defReb: 96, strength: 92, stamina: 94, iq: 92, interiorD: 80
    }, { drive: 62, three: 26, mid: 42, post: 78, pass: 86, foul: 34, gamble: 20 }, [{ id: "rebound_chaser", tier: 4 }, { id: "dimer", tier: 3 }], false),
    mkPlayer("p_acuff", "Darius Acuff Jr.", "SAC", "PG", "SG", 20, 188, 86, 81, 92, "Creador de juego", 9.8, {
      closeShot: 82, layup: 84, mid: 82, three: 82, ft: 84,
      handle: 88, pass: 85, speed: 90, strength: 78, clutch: 84, iq: 84
    }, { drive: 68, three: 60, mid: 52, post: 10, pass: 76, foul: 24, gamble: 28 }, [{ id: "ankle_breaker", tier: 3 }, { id: "dimer", tier: 2 }], false),
    mkPlayer("p_lavine", "Zach LaVine", "SAC", "SG", "SF", 31, 196, 91, 86, 86, "Anotador puro", 48.9, {
      dunk: 92, layup: 86, mid: 84, three: 87, ft: 85, speed: 88, vertical: 92, handle: 84
    }, { drive: 64, three: 68, mid: 54, post: 14, pass: 50, foul: 24, gamble: 24 }, [{ id: "posterizer", tier: 3 }, { id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_derozan", "DeMar DeRozan", "SAC", "SF", "PF", 37, 198, 100, 84, 84, "Anotador puro", 25.7, {
      mid: 95, closeShot: 88, layup: 86, ft: 88, post: 84, pass: 80, clutch: 92, three: 70, iq: 90
    }, { drive: 64, three: 18, mid: 92, post: 56, pass: 58, foul: 24, gamble: 24 }, [{ id: "mid_magician", tier: 4 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_keegan", "Keegan Murray", "SAC", "PF", "SF", 26, 203, 98, 82, 86, "Dos vías", 28.0, {
      three: 84, perimeterD: 86, defReb: 82, offBall: 84, interiorD: 80
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_monk", "Malik Monk", "SAC", "SG", "PG", 28, 191, 91, 82, 83, "Anotador puro", 20.2, {
      three: 84, dunk: 88, layup: 84, pass: 84, handle: 84, speed: 88, vertical: 90, clutch: 84
    }, null, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_keon_ellis", "Keon Ellis", "SAC", "SG", "PG", 26, 193, 79, 79, 83, "Dos vías", 12.0, {
      perimeterD: 90, steal: 88, three: 84, block: 76, speed: 86
    }, null, [{ id: "clamps", tier: 3 }, { id: "interceptor", tier: 3 }], false),
    mkPlayer("p_devin_carter", "Devin Carter", "SAC", "PG", "SG", 24, 188, 88, 77, 85, "Dos vías", 5.2, {
      perimeterD: 86, defReb: 80, steal: 82, vertical: 88, three: 77
    }, null, [], false),
    mkPlayer("p_sac_pf2", "Trey Lyles", "SAC", "PF", "C", 31, 206, 106, 76, 76, "Anotador puro", 8.0, {
      three: 80, defReb: 78, strength: 82
    }, null, [], false),
    mkPlayer("p_sac_sf2", "Doug McDermott", "SAC", "SF", "PF", 34, 198, 102, 74, 74, "Anotador puro", 3.3, {
      three: 86, offBall: 86, ft: 84
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_sac_c2", "Alex Len", "SAC", "C", "PF", 33, 213, 113, 73, 73, "Fuerza interior", 3.3, {
      block: 80, interiorD: 80, strength: 90, defReb: 78, three: 35
    }, null, [], false),
    mkPlayer("p_sac_pf3", "Isaac Jones", "SAC", "PF", "C", 26, 206, 111, 73, 78, "Fuerza interior", 2.2, {
      dunk: 82, offReb: 80, strength: 84, interiorD: 76
    }, null, [], false),

    // --- DALLAS MAVERICKS (DAL) — Suroeste ---
    mkPlayer("p_cooper_flagg", "Cooper Flagg", "DAL", "PF", "SF", 20, 206, 95, 88, 97, "Dos vías", 14.5, {
      closeShot: 86, layup: 88, dunk: 90, post: 82, mid: 84, three: 82, ft: 84,
      handle: 84, pass: 84, offReb: 82, defReb: 86, perimeterD: 90, interiorD: 88,
      steal: 86, block: 88, speed: 88, vertical: 92, stamina: 92, clutch: 88, iq: 92
    }, { drive: 66, three: 50, mid: 52, post: 44, pass: 66, foul: 24, gamble: 28 }, [{ id: "clamps", tier: 3 }, { id: "rim_protector", tier: 3 }, { id: "posterizer", tier: 3 }], false),
    mkPlayer("p_kyrie", "Kyrie Irving", "DAL", "PG", "SG", 34, 188, 88, 90, 90, "Anotador puro", 43.0, {
      closeShot: 94, layup: 97, mid: 93, three: 89, ft: 92,
      handle: 99, pass: 86, speed: 86, clutch: 96, iq: 92, perimeterD: 76
    }, { drive: 68, three: 64, mid: 72, post: 18, pass: 68, foul: 22, gamble: 28 }, [{ id: "ankle_breaker", tier: 4 }, { id: "finisher", tier: 4 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_lively", "Dereck Lively II", "DAL", "C", "PF", 22, 216, 104, 83, 89, "Fuerza interior", 7.2, {
      dunk: 90, offReb: 86, defReb: 86, interiorD: 88, block: 90, pass: 78, vertical: 88, three: 40
    }, null, [{ id: "rim_protector", tier: 3 }, { id: "lob_city", tier: 4 }], false),
    mkPlayer("p_pj_washington", "P.J. Washington", "DAL", "PF", "SF", 28, 201, 104, 81, 82, "Dos vías", 16.0, {
      perimeterD: 84, interiorD: 84, defReb: 82, three: 80, block: 80, strength: 84
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_klay", "Klay Thompson", "DAL", "SG", "SF", 36, 198, 100, 80, 80, "Anotador puro", 17.5, {
      three: 90, offBall: 90, mid: 82, ft: 90, perimeterD: 76, iq: 88
    }, null, [{ id: "sharpshooter", tier: 4 }], false),
    mkPlayer("p_gafford", "Daniel Gafford", "DAL", "C", "PF", 28, 208, 106, 81, 82, "Fuerza interior", 15.0, {
      dunk: 92, closeShot: 88, block: 88, interiorD: 84, offReb: 86, vertical: 88, three: 25
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_naji", "Naji Marshall", "DAL", "SF", "PF", 28, 201, 100, 78, 79, "Dos vías", 9.4, {
      perimeterD: 84, closeShot: 84, layup: 82, pass: 78, strength: 84, three: 76
    }, null, [], false),
    mkPlayer("p_grimes", "Quentin Grimes", "DAL", "SG", "SF", 26, 196, 95, 78, 81, "Dos vías", 12.0, {
      perimeterD: 84, three: 83, speed: 84, offBall: 82
    }, null, [], false),
    mkPlayer("p_dal_pg2", "Spencer Dinwiddie", "DAL", "PG", "SG", 33, 196, 98, 76, 76, "Creador de juego", 4.5, {
      handle: 82, pass: 80, three: 78, layup: 78
    }, null, [], false),
    mkPlayer("p_dal_sg2", "Jaden Hardy", "DAL", "SG", "PG", 24, 191, 90, 76, 82, "Anotador puro", 6.0, {
      three: 82, handle: 82, mid: 80, speed: 84
    }, null, [], false),
    mkPlayer("p_dal_pg3", "Dante Exum", "DAL", "PG", "SG", 31, 196, 97, 76, 76, "Dos vías", 4.0, {
      perimeterD: 82, three: 80, pass: 78, speed: 84
    }, null, [], false),
    mkPlayer("p_dal_pf2", "Olivier-Maxence Prosper", "DAL", "PF", "SF", 24, 201, 104, 74, 81, "Dos vías", 5.2, {
      perimeterD: 80, vertical: 84, speed: 82, defReb: 76
    }, null, [], false),

    // --- HOUSTON ROCKETS (HOU) — Suroeste ---
    mkPlayer("p_durant", "Kevin Durant", "HOU", "PF", "SF", 38, 211, 109, 93, 93, "Anotador puro", 54.7, {
      closeShot: 90, layup: 86, dunk: 82, post: 90, mid: 98, three: 90, ft: 90,
      handle: 86, pass: 82, defReb: 80, perimeterD: 82, interiorD: 80, block: 84, clutch: 95, iq: 94
    }, { drive: 48, three: 56, mid: 92, post: 62, pass: 54, foul: 22, gamble: 22 }, [{ id: "mid_magician", tier: 4 }, { id: "sharpshooter", tier: 4 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_sengun", "Alperen Şengün", "HOU", "C", "PF", 24, 211, 110, 89, 93, "Fuerza interior", 36.6, {
      closeShot: 92, post: 94, layup: 88, mid: 80, three: 72, ft: 76,
      pass: 88, offReb: 88, defReb: 88, interiorD: 84, strength: 88, iq: 92
    }, { drive: 62, three: 20, mid: 44, post: 88, pass: 78, foul: 32, gamble: 24 }, [{ id: "post_spin", tier: 4 }, { id: "dimer", tier: 3 }], false),
    mkPlayer("p_amen", "Amen Thompson", "HOU", "SG", "PG", 23, 201, 91, 86, 94, "Finalizador explosivo", 12.2, {
      dunk: 94, layup: 90, perimeterD: 95, steal: 90, block: 86, offReb: 88, defReb: 86,
      speed: 96, vertical: 97, pass: 84, handle: 84, three: 66, stamina: 94
    }, { drive: 84, three: 18, mid: 34, post: 36, pass: 72, foul: 28, gamble: 34 }, [{ id: "clamps", tier: 4 }, { id: "posterizer", tier: 4 }], false),
    mkPlayer("p_jabari", "Jabari Smith Jr.", "HOU", "PF", "C", 23, 211, 100, 82, 87, "Dos vías", 25.0, {
      three: 83, mid: 82, defReb: 84, perimeterD: 84, interiorD: 82, block: 82, ft: 84
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_fvv", "Fred VanVleet", "HOU", "PG", "SG", 32, 183, 89, 82, 82, "Creador de juego", 34.0, {
      three: 84, pass: 88, steal: 86, perimeterD: 84, iq: 92, ft: 86, handle: 86
    }, null, [{ id: "floor_general", tier: 3 }, { id: "interceptor", tier: 3 }], false),
    mkPlayer("p_eason", "Tari Eason", "HOU", "SF", "PF", 25, 203, 98, 81, 85, "Dos vías", 18.0, {
      perimeterD: 90, steal: 90, offReb: 86, defReb: 82, block: 82, dunk: 84, three: 79
    }, null, [{ id: "interceptor", tier: 3 }, { id: "clamps", tier: 3 }], false),
    mkPlayer("p_dillon_brooks", "Dillon Brooks", "HOU", "SF", "SG", 30, 198, 102, 79, 79, "Dos vías", 20.0, {
      perimeterD: 88, strength: 88, three: 82, mid: 78, foul: 42
    }, { drive: 48, three: 58, mid: 46, post: 24, pass: 38, foul: 44, gamble: 34 }, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_sheppard", "Reed Sheppard", "HOU", "PG", "SG", 22, 188, 84, 79, 88, "Anotador puro", 11.1, {
      three: 87, steal: 86, pass: 82, iq: 88, ft: 86, handle: 82
    }, null, [{ id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_whitmore", "Cam Whitmore", "HOU", "SF", "SG", 22, 201, 105, 79, 87, "Finalizador explosivo", 5.4, {
      dunk: 92, vertical: 94, strength: 88, three: 80, speed: 88, layup: 84
    }, null, [{ id: "posterizer", tier: 3 }], false),
    mkPlayer("p_steven_adams", "Steven Adams", "HOU", "C", "PF", 33, 211, 120, 77, 77, "Fuerza interior", 8.5, {
      offReb: 94, strength: 97, defReb: 84, interiorD: 84, pass: 76, ft: 56, three: 25
    }, null, [{ id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_hou_pg2", "Aaron Holiday", "HOU", "PG", "SG", 30, 183, 84, 75, 75, "Dos vías", 4.9, {
      three: 82, perimeterD: 80, speed: 84
    }, null, [], false),
    mkPlayer("p_hou_pf2", "Jae'Sean Tate", "HOU", "PF", "SF", 31, 193, 104, 74, 74, "Dos vías", 4.5, {
      strength: 86, perimeterD: 80, interiorD: 78, layup: 78
    }, null, [], false),

    // --- MEMPHIS GRIZZLIES (MEM) — Suroeste ---
    mkPlayer("p_bane", "Desmond Bane", "MEM", "SG", "SF", 28, 196, 98, 87, 88, "Anotador puro", 39.4, {
      three: 89, mid: 84, layup: 86, ft: 88, handle: 84, pass: 84,
      strength: 88, perimeterD: 84, stamina: 90, iq: 88
    }, { drive: 62, three: 72, mid: 52, post: 20, pass: 68, foul: 24, gamble: 26 }, [{ id: "sharpshooter", tier: 4 }, { id: "finisher", tier: 3 }], false),
    mkPlayer("p_cam_boozer", "Cameron Boozer", "MEM", "PF", "C", 19, 206, 107, 83, 95, "Fuerza interior", 13.4, {
      closeShot: 86, layup: 84, dunk: 86, post: 86, mid: 82, three: 79, ft: 82,
      offReb: 86, defReb: 88, interiorD: 84, block: 82, pass: 80, strength: 88, iq: 90
    }, { drive: 60, three: 38, mid: 48, post: 74, pass: 60, foul: 26, gamble: 22 }, [{ id: "rebound_chaser", tier: 3 }, { id: "post_spin", tier: 3 }], false),
    mkPlayer("p_edey", "Zach Edey", "MEM", "C", "PF", 24, 224, 138, 82, 87, "Fuerza interior", 6.3, {
      closeShot: 88, post: 86, dunk: 88, offReb: 94, defReb: 88, interiorD: 86, block: 88, strength: 97, speed: 52, three: 60
    }, null, [{ id: "rim_protector", tier: 3 }, { id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_aldama", "Santi Aldama", "MEM", "PF", "SF", 25, 213, 98, 81, 84, "Anotador puro", 16.0, {
      three: 83, closeShot: 84, defReb: 82, pass: 80, dunk: 82, iq: 86
    }, null, [], false),
    mkPlayer("p_brandon_clarke", "Brandon Clarke", "MEM", "PF", "C", 30, 203, 98, 79, 79, "Finalizador explosivo", 12.5, {
      closeShot: 88, dunk: 86, vertical: 88, offReb: 84, interiorD: 82, block: 82, three: 58
    }, null, [{ id: "finisher", tier: 3 }], false),
    mkPlayer("p_pippen_jr", "Scotty Pippen Jr.", "MEM", "PG", "SG", 26, 185, 84, 79, 83, "Dos vías", 2.5, {
      perimeterD: 86, steal: 86, pass: 82, layup: 82, three: 79, speed: 86
    }, null, [{ id: "interceptor", tier: 3 }], false),
    mkPlayer("p_jaylen_wells", "Jaylen Wells", "MEM", "SG", "SF", 23, 203, 93, 79, 85, "Dos vías", 2.1, {
      three: 84, perimeterD: 84, offBall: 82, ft: 84
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_gg_jackson", "GG Jackson II", "MEM", "PF", "SF", 22, 206, 95, 78, 87, "Anotador puro", 2.4, {
      three: 81, dunk: 86, mid: 80, vertical: 86, speed: 84
    }, null, [], false),
    mkPlayer("p_vince_williams", "Vince Williams Jr.", "MEM", "SF", "SG", 26, 193, 93, 78, 81, "Dos vías", 2.5, {
      perimeterD: 86, defReb: 80, pass: 78, three: 79, strength: 84
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_mem_sg2", "Luke Kennard", "MEM", "SG", "PG", 30, 196, 93, 77, 77, "Anotador puro", 9.0, {
      three: 92, offBall: 88, pass: 80, ft: 90
    }, null, [{ id: "sharpshooter", tier: 4 }], false),
    mkPlayer("p_mem_sf2", "Jake LaRavia", "MEM", "SF", "PF", 25, 201, 107, 76, 80, "Dos vías", 7.0, {
      three: 80, defReb: 78, pass: 78, strength: 82
    }, null, [], false),
    mkPlayer("p_mem_c2", "Jay Huff", "MEM", "C", "PF", 28, 216, 109, 76, 78, "Fuerza interior", 2.7, {
      block: 86, three: 82, dunk: 84, interiorD: 80
    }, null, [], false),

    // --- NEW ORLEANS PELICANS (NOP) — Suroeste ---
    mkPlayer("p_zion", "Zion Williamson", "NOP", "PF", "SF", 26, 198, 129, 89, 93, "Finalizador explosivo", 42.2, {
      closeShot: 94, layup: 96, dunk: 97, post: 88, mid: 72, three: 56, ft: 72,
      handle: 84, pass: 84, offReb: 82, defReb: 80, speed: 88, strength: 99, vertical: 95, durability: 58, iq: 86
    }, { drive: 92, three: 8, mid: 20, post: 78, pass: 68, foul: 28, gamble: 24 }, [{ id: "posterizer", tier: 4 }, { id: "finisher", tier: 4 }], false),
    mkPlayer("p_mpj", "Michael Porter Jr.", "NOP", "SF", "PF", 28, 208, 99, 84, 85, "Anotador puro", 40.8, {
      three: 89, mid: 86, closeShot: 84, dunk: 84, offBall: 88, defReb: 84, ft: 84, perimeterD: 74
    }, { drive: 44, three: 78, mid: 62, post: 26, pass: 38, foul: 24, gamble: 20 }, [{ id: "sharpshooter", tier: 4 }], false),
    mkPlayer("p_jalen_green", "Jalen Green", "NOP", "SG", "PG", 24, 193, 84, 84, 89, "Finalizador explosivo", 36.0, {
      dunk: 92, layup: 86, mid: 82, three: 83, ft: 84,
      handle: 86, speed: 94, vertical: 94, clutch: 84, perimeterD: 76
    }, { drive: 72, three: 68, mid: 52, post: 10, pass: 50, foul: 24, gamble: 26 }, [{ id: "posterizer", tier: 3 }, { id: "ankle_breaker", tier: 3 }], false),
    mkPlayer("p_herb_jones", "Herbert Jones", "NOP", "SF", "PF", 28, 201, 93, 82, 83, "Dos vías", 14.9, {
      perimeterD: 96, steal: 90, block: 82, interiorD: 82, three: 81, speed: 86, iq: 88
    }, null, [{ id: "clamps", tier: 4 }, { id: "interceptor", tier: 4 }], false),
    mkPlayer("p_mccollum", "CJ McCollum", "NOP", "PG", "SG", 35, 191, 86, 81, 81, "Anotador puro", 24.0, {
      three: 86, mid: 86, handle: 86, pass: 80, ft: 84, clutch: 84
    }, { drive: 54, three: 70, mid: 66, post: 14, pass: 60, foul: 22, gamble: 24 }, [{ id: "mid_magician", tier: 3 }], false),
    mkPlayer("p_missi", "Yves Missi", "NOP", "C", "PF", 22, 211, 107, 79, 87, "Fuerza interior", 3.5, {
      dunk: 88, offReb: 88, defReb: 82, block: 86, vertical: 88, interiorD: 82, three: 30
    }, null, [{ id: "rim_protector", tier: 3 }], false),
    mkPlayer("p_alvarado", "Jose Alvarado", "NOP", "PG", "SG", 28, 183, 81, 78, 79, "Dos vías", 4.5, {
      steal: 90, perimeterD: 86, speed: 88, three: 80, pass: 80, iq: 88
    }, null, [{ id: "interceptor", tier: 3 }, { id: "pick_pocket", tier: 3 }], false),
    mkPlayer("p_hawkins", "Jordan Hawkins", "NOP", "SG", "SF", 24, 196, 86, 77, 83, "Anotador puro", 7.0, {
      three: 85, offBall: 86, ft: 86, speed: 84
    }, null, [{ id: "sharpshooter", tier: 2 }], false),
    mkPlayer("p_nop_c2", "Karlo Matković", "NOP", "C", "PF", 25, 208, 104, 75, 81, "Fuerza interior", 2.2, {
      dunk: 84, block: 82, three: 74, vertical: 84
    }, null, [], false),
    mkPlayer("p_nop_pf2", "Jeremiah Robinson-Earl", "NOP", "PF", "C", 26, 203, 109, 74, 76, "Dos vías", 3.5, {
      defReb: 78, offReb: 78, three: 75, iq: 80
    }, null, [], false),
    mkPlayer("p_nop_sg2", "Javonte Green", "NOP", "SF", "SG", 33, 196, 93, 74, 74, "Finalizador explosivo", 2.5, {
      dunk: 86, vertical: 90, steal: 80, perimeterD: 80
    }, null, [], false),
    mkPlayer("p_nop_sg3", "Antonio Reeves", "NOP", "SG", "SF", 26, 196, 93, 73, 79, "Anotador puro", 2.2, {
      three: 82, mid: 78, ft: 84
    }, null, [], false),

    // --- SAN ANTONIO SPURS (SAS) — Suroeste ---
    mkPlayer("p_wemby", "Victor Wembanyama", "SAS", "C", "PF", 22, 224, 107, 96, 99, "Fuerza interior", 16.9, {
      closeShot: 92, layup: 90, dunk: 95, post: 86, mid: 86, three: 84, ft: 84,
      handle: 84, pass: 84, offReb: 86, defReb: 94, perimeterD: 88, interiorD: 99,
      steal: 84, block: 99, speed: 84, vertical: 90, stamina: 90, clutch: 92, iq: 94
    }, { drive: 62, three: 56, mid: 52, post: 66, pass: 62, foul: 24, gamble: 22 }, [{ id: "rim_protector", tier: 4 }, { id: "posterizer", tier: 4 }, { id: "rebound_chaser", tier: 4 }], false),
    mkPlayer("p_fox", "De'Aaron Fox", "SAS", "PG", "SG", 29, 191, 84, 90, 91, "Finalizador explosivo", 51.0, {
      closeShot: 88, layup: 92, dunk: 86, mid: 88, three: 81, ft: 82,
      handle: 90, pass: 88, perimeterD: 84, steal: 88, speed: 99, vertical: 88, clutch: 95, iq: 88
    }, { drive: 82, three: 48, mid: 68, post: 12, pass: 76, foul: 26, gamble: 34 }, [{ id: "finisher", tier: 4 }, { id: "clutch_shooter", tier: 4 }], false),
    mkPlayer("p_castle", "Stephon Castle", "SAS", "SG", "PG", 22, 198, 98, 82, 91, "Dos vías", 10.0, {
      perimeterD: 90, layup: 84, dunk: 86, strength: 86, pass: 82, handle: 82, three: 77, iq: 86
    }, null, [{ id: "clamps", tier: 3 }, { id: "finisher", tier: 2 }], false),
    mkPlayer("p_vassell", "Devin Vassell", "SAS", "SG", "SF", 26, 196, 91, 82, 85, "Anotador puro", 27.0, {
      three: 85, mid: 86, offBall: 84, ft: 84, perimeterD: 80, handle: 80
    }, null, [{ id: "mid_magician", tier: 3 }, { id: "sharpshooter", tier: 3 }], false),
    mkPlayer("p_sochan", "Jeremy Sochan", "SAS", "PF", "SF", 23, 203, 104, 80, 85, "Dos vías", 18.0, {
      perimeterD: 88, interiorD: 84, defReb: 82, offReb: 82, dunk: 84, strength: 86, three: 73
    }, null, [{ id: "clamps", tier: 3 }], false),
    mkPlayer("p_keldon", "Keldon Johnson", "SAS", "SF", "PF", 27, 196, 100, 78, 80, "Finalizador explosivo", 17.5, {
      layup: 84, strength: 86, three: 78, defReb: 78, dunk: 82
    }, null, [], false),
    mkPlayer("p_harrison_barnes", "Harrison Barnes", "SAS", "PF", "SF", 34, 203, 102, 78, 78, "Anotador puro", 16.0, {
      three: 84, mid: 80, ft: 84, durability: 96, iq: 88
    }, null, [{ id: "corner_spec", tier: 3 }], false),
    mkPlayer("p_cp3", "Chris Paul", "SAS", "PG", "SG", 41, 183, 79, 78, 78, "Creador de juego", 6.5, {
      pass: 94, iq: 99, mid: 88, three: 82, ft: 90, steal: 84, handle: 90, speed: 66
    }, null, [{ id: "dimer", tier: 4 }, { id: "floor_general", tier: 4 }], false),
    mkPlayer("p_champagnie", "Julian Champagnie", "SAS", "SF", "SG", 25, 201, 98, 77, 81, "Dos vías", 3.0, {
      three: 84, perimeterD: 80, offBall: 82, ft: 84
    }, null, [], false),
    mkPlayer("p_tre_jones", "Tre Jones", "SAS", "PG", "SG", 26, 185, 84, 77, 79, "Creador de juego", 9.0, {
      pass: 86, iq: 88, speed: 84, layup: 80, three: 75
    }, null, [], false),
    mkPlayer("p_zach_collins", "Zach Collins", "SAS", "C", "PF", 29, 211, 113, 76, 77, "Fuerza interior", 14.0, {
      post: 80, pass: 78, defReb: 78, three: 75, interiorD: 78
    }, null, [], false),
    mkPlayer("p_sas_pf2", "Sandro Mamukelashvili", "SAS", "PF", "C", 27, 206, 109, 75, 78, "Anotador puro", 2.6, {
      three: 80, pass: 80, offReb: 78, iq: 84
    }, null, [], false)
  ];
})();
