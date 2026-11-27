# restore the original character shape

Status: implemented locally on `codex/missoula-chunky-art`. Browser review and fresh screenshots are pending because this chat has no browser connection. This revision has not been pushed or published. The screenshots from PR 151 show the rejected draft.

The original body has a 17 unit head, 13 unit torso and 16 unit legs. The complete 46 unit silhouette is scaled uniformly to fit the established scene dimensions. Parts of the body are not stretched to reach a counter. Added face, limb and shirt shading has been removed, and the palette filter no longer changes the original colors. Every world pixel is retained.

The bartender remains inside the lower L shaped service area. Cabinet seat heights and the house chair contact stay fixed. Book and pet contacts account for the broader silhouette. Wider walking clearance is applied in every room. Getting into or out of a pose takes 400 ms so the longer approach to the house chair remains smooth. Scout and companion sizes stay independent of the human sprite's native resolution.

## review pages

`sheets.html` lays out all 44 models and 892 supported action and direction combinations. Each character has a sheet with actions in rows, directions in columns and a PNG download. Characters that only turn sideways in the game are labeled with those supported views. Unsupported squirrel action and direction combinations are blank. `models.html` retains the individual animation frames and moving preview.

`scale.html` compares the complete cast, adults and furniture. `proportions.html` shows the rejected tall body beside the restored shape at the same overall height, plus the 22 object references and contact ledger. Reference dimensions and uncertainty have not been changed to make the restoration pass.

`contacts.html` covers all 34 destinations at approach, arrival, contact and departure. `stills.html` uses the updated game renderer for static town, arcade, house, roof and postcard exports.

## completed checks

All 70 automated tests pass. Model rendering now covers every declared action, facing and sampled frame at all four scene scales. Checks also cover the original body proportions, preservation of source colors, planted walking feet, fixed hand targets, chair and stool height, arm reach, bartender placement, both directions of every route and continuous entry and departure at every destination. All 22 object references remain within their existing tolerances, with uncertain floor anchors still marked provisional.

## remaining visual checks

Inspect the restored shape and colors in the browser, all character sheets, the full cast height comparison, every contact sheet and actual movement between interactions. Check desktop and phone layouts. Save fresh scene exports and screenshots, attach them to a separate draft PR based on PR 151, then inspect the published preview. Do not use the earlier draft screenshots as evidence for this revision.
