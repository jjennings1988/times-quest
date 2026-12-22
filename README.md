# Times Quest — The Climb to Mount Twelve

A multiplication fact-family game built as an installable Progressive Web App.
Adaptive spaced review, realm-based progression, boss battles, a gem economy,
visual worked examples, and a parent dashboard with per-fact retention insight.

No build step or API keys. The game is a static PWA. Camp 2 lazy-loads a pinned,
locally vendored Three.js runtime; `jsdom` is used by the regression suite.

## Structure

```
public/
├── index.html              Learning, progression, profiles, legacy data
├── learning-items.js      Unseen, shuffled independent check items
├── rounds.js              Pass rule, one next step, round summary
├── device-check.js        Read-only device report for beta testing
├── learning-journey.js    Authored ideas, independent evidence, journey migration
├── realm-trail.js         Explicit third-star fact checks and legacy credit
├── squarestone-scene.js   Painted ×4 realm, lesson and restoration state selection
├── squarestone-scene.css  Responsive scene composition and reduced-motion effects
├── realm-scenes.js       Painted landmarks and earned restoration across all realms
├── realm-scenes.css      Guardian placement and compact encounter framing
├── scene-transitions.js  Decoded landmark crossfades with stable scenery
├── scene-transitions.css Calm and reduced-motion transition rules
├── realm-scene-registration.js Measured ground anchors for all 65 stages
├── journey-ui.js          Lessons, starting routes, encounters, resumable rewards
├── chart-world.js         Hand-drawn map: rivers, lake, relief and landscapes around the realms
├── chart-paint.js         Hand-drawn map: watercolour, ink, trees, peaks and cottages (canvas)
├── chart-realms.js        Hand-drawn map: the twelve other realm landmarks, stage by stage
├── chart-landmarks.js     Hand-drawn map: ink by realm stage, the twin crossing, night lights
├── chart-worker.js        Paints the hand-drawn map off the main thread
├── chart-lore.js          Hand-drawn map: parchment, Fact Trail milestones, gold leaf, the signed cartouche
├── map-zoom.js            Pinch-to-zoom for the hand-drawn map
├── map-chart.js / .css    Mounts, caches and inks the hand-drawn map (Parents switch)
├── opening.js             Illustrated title and Zero Marsh expedition
├── opening.css            Title and interactive guardian scenes
├── camp-guide.js          Parcel map and shelter upgrade previews
├── journey.css            Learning, identity, results and parent surfaces
├── math-visuals.js        Operation-aware, accessible mathematical models
├── camp-v2.js              Camp commands, saves, controls, exploration
├── camp-v2-scene.js        Procedural 3D woodland and models
├── vendor/three/           Pinned offline renderer and MIT license
├── manifest.webmanifest    App name, icons, colors for install
├── sw.js                   Service worker — offline caching
└── icons/                  Android, iOS, and maskable icons
netlify.toml                Publish config + service worker cache headers
package.json                Local and CI test command
test/headless.js            State, progression, art, offline and flow checks
BETA-QA.md                  Real-device and child-observation release gate
```

All paths inside the app are relative, so it works at any URL depth.

Realm stars follow **Challenge → Guardian → Fact Trail**. Star two opens the
next realm; star three comes from a visible checklist of thirteen facts in short,
untimed rounds. See [REALM-STARS.md](REALM-STARS.md) for the rules and save compatibility.

All thirteen realms now have painted restoration scenes, extending the
Squarestone Valley pilot. See [REALM-SCENES.md](REALM-SCENES.md) for the full art
catalogue, prompts, performance budgets and verification; the original pilot is
documented in [SQUARESTONE-SCENE.md](SQUARESTONE-SCENE.md).

## Local development

Do **not** open `public/index.html` directly with `file://` — service workers
and install prompts require a real HTTP origin. Serve it instead:

```
npx serve public
```

Camp 2 uses JavaScript modules and requires HTTP, including for local play.

Run the regression suite before a pull request or deployment:

```powershell
pnpm install
pnpm test
```

The local dependency-free server is also available with `pnpm start` at
`http://127.0.0.1:4177`.

## Camp comparison prototype

Open **Camp** to enter **Willowbrook**, the game's single playable camp.
Turn the camera, drag to pan, and pinch or use buttons to zoom. Camp help offers
restart, low-power restart and reload without clearing progress. Parents retains
a read-only earlier-camp collection; compatible inventory transfers once and the
wallet uses the larger balance instead of adding both. See
[the recovery and migration review](CAMP-RECOVERY-REVIEW.md).

The next camp expansion adds a supply-store village, four unlockable building
parcels, connected paths and defenses, tree-clearing and fishing reviews, and
explorer construction animations. Progress from picket fencing through timber
and stone to moat channels across thirteen completed Realm Challenges. Summit Tester
receives gems, wood, stone, fish, a rod, all parcels, and a refill button in the
Journal. See [the upgrade strategy and milestone table](CAMP-UPGRADE-STRATEGY.md).

The 0.15 world pass adds a continuous build brush: choose a fence, wall, path or
moat, then tap successive squares until **Done**. Existing connected pieces also
offer **Build more**. Nine parcels provide 771 potential building cells, including
a free Homestead Meadow; the Story Stones remain a shared garden. The larger
village has ten buildings, a market, watermill, fountain gardens and **Guardian
Grove**, with original 3D residents unlocked by actual realm-battle victories.
Use the Journal to visit destinations or jump to an opened building parcel.

