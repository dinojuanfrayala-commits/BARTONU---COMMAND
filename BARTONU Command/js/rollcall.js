/**
 * BARTONU Command — roll-call helpers
 * Country catalog lives in un-members.js
 */
(function (global) {
  const STATUS = {
    UNCALLED: "",
    PRESENT: "present",
    PRESENT_VOTING: "present-voting",
    ABSENT: "absent",
  };

  const STATUS_LABEL = {
    [STATUS.UNCALLED]: "Not called",
    [STATUS.PRESENT]: "Present",
    [STATUS.PRESENT_VOTING]: "Present & Voting",
    [STATUS.ABSENT]: "Absent",
  };

  /** Educational UNSC set: P5 + 10 elected members (suggested defaults) */
  const UNSC_SUGGESTED = [
    "USA", "GBR", "FRA", "RUS", "CHN",
    "DZA", "ECU", "GUY", "JPN", "MLT",
    "MOZ", "KOR", "SLE", "SVN", "CHE",
  ];

  function catalog() {
    return global.BartonuUNMembers
      ? BartonuUNMembers.ALL_SELECTABLE.map((d) => ({ ...d }))
      : [];
  }

  function emptyRollCall() {
    return {
      roster: [],
      status: {},
      currentIndex: 0,
      setupComplete: false,
      selectedCodes: [],
    };
  }

  function normalizeRollCall(rollCall) {
    const base = emptyRollCall();
    if (!rollCall || typeof rollCall !== "object") return base;

    const roster = Array.isArray(rollCall.roster) ? rollCall.roster : [];
    const selectedCodes = Array.isArray(rollCall.selectedCodes)
      ? rollCall.selectedCodes
      : roster.map((d) => d.code);

    // Legacy committees that already had a roster are treated as set up
    const setupComplete =
      typeof rollCall.setupComplete === "boolean"
        ? rollCall.setupComplete
        : roster.length > 0;

    return {
      roster,
      status: rollCall.status && typeof rollCall.status === "object" ? rollCall.status : {},
      currentIndex: Number.isFinite(rollCall.currentIndex) ? rollCall.currentIndex : 0,
      setupComplete,
      selectedCodes,
    };
  }

  function suggestedCodesFor(committee) {
    if (committee?.presetId === "UNSC" || committee?.code === "UNSC") {
      return UNSC_SUGGESTED.slice();
    }
    return [];
  }

  function sortRoster(roster) {
    return [...roster].sort((a, b) => a.name.localeCompare(b.name));
  }

  function confirmParticipants(committee, codes) {
    const roll = normalizeRollCall(committee.rollCall);
    const set = new Set((codes || []).map((c) => String(c).toUpperCase()));
    const chosen = catalog().filter((d) => set.has(d.code));

    // Preserve custom delegates already on roster that aren't in the UN catalog
    const customs = roll.roster.filter(
      (d) => !catalog().some((c) => c.code === d.code) && set.has(d.code)
    );

    const nextRoster = sortRoster(chosen.concat(customs));
    const nextStatus = {};
    nextRoster.forEach((d) => {
      if (roll.status[d.code]) nextStatus[d.code] = roll.status[d.code];
    });

    committee.rollCall = {
      roster: nextRoster,
      status: nextStatus,
      currentIndex: 0,
      setupComplete: nextRoster.length > 0,
      selectedCodes: nextRoster.map((d) => d.code),
    };
    return committee;
  }

  function reopenSetup(committee) {
    const roll = normalizeRollCall(committee.rollCall);
    roll.setupComplete = false;
    roll.selectedCodes = roll.roster.map((d) => d.code);
    committee.rollCall = roll;
    return committee;
  }

  function setStatus(committee, code, status) {
    const roll = normalizeRollCall(committee.rollCall);
    if (status === STATUS.UNCALLED) delete roll.status[code];
    else roll.status[code] = status;
    committee.rollCall = roll;
    return committee;
  }

  function addDelegate(committee, name, code) {
    const roll = normalizeRollCall(committee.rollCall);
    const cleanName = String(name || "").trim();
    if (!cleanName) return committee;

    let cleanCode = String(code || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (!cleanCode) {
      cleanCode = cleanName
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 3);
    }
    if (!cleanCode) cleanCode = "DEL";

    let unique = cleanCode;
    let i = 2;
    while (roll.roster.some((d) => d.code === unique)) {
      unique = cleanCode.slice(0, 2) + String(i++);
    }

    roll.roster.push({ code: unique, name: cleanName });
    roll.roster = sortRoster(roll.roster);
    if (!roll.selectedCodes.includes(unique)) roll.selectedCodes.push(unique);
    committee.rollCall = roll;
    return committee;
  }

  function removeDelegate(committee, code) {
    const roll = normalizeRollCall(committee.rollCall);
    roll.roster = roll.roster.filter((d) => d.code !== code);
    roll.selectedCodes = roll.selectedCodes.filter((c) => c !== code);
    delete roll.status[code];
    committee.rollCall = roll;
    return committee;
  }

  function clearStatuses(committee) {
    const roll = normalizeRollCall(committee.rollCall);
    roll.status = {};
    roll.currentIndex = 0;
    committee.rollCall = roll;
    return committee;
  }

  function summarize(committee) {
    const roll = normalizeRollCall(committee.rollCall);
    const totals = {
      total: roll.roster.length,
      present: 0,
      presentVoting: 0,
      absent: 0,
      uncalled: 0,
    };

    roll.roster.forEach((d) => {
      const s = roll.status[d.code] || STATUS.UNCALLED;
      if (s === STATUS.PRESENT) totals.present += 1;
      else if (s === STATUS.PRESENT_VOTING) totals.presentVoting += 1;
      else if (s === STATUS.ABSENT) totals.absent += 1;
      else totals.uncalled += 1;
    });

    const votingBody = totals.present + totals.presentVoting;
    const simpleMajority = Math.floor(votingBody / 2) + 1;
    const twoThirds = Math.ceil((votingBody * 2) / 3);

    return {
      ...totals,
      votingBody,
      simpleMajority: votingBody ? simpleMajority : 0,
      twoThirds: votingBody ? twoThirds : 0,
      presentVotingCodes: roll.roster
        .filter((d) => roll.status[d.code] === STATUS.PRESENT_VOTING)
        .map((d) => d.code),
    };
  }

  function confirmFictionalRoster(committee, delegates) {
    const list = (delegates || [])
      .map((d) => ({
        code: String(d.code || "").toUpperCase(),
        name: String(d.name || "").trim(),
        fictional: true,
      }))
      .filter((d) => d.name && d.code);

    const roll = normalizeRollCall(committee.rollCall);
    const nextStatus = {};
    list.forEach((d) => {
      if (roll.status[d.code]) nextStatus[d.code] = roll.status[d.code];
    });

    committee.rollCall = {
      roster: sortRoster(list),
      status: nextStatus,
      currentIndex: 0,
      setupComplete: list.length > 0,
      selectedCodes: list.map((d) => d.code),
    };
    return committee;
  }

  function makeCustomDelegate(name, code, existing) {
    const cleanName = String(name || "").trim();
    if (!cleanName) return null;

    let cleanCode = String(code || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (!cleanCode) {
      cleanCode = cleanName
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 4);
    }
    if (!cleanCode) cleanCode = "DEL";

    const taken = new Set((existing || []).map((d) => d.code));
    let unique = cleanCode;
    let i = 2;
    while (taken.has(unique)) {
      unique = cleanCode.slice(0, 3) + String(i++);
    }

    return { code: unique, name: cleanName, fictional: true };
  }

  global.BartonuRollCall = {
    STATUS,
    STATUS_LABEL,
    UNSC_SUGGESTED,
    catalog,
    emptyRollCall,
    normalizeRollCall,
    suggestedCodesFor,
    sortRoster,
    confirmParticipants,
    confirmFictionalRoster,
    makeCustomDelegate,
    reopenSetup,
    setStatus,
    addDelegate,
    removeDelegate,
    clearStatuses,
    summarize,
  };
})(window);
