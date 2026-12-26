const test = require("node:test"), assert = require("node:assert/strict");
const { check, channel, toCSV } = require("../logic.js");
const U = "https://example.com/?";
const texts = (row) => row.problems.map((p) => p.text).join(" | ");

test("a correct link has no problem and is not changed", () => {
  const link = U + "utm_source=linkedin&utm_medium=paid-social&utm_campaign=launch", { rows, ready } = check(link);
  assert.equal(ready, 1);
  assert.equal(rows[0].clean, link);
  assert.equal(rows[0].channel, "Paid Social");
});
test("missing tags are named", () => {
  assert.match(texts(check(U + "utm_source=google").rows[0]), /utm_medium is missing.*utm_campaign is missing/);
});
test("capitals and spaces are reported and repaired", () => {
  const row = check(U + "utm_source=Google&utm_medium=cpc&utm_campaign=Spring%20Sale").rows[0];
  assert.match(texts(row), /capitals/);
  assert.match(texts(row), /space/);
  assert.match(row.clean, /utm_source=google&utm_medium=cpc&utm_campaign=spring-sale$/);
});
test("one source written three ways becomes one name", () => {
  const { rows, variants } = check(["linkedin", "linkedin", "LinkedIn", "linked-in"].map((s) => U + `utm_source=${s}&utm_medium=social&utm_campaign=a`).join("\n"));
  assert.equal(variants[0].keep, "linkedin");
  assert.deepEqual(variants[0].raws, ["linkedin", "LinkedIn", "linked-in"]);
  assert.ok(rows.every((r) => r.clean.includes("utm_source=linkedin&")));
});
test("an email address is an error and leaves the clean link", () => {
  const row = check(U + "user=ana@example.org&utm_source=news&utm_medium=email&utm_campaign=may").rows[0];
  assert.ok(row.problems.some((p) => p.level === "error" && /personal data/.test(p.text)));
  assert.ok(!/ana/.test(row.clean));
});
test("other parameters and the page anchor are kept", () => {
  assert.equal(check("https://example.com/p?id=7&utm_source=a&utm_medium=referral&utm_campaign=b#price").rows[0].clean, "https://example.com/p?id=7&utm_source=a&utm_medium=referral&utm_campaign=b#price");
});
test("text that is not a link is refused", () => {
  for (const bad of ["hello", "javascript:alert(1)", "example.com/page"]) assert.equal(check(bad).rows[0].clean, "");
});
test("an unknown medium is reported as Unassigned", () => {
  assert.match(texts(check(U + "utm_source=partner&utm_medium=flyer&utm_campaign=a").rows[0]), /Unassigned/);
});
test("channels follow the main Analytics rules", () => {
  assert.equal(channel("google", "cpc"), "Paid Search");
  assert.equal(channel("facebook", "social"), "Organic Social");
  assert.equal(channel("june", "email"), "Email");
  assert.equal(channel("site", "banner"), "Display");
});
test("the spreadsheet has one line per link and its notes", () => {
  const lines = toCSV(check(U + "utm_source=Google&utm_medium=cpc&utm_campaign=a\n" + U + "utm_source=google").rows).split("\r\n");
  assert.equal(lines.length, 3);
  assert.match(lines[1], /utm_source=google&utm_medium=cpc&utm_campaign=a","Paid Search","utm_source: “Google” has capitals/);
});
test("text that a spreadsheet would run as a formula is disarmed, and quotes are kept", () => {
  assert.match(toCSV(check('=HYPERLINK("x")').rows), /"'=HYPERLINK\(""x""\)"/);
});
test("push notifications and audio ads have their own channels", () => {
  assert.equal(channel("app", "push"), "Mobile Push Notifications");
  assert.equal(channel("app", "web-notification"), "Mobile Push Notifications");
  assert.equal(channel("spotify", "audio"), "Audio");
  assert.equal(channel("partner", "brochure"), "Unassigned");
});