Three.js 0.180.0 is pinned in the lockfile and copied into `public/vendor/three`.
After an intentional dependency change, run `pnpm vendor:three`. There is no CDN
dependency. Visit Camp 2 online before testing it offline. WebGL 2 is required
for the 3D scene; Backpack controls and Camp help remain available without it.

Accurate answers now progress at any speed. Earned creatures and realm stars stay
earned, and returning after a break never deducts gems.

## First expedition — 0.18 beta

The new illustrated title screen leads into **Zero Marsh**. Create a climber,
choose **Show me how**, and help Poof explore three empty baskets and zero baskets
of four. Three independent problems complete the opening challenge; three more
successes clear the fog, open One Woods and earn a free Cozy Pup Tent renovation.
All other families retain their six-question, five-success Realm Challenges.
Adventure has no timer, and optional starting checks remain available.

New ordinary profiles start with a modest pup-tent camp. Existing saves, balances,
opened routes, and both camp versions remain intact. Camp 2 now has **My land**
and **Upgrades** controls. Homestead Meadow is free; later parcels unlock through
Realm Challenges. Clear trees only where they obstruct a desired building.

See [the opening slice and verification guide](OPENING-EXPEDITION.md),
[the follow-up audit](FOLLOW-UP-EXPERIENCE-AUDIT.md), and
[the prior learning upgrade checklist](LEARNING-UPGRADE-CHECKLIST.md).
Tests now include test/opening.js for the complete first expedition.

## Safe progress — 0.58 beta (built, switched off)

- **Family sharing:** the same climbers on several devices, joined with a family code. It lives
  only in Parents → Keep progress safe. It stays hidden until `FAMILY_SYNC=on` is set in
  Netlify; read CLOUD-BACKUP.md first.
- **Merging:** public/family-merge.js compares both devices with the last version they shared
  and adds what each did. Learning, gems and purchases all count. The newest camp layout
  stands, and anything built only on the other device goes to the backpack.
- **Matching:** public/family-sync.js encrypts, sends and recovers from lost or overwritten
  uploads. It changes a device only on the map or title screen, never during play.
- **Server:** netlify/functions/family-sync.mjs stores one sealed copy per family. The rules
  are in netlify/lib/family-store.mjs. `node tools/dev-server.js` runs the same rules in
  memory; use localhost and 127.0.0.1 as two pretend devices.
- **Backup reminder:** after three days of play without a backup, or six since the last one,
  Parents says so and its button gets a small dot. Children see no words about it.
- Tests: test/family-merge.js, test/family-sync.js.

## Division in the realms — 0.61 beta (testing)

- **Turnarounds:** after High Pass's first star, a realm's known facts come back as division
  ("Turn it around. What times 6 makes 42?"). Two at the end of each Fact Trail round, two of
  the questions in Practice, three in Mixed Mayhem.
- Missed and due division facts come first (public/turnaround.js). Only multiplication the
  child already knows is used.
- They never count toward any star or check a trail fact, and never appear in lessons, Realm
  Challenges or guardian encounters. A miss updates division memory only.
- Tests: test/turnaround.js.

## Division in Parents — 0.60 beta (testing)

- **Division facts:** Parents → More about their learning shows ÷2 to ÷12 as a grid, with a
  mark as well as a colour. Tap a square for its record, next review and fact family.
- A star means right after a gap of two weeks or more. A miss in the last three tries shows "!".
  The rules are `DivisionMemory.level`; the grid only reads `state.division`.
- Tests: test/division-grid.js.

## Practice loads and readiness — 0.59 beta (testing)

- **Practice loads:** after two stars at a stop, the keeper offers a load of eight quick
  division questions: one that leans on a multiplication fact, then seven typed alone. Facts
  come from restored realms, with missed and due facts first.
- **Opening the next stop:** two loads or more, on two different days, with 8 of the last 10
  right first time. `RiverQuest.current` uses it; the numbers are `NEED` in
  public/practice-loads.js. A trail that was already open stays open.
- **When it is hard:** a missed fact is shown in equal groups with its whole fact family,
  comes back with pictures in the same load, and is asked alone in the next. After a hard
  load the next starts with pictures. After two loads in a day the keeper suggests a rest.
  Nothing else in the game waits for it.
- **Kept in** `state.river.loads`, merged across shared devices. The first two loads a day
  pay 4 gems. Parents shows progress for each stop.
- Tests: test/practice-loads.js.

## The first valley — 0.57 beta (testing)

- **Timber Yard** (Bo) asks "how many groups?" and **Splitwheel Mill** (Millie) asks both
  questions and has the child decide which one a story is asking. Both are three-star stops
  like High Pass: learn, restore, then two runs on different days.
- **One engine:** public/worksite.js runs any stop from a list of steps (deal, pack, spot,
  proof, which, solve). Screens: worksite-ui.js. Scenes, keepers and supplies:
  worksite-art.js. High Pass keeps its own rules.
- **Camp rewards:** yard 2 stars doubles depot wood (8), 3 stars doubles stone (4). Mill
  2 stars earns the second wheel; 3 stars gives it a golden rim and 12 planks per order.
- **Older saves:** a stop finished under the earlier rules starts at two stars.
- Tests: test/worksite.js, test/river-quest.js.

## The pass opens early — 0.56 beta (testing)

- High Pass opens once Ten City, Double River and High-Five Harbor are restored, through a
  "High Pass" door on the map, the realm list, and a once-a-day offer on the main button.
- Every question uses a fact from a restored realm. The list is updated only between
  deliveries, never while a load is on the table (`pass.known`).
