# Montana Policy Atlas

I built this in Missoula to answer questions I’d want to ask about my own district. How many households have no vehicle? Which transit measure became law? If a data center is proposed nearby, where do I look for the utility filing or the water review?

[Open the atlas](https://www.taylordorsett.com/montana-policy-atlas/) · [Open the Montana data-center guide](https://www.taylordorsett.com/montana-policy-atlas/#tool=guide)

I’ve followed Climatebase for years. Climate Cabinet Education’s [District Briefs](https://climatecabineteducation.org/briefs/) and [Data Center Policy Navigator](https://tamingdatacenters.com/) inspired the way this independent Montana resource connects a local question to a public record.

## What’s here

Choose any of Montana’s 100 House districts. District estimates and statewide comparisons have separate labels. The four curated 2025 legislative records distinguish a bill’s highest stage from its eventual outcome. The data-center guide has two starting points, statewide briefing and project review, and covers power, water and local siting.

A shared URL restores the district, filters and expanded bill, or the guide topic and scope. The interactive site runs in a browser. A reading edition with district figures, bills and guide sources is included in the initial HTML for readers that disable scripts.

## Where the data comes from

The browser reads a bundled snapshot. It makes no Census or legislative API requests. Opening a source link takes the reader to the original publisher.

| Data | Source and preparation |
| --- | --- |
| Household vehicle access | 2020–24 ACS five-year table [B08201](https://data.census.gov/table/ACSDT5Y2024.B08201). Line 002 divided by 001 gives the share of households without an available vehicle. |
| Commuting by public transit | ACS [B08301](https://data.census.gov/table/ACSDT5Y2024.B08301), line 010 divided by 001. Universe is workers age 16 and over. |
| Electric home heating | ACS [B25040](https://data.census.gov/table/ACSDT5Y2024.B25040), line 004 divided by 001. Universe is occupied homes. Fuel type alone cannot establish household cost or the source of the electricity. |
| Maps | Census [2024 House districts](https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_30_sldl_500k.zip) and [county boundaries](https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip), simplified for display. County labels locate an interior point. Districts can cross county lines. |
| Statewide wind generation | EIA [Electric Power Annual, table 3.18](https://www.eia.gov/electricity/annual/html/epa_03_18.html), 2024 Montana row. The published 5,815 thousand MWh rounds to 5.82 TWh. |
| Bills and agency guidance | Hand-curated from Montana legislative records, Montana Free Press action histories, PSC filings, and DEQ guidance and notices. Each item links to the relevant record. The guide distinguishes a proposed tariff from an approved order. |

### Reproduce the Census snapshot

Download the three pipe-delimited files named `acsdt5y2024-b08201.dat`, `acsdt5y2024-b08301.dat` and `acsdt5y2024-b25040.dat` from the [Census bulk directory](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/). Keep their original names and run:

```sh
python3 scripts/import_acs.py /path/to/downloads --output src/estimates.json
```

The importer selects the Montana statewide row and all 100 lower-chamber districts. It checks for missing rows, duplicates and unusable values before writing. Each record preserves the numerator estimate and margin of error followed by the denominator estimate and margin of error. The chart computes approximate 90% margins of error for proportions, with the ACS ratio fallback when subtraction would produce a negative variance.

## Develop and check a change

Use Node 22 or later. From this directory:

```sh
npm ci
npm run build
npx playwright install chromium --only-shell
npm test
npm start
```

Open [localhost:4173](http://127.0.0.1:4173/). The build type-checks React/TypeScript and writes a standalone HTML page. The website copy lives at `montana-policy-atlas/index.html`. Commit regenerated HTML alongside changes to its sources.

| Location | Responsibility |
| --- | --- |
| `src/data.ts` | District lookup, calculations, bill records and URL state |
| `src/guide-data.ts` | Sourced guide content, organized by topic |
| `src/main.tsx` and `src/Guide.tsx` | Interactive district briefs and guide |
| `src/reading.tsx` | Script-free HTML rendered at build time from the same records |
| `tests/flow.mjs` | Browser checks with a temporary local HTTP server |

When changing a metric, retain its geography, dates, denominator and source. When updating a bill, check both its legislative stage and final disposition. Run the full browser suite after rebuilding. It exercises every district, all six guide paths, keyboard navigation, phone-width layout, empty results, shared links, local-file loading and script-disabled rendering.

## Shared links

“Share this page” opens a draft for the current district, filters, measure or guide. Readers can copy its link, compose an email, post to Bluesky or open their device’s share sheet where supported. Opening a composer leaves the decision to send with the reader.

The build generates plain HTML in `share/` with a title, description and preview image that social crawlers can read. Each district and filter combination has its own preview. A measure’s preview describes its legislative outcome, and its link also restores the district and filters. The old `/district-atlas/` address forwards existing bookmarks, including their selected view.
