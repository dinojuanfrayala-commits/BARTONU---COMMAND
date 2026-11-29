/**
 * BARTONU Command — committee presets & local session storage
 */
(function (global) {
  const STORAGE_KEY = "bartonu.activeCommittee";
  const LIBRARY_KEY = "bartonu.committees";

  const P5 = [
    { code: "USA", name: "United States of America" },
    { code: "GBR", name: "United Kingdom" },
    { code: "FRA", name: "France" },
    { code: "RUS", name: "Russian Federation" },
    { code: "CHN", name: "China" },
  ];

  /** ISO / short-code aliases used across roster + legacy P5 lists */
  const P5_ALIASES = {
    USA: ["USA", "US"],
    GBR: ["GBR", "UK", "GB"],
    FRA: ["FRA", "FR"],
    RUS: ["RUS", "RU"],
    CHN: ["CHN", "CN"],
  };

  const CATEGORIES = [
    {
      id: "ga",
      label: "General Assembly",
      blurb: "Standard procedures · simple or two-thirds majority · no veto",
    },
    {
      id: "specialized",
      label: "Specialized Agencies & Regional Bodies",
      blurb: "Focused mandates · standard parliamentary rules",
    },
    {
      id: "special",
      label: "Special Mechanics",
      blurb: "Unique voting logic — including P5 veto tracking",
    },
    {
      id: "custom",
      label: "Create your own",
      blurb: "Invent the committee, rules label, and fictional delegations",
    },
  ];

  const PRESETS = [
    // GA — share UN emblem (no separate GA1–GA6 marks)
    {
      id: "GA1",
      code: "GA1",
      shortName: "DISEC",
      fullName: "Disarmament and International Security",
      category: "ga",
      logo: "assets/committees/un.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "GA2",
      code: "GA2",
      shortName: "ECOFIN",
      fullName: "Economic and Financial",
      category: "ga",
      logo: "assets/committees/un.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "GA3",
      code: "GA3",
      shortName: "SOCHUM",
      fullName: "Social, Humanitarian, and Cultural",
      category: "ga",
      logo: "assets/committees/un.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "GA4",
      code: "GA4",
      shortName: "SPECPOL",
      fullName: "Special Political and Decolonization",
      category: "ga",
      logo: "assets/committees/un.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "GA6",
      code: "GA6",
      shortName: "Legal",
      fullName: "Legal Committee",
      category: "ga",
      logo: "assets/committees/un.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    // Specialized & regional
    {
      id: "UNHRC",
      code: "UNHRC",
      shortName: "UNHRC",
      fullName: "UN Human Rights Council",
      category: "specialized",
      logo: "assets/committees/unhrc.png",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "UNHCR",
      code: "UNHCR",
      shortName: "UNHCR",
      fullName: "UN High Commissioner for Refugees",
      category: "specialized",
      logo: "assets/committees/unhcr.png",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "UNECOSOC",
      code: "ECOSOC",
      shortName: "ECOSOC",
      fullName: "Economic and Social Council",
      category: "specialized",
      logo: "assets/committees/un.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "WHO",
      code: "WHO",
      shortName: "WHO",
      fullName: "World Health Organization",
      category: "specialized",
      logo: "assets/committees/who.png",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "UNESCO",
      code: "UNESCO",
      shortName: "UNESCO",
      fullName: "UN Educational, Scientific and Cultural Organization",
      category: "specialized",
      logo: "assets/committees/unesco.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "UNEP",
      code: "UNEP",
      shortName: "UNEP",
      fullName: "UN Environment Programme",
      category: "specialized",
      logo: "assets/committees/unep.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "UNWOMEN",
      code: "UNWOMEN",
      shortName: "UN Women",
      fullName: "UN Entity for Gender Equality and the Empowerment of Women",
      category: "specialized",
      logo: "assets/committees/unwomen.png",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "EU",
      code: "EU",
      shortName: "EU",
      fullName: "European Union",
      category: "specialized",
      regional: true,
      logo: "assets/committees/eu.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "AU",
      code: "AU",
      shortName: "AU",
      fullName: "African Union",
      category: "specialized",
      regional: true,
      logo: "assets/committees/au.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    {
      id: "OAS",
      code: "OAS",
      shortName: "OAS",
      fullName: "Organization of American States",
      category: "specialized",
      regional: true,
      logo: "assets/committees/oas.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
    },
    // Special mechanics
    {
      id: "UNSC",
      code: "UNSC",
      shortName: "UNSC",
      fullName: "UN Security Council",
      category: "special",
      logo: "assets/committees/un-flag.svg",
      voting: {
        majorityDefault: "substantive-9",
        allowsTwoThirds: false,
        veto: true,
        p5: P5,
      },
      notes:
        "Substantive votes require 9 affirmative votes and no veto from a P5 member.",
    },
    {
      id: "CUSTOM",
      code: "CUSTOM",
      shortName: "Custom",
      fullName: "Personalized committee",
      category: "custom",
      fictional: true,
      logo: "assets/committees/custom.svg",
      voting: { majorityDefault: "simple", allowsTwoThirds: true, veto: false },
      notes: "Invent the body and build a roster of fictional delegations with custom names.",
    },
  ];

  function uid() {
    if (global.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "c_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || null;
  }

  const LOGO_MARKS = {
    "assets/committees/unhrc.svg": "assets/committees/unhrc.png",
    "assets/committees/unhcr.svg": "assets/committees/unhcr.png",
    "assets/committees/who.svg": "assets/committees/who.png",
    "assets/committees/unhrc-mark.svg": "assets/committees/unhrc.png",
    "assets/committees/unhcr-mark.svg": "assets/committees/unhcr.png",
    "assets/committees/who-mark.svg": "assets/committees/who.png",
    "assets/committees/unhcr-emblem.svg": "assets/committees/unhcr.png",
    "assets/committees/who-emblem.svg": "assets/committees/who.png",
  };

  function migrateLogo(committee) {
    if (!committee || !committee.logo) return committee;
    if (LOGO_MARKS[committee.logo]) committee.logo = LOGO_MARKS[committee.logo];
    return committee;
  }

  function hasVetoPower(committee) {
    if (!committee) return false;
    if (committee.voting?.veto) return true;
    if (committee.voting?.majorityDefault === "substantive-9") return true;
    const code = String(committee.code || "").toUpperCase();
    return committee.presetId === "UNSC" || code === "UNSC";
  }

  function ensureVotingRules(committee) {
    if (!committee) return committee;
    migrateLogo(committee);
    if (hasVetoPower(committee)) {
      if (!committee.voting || typeof committee.voting !== "object") {
        committee.voting = {};
      }
      committee.voting.veto = true;
      if (!committee.voting.majorityDefault || committee.voting.majorityDefault === "simple") {
        committee.voting.majorityDefault = "substantive-9";
      }
      committee.voting.allowsTwoThirds = false;
      if (!Array.isArray(committee.voting.p5) || !committee.voting.p5.length) {
        committee.voting.p5 = JSON.parse(JSON.stringify(P5));
      }
    }
    return committee;
  }

  function codesMatchP5(memberCode, countryCode) {
    const a = String(memberCode || "").toUpperCase();
    const b = String(countryCode || "").toUpperCase();
    if (!a || !b) return false;
    if (a === b) return true;
    return Object.values(P5_ALIASES).some(
      (aliases) => aliases.includes(a) && aliases.includes(b)
    );
  }

  function isP5(committee, countryCode) {
    if (!hasVetoPower(committee)) return false;
    const members =
      Array.isArray(committee.voting?.p5) && committee.voting.p5.length
        ? committee.voting.p5
        : P5;
    return members.some((m) => codesMatchP5(m.code || m, countryCode));
  }

  function saveCommittee(committee) {
    if (!committee || !committee.id) return null;
    ensureVotingRules(committee);
    const normalized = {
      ...committee,
      rollCall: global.BartonuRollCall
        ? BartonuRollCall.normalizeRollCall(committee.rollCall)
        : committee.rollCall || { roster: [], status: {}, currentIndex: 0, seeded: false },
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));

    const library = loadLibraryRaw().map(ensureVotingRules);
    const idx = library.findIndex((c) => c.id === normalized.id);
    if (idx >= 0) library[idx] = normalized;
    else library.unshift(normalized);
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
    return normalized;
  }

  function createCommittee({
    presetId,
    displayName,
    topic,
    code,
    shortName,
    fullName,
    majority,
  }) {
    const preset = getPreset(presetId);
    if (!preset) throw new Error("Unknown committee preset: " + presetId);

    const committee = {
      id: uid(),
      presetId: preset.id,
      code: preset.code,
      shortName: preset.shortName,
      fullName: preset.fullName,
      displayName: (displayName && displayName.trim()) || preset.shortName,
      topic: (topic && topic.trim()) || "",
      category: preset.category,
      regional: !!preset.regional,
      fictional: !!preset.fictional,
      logo: preset.logo || "assets/committees/un.svg",
      voting: JSON.parse(JSON.stringify(preset.voting)),
      notes: preset.notes || "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      floor: { mode: "open", motion: "", details: "" },
      speakers: { primary: [], single: null },
      timers: {
        speaker: { durationMs: 60000, remainingMs: 60000, running: false, endsAt: null },
        moderated: { durationMs: 600000, remainingMs: 600000, running: false, endsAt: null },
        unmoderated: { durationMs: 300000, remainingMs: 300000, running: false, endsAt: null },
        caucus: { durationMs: 600000, remainingMs: 600000, running: false, endsAt: null },
      },
      caucus: { kind: "formal", alerts: { half: false, ten: false }, pip: false },
      vote: {
        kind: "placards",
        majority: "simple",
        placards: { yes: 0, no: 0 },
        resolution: { title: "", status: "idle", order: [], index: 0, ballots: {} },
      },
      session: { started: false, startedAt: null },
      rollCall: global.BartonuRollCall
        ? BartonuRollCall.emptyRollCall()
        : { roster: [], status: {}, currentIndex: 0, setupComplete: false, selectedCodes: [] },
      papers: [],
    };

    if (preset.fictional) {
      const cleanCode = String(code || "CUSTOM")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 12) || "CUSTOM";
      const label =
        (shortName && shortName.trim()) ||
        (displayName && displayName.trim()) ||
        "Custom Committee";
      committee.code = cleanCode;
      committee.shortName = label;
      committee.fullName = (fullName && fullName.trim()) || label;
      committee.displayName = (displayName && displayName.trim()) || label;
      committee.voting = {
        majorityDefault: majority === "two-thirds" ? "two-thirds" : "simple",
        allowsTwoThirds: true,
        veto: false,
      };
    }

    // Participants must be chosen before roll call (no auto-seed)
    return saveCommittee(committee);
  }

  function isFictional(committee) {
    return !!(committee && (committee.fictional || committee.presetId === "CUSTOM"));
  }

  function loadLibraryRaw() {
    try {
      const raw = localStorage.getItem(LIBRARY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function loadLibrary() {
    return loadLibraryRaw().map((c) => ensureVotingRules({ ...c }));
  }

  function getActive() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const committee = raw ? JSON.parse(raw) : null;
      return committee ? ensureVotingRules(committee) : null;
    } catch {
      return null;
    }
  }

  function setActive(committee) {
    return saveCommittee(committee);
  }

  function updateActive(mutator) {
    const active = getActive();
    if (!active) return null;
    const draft = JSON.parse(JSON.stringify(active));
    const next = mutator(draft) || draft;
    return saveCommittee(next);
  }

  function getCommitteeById(id) {
    const found = loadLibrary().find((c) => c.id === id) || null;
    return found ? ensureVotingRules(found) : null;
  }

  function deleteCommittee(id) {
    const library = loadLibrary().filter((c) => c.id !== id);
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));

    const active = getActive();
    if (active && active.id === id) {
      if (library.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(library[0]));
      else localStorage.removeItem(STORAGE_KEY);
    }
    return library;
  }

  global.BartonuCommittees = {
    CATEGORIES,
    PRESETS,
    P5,
    STORAGE_KEY,
    LIBRARY_KEY,
    getPreset,
    createCommittee,
    saveCommittee,
    loadLibrary,
    getActive,
    setActive,
    updateActive,
    getCommitteeById,
    deleteCommittee,
    isP5,
    hasVetoPower,
    isFictional,
  };
})(window);
