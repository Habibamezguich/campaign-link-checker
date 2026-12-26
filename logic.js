/* Rules for checking campaign links. No page code here, so the tests can run it alone. */
(function (root) {
  const FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const REQUIRED = FIELDS.slice(0, 3);
  const MEDIUMS = { "e-mail": "email", mail: "email", emailing: "email", newsletter: "email", ppc: "cpc", "paid-search": "cpc", paidsocial: "paid-social", "social-paid": "paid-social" };
  const SOCIAL = /^(facebook|fb|instagram|ig|linkedin|tiktok|twitter|x|threads|pinterest|reddit|snapchat)(\.com)?$/;
  const SEARCH = /^(google|bing|yahoo|duckduckgo|ecosia|baidu|yandex)(\.com)?$/;
  const VIDEO = /^(youtube|vimeo|dailymotion|twitch)(\.com)?$/;
  const PAID = /^(.*cp.*|ppc|retargeting|paid.*)$/;
  const EMAIL = /[^\s@=&?]+@[^\s@=&?]+\.[a-z]{2,}/i;

  const tidy = (value) => value.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "");
  const sameName = (value) => tidy(value).replace(/[^\p{L}\p{N}]/gu, "");

  /* The main default channel rules of Google Analytics 4, in simplified form. */
  function channel(source, medium) {
    if (!source || !medium) return "Unassigned";
    if (PAID.test(medium) && medium !== "cpm") {
      if (SEARCH.test(source)) return "Paid Search";
      if (SOCIAL.test(source)) return "Paid Social";
      if (VIDEO.test(source)) return "Paid Video";
      return "Paid Other";
    }
    if (["display", "banner", "expandable", "interstitial", "cpm"].includes(medium)) return "Display";
    if (SOCIAL.test(source) || ["social", "social-network", "social-media", "sm"].includes(medium)) return "Organic Social";
    if (VIDEO.test(source) || /video/.test(medium)) return "Organic Video";
    if (medium === "email" || source === "email") return "Email";
    if (SEARCH.test(source) || medium === "organic") return "Organic Search";
    if (medium === "affiliate") return "Affiliates";
    if (["referral", "app", "link"].includes(medium)) return "Referral";
    if (medium === "audio") return "Audio";
    if (source === "sms" || medium === "sms") return "SMS";
    if (/push$|mobile|notification/.test(medium) || source === "firebase") return "Mobile Push Notifications";
    return "Unassigned";
  }

  function read(line) {
    let url;
    try { url = new URL(line); } catch { return null; }
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url : null;
  }

  function check(text) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const names = {};
    const rows = lines.map((line) => {
      const url = read(line), problems = [];
      if (!url) return { line, clean: "", channel: "", problems: [{ level: "error", text: "This is not a full web address. It should start with https://" }] };
      const tags = {};
      for (const field of FIELDS) {
        const all = url.searchParams.getAll(field), raw = all[0] || "";
        if (all.length > 1) problems.push({ level: "warning", text: `${field} appears ${all.length} times. Only the first is kept.` });
        if (!raw.trim()) {
          if (REQUIRED.includes(field)) problems.push({ level: "error", text: `${field} is missing.` });
          continue;
        }
        if (EMAIL.test(raw)) continue;
        let value = tidy(raw);
        if (raw !== raw.toLowerCase()) problems.push({ level: "warning", text: `${field}: “${raw}” has capitals. Analytics counts it apart from “${raw.toLowerCase()}”.` });
        if (/\s/.test(raw)) problems.push({ level: "warning", text: `${field}: “${raw}” contains a space.` });
        if (field === "utm_medium" && MEDIUMS[value]) {
          problems.push({ level: "warning", text: `utm_medium: “${raw}” is better written “${MEDIUMS[value]}”.` });
          value = MEDIUMS[value];
        }
        tags[field] = value;
        if (REQUIRED.includes(field)) {
          const group = ((names[field] ||= {})[sameName(raw)] ||= {});
          (group[value] ||= new Set()).add(raw);
          group[value].count = (group[value].count || 0) + 1;
        }
      }
      const personal = [...url.searchParams].filter(([, v]) => EMAIL.test(v)).map(([k]) => k);
      if (personal.length) problems.push({ level: "error", text: `An email address is visible in “${personal.join(", ")}”. Google Analytics forbids personal data in links.` });
      return { line, url, tags, personal, problems };
    });

    /* One name written several ways: keep the most common one. */
    const variants = [];
    for (const field of REQUIRED) for (const group of Object.values(names[field] || {})) {
      const spellings = Object.entries(group).sort((a, b) => b[1].count - a[1].count), raws = [...new Set(spellings.flatMap(([, s]) => [...s]))];
      if (raws.length > 1) variants.push({ field, raws, keep: spellings[0][0] });
      for (const row of rows) if (row.tags && row.tags[field] in group) row.tags[field] = spellings[0][0];
    }

    for (const row of rows) {
      if (!row.url) continue;
      const { url, tags, personal } = row;
      for (const key of [...FIELDS, ...personal]) url.searchParams.delete(key);
      for (const field of FIELDS) if (tags[field]) url.searchParams.set(field, tags[field]);
      row.clean = url.href;
      row.channel = channel(tags.utm_source, tags.utm_medium);
      if (row.channel === "Unassigned" && tags.utm_source && tags.utm_medium) row.problems.push({ level: "warning", text: `Analytics will not recognise the medium “${tags.utm_medium}” and will file the visit under “Unassigned”.` });
      delete row.url; delete row.personal;
    }
    return { rows, variants, ready: rows.filter((r) => !r.problems.length).length };
  }

  /* One line per link, ready for Excel or Google Sheets. A leading = + - @ would run as a formula there, so it is disarmed. */
  function toCSV(rows) {
    const cell = (value) => `"${String(value).replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""')}"`;
    return [["Original link", "Corrected link", "Analytics channel", "Notes"], ...rows.map((r) => [r.line, r.clean, r.channel, r.problems.map((p) => p.text).join(" ")])].map((line) => line.map(cell).join(",")).join("\r\n");
  }

  const api = { check, channel, tidy, toCSV };
  if (typeof module !== "undefined") module.exports = api; else root.LinkChecker = api;
})(globalThis);