- After the first star, each later realm sends one delivery of three loads that divide by
  its number (`pass.done`), for 5 gems.
- Timber Yard and Splitwheel wait for Triple Jungle and Squarestone Valley.
- Tests: test/early-pass.js.

## One brain — 0.55 beta (testing)

- **Division memory:** public/division-memory.js schedules each division fact on the same
  1 to 60 day gaps as multiplication, stored as `state.division`. 24 ÷ 3 and 24 ÷ 8 are
  separate. Only answers typed without help are scheduled. Missing a division question no
  longer marks the multiplication fact as forgotten.
- **Warm-ups mix both.** When both are due, a warm-up has at least one of each.
- **The main button** puts due facts first, then today's building, then the adventure.
  Mount Twelve comes before the Divided Kingdom ("Not today" skips it), and third stars in
  the valley are offered on days they can move forward.
- **Grown-ups:** the page opens on three plain sentences and two questions for dinner
  (public/family-note.js). Detail and housekeeping are folded into two sections.
- Tests: test/one-brain.js.

## Built, not typed — 0.53 beta (testing)

- **Guardian orders:** today's guardian request is now an exact garden bed, such as
  "6 rows of 4", from the realm the child is learning and a fact not yet secure (2 to 6
  in each row). "Build it with Buzz" hops to a clear spot in Willow Fields (the home
  meadow if needed); the guardian brings the seed plots. Each tap plants one whole row,
  with a running skip-count (4, 8, 12 …). The finished bed asks "how many?", and the right
  count delivers the order (+10 gems), records the fact as answered on their own, and the
  bed blooms like any counted bed. Rules: `order-start`, `order-row`, `orderSpot`,
  `orderRows` in public/camp-v2.js; the bed in progress is saved as `order`.
- **The first minute:** a brand-new explorer starts in Willowbrook with Poof's 2 × 3
  garden. Planting two rows and counting six shows "2 × 3 = 6: that is multiplying", then
  "Meet Poof" opens the ×0 lesson. Poof's lesson is still one tap away on the welcome card.
- **No 3D graphics:** the order, first-garden, count and Today cards now stay open when
  the camp falls back to its no-graphics mode, so the flow works there too.
- The map's Build button names the order ("Buzz needs 6 rows of 4").
- Tests: test/camp-orders.js.

## One button, one finish line — 0.52 beta (testing)

- **Today's expedition:** a strip above the map's one button shows three steps: Remember
  (a warm-up of facts from earlier days, or clear when fewer than 3 are due), Learn (one
  finished learning round) and Build (a visit to Willowbrook). After a learning round the
  button becomes "Build in Willowbrook" ("Keep learning" skips it). Three steps done shows
  "Done for today!" once, and the button still offers more. Rules: public/expedition.js;
  stored as `journey.today`.
- **Realm page:** opens on the one recommended step; stars, Fact Trail, collection and the
  four modes are folded under "More in this realm".
- **Read aloud:** lesson prompts, word problems and hints are spoken with the device's own
  voice, and a speaker button repeats them. Parents > Preferences > "Read aloud" turns the
  automatic reading off. No voice on the device: buttons are not drawn. public/narrate.js.
- **Hints name the slip:** a wrong answer is diagnosed before the general strategy: one
  group short or over, adding instead of multiplying, swapped digits, a neighbouring fact,
  a zero or tens slip, a near miss, and division guesses checked by multiplying.
  public/mistakes.js.
- Tests: test/session.js.

## Clearer lessons — 0.51 beta (testing)

A wording pass over every realm lesson, the ×0 and ×9 lessons, the realm tips and hints,
and the guardian introductions. The math and the lesson steps are unchanged.
- Plain words for children: "trick" and "number sentence" instead of "strategy" and
  "equation", "Now pick your own number" instead of "Your amount. Your model."
