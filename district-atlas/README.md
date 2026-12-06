Open index.html for the bundled website. Rebuild with npm ci and npm run build.

# Montana District Atlas

A legislative aide can choose a Montana House district, inspect local transit and energy evidence, and decide which statewide measure belongs in a partner briefing. The independent React/TypeScript atlas covers all 100 House districts and four curated measures from the completed 2025 session. The Montana data-center guide adds a separate statewide policy and project-review workflow.

## Run

Open **dist/index.html** in a desktop browser. The compiled demo includes its maps, fonts, styles, data and React runtime. Browsing the sample works offline. Source links open the original records online.

To run it over local HTTP, use Node 22 or later and run `npm start` from this folder. Open **http://127.0.0.1:4173**. The prebuilt demo needs no dependency install.

**Try the workflow.** Select HD 100 (Missoula), read the household vehicle comparison, then choose **Review transit bills**. Expand HB 764 to see what became law. Switch the partner priority to **Energy affordability** and compare SB 188 with HB 670. Switch to HD 65 (Bozeman) to compare district evidence while keeping the statewide shortlist.

**Share a view.** The URL fragment carries district, priority, highest legislative stage, and the open measure in the bills section. Browser Back and Forward restore previous selections. For example, append `#district=65&priority=affordability&stage=passed` to the demo URL. Copy view copies the full URL, with a selectable-text fallback. A local file or localhost link is specific to the recipient’s installation. To share privately, send the HTML and fragment together.

## Build and test

```sh
npm ci
npm run build
npx playwright install chromium --only-shell
npm test
```

The Playwright suite starts its own loopback server. It covers all 100 districts and all six shareable guide paths, both partner filters, stage intersection, zero results and recovery, keyboard-only district selection and bill expansion at 360 px, clipboard copy, independent shared-link restoration, history, invalid URL values, 320 px overflow and a standalone file reload with zero network dependencies.

## Public product references

Climate Cabinet Education’s District Briefs organize evidence around local policy conversations. Its public Climate Bill Tag Explorer lets readers narrow statewide legislation by topic. This sample joins those two tasks in one mobile-friendly brief. Its priority assignments and summaries are editorial choices for this sample. [District Briefs](https://climatecabineteducation.org/briefs/) · [Climate Bill Tag Explorer](https://climatecabineteducation.org/climate-bill-tag-explorer/)

The public GitHub organization includes a legislative-district GeoJSON collection, last pushed in 2021, and a separate tax-credit map. I could not verify a public repository for the District Data Explorer itself. The maps here use the Census 2024 boundary vintage to match the data. All UI, summaries and chart code in this project are original. [District boundary collection](https://github.com/climatecabinet/legislative-districts) · [Tax-credit map](https://github.com/climatecabinet/climate-cabinet-tax-credit-map)

## Data notes

All displayed measures use public observations. The sample contains no synthetic figures or bills. The app reads a fixed snapshot, with no API key or live service.

| Measure | Geography and time | Definition and source |
| --- | --- | --- |
| Households without a vehicle | Selected House district and Montana, 2020–24 | ACS B08201 line 002 divided by line 001, all households. [Census table](https://data.census.gov/table/ACSDT5Y2024.B08201) |
| Workers commuting by public transit | Selected House district, 2020–24 | ACS B08301 line 010 divided by line 001, workers age 16 and over. This counts usual work travel and excludes taxicabs. [Census table](https://data.census.gov/table/ACSDT5Y2024.B08301) |
| Homes heated primarily by electricity | Selected House district, 2020–24 | ACS B25040 line 004 divided by line 001, occupied housing units. Fuel choice cannot establish electricity source, household cost or savings. [Census table](https://data.census.gov/table/ACSDT5Y2024.B25040) |
| Utility-scale wind generation | Montana statewide, calendar 2024 | EIA reports 5,815 thousand MWh, displayed as 5.82 TWh. District generation is unavailable in the sample. [Electric Power Annual table 3.18](https://www.eia.gov/electricity/annual/html/epa_03_18.html) |
| District boundaries | Montana lower chamber, 2024 | Clipped and simplified Census polygons in a local equirectangular projection. Copper fill marks the selected district. [2024 source shapefile](https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_30_sldl_500k.zip) |

The counts were extracted from the Census table-based summary files and cross-checked with Census Reporter for HD 65, HD 100 and the state comparison. Each array in `src/estimates.json` holds numerator estimate, numerator margin of error, denominator estimate and denominator margin of error. Geographic IDs are the official 2024 ACS identifiers. Whiskers and ± values use approximate 90% margins of error for proportions. The numerator is a subset of the denominator. The calculation uses the ACS ratio fallback if the proportion formula would require the square root of a negative number. [Census summary files](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/)

### Statewide legislative records

Rows show the highest stage reached. The separate outcome makes a veto, committee death or adopted resolution visible. Priority tags select topical relevance. District switching changes local context while retaining the same statewide catalog.

| Measure | Highest stage | Outcome |
| --- | --- | --- |
| HB 764 | Enacted | Signed May 8, 2025. County commissions can initiate transit district creation or expansion. [Action history](https://projects.montanafreepress.org/capitol-tracker-2025/bills/hb-764/) |
| SB 188 | Passed | Both chambers approved shared solar provisions. The veto override failed July 14, 2025. [Governor’s veto letter](https://gov.mt.gov/_docs/governor/SB_188_Final_Veto_Letter.pdf) · [Action history](https://projects.montanafreepress.org/capitol-tracker-2025/bills/sb-188/) |
| HB 670 | Introduced | Tabled in committee, then died May 20, 2025. It proposed redirecting unused power credits to energy assistance. [Action history](https://projects.montanafreepress.org/capitol-tracker-2025/bills/hb-670/) |
| SJ 19 | Passed | Both chambers adopted the joint study resolution April 24, 2025. [Action history](https://projects.montanafreepress.org/capitol-tracker-2025/bills/sj-19/) |

The filters and browser history are the only persistent state. The demo has no accounts, analytics, backend or publication step.

## Montana data-center guide

Open the guide from the district selector row. Select statewide briefing or project review, then select electricity costs, water and cooling, or local siting. Copy guide link restores both choices. Sources and record dates appear beside each pathway. The guide distinguishes a proposal, a regulator’s overview and a project-specific notice. Its recommendations address record lookup and briefing preparation.

## Statewide district coverage

Rows with geographic identifiers 620L900US30001 through 620L900US30100 are drawn from the same three ACS table-based summary files cited above. Each district has its own denominator and margin of error. The two originally featured maps show neighboring districts. Other maps show the selected district outline and its position within Montana. County labels identify the county containing a representative interior point of the district. A district can cross county lines. County boundaries use the [2024 Census cartographic file](https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip).
