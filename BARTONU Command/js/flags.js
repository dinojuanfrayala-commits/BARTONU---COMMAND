/**
 * Flag helpers — ISO 3166-1 alpha-3 → alpha-2 for flagcdn
 */
(function (global) {
  const ISO3_TO_ISO2 = {
    AFG: "af", ALB: "al", DZA: "dz", AND: "ad", AGO: "ao", ATG: "ag", ARG: "ar", ARM: "am",
    AUS: "au", AUT: "at", AZE: "az", BHS: "bs", BHR: "bh", BGD: "bd", BRB: "bb", BLR: "by",
    BEL: "be", BLZ: "bz", BEN: "bj", BTN: "bt", BOL: "bo", BIH: "ba", BWA: "bw", BRA: "br",
    BRN: "bn", BGR: "bg", BFA: "bf", BDI: "bi", CPV: "cv", KHM: "kh", CMR: "cm", CAN: "ca",
    CAF: "cf", TCD: "td", CHL: "cl", CHN: "cn", COL: "co", COM: "km", COG: "cg", CRI: "cr",
    CIV: "ci", HRV: "hr", CUB: "cu", CYP: "cy", CZE: "cz", PRK: "kp", COD: "cd", DNK: "dk",
    DJI: "dj", DMA: "dm", DOM: "do", ECU: "ec", EGY: "eg", SLV: "sv", GNQ: "gq", ERI: "er",
    EST: "ee", SWZ: "sz", ETH: "et", FJI: "fj", FIN: "fi", FRA: "fr", GAB: "ga", GMB: "gm",
    GEO: "ge", DEU: "de", GHA: "gh", GRC: "gr", GRD: "gd", GTM: "gt", GIN: "gn", GNB: "gw",
    GUY: "gy", HTI: "ht", HND: "hn", HUN: "hu", ISL: "is", IND: "in", IDN: "id", IRN: "ir",
    IRQ: "iq", IRL: "ie", ISR: "il", ITA: "it", JAM: "jm", JPN: "jp", JOR: "jo", KAZ: "kz",
    KEN: "ke", KIR: "ki", KWT: "kw", KGZ: "kg", LAO: "la", LVA: "lv", LBN: "lb", LSO: "ls",
    LBR: "lr", LBY: "ly", LIE: "li", LTU: "lt", LUX: "lu", MDG: "mg", MWI: "mw", MYS: "my",
    MDV: "mv", MLI: "ml", MLT: "mt", MHL: "mh", MRT: "mr", MUS: "mu", MEX: "mx", FSM: "fm",
    MCO: "mc", MNG: "mn", MNE: "me", MAR: "ma", MOZ: "mz", MMR: "mm", NAM: "na", NRU: "nr",
    NPL: "np", NLD: "nl", NZL: "nz", NIC: "ni", NER: "ne", NGA: "ng", MKD: "mk", NOR: "no",
    OMN: "om", PAK: "pk", PLW: "pw", PAN: "pa", PNG: "pg", PRY: "py", PER: "pe", PHL: "ph",
    POL: "pl", PRT: "pt", QAT: "qa", KOR: "kr", MDA: "md", ROU: "ro", RUS: "ru", RWA: "rw",
    KNA: "kn", LCA: "lc", VCT: "vc", WSM: "ws", SMR: "sm", STP: "st", SAU: "sa", SEN: "sn",
    SRB: "rs", SYC: "sc", SLE: "sl", SGP: "sg", SVK: "sk", SVN: "si", SLB: "sb", SOM: "so",
    ZAF: "za", SSD: "ss", ESP: "es", LKA: "lk", SDN: "sd", SUR: "sr", SWE: "se", CHE: "ch",
    SYR: "sy", TJK: "tj", THA: "th", TLS: "tl", TGO: "tg", TON: "to", TTO: "tt", TUN: "tn",
    TUR: "tr", TKM: "tm", TUV: "tv", UGA: "ug", UKR: "ua", ARE: "ae", GBR: "gb", TZA: "tz",
    USA: "us", URY: "uy", UZB: "uz", VUT: "vu", VEN: "ve", VNM: "vn", YEM: "ye", ZMB: "zm",
    ZWE: "zw", PSE: "ps", VAT: "va",
    // common P5 short codes used elsewhere
    UK: "gb", FR: "fr", CN: "cn", RU: "ru",
  };

  function iso2(code) {
    if (!code) return "";
    const key = String(code).toUpperCase();
    return ISO3_TO_ISO2[key] || "";
  }

  function flagUrl(code, width) {
    const aa = iso2(code);
    if (!aa) return "";
    const w = width || 80;
    return "https://flagcdn.com/w" + w + "/" + aa + ".png";
  }

  function flagImg(code, opts) {
    const options = opts || {};
    const url = flagUrl(code, options.width || 80);
    const cls = options.className || "flag";
    const alt = options.alt || "";
    if (!url) {
      const raw = String(options.label || code || "?")
        .replace(/[^A-Za-z0-9]/g, "")
        .toUpperCase();
      const initials = (raw.slice(0, 2) || "?").replace(/</g, "");
      return (
        '<span class="' +
        cls +
        ' flag-fallback flag-initials" aria-hidden="true">' +
        initials +
        "</span>"
      );
    }
    return (
      '<img class="' +
      cls +
      '" src="' +
      url +
      '" alt="' +
      alt +
      '" loading="lazy" decoding="async" />'
    );
  }

  global.BartonuFlags = {
    ISO3_TO_ISO2,
    iso2,
    flagUrl,
    flagImg,
  };
})(window);
