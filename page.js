const $ = (id) => document.getElementById(id);
const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; return el; };
const EXAMPLE = [
  "https://example.com/trial?utm_source=LinkedIn&utm_medium=paid-social&utm_campaign=spring-launch",
  "https://example.com/trial?utm_source=linkedin&utm_medium=paid-social&utm_campaign=Spring%20Launch",
  "https://example.com/trial?utm_source=linkedin&utm_medium=social&utm_campaign=spring-launch",
  "https://example.com/trial?utm_source=google&utm_medium=cpc&utm_campaign=spring-launch",
  "https://example.com/trial?utm_source=june-news&utm_medium=newsletter&utm_campaign=spring-launch&user=ana@example.org",
  "https://example.com/pricing?utm_source=partner-site",
].join("\n");
let corrected = "", results = [];

function show() {
  const { rows, variants, ready } = LinkChecker.check($("links").value);
  $("summary").textContent = rows.length ? `${ready} of ${rows.length} ${rows.length === 1 ? "link is" : "links are"} ready to use` : "Results";
  $("variants").replaceChildren(...variants.map((v) => { const li = make("li"); li.append(make("b", "", `${v.raws.length} spellings for one ${v.field.replace("utm_", "")}: `), `${v.raws.join(", ")}. The corrected links all use “${v.keep}”.`); return li; }));
  $("only-row").hidden = !ready;
  $("results").replaceChildren(...rows.filter((row) => row.problems.length || !$("only").checked).map((row) => {
    const bad = row.problems.some((p) => p.level === "error"), li = make("li", bad ? "error" : row.problems.length ? "warning" : "good");
    const head = make("div", "head"); head.append(make("b", "", bad ? "To fix" : row.problems.length ? "Corrected" : "Ready")); if (row.channel) head.append(make("span", "", `Analytics channel: ${row.channel}`));
    li.append(head, make("code", "", row.clean || row.line));
    if (row.problems.length) { const ul = make("ul"); ul.append(...row.problems.map((p) => make("li", "", p.text))); li.append(ul); }
    return li;
  }));
  corrected = rows.map((r) => r.clean).filter(Boolean).join("\n");
  results = rows;
  $("copy").disabled = !corrected; $("download").disabled = !rows.length;
}
$("links").addEventListener("input", show); $("only").addEventListener("change", show);
$("sample").addEventListener("click", () => { $("links").value = EXAMPLE; show(); });
$("clear").addEventListener("click", () => { $("links").value = ""; show(); $("links").focus(); });
$("copy").addEventListener("click", async () => {
  const label = $("copy").textContent;
  try { await navigator.clipboard.writeText(corrected); $("copy").textContent = "Copied"; } catch { $("copy").textContent = "Copy was blocked by the browser"; }
  setTimeout(() => { $("copy").textContent = label; }, 1800);
});
$("download").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + LinkChecker.toCSV(results)], { type: "text/csv;charset=utf-8" })); // the first character tells Excel to read accents correctly
  link.download = "campaign-links.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
$("links").value = EXAMPLE; show();
