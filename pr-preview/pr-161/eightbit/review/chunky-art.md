# restore the original character shape

Status: browser reviewed on November 28, 2026 on `codex/missoula-chunky-art`. This is a separate draft for visual approval, based on PR 151. The screenshots from PR 151 show the rejected draft. `gallery.html` collects fresh images of this revision.

The original body has a 17 unit head, 13 unit torso and 16 unit legs. The complete 46 unit silhouette is scaled uniformly to fit the established scene dimensions. Parts of the body are not stretched to reach a counter. Added face, limb and shirt shading has been removed, and the palette filter no longer changes the original colors. Every world pixel is retained.

The bartender remains inside the lower L shaped service area. Cabinet seat heights and the house chair contact stay fixed. Book and pet contacts account for the broader silhouette. Wider walking clearance is applied in every room. Getting into or out of a pose takes 400 ms so the longer approach to the house chair remains smooth. Scout and companion sizes stay independent of the human sprite's native resolution.

## review pages

`sheets.html` lays out all 44 models and 892 supported action and direction combinations. Each character has a sheet with actions in rows, directions in columns and a PNG download. Characters that only turn sideways in the game are labeled with those supported views. Unsupported squirrel action and direction combinations are blank. `models.html` retains the individual animation frames and moving preview.

`scale.html` compares the complete cast, adults and furniture. `proportions.html` shows the rejected tall body beside the restored shape at the same overall height, plus the 22 object references and contact ledger. Reference dimensions and uncertainty have not been changed to make the restoration pass.

`contacts.html` covers all 34 destinations at approach, arrival, contact and departure. `stills.html` uses the updated game renderer for static town, arcade, house, roof and postcard exports.

## completed checks

All 70 automated tests pass. Model rendering now covers every declared action, facing and sampled frame at all four scene scales. Checks also cover the original body proportions, preservation of source colors, planted walking feet, fixed hand targets, chair and stool height, arm reach, bartender placement, both directions of every route and continuous entry and departure at every destination. All 22 object references remain within their existing tolerances, with uncertain floor anchors still marked provisional.

## browser review

Inspected all 44 rendered character sheets, the 892 supported action and direction views, the complete cast comparison, adult furniture comparisons and all 34 settled interaction crops. Reviewed the eight walking frames in all four directions and the house and arcade entry and departure sheets. The fishing rod and raft equipment overlapped their sheet headings or labels, so those cells now leave room above and below the character.

Used the live movement controls for the desk, bookshelf, Scout, cabinet, bar, poker table and roof. Checked the main game and house interaction at a 390 by 844 phone viewport, plus the desktop review at 1280 by 900. These are browser viewport checks, not a physical phone playtest. No browser console errors were observed.

Fresh evidence includes the main page, four complete scenes, postcard, body comparison, full cast, adult furniture and bar comparisons, character sheet, walking frames, contact sheets and phone views. Files are named `evidence/chunky-*.png`. They use the actual game renderer, not separate concept art.

The existing backgrounds remain more textured than the compact sprites. This restores the requested original character art and preserves the established scene artwork. It does not claim console hardware accuracy or treat the measured scale checks as approval of the overall art style. Estimated furniture anchors remain provisional in the ledger. The draft stays unmerged for review.
