/**
 * BARTONU Command — live session helpers (floor, timers, speakers)
 */
(function (global) {
  function normalizeSession(committee) {
    if (!committee.session || typeof committee.session !== "object") {
      committee.session = { started: false, startedAt: null, view: "hub" };
    }
    if (!committee.session.view) committee.session.view = "hub";
    if (!committee.floor || typeof committee.floor !== "object") {
      committee.floor = { mode: "open", motion: "", details: "" };
    }
    if (!committee.speakers || typeof committee.speakers !== "object") {
      committee.speakers = { primary: [], single: null };
    }
    if (!Array.isArray(committee.speakers.primary)) committee.speakers.primary = [];
    // Drop legacy secondary queue
    delete committee.speakers.secondary;
    if (typeof committee.speakers.single === "undefined") committee.speakers.single = null;
    if (!committee.timers || typeof committee.timers !== "object") {
      committee.timers = {
        speaker: emptyTimer(60),
        moderated: emptyTimer(600),
        unmoderated: emptyTimer(300),
        caucus: emptyTimer(600),
      };
    }
    if (!committee.timers.caucus) committee.timers.caucus = emptyTimer(600);
    ["speaker", "moderated", "unmoderated", "caucus"].forEach((key) => {
      const def = key === "speaker" ? 60 : key === "unmoderated" ? 300 : 600;
      committee.timers[key] = normalizeTimer(committee.timers[key], def);
    });
    if (!committee.caucus || typeof committee.caucus !== "object") {
      committee.caucus = { kind: "formal", alerts: emptyAlerts() };
    }
    if (committee.caucus.kind !== "informal") committee.caucus.kind = "formal";
    if (!committee.caucus.alerts || typeof committee.caucus.alerts !== "object") {
      committee.caucus.alerts = emptyAlerts();
    }
    if (typeof committee.caucus.pip !== "boolean") committee.caucus.pip = false;
    if (!committee.vote || typeof committee.vote !== "object") {
      committee.vote = { kind: "placards" };
    }
    if (committee.vote.kind !== "resolution") committee.vote.kind = "placards";
    if (!committee.vote.placards || typeof committee.vote.placards !== "object") {
      committee.vote.placards = { yes: 0, no: 0 };
    }
    committee.vote.placards.yes = clampCount(committee.vote.placards.yes);
    committee.vote.placards.no = clampCount(committee.vote.placards.no);
    committee.vote.resolution = normalizeResolution(committee.vote.resolution);
    // Motions = simple; resolutions = qualified (two-thirds / UNSC 9)
    committee.vote.majority = majorityForVoteKind(committee, committee.vote.kind);
    return committee;
  }

  function emptyResolution() {
    return {
      title: "",
      status: "idle",
      order: [],
      index: 0,
      ballots: {},
    };
  }

  function normalizeResolution(res) {
    const base = emptyResolution();
    if (!res || typeof res !== "object") return base;
    const ballots = res.ballots && typeof res.ballots === "object" ? res.ballots : {};
    const cleanBallots = {};
    Object.keys(ballots).forEach((code) => {
      const v = ballots[code];
      if (v === "yes" || v === "no" || v === "abstain" || v === "veto") {
        cleanBallots[code] = v;
      }
    });
    const order = Array.isArray(res.order)
      ? res.order.map((c) => String(c).toUpperCase()).filter(Boolean)
      : [];
    let status = res.status;
    if (status !== "running" && status !== "done") status = "idle";
    const index = Math.max(0, Math.min(Number(res.index) || 0, Math.max(order.length, 0)));
    return {
      title: typeof res.title === "string" ? res.title.slice(0, 120) : "",
      status,
      order,
      index: Number.isFinite(index) ? index : 0,
      ballots: cleanBallots,
    };
  }

  function clampCount(n) {
    const v = Math.floor(Number(n));
    if (!Number.isFinite(v) || v < 0) return 0;
    return Math.min(v, 9999);
  }

  function isUnscCommittee(committee) {
    return !!(
      committee?.voting?.veto ||
      committee?.voting?.majorityDefault === "substantive-9" ||
      committee?.presetId === "UNSC" ||
      String(committee?.code || "").toUpperCase() === "UNSC" ||
      (global.BartonuCommittees && BartonuCommittees.hasVetoPower?.(committee))
    );
  }

  function majorityForVoteKind(committee, kind) {
    if (kind === "resolution") {
      return isUnscCommittee(committee) ? "unsc-9" : "two-thirds";
    }
    // Motions / placard votes — simple majority
    return "simple";
  }

  function defaultMajorityId(committee) {
    return majorityForVoteKind(committee, committee?.vote?.kind || "placards");
  }

  function majorityRuleMeta(majorityId) {
    if (majorityId === "unsc-9") {
      return {
        id: "unsc-9",
        label: "Qualified majority",
        hint: "UNSC resolutions need 9 affirmative votes and no P5 veto",
        ruleLabel: "Qualified majority · 9 affirmative · no P5 veto",
      };
    }
    if (majorityId === "two-thirds") {
      return {
        id: "two-thirds",
        label: "Qualified majority",
        hint: "Resolutions require a two-thirds / qualified majority of the voting body",
        ruleLabel: "Qualified majority (two-thirds)",
      };
    }
    return {
      id: "simple",
      label: "Simple majority",
      hint: "Motions pass with a simple majority of the voting body",
      ruleLabel: "Simple majority",
    };
  }

  function resolveMajorityOptions(committee, kind) {
    const id = majorityForVoteKind(committee, kind || committee?.vote?.kind || "placards");
    return [majorityRuleMeta(id)];
  }

  function emptyAlerts() {
    return { half: false, ten: false };
  }

  function emptyTimer(defaultSec) {
    return {
      durationMs: defaultSec * 1000,
      remainingMs: defaultSec * 1000,
      running: false,
      endsAt: null,
    };
  }

  function normalizeTimer(timer, defaultSec) {
    const base = emptyTimer(defaultSec);
    if (!timer || typeof timer !== "object") return base;
    return {
      durationMs: Number.isFinite(timer.durationMs) ? timer.durationMs : base.durationMs,
      remainingMs: Number.isFinite(timer.remainingMs) ? Math.max(0, timer.remainingMs) : base.remainingMs,
      running: !!timer.running,
      endsAt: timer.endsAt || null,
    };
  }

  function syncTimer(timer, now = Date.now()) {
    if (!timer.running || !timer.endsAt) return timer;
    timer.remainingMs = Math.max(0, timer.endsAt - now);
    if (timer.remainingMs <= 0) {
      timer.running = false;
      timer.endsAt = null;
      timer.remainingMs = 0;
    }
    return timer;
  }

  function syncAllTimers(committee, now = Date.now()) {
    normalizeSession(committee);
    Object.keys(committee.timers).forEach((key) => {
      syncTimer(committee.timers[key], now);
    });
    return committee;
  }

  function setTimerDuration(committee, key, seconds) {
    normalizeSession(committee);
    const sec = Math.max(1, Math.floor(Number(seconds) || 1));
    const t = committee.timers[key];
    t.durationMs = sec * 1000;
    t.remainingMs = sec * 1000;
    t.running = false;
    t.endsAt = null;
    if (key === "caucus") committee.caucus.alerts = emptyAlerts();
    return committee;
  }

  function startTimer(committee, key, now = Date.now()) {
    normalizeSession(committee);
    const t = committee.timers[key];
    if (t.remainingMs <= 0) {
      t.remainingMs = t.durationMs;
      if (key === "caucus") committee.caucus.alerts = emptyAlerts();
    }
    // Fresh start from full duration → reset alerts
    if (key === "caucus" && t.remainingMs >= t.durationMs - 50) {
      committee.caucus.alerts = emptyAlerts();
    }
    t.running = true;
    t.endsAt = now + t.remainingMs;
    return committee;
  }

  function pauseTimer(committee, key, now = Date.now()) {
    normalizeSession(committee);
    const t = committee.timers[key];
    syncTimer(t, now);
    t.running = false;
    t.endsAt = null;
    return committee;
  }

  function resetTimer(committee, key) {
    normalizeSession(committee);
    const t = committee.timers[key];
    t.remainingMs = t.durationMs;
    t.running = false;
    t.endsAt = null;
    if (key === "caucus") committee.caucus.alerts = emptyAlerts();
    return committee;
  }

  function formatMs(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  /**
   * Minutes input. Whole numbers are minutes.
   * "1.30" or "1:30" means 1 minute + 30 seconds.
   */
  function parseDurationToSeconds(raw) {
    const text = String(raw == null ? "" : raw)
      .trim()
      .replace(/['′’]/g, "")
      .replace(",", ".");
    if (!text) return 60;

    if (text.includes(":")) {
      const parts = text.split(":");
      const mins = parseInt(parts[0], 10);
      const secs = parseInt(parts[1], 10);
      const total =
        (Number.isFinite(mins) ? Math.max(0, mins) : 0) * 60 +
        (Number.isFinite(secs) ? Math.min(59, Math.max(0, secs)) : 0);
      return Math.max(1, total);
    }

    if (text.includes(".")) {
      const parts = text.split(".");
      const mins = parseInt(parts[0], 10);
      const secRaw = (parts[1] || "").replace(/\D/g, "");
      const secs = Number.isFinite(parseInt(secRaw, 10)) ? parseInt(secRaw, 10) : 0;
      const total =
        (Number.isFinite(mins) ? Math.max(0, mins) : 0) * 60 + Math.min(59, Math.max(0, secs));
      return Math.max(1, total);
    }

    const mins = Number(text);
    if (!Number.isFinite(mins) || mins <= 0) return 60;
    return Math.max(1, Math.round(mins * 60));
  }

  function formatDurationInput(ms) {
    const totalSec = Math.max(1, Math.round(Number(ms) / 1000) || 1);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    if (s === 0) return String(m);
    return m + "." + String(s).padStart(2, "0");
  }

  function setFloor(committee, { mode, motion, details }) {
    normalizeSession(committee);
    if (mode) committee.floor.mode = mode;
    if (typeof motion === "string") committee.floor.motion = motion;
    if (typeof details === "string") committee.floor.details = details;
    return committee;
  }

  function floorLabel(floor) {
    const mode = floor?.mode || "open";
    const labels = {
      open: "Open debate",
      moderated: "Moderated caucus",
      unmoderated: "Unmoderated caucus",
      speaker: "Speakers list",
      voting: "Voting procedure",
    };
    return labels[mode] || mode;
  }

  function addSpeaker(committee, list, delegate) {
    normalizeSession(committee);
    if (!delegate?.code) return committee;
    if (committee.speakers.primary.some((d) => d.code === delegate.code)) return committee;
    committee.speakers.primary.push({ code: delegate.code, name: delegate.name });
    committee.speakers.primary.sort((a, b) => a.name.localeCompare(b.name));
    return committee;
  }

  function sortSpeakers(committee) {
    normalizeSession(committee);
    committee.speakers.primary.sort((a, b) => a.name.localeCompare(b.name));
    return committee;
  }

  function removeSpeaker(committee, list, code) {
    normalizeSession(committee);
    committee.speakers.primary = committee.speakers.primary.filter((d) => d.code !== code);
    return committee;
  }

  function moveSpeaker(committee, list, code, dir) {
    normalizeSession(committee);
    const arr = committee.speakers.primary;
    const i = arr.findIndex((d) => d.code === code);
    if (i < 0) return committee;
    const j = i + dir;
    if (j < 0 || j >= arr.length) return committee;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
    return committee;
  }

  function clearSpeakers(committee) {
    normalizeSession(committee);
    committee.speakers.primary = [];
    return committee;
  }

  function nextSpeaker(committee) {
    normalizeSession(committee);
    // Keep alphabetical order: take first in sorted primary list
    committee.speakers.primary.sort((a, b) => a.name.localeCompare(b.name));
    const next = committee.speakers.primary.shift();
    if (next) {
      committee.floor.mode = "speaker";
      committee.floor.motion = next.name;
      committee.floor.details = "On the floor";
      committee.speakers.single = { code: next.code, name: next.name };
      resetTimer(committee, "speaker");
    }
    return { committee, next };
  }

  function startSession(committee) {
    normalizeSession(committee);
    committee.session.started = true;
    committee.session.startedAt = new Date().toISOString();
    committee.session.view = "hub";
    if (!committee.floor.motion) {
      committee.floor.mode = "open";
      committee.floor.motion = committee.topic || "Session in progress";
      committee.floor.details = "";
    }
    return committee;
  }

  function setVoteKind(committee, kind) {
    normalizeSession(committee);
    committee.vote.kind = kind === "resolution" ? "resolution" : "placards";
    committee.vote.majority = majorityForVoteKind(committee, committee.vote.kind);
    const resolution = committee.vote.kind === "resolution";
    committee.floor.mode = "voting";
    committee.floor.motion = resolution ? "Resolution voting" : "Vote by placards";
    committee.floor.details = resolution
      ? "Qualified majority · draft on the floor"
      : "Simple majority · motion by placards";
    return committee;
  }

  function voteLabel(kind) {
    return kind === "resolution" ? "Resolution voting" : "By placards";
  }

  function setPlacardCounts(committee, { yes, no } = {}) {
    normalizeSession(committee);
    if (typeof yes !== "undefined") committee.vote.placards.yes = clampCount(yes);
    if (typeof no !== "undefined") committee.vote.placards.no = clampCount(no);
    return committee;
  }

  function setVoteMajority(committee, majorityId) {
    // Majority is locked by vote kind: motions = simple, resolutions = qualified.
    normalizeSession(committee);
    committee.vote.majority = majorityForVoteKind(committee, committee.vote.kind);
    return committee;
  }

  function resetPlacards(committee) {
    normalizeSession(committee);
    committee.vote.placards = { yes: 0, no: 0 };
    return committee;
  }

  function evaluatePlacards(committee) {
    normalizeSession(committee);
    const yes = committee.vote.placards.yes;
    const no = committee.vote.placards.no;
    const cast = yes + no;
    const majorityId = "simple";
    const meta = majorityRuleMeta(majorityId);

    let votingBody = 0;
    let bodySource = "cast";
    let rosterSize = 0;
    if (global.BartonuRollCall && committee.rollCall) {
      const stats = BartonuRollCall.summarize(committee);
      rosterSize = stats.total || 0;
      if (stats.votingBody > 0) {
        votingBody = stats.votingBody;
        bodySource = "roll";
      } else if (rosterSize > 0) {
        votingBody = rosterSize;
        bodySource = "roster";
      }
    }
    if (!votingBody) {
      votingBody = cast;
      bodySource = "cast";
    }

    const needed = votingBody ? Math.floor(votingBody / 2) + 1 : 0;
    const ruleLabel = meta.ruleLabel;

    // Impossible counts — more votes than delegates present / on the roll
    const over =
      (bodySource === "roll" || bodySource === "roster") &&
      (cast > votingBody || yes > votingBody || no > votingBody);

    const ready = !over && (cast > 0 || yes > 0);
    const passed = ready && needed > 0 && yes >= needed;
    const failed = ready && needed > 0 && yes < needed;

    return {
      yes,
      no,
      cast,
      votingBody,
      bodySource,
      rosterSize,
      needed,
      majorityId,
      ruleLabel,
      ready,
      passed,
      failed,
      over,
      margin: yes - needed,
      option: meta,
    };
  }

  function resolutionEligible(committee) {
    normalizeSession(committee);
    if (!global.BartonuRollCall) return [];
    const roll = BartonuRollCall.normalizeRollCall(committee.rollCall);
    const STATUS = BartonuRollCall.STATUS;
    let list = roll.roster.filter((d) => {
      const s = roll.status[d.code] || STATUS.UNCALLED;
      return s === STATUS.PRESENT || s === STATUS.PRESENT_VOTING;
    });
    if (!list.length) list = [...roll.roster];
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  function startResolutionVote(committee, title) {
    normalizeSession(committee);
    const voters = resolutionEligible(committee);
    committee.vote.kind = "resolution";
    committee.vote.majority = majorityForVoteKind(committee, "resolution");
    committee.vote.resolution = {
      title: typeof title === "string" ? title.trim().slice(0, 120) : committee.vote.resolution.title || "",
      status: voters.length ? "running" : "idle",
      order: voters.map((d) => d.code),
      index: 0,
      ballots: {},
    };
    committee.floor.mode = "voting";
    if (voters.length) {
      committee.floor.motion = voters[0].name;
      committee.floor.details = "Casting vote · 1 of " + voters.length;
    } else {
      committee.floor.motion = committee.vote.resolution.title || "Resolution voting";
      committee.floor.details = "No delegations on the roster";
    }
    return committee;
  }

  function resetResolutionVote(committee) {
    normalizeSession(committee);
    const title = committee.vote.resolution.title || "";
    committee.vote.resolution = emptyResolution();
    committee.vote.resolution.title = title;
    committee.floor.mode = "voting";
    committee.floor.motion = title || "Resolution voting";
    committee.floor.details = "Ready to open the roll-call vote";
    return committee;
  }

  function setResolutionTitle(committee, title) {
    normalizeSession(committee);
    committee.vote.resolution.title = String(title || "").trim().slice(0, 120);
    if (committee.vote.kind === "resolution" && committee.vote.resolution.title) {
      committee.floor.motion = committee.vote.resolution.title;
    }
    return committee;
  }

  function castResolutionBallot(committee, position) {
    normalizeSession(committee);
    const res = committee.vote.resolution;
    if (res.status !== "running") return committee;
    const code = res.order[res.index];
    if (!code) return committee;

    let pos = position;
    if (pos !== "yes" && pos !== "no" && pos !== "abstain" && pos !== "veto") return committee;
    if (pos === "veto") {
      const canVeto =
        global.BartonuCommittees && BartonuCommittees.isP5(committee, code);
      if (!canVeto) pos = "no";
    }

    res.ballots[code] = pos;
    res.index += 1;

    // A P5 veto immediately defeats the draft — no need to finish the roll.
    if (pos === "veto") {
      res.status = "done";
      committee.floor.motion = res.title || "Resolution voting";
      committee.floor.details = "Vetoed — does not pass";
      return committee;
    }

    if (res.index >= res.order.length) {
      res.status = "done";
      const result = evaluateResolution(committee);
      committee.floor.motion = res.title || "Resolution voting";
      committee.floor.details = result.verdictLabel;
    } else {
      const nextCode = res.order[res.index];
      const next = resolutionEligible(committee).find((d) => d.code === nextCode);
      committee.floor.motion = next ? next.name : nextCode;
      committee.floor.details = "Casting vote · " + (res.index + 1) + " of " + res.order.length;
    }
    return committee;
  }

  function undoResolutionBallot(committee) {
    normalizeSession(committee);
    const res = committee.vote.resolution;
    if (!res.order.length) return committee;
    if (res.status === "idle") return committee;

    if (res.status === "done") {
      res.status = "running";
    }
    if (res.index <= 0) return committee;
    res.index -= 1;
    const code = res.order[res.index];
    delete res.ballots[code];
    const current = resolutionEligible(committee).find((d) => d.code === code);
    committee.floor.motion = current ? current.name : code;
    committee.floor.details = "Casting vote · " + (res.index + 1) + " of " + res.order.length;
    return committee;
  }

  function tallyResolution(committee) {
    normalizeSession(committee);
    const ballots = committee.vote.resolution.ballots || {};
    const tallies = { yes: 0, no: 0, abstain: 0, veto: 0 };
    Object.keys(ballots).forEach((code) => {
      const v = ballots[code];
      if (tallies[v] != null) tallies[v] += 1;
    });
    return tallies;
  }

  function evaluateResolution(committee) {
    normalizeSession(committee);
    const res = committee.vote.resolution;
    const tallies = tallyResolution(committee);
    const total = res.order.length || 0;
    const recorded = Object.keys(res.ballots).length;
    const majorityId = majorityForVoteKind(committee, "resolution");
    const meta = majorityRuleMeta(majorityId);

    let needed = 0;
    let ruleLabel = meta.ruleLabel;
    if (majorityId === "unsc-9") {
      needed = 9;
    } else {
      // Qualified majority = two-thirds of the roll
      needed = total ? Math.ceil((total * 2) / 3) : 0;
    }

    const vetoed = tallies.veto > 0;
    const complete = res.status === "done" || vetoed || (total > 0 && recorded >= total);
    const passed = complete && !vetoed && needed > 0 && tallies.yes >= needed;
    const failed = complete && (vetoed || (needed > 0 && tallies.yes < needed));

    let vetoBy = null;
    if (vetoed) {
      vetoBy =
        Object.keys(res.ballots).find((code) => res.ballots[code] === "veto") || null;
    }

    let verdictLabel = "Roll-call in progress";
    if (!total) verdictLabel = "No voting body";
    else if (vetoed) verdictLabel = "Vetoed — does not pass";
    else if (!complete) verdictLabel = recorded + " of " + total + " recorded";
    else if (passed) verdictLabel = "Passed";
    else verdictLabel = "Failed";

    const againstBar = tallies.no + tallies.veto;
    const yesPct = total ? (tallies.yes / total) * 100 : 0;
    const noPct = total ? (againstBar / total) * 100 : 0;

    return {
      ...tallies,
      againstBar,
      total,
      recorded,
      needed,
      majorityId,
      ruleLabel,
      vetoed,
      vetoBy,
      complete,
      passed,
      failed,
      verdictLabel,
      yesPct,
      noPct,
      option: meta,
      currentCode: res.status === "running" ? res.order[res.index] || null : null,
    };
  }

  function setCaucusKind(committee, kind) {
    normalizeSession(committee);
    committee.caucus.kind = kind === "informal" ? "informal" : "formal";
    const formal = committee.caucus.kind === "formal";
    committee.floor.mode = formal ? "moderated" : "unmoderated";
    committee.floor.motion = formal ? "Formal caucus" : "Informal caucus";
    committee.floor.details = formal
      ? "Moderated — speakers recognized by the chair"
      : "Unmoderated — free discussion";
    return committee;
  }

  function caucusLabel(kind) {
    return kind === "informal" ? "Informal caucus" : "Formal caucus";
  }

  function checkCaucusAlerts(committee) {
    normalizeSession(committee);
    const t = committee.timers.caucus;
    const alerts = committee.caucus.alerts;
    const fired = [];
    if (!t || t.durationMs <= 0) return fired;
    if (!t.running && t.remainingMs > 0) return fired;
    const halfMs = t.durationMs / 2;
    if (!alerts.half && t.remainingMs <= halfMs && t.remainingMs < t.durationMs) {
      alerts.half = true;
      fired.push("half");
    }
    if (!alerts.ten && t.remainingMs <= 10000 && t.durationMs > 10000) {
      alerts.ten = true;
      fired.push("ten");
    }
    return fired;
  }

  function setView(committee, view) {
    normalizeSession(committee);
    const prev = committee.session.view || "hub";
    committee.session.view = view;
    // Keep caucus clock visible like a mini-player when leaving mid-timer
    if (prev === "caucus" && view !== "caucus" && committee.timers.caucus?.running) {
      committee.caucus.pip = true;
    }
    if (view === "speakers-list") {
      committee.floor.mode = "speaker";
      if (!committee.speakers.single) {
        committee.floor.motion = "Speakers list";
        committee.floor.details = "Tap countries to add · kept A–Z";
      }
    }
    if (view === "single-speaker") {
      committee.floor.mode = "speaker";
      const single = committee.speakers.single;
      committee.floor.motion = single ? single.name : "Single speaker";
      committee.floor.details = single ? "On the floor" : "Choose a delegate";
    }
    if (view === "caucus") {
      setCaucusKind(committee, committee.caucus.kind);
    }
    if (view === "voting") {
      setVoteKind(committee, committee.vote.kind);
    }
    if (view === "hub") {
      pauseTimer(committee, "speaker");
    }
    return committee;
  }

  function setCaucusPip(committee, on) {
    normalizeSession(committee);
    committee.caucus.pip = !!on;
    return committee;
  }

  function setSingleSpeaker(committee, delegate) {
    normalizeSession(committee);
    committee.speakers.single = delegate
      ? { code: delegate.code, name: delegate.name }
      : null;
    if (delegate) {
      committee.floor.mode = "speaker";
      committee.floor.motion = delegate.name;
      committee.floor.details = "Single speaker";
      resetTimer(committee, "speaker");
    }
    return committee;
  }

  function endSession(committee) {
    normalizeSession(committee);
    committee.session.started = false;
    ["speaker", "moderated", "unmoderated", "caucus"].forEach((key) => pauseTimer(committee, key));
    return committee;
  }

  global.BartonuSession = {
    normalizeSession,
    syncAllTimers,
    setTimerDuration,
    startTimer,
    pauseTimer,
    resetTimer,
    formatMs,
    parseDurationToSeconds,
    formatDurationInput,
    setFloor,
    floorLabel,
    addSpeaker,
    sortSpeakers,
    removeSpeaker,
    moveSpeaker,
    clearSpeakers,
    nextSpeaker,
    startSession,
    endSession,
    setView,
    setSingleSpeaker,
    setCaucusKind,
    caucusLabel,
    checkCaucusAlerts,
    setCaucusPip,
    setVoteKind,
    voteLabel,
    setPlacardCounts,
    setVoteMajority,
    resetPlacards,
    evaluatePlacards,
    resolveMajorityOptions,
    resolutionEligible,
    startResolutionVote,
    resetResolutionVote,
    setResolutionTitle,
    castResolutionBallot,
    undoResolutionBallot,
    tallyResolution,
    evaluateResolution,
  };
})(window);