- Plan questions ask about the objects on screen ("Six racks is five racks and how many
  more?") instead of abstract group counts ("Split six groups into five groups and…").
- ×10 is rewritten around bundles: "take one cell from every row to make a bundle of ten";
  "the digits move one place left" is replaced by "ten groups of 7 is seven tens, 70".
- ×11 no longer uses "10n + n"; ×12 says "ten groups plus two more groups", not "plus double".
- Every "big idea" at the end of a lesson now has one worked example with 4 in each group
  (4 is always shown during the lesson, so the checks never ask it).
- Help after a wrong answer points to the next step without giving the answer away.

## Willowbrook, getting around and worn in — 0.49 / 0.50 beta (testing)

- **Camps survive a redrawn village:** if an update moves a building area, anything left
  standing outside open land goes back into the backpack with a short note, instead of
  the camp going to the recovery screen. A lost explorer or a broken camera view is
  reset the same way. The camp as it was is kept in `campRehomed`. Anything else damaged
  still goes to recovery.
- **Arrivals (0.49):** a signpost hop lands a few steps short and you walk up to the
  place (not in calm mode). At the Guardian Grove, the guardians who live there come out
  to the arch to meet you, then go home.
- **The day's visitor** walks from the grove along the grove road, the high street and
  over Willow Bridge to the Story Stones.
- **The river:** a footpath from Maple Hollow to Willow Bridge, a bank path past the
  fishing landing, a pebble beach and bench by the landing, and a second footbridge
  downstream that joins the mill lane.
- **Worn in (0.50):** grass wears into a trail where the child walks. Each grass cell
  counts once a visit (never on roads), shows after 3 visits and deepens up to 11+.
  Stored as `worn` (at most 400 cells).
- **Sound follows place:** the river rushes and plips, the village chatters, the grove is
  hushed with more birdsong, and bees hum over Willow Fields (not in winter). Calm mode
  still silences the soundscape.
- Tests: test/camp-getting-around.js.

## Willowbrook, 3D friends and Willow Fields — 0.48 beta (testing)

- **Guardians move in:** the flat creature pictures are gone from the camp. A Creature
  Cottage becomes the home of a guardian from a restored realm (newest first, up to 5),
  who walks the clearing as the same inked 3D model as in the Sanctuary Grove. While
  they live at camp, their grove home stands empty. Fact creatures stay in the Field
  Guide and the Journal team list.
- **Willow Fields:** the big meadow across the grove road from the market (14 × 12),
  hedged, with furrows either side of a mown path, a field gate onto the grove road, a
  scarecrow and a tool shed, and open from the start. The strip by the fountain stays meadow. Garden
  beds, apple trees and beehives can still go anywhere; when placing one outside the
  fields, "🌾 Plant in Willow Fields: more room" hops there with it.
- Tests: test/camp-fields.js.

## Willowbrook, come back tomorrow — 0.47 beta (testing)

Gentle reasons to return, with nothing lost for staying away: nothing withers or decays.
- **Gardens that grow:** a garden bed blooms the day it is counted and is ready to
  harvest from the next day (pumpkins and cabbages). Harvesting pays about a quarter of
  the bed's size in gems (at least 2) and replants it. A bed left for weeks is simply
  still ready.
- **Apple trees and beehives:** pick apples (3 gems) or collect honey (4 gems) once a
  day by walking to them; apples and buzzing bees show when they are ready. Every camp
  is given one apple tree; beehives unlock at 4 families.
- **"Today at camp":** the first visit each day opens a card with what is ready to
  harvest (and a "Harvest everything" button), today's visitor, the guardian's request,
  the village jobs left, and one idea.
- **Creature Cottages:** every camp is given one. Each cottage becomes the home of a
  companion from the expedition team (or a visiting guardian), with their name on a
  sign; they visit it often and rest there at night.

## Willowbrook, the sanctuary — 0.46 beta (testing)

- **A threshold, not a fence:** the Guardian Grove's iron railings are gone. Its edge is
  a ring of old trees and mossy boulders, and the way in is the flowered arch, lit by two
  lanterns. (It still has one way in, so walking routes are unchanged.)
- **Homes that suit each realm:** Poof's glowing lantern stone and mist, the bunny's
  burrow, the fox's den of rocks and a fallen log, hollow trees for the monkey and owl, a
  perch tree for the parrot, pools for the turtle and frog (with lily pads), a flower
  meadow and hive for the bee, rock dens for the wolf and dragon (with embers), ice for
  the penguin, and a gear shrine for the robot.
- **No empty beds:** a guardian not yet earned is marked only by a quiet stone with its
  number; its home appears when the realm is restored.
- **A path through your adventure:** a footpath loops past every home in the order the
  realms were travelled, with a spur to the heart of the grove: a great old tree beside a
  little spring. When all thirteen guardians are home, the heart tree glows gold.
- **Guardians with lives:** each now and then strolls to the heart tree and back (they
  stay home in calm mode).

## Willowbrook, a village in its place — 0.45 beta (testing)

- **Buildings where they make sense:** the watermill now stands on the river bank with
  its wheel turning in the water, reached by the riverside path; the Willow Inn greets
  travellers at the bridge end of the high street. Their villagers moved with them.
- **Boundaries and gardens:** hedges line Rose Lane beside the two build plots, with gaps
  to walk in; the inn's old plot is a walled kitchen garden; the houses have back gardens
  and a washing line.
- **A woodland edge:** where the village meets the wood, the trees open into meadow with
  wildflowers and fallen logs (never on a child's build plot; old saves stay valid).
- **A landmark at the end of a view:** the Meeting Oak, with a ring bench, closes the view
  up the cut lane.
- **The time of day:** market goods are out in the morning and day and packed away at
  dusk; lamps glow in the evening; villagers go indoors at night, and the strollers walk
  round the green.

## Willowbrook, roads with a shape — 0.44 beta (testing)

- **Roads drawn as curves:** every road is now a smooth curve that follows the land,
  filled into the grid underneath for walking. A 3-wide cobbled high street runs from
  Willow Bridge along the shopfronts to a new village green; a crescent lane sweeps past
  the library and workshop; a lane cuts between the store and bakery; a footpath follows
  the river to the mill; Rose Lane runs between the two build plots to the houses and the
  fountain garden; and a winding trail replaces the stepped path to the Guardian Grove.
- **Drawn to belong:** roads are ribbons that follow the ground, with a soft, uneven
  grass verge, a stone kerb on the high street, rounded ends, and worn stones on paths.
  Lamps stand along the high street and grove road.
- **A village green** on the high street: a draped lawn ringed with flowers, the well,
  the market stalls (the old Market Square moved here) and shade trees.
- **Buildings face their streets:** the Town Hall now faces the high street and the houses
  turn to face Rose Lane, with a slight, lived-in angle. Every door has a step onto a road.
- **Saves stay safe:** trees along the new roads step aside but stay in the forest list,
  so a save that cleared one of them remains valid; build plots are never paved.
- The unfinished "Come back tomorrow" items (apple tree, beehive, Creature Cottage) are
  parked out of the catalogue until they have models and screens; a backpack that
  already holds one stays valid.

## Willowbrook, a village with a heart — 0.43 beta (testing)

- **Every building says what it is:** lettered signs (Mara's Supply, Honeycrust Bakery,
  Library, The Willow Inn, Tink's Workshop, Town Hall, Watermill) and something of
  each trade outside: the bakery's brick oven and bread, the library's books, the
  inn's hanging sign, lantern and barrels, the workshop's anvil and tools, logs at the
  mill, flower boxes on the houses.
- **People:** Mara, Bram the baker, Wren the librarian, Old Oak the innkeeper, Tink the
  tinker and Millie the miller stand at their doors, each with a new line each day.
  Tap a villager or a building to visit.
- **Jobs that use the math:** Bram's baking order ("4 trays of 9", equal groups, 6
  gems) and Millie's fair shares ("28 logs, 4 stacks: how many in each?", division,
  5 wood), once per learning adventure each, alongside Mara's orders.
- **The library** keeps the fact garden album (every array or deck fact you have
  counted, out of 66) and pins your three newest postcards on the wall.
- **The inn's notice board** shows the guardian's request, today's visitor and what
  jobs are left; **the workshop** opens home upgrades.
- **Quick travel:** a signpost at the edge of camp hops you anywhere in Willowbrook.

## Willowbrook, a living camp — 0.42 beta (testing)

- **Companions live there:** up to three creatures from the expedition team (or, until
  a team is chosen, guardians from restored realms) walk the clearing as inked
  sprites, visiting the fire, gardens, decks and keepsakes. At night, or in calm mode,
  they gather round the campfire.
- **The camp reacts:** building something makes nearby companions hop over to look,
  with a burst of sparkles; butterflies visit counted gardens; lanterns glow at dusk.
- **Your camp's name:** name it in the Journal (up to 24 letters, any language); the
  name appears in the header and on a lettered welcome sign by the path.
- **Postcards:** "Take a postcard of my camp" frames the current view on paper with
  the name, date and season. Save the picture, or share it where the device supports
  sharing files.
- **Sound:** a soft thunk and sparkle when building, a chime for a new fact, coins
  for Mara's orders (with the Sound setting). The woodland soundscape (Journal ›
  Camp sounds, or Parents) now plays in Willowbrook, with an occasional bird.

