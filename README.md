# Campaign link checker

[![tests](https://github.com/Habibamezguich/campaign-link-checker/actions/workflows/tests.yml/badge.svg)](https://github.com/Habibamezguich/campaign-link-checker/actions/workflows/tests.yml)

**[Open the tool](https://habibamezguich.github.io/campaign-link-checker/)**

`LinkedIn`, `linkedin` and `linked-in` look like three different sources in Google Analytics. This page finds mistakes like that in a list of campaign links and gives back a corrected list.

![The checker with six example links: two are ready, two were corrected and two need attention](docs/preview.png)

## What it finds

- Missing source, medium or campaign
- Capitals, spaces and tags written twice
- One name spelled in several ways across the list
- Email addresses in a link, which Google Analytics forbids
- Mediums that Analytics would file under "Unassigned"

In a long list, hide the links that are ready to see only the others. Copy the corrected links, or download everything as a CSV file for Excel or Google Sheets.

It also shows the channel each link should appear under. This follows the main default channel rules of Google Analytics 4, in simplified form, so check unusual cases in your own reports.

Your links stay in your browser. Nothing is sent anywhere.

## How it is made

Three small files, no installation: `logic.js` holds the rules, `page.js` the page and `tests/` the checks. Open `index.html` in a browser, or run the tests with `node --test`.

Personal project, built with Claude (AI-assisted development). The example links are invented.

## Licence

[MIT](LICENSE). The Schibsted Grotesk font has its own [Open Font Licence](https://openfontlicense.org).