## Willowbrook, build with math — 0.41 beta (testing)

- **Garden beds are arrays:** new Seed Plots (1 gem; every camp gets 12 plus 6 deck
  boards once). Lay them out in a full rectangle and the camp asks "3 rows of 4: how
  many seed plots did you build?" A miss shows the rows with running totals (4, 8, …)
  and leaves the last one for the child. A right answer makes the bed bloom in the
  season's colours with a signpost of the fact ("3 × 4 = 12"), and pays 3 gems the
  first time the camp learns that fact. Answers count as camp reviews.
- **Decks are areas:** the same for rectangles of deck boards ("2 rows of 2 deck
  squares"). Decks now cost 2 gems and no wood.
- **Mara's orders:** the supply store offers two orders per learning adventure, one
  fact as equal groups ("4 crates of 3 apples"), drawn as crates; each pays 5 gems
  and 2 wood.
- **Guardian requests:** one resident guardian a day asks for something shaped by
  its family: "a garden bed with 7 rows" (×7), one long row (×1), a resting deck
  (×0). The Journal shows it and lets you deliver it for 10 gems.
- Gardens and buildings keep to their own ground; the arrival card has a close button.

## Willowbrook, one world — 0.40 beta (testing)

- **One wallet:** the 💎 in the header is the only gem balance, and the camp spends it.
  Daily quests, welcome-back gifts and realm stars are now spendable at camp. The
  first time, a camp that kept its own balance merges by taking the larger of the two
  (never the sum). A brand-new camp starts with a one-time 30-gem welcome gift.
- **Progress shows up at camp:** every restored family sends its signature build as
  a free, ready-to-place kit (cottage at 9, keep at 11, and so on), retroactively
  for families already restored. Realm keepsakes walk to a trophy garden around the
  Story Stones by themselves (ones already in a backpack move there once). A "New
  things for your camp!" card announces what arrived.
- **Prices:** stone eased (cottage 20, keep 34, walls 3), a finished round brings 4
  stone once three realms are restored, and a river trip brings 6.
- **A calmer screen:** turning the camera only appears while building, touch screens
  pinch to zoom (no ± buttons), the sky switch moved to Journal settings, and the
  walking hint shows only for the first few visits.
- **Drawn like the map:** the 3D camp passes through an ink pass (camp-ink.js):
  pen lines from depth and tone with uneven pressure, quieter, warmer colour, and
  paper grain. The ground is painted paper instead of faceted tiles, and foliage and
  ground follow the map's season (gold now; blossom, bare and snowy in turn). Low
  power skips the ink pass.

## One hand-drawn map — 0.39 beta (testing)

- **Landmarks drawn in the same hand as the land:** bridges, the lighthouse, the
  harbour and its boats, Twin Towers and every realm landmark are now baked into
  the painted paper (chart-bake.js). They're rasterised once, then redrawn with
  lines that wander slightly, pigment that catches the paper's grain, hatched
  mid-tones, and colours held between sepia ink and the paper, so they match the
  trees and rivers in both colour and Pencil. Smoke, flags, water, lights,
  travellers and lettering stay live on top. Each set of landmarks is baked once
  (a fraction of a second) and cached offline; a newly restored landmark stays
  live for its reveal and is baked on the next visit.
- **Eight Ice Caves:** now a cave mouth cut into the foot of its own ice
  mountain, with the Long Glacier redrawn as a tapering tongue of ice (ogives,
  crevasses, moraines) that curves down off the mountain to the river's source.
- **Room above the summit:** the map continues past its top edge into open paper
  (400 chart units), so you can scroll up past Mount Twelve. The land fades
  softly into it, with a far range sketched in, clouds, the chart's title, and
  pencilled notes about the view from the top.

## Pencil map — 0.38.1 beta (testing)

- A **Pencil** button beside the map's zoom buttons shows the whole hand-drawn
  chart in graphite, the way undiscovered land looks, with no colour. The night
  lights still glow warm, and the realm buttons and route keep their colour. The
  choice is remembered for each climber; tap again for colour.

## The map as an object — 0.38 beta (testing)

- **Seasons:** the chart is painted in the season of the real calendar: blossom
  and meadow flowers in spring, green in summer, gold and russet woods in autumn,
  snow on the ground, trees and pines in winter, with the fen pools frozen. Each
  season is cached separately, so the chart repaints once when the season turns.
- **A made thing:** a neatline border with a graduated band and league numbers,
  gilded corner marks, a scale bar in leagues, fold creases, worn corners, a tea
  ring, and pencilled notes from an earlier traveller in four places.
- **Willowbrook on the map:** the child's camp (tents, campfire, pennant, willows)
  stands west of Ashford; tapping it opens the camp.
- **Map key:** a Key button beside the zoom buttons explains the symbols (bridge,
  ford, ferry, milestone, inn, village, mill, mine, spring, parchment, gold leaf,
  camp).

## Water and wild — 0.37 beta (testing)

- **Water that behaves like water:** Sevenfold Falls tumbles down seven drops where
  the Long River leaves the high country (a smaller fall at the glacier snout);
  springs mark where Mill Beck, Fern Brook and the Dry Wash rise; Heron Isle and
  Otter Rock stand in Sounding Lake, which carries depth soundings like a pilot's
  chart; the upper river breaks over rapids at The Churn; and the Lower Weir spans
  the river below Double River.
- **Life:** sheep and cattle graze the Midlands pastures, deer stand at the wood's
  edge, travellers and a pony cart walk the roads, a rowing boat crosses to Heron
  Isle, fish leap in the lake, and geese pass over. Moving things rest in Calm mode
  and at night.

## A lived-in land — 0.36 beta (testing)

The hand-drawn map now has ordinary life between the realms:
- **Places:** the market town of Ashford (church, square and well), the villages
  of Millbrook, Stonecross and Fernhollow, Greenhollow's stilt huts in the
  jungle, four farms with barns, haystacks and hedged fields, three inns with
  signboards (The Twelve Bells, The Crooked Gear, The Fen Lantern), two
  watermills with wheels, Glimmer Mine, the Old Quarry, an orchard, sheep folds,
  a woodcutters' camp and the ring of Twelve Oaks.
- **Roads with meaning:** lanes join every place to the road (with plank
  footbridges over Fern Brook), signposts point the way at four crossroads, and
  roads leave the map toward the Coast Kingdoms, the Salt Road, the High Passes
  and the Sunrise Road.
- **Names everywhere, lettered like a real chart:** towns in bold small capitals,
  villages in small capitals, hamlets and bridges in italics, water in blue
  italics, regions spread wide (The Midlands, The High Country, The Lowlands),
  with number-themed treats to find.
- Every settlement's chimney smokes, and its windows light at night.

## Mountains that rise out of the ground — 0.35.2 beta (testing)

Every peak, hill and mesa is now drawn on its own sheet whose foot fades into
the chart before it is laid down, with a soft shadow and fall-lines running out
onto the plain, so they rise from the relief instead of standing on a ruled
line. Peaks, hills and mesas keep their whole outline, not just their foot, off
every realm landmark (Storm Peak's refuge was being crossed by a neighbour).
"The Long River" and "Sunscorch Waste" are lettered on clear ground.

## Zooming out recentres the map — 0.35.1 beta (testing)

Zooming out now glides the map back to the middle: how far it sits off-centre
shrinks in step with the zoom, so it is exactly centred by the time it is back to
normal size (before, sliding right and zooming out left it stuck off-centre). A
pinch that ends just above normal size settles at exactly 1×.

## Learning in the chart's own hand, and pinch-to-zoom — 0.35 beta (testing)

On the hand-drawn map, the old on-map details are redrawn in the chart's style
(the painted map keeps its originals):
- **Unexplored realms are blank parchment**, marked "Uncharted" with a
  surveyor's faint marks. The map now goes blank → pencil → ink and colour.
- **Fact Trails are milestones:** thirteen along the road out of each open realm,
  a pencil outline until the fact is checked, then an inked stone with a gold cap.
- **Three stars gild the realm:** its name label turns to shimmering gold leaf and
  a gold-leaf compass star is inked beside its landmark.
- **The summit:** gold-leaf rays around Mount Twelve once every realm is restored;
  a flag and fireworks when it is conquered.
- **A signed cartouche:** "A Chart of the Twelve Realms — surveyed by …" waits in
  pencil and is inked, signed with the child's name and sealed when the summit
  is conquered.
- **Pinch-to-zoom** (up to 2.6×) on phones and tablets, ctrl/⌘ + scroll or trackpad
  pinch on laptops, and − / + buttons. The map grows while realm buttons keep
  their size; the chart redraws itself sharper after a large zoom.

## Landmarks set into the land, and a surveyor's topography — 0.34.3 beta (testing)

Ten City and the Nine Ninja Temple now rise on low hills in the map itself, so
the painted relief, hill shading and contours wrap around them, and a road runs
from each gate down to its realm. Ten City's walls fall to a grassy bank and a
moat that wraps the corner towers, crossed by a drawbridge; the temple stands on
a stone terrace with earth slopes and a grand stair between stone lanterns. Both
sit on hillsides hatched like the chart's own slopes. Across the whole map a
contour runs every 25 units of height, every fourth an index contour lettered
with its height, and the lowlands gently undulate so meadows carry contours too.

## One style for every landmark — 0.34.2 beta (testing)

A style review against the painted chart's own rules: one three-quarter
viewpoint lit from the upper left, watercolour ground (soft feathered patches,
never hard outlined shapes), muted chart pigments, and trees drawn the chart's
way (scalloped, inked lobes). One Woods' nursery was rebuilt from a flat plan
into a walled garden in perspective with standing walls and coping, an open
gate, raised timber beds planted by row, a glasshouse, a shed and apple trees.
Ten City and Stone Valley now stand on soft ground, Triple Jungle's canopies
match the painted jungle, Storm Peak's refuge sits on a ragged snow-capped
knoll, and the ice cave rests on a snow drift.

## Landmarks in detail — 0.34.1 beta (testing)

Every realm landmark was rebuilt at the level of the Double River ship and
cottages: coursed masonry, scalloped shingles, planked decks and rigging,
shuttered windows, people and animals, and more work in progress at the
foundation stage. Highlights: Ten City's clock tower stands at ten o'clock;
the harbor has a jib crane, drying nets and a keeper's cottage; the Stone
Valley henge is a true four-by-four square in perspective with gateways and an
altar; the temple has a koi pond, stone lanterns and falling blossom; the sun
engine has a riveted boiler, gauges and a segmented mirror; the refuge has a
snow-laden roof, woodpile, bell and a burning beacon. The causeway now crosses
the fen pool with a heron and a moored punt.

## Realm landmarks on the hand-drawn map — 0.31–0.34 beta (testing)

Every realm now has its own landmark on the hand-drawn map, drawn in five
stages (ruins, foundation, walls, restored, celebrated). Restored places come
alive, and at night their windows and lanterns glow above the darkened map.
- **0.31:** Zero Marsh's lantern causeway (the fen mist thins as it is
  restored; fireflies; floating lanterns), One Woods' walled nursery with its
  glasshouse and flower beds, Ten City's walls and power station with its
  glowing "10" orb, street lamps and chimney smoke.
- **0.32:** High-Five Harbor's piers with five moored boats and a lighthouse
  whose beam sweeps the lake at night; Twin Towers rebuilt and joined by a sky
  bridge; Triple Jungle's canopy walkway between three giant trees.
- **0.33:** Stone Valley's four-by-four square of standing stones capped into
  trilithons with glowing runes; the Nine Ninja Temple's courtyard with ten
  hooks and nine lanterns lit; Six Circuit's sun engine, five small gears and
  one great wheel turning.
- **0.34:** Dozen Desert's oasis with ten palms and two more; Eight Ice Caves'
  crystal passage, crystals doubling around a glowing mouth (an aurora at three
  stars); Seven Storm Peak's refuge with its beacon, the storm clearing to a
  rainbow when celebrated.

Each landmark sits beside its realm, clear of the realm button, label and
climber, and within the part of the map a phone shows. `test/chart-gallery.html`
can show every landmark at any stage, by day or night.

## The hand-drawn map — 0.30 beta (testing)

- **A map drawn by the app itself:** a cartographer's chart painted in code:
  watercolour washes with relief shading, engraved water lines, contours, and
  thousands of individually drawn trees, peaks, dunes, reeds and cottages. Every
  realm keeps its exact position; the route and buttons sit on top unchanged.
- **Pencil becomes ink:** unexplored country is a warm pencil sketch. Each realm
  inks outward as it is begun, restored and completed (the same stages as its
  painted scene), with a spreading-ink moment when a realm is newly restored.
- **One road through the world:** thirteen named roads join the realms in play
  order (Fen Road, Woodland Way, Crossing Road … High Pass, Summit Stair). They
  cross water only on a drawn bridge, stepping-stone ford or the island ferry,
  pass through villages and waystations, and climb Mount Twelve by switchbacks.
  On the hand-drawn map the dotted progress route walks this road.
- **Double River finished first:** the twin crossing is rebuilt stone by stone,
  lamps light at night, the mill turns and teal-and-gold banners fly at three stars.
- **Phones first:** painted once per device in a worker, saved in the browser's
  cache (about 2 MB), then only a small ink mask changes. Off by default: turn on
  **Parents → Hand-drawn map (testing)**. `test/chart-gallery.html` previews the
  chart outside the app (serve the repo root).

## Devices, returns, variety and camp depth — 0.27 beta

- **Device testing:** Parents includes a read-only device report. The camp
  measures its own frame pacing and offers low power when it runs slowly. See
  [DEVICE-AND-PILOT-PLAN.md](DEVICE-AND-PILOT-PLAN.md) for the device pass and
  the ×4/×7 child pilot.
- **Coming back:** later days open with an optional warm-up of due facts, then a
  Fact Trail from an earlier adventure. Both can be skipped for the day. Round
  outcomes live in `rounds.js`. Parents asks a grown-up question first and shows
  independent, supported and remembered-later evidence separately.
- **Lesson variety:** each strategy group has its own planning decision before
  the prediction, plus an optional "another way" link between strategies. A
  child who already knows a related strategy can jump straight to planning.
- **Camp:** river stones join fishing as river trips, stone income starts at
  three realms, new homes get a moving-in moment, restored realms raise pennants
  at camp, and each project suggests one small idea for today.

## Every answer counts — 0.23 beta

This release makes independent evidence trustworthy and each lesson step a real
decision. `learning-items.js` chooses check items from amounts the child has not
just seen, reverses one item and never repeats a set on retry. Lessons use a
varied 6–8 prediction amount, predictions that are not printed in their own
question, and a required build-and-total with the child's own amount. Guardian
encounters have no hearts; misses bring fresh facts and five misses pause kindly.
Results show one next step. Passing a starting check earns star 1. Camp wood and
stone come from the world rather than the store, and gathering uses two due
facts. The adventure map ships as a 470 KB WebP (was a 3.4 MB PNG), and the
legacy camp background is no longer part of the install download.

## Deployment

Connected to Netlify via GitHub. Pushes to `main` deploy automatically.

- Publish directory: `public`
- Build command: none
- Environment variables: none

## Updating the game — read before you push

Times Quest checks at launch, when the app returns to the foreground and when
the connection comes back. A completed update can restart the game on the title
screen after a successful save. During play it waits for a return to the title
or an explicit **Update** in Quest Notes or **Update now** in Parents.

In **Parents → App updates**, check for a release or repair the current build.
Repair fetches fresh game and 3D camp files as a batch, then clears generated
map paper so the game can redraw it. Profiles and saves stay in place.
For a Home Screen copy on an older release, open that copy online and use
**Quest Notes → Update** once. Avoid deleting the app or clearing site data.

For each public release, increment the number in both `public/sw.js`
(`times-quest-vNNN`) and the `app-build` meta tag in `public/index.html`
(`vNNN`). Run `npm test` before publishing. The installer checks the two
identifiers match. Verify the deployed title screen and hosted `sw.js`
show the intended build. A local edit alone cannot update installed devices.
Give changed optional artwork a new URL so previously downloaded files
can remain available offline across releases.

If a new file is required for the first offline screen, add it to `CORE` in
`sw.js`. Add other artwork to `OPTIONAL`; the app warms those files in small,
failure-safe batches after first paint and also caches them when visited.

## Where progress is saved

Progress lives in the device's `localStorage`. It survives closing the app and
going offline, but it is per-device and per-browser — a different tablet starts
fresh. Clearing site data erases progress. The Parents tab has a manual reset.

Each child has a stable profile ID and a separate `localStorage` save. The app
can rebuild a damaged profile index from those save slots, but clearing site
data still erases all local progress, so use the Parents-tab backup for safety.

The Parents tab now offers a **Protected family backup**. It packages every
climber into one `.tqbackup` file, encrypts it in the browser with a parent
passphrase, and opens the device share sheet (or downloads the file) so the
parent can save it to Files, iCloud Drive, Google Drive, or another location.
Times Quest does not upload the file or passphrase to its own server. Restoring
one of these files validates it first, then replaces the complete set of local
family profiles after an explicit warning. See [`CLOUD-BACKUP.md`](CLOUD-BACKUP.md)
for the privacy boundary, recovery rules, and hosted-account decision gates.

## Installing on a device

**Android / Chrome:** open the URL — an install banner appears at the top of
the map, or use the Chrome menu → *Add to Home screen*.

**iPad / iPhone (Safari):** open the URL, tap **Share**, then **Add to Home
Screen**. iOS does not show automatic install prompts, so the in-app banner
won't appear there — the Share method is the official path.

After installing, the app works fully offline.

## All-access testing profile

To inspect late-game worlds and camp upgrades without changing a real child's
progress, create a new profile with the exact name **Summit Tester**. The game
turns that profile into an isolated QA save with all 39 stars, every realm and
camp blueprint unlocked, 99,999 gems, and extra repeatable path/deck inventory.
Deleting or resetting that profile does not affect the other child profiles.

Base Camp opens as a scene-first panoramic world on phones and tablets. Swipe
left or right to explore, use the target button to return to the climber, and use
the six-action bottom dock for Build, Paths, Treasures, Climber, Scenery, and
the replayable Siege.
Decorating tools rise over the world as compact trays instead of shrinking it.

The **Scenery** tray includes four compatible environments: Mountain Dusk,
Alpine Morning, Autumn Ridge, and Moonlit Meadow. They all share the same 24 × 8
placement plane, so changing scenery never moves camp items. Existing 12 × 8
camps migrate into the center of the wider clearing automatically.

The Field Guide contains 40 stable Fact Monster designs. A caught creature can
be invited to Base Camp, with up to six favorites living in the scene at once.

### Camp 2 world refinement (0.16)

Camp building territory is doubled, town roads now connect to each entrance, and Guardian Grove sits beyond a woodland trail inside its own decorative fence. Buildings have side/rear detail and the valley has forest/mountain boundaries. Existing Camp 1 and Camp 2 saves are retained. See [CAMP-UPGRADE-STRATEGY.md](CAMP-UPGRADE-STRATEGY.md) for the review and validation.

### Guardian chapters and land visibility

All thirteen guardians now have guided discoveries. The twelve later chapters
use authored group transformations and illustrated restoration scenes. Camp 2
shows solid owned-land grids and dashed future parcels during exploration.
See [Guardian and land update](GUARDIAN-AND-LAND-UPDATE.md) for behaviour,
validation, and the earlier Camp 1 retirement proposal. The 0.19 transition is now described in [Camp recovery](CAMP-RECOVERY-REVIEW.md).
