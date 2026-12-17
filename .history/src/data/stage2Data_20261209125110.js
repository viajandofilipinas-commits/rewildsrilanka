import {
  DEMO_IMPACT_STATS,
  DONATION_ALLOCATIONS,
  DONATION_AMOUNTS,
  IMAGES,
  LATEST_UPDATES,
  VOLUNTEER_PROGRAMS,
} from './demoData';

export {
  DEMO_IMPACT_STATS,
  DONATION_ALLOCATIONS,
  DONATION_AMOUNTS,
  IMAGES,
  LATEST_UPDATES,
  VOLUNTEER_PROGRAMS,
};

export const CAMP_DAILY_RHYTHM = [
  {
    time: '06:30 – 08:00',
    title: 'Mountain Breakfast & Tool Briefing',
    detail: 'Locally prepared highland breakfast followed by weather check and slope safety orientation.',
  },
  {
    time: '08:00 – 12:00',
    title: 'Field Planting & Nursery Care',
    detail: 'Sapling transport, contour pit planting, mulching, weeding, or seed-bed potting at camp.',
  },
  {
    time: '12:30 – 14:30',
    title: 'Midday Meal & Rest',
    detail: 'Wholesome Sri Lankan rice and curry lunch with downtime during peak sun.',
  },
  {
    time: '14:30 – 17:00',
    title: 'Watershed Checks & Ecology Sessions',
    detail: 'Sapling survival logs, stream-bank observation, or community/school educational walks.',
  },
];

export const CAMP_FACILITIES = [
  {
    title: 'Basecamp Accommodation',
    detail: 'Simple, clean shared timber bunk rooms and seasonal tent platforms with mosquito netting.',
  },
  {
    title: 'Local Kitchen & Water',
    detail: 'Three fresh vegetarian-friendly local meals daily and filtered mountain spring water.',
  },
  {
    title: 'Nursery & Tool Shed',
    detail: 'On-site propagation beds, compost bays, and shared planting tools ready for every volunteer.',
  },
  {
    title: 'Planting Seasons',
    detail: 'Field planting peaks during monsoon windows; dry months focus on mulching and nursery prep.',
  },
];

export const STAGE2_PROJECTS = [
  {
    id: 'upper-ridge-corridor',
    name: 'Upper Ridge Cloud-Forest Corridor',
    location: 'North Ridge Section · 1,350–1,520 m elevation (Demo)',
    status: 'Active',
    treesPlanted: 6420,
    targetTrees: 10000,
    area: '8.5 ha',
    progress: 64,
    startDate: 'March 2025 (Demo)',
    volunteersCount: 112,
    species: ['Syzygium spp.', 'Calophyllum walkeri', 'Rhododendron arboreum', 'Michelia nilagirica'],
    image: IMAGES.projectRidge,
    additionalImages: [
      {
        src: IMAGES.projectRidge,
        caption: 'Staked native saplings establishing along the windward ridge (placeholder visual).',
      },
      {
        src: IMAGES.heroMountain,
        caption: 'Adjacent cloud-forest canopy remnant targeted for corridor reconnection.',
      },
      {
        src: IMAGES.volunteersPlanting,
        caption: 'Volunteer planting team mulching young ridge saplings.',
      },
    ],
    shortDescription:
      'Reconnecting fragmented montane forest patches along exposed high-elevation ridges using wind-tolerant native saplings.',
    fullDescription:
      'Exposed mountain ridges suffer the harshest wind, sun, and topsoil erosion once original cloud-forest canopy is lost. This section uses dense clusters of hardy pioneer and mid-canopy highland species staked with locally cut bamboo and heavily mulched with cut invasive grass to protect soil moisture through dry spells.',
    objectives: [
      'Stabilize steep eroded slopes before monsoon rains.',
      'Re-establish wildlife movement corridors between upper forest remnants.',
      'Maintain 85%+ sapling survival through first-year mulching and weeding.',
    ],
    updates: [
      {
        date: 'Recent Field Log (Demo)',
        title: 'Bamboo windbreak staking completed across Upper Plot B',
        note: 'Volunteers reinforced 480 exposed saplings with biodegradable coir twine and grass mulch rings.',
      },
      {
        date: 'Prior Milestone (Demo)',
        title: '1,200 cloud-forest seedlings planted in early monsoon window',
        note: 'Mixed planting of Syzygium and Calophyllum spaced to mimic natural forest edge succession.',
      },
    ],
  },
  {
    id: 'headwater-stream-buffer',
    name: 'Headwater Stream & Riparian Buffer',
    location: 'West Valley Watershed · 1,050–1,180 m elevation (Demo)',
    status: 'In Progress',
    treesPlanted: 5180,
    targetTrees: 7000,
    area: '6.0 ha',
    progress: 74,
    startDate: 'January 2025 (Demo)',
    volunteersCount: 94,
    species: ['Terminalia arjuna', 'Madhuca longifolia', 'Native mountain bamboo', 'Cyathea tree ferns'],
    image: IMAGES.projectWatershed,
    additionalImages: [
      {
        src: IMAGES.projectWatershed,
        caption: 'Clear mountain stream flowing through recovering riparian ferns (placeholder visual).',
      },
      {
        src: IMAGES.aboutCamp,
        caption: 'Lower camp access trail connecting to the West Valley stream plots.',
      },
    ],
    shortDescription:
      'Protecting freshwater springs and restoring dense streamside vegetation that feeds downstream village water systems.',
    fullDescription:
      'Mountain headwaters depend on intact root networks and cool shaded stream banks to retain water year-round. In the West Valley Watershed, teams restore 20-meter vegetated buffers on both sides of seasonal and perennial tributaries, slowing storm runoff and filtering sediment before it reaches downstream agricultural valleys.',
    objectives: [
      'Reduce sediment runoff along 1.8 km of seasonal mountain streams.',
      'Establish shaded riparian canopy for endemic amphibians and aquatic life.',
      'Partner with neighboring communities for long-term watershed care.',
    ],
    updates: [
      {
        date: 'Recent Field Log (Demo)',
        title: '14 natural spring outlets mapped along West tributary',
        note: 'Priority exclusion zones marked so invasive clearing preserves sensitive wet-rock flora.',
      },
      {
        date: 'Prior Milestone (Demo)',
        title: 'Riparian bamboo stabilization along 400 m eroded bank',
        note: 'Deep-rooting native clump species planted to halt bank collapse during heavy rain.',
      },
    ],
  },
  {
    id: 'grassland-transition-zone',
    name: 'Degraded Grassland Transition Zone',
    location: 'East Slope Terrace · 1,120–1,280 m elevation (Demo)',
    status: 'Active',
    treesPlanted: 4650,
    targetTrees: 11000,
    area: '7.0 ha',
    progress: 42,
    startDate: 'July 2025 (Demo)',
    volunteersCount: 78,
    species: ['Macaranga indica', 'Litsea spp.', 'Cinnamomum verum', 'Ficus hispida'],
    image: IMAGES.volunteersPlanting,
    additionalImages: [
      {
        src: IMAGES.volunteersPlanting,
        caption: 'Visiting university and international volunteers planting pioneer nurse trees.',
      },
      {
        src: IMAGES.nurserySeedlings,
        caption: 'Pioneer saplings prepared in the basecamp shade house.',
      },
    ],
    shortDescription:
      'Converting invasive fire-prone grasslands back into diverse pioneer woodland with community and school volunteer teams.',
    fullDescription:
      'Tall invasive Mana grass creates dry fuel loads and outcompetes slow-growing forest seedlings. On the East Slope Terrace, volunteers cut firebreaks, turn the cut grass directly into thick mulch collars, and plant fast-growing native pioneer trees that shade out grass within 24–36 months.',
    objectives: [
      'Suppress invasive grasses through dense pioneer-species nurse planting.',
      'Create shaded microclimates for slower-growing climax forest trees.',
      'Host weekly educational field days for visiting schools and youth groups.',
    ],
    updates: [
      {
        date: 'Recent Field Log (Demo)',
        title: 'University ecology weekend cleared 0.8 ha contour firebreak',
        note: 'Twenty-two visiting students planted and mulched 390 pioneer saplings along terrace lines.',
      },
    ],
  },
  {
    id: 'native-nursery-expansion',
    name: 'Highland Seed Bank & Native Nursery Plot',
    location: 'Basecamp Terrace · Nursery Zone (Demo)',
    status: 'In Progress',
    treesPlanted: 2200,
    targetTrees: 6000,
    area: '2.5 ha',
    progress: 58,
    startDate: 'October 2025 (Demo)',
    volunteersCount: 44,
    species: ['25+ wild-collected highland native species'],
    image: IMAGES.nurserySeedlings,
    additionalImages: [
      {
        src: IMAGES.nurserySeedlings,
        caption: 'Biodegradable coir pots arranged under bamboo shade netting.',
      },
      {
        src: IMAGES.aboutCamp,
        caption: 'Basecamp nursery beds adjacent to volunteer rainwater tanks.',
      },
    ],
    shortDescription:
      'Propagating locally gathered wild seeds in biodegradable pots so every mountain section receives genetically adapted native stock.',
    fullDescription:
      'Successful mountain restoration starts months before planting day. Our basecamp nursery gathers fallen seeds from healthy nearby forest remnants, tests germination in raised beds, and raises saplings in biodegradable coir and woven bamboo containers—eliminating single-use plastic nursery bags from the mountain.',
    objectives: [
      'Scale seasonal nursery capacity from 8,000 to 20,000 seedlings.',
      'Eliminate single-use plastic polybags with coir and bamboo containers.',
      'Train volunteers in seed collection, germination, and hardening care.',
    ],
    updates: [
      {
        date: 'Recent Field Log (Demo)',
        title: '2,400 saplings entered outdoor sun-hardening phase',
        note: 'Shade netting opened incrementally to prepare root systems for ridge wind conditions.',
      },
    ],
  },
  {
    id: 'southern-escarpment-barrier',
    name: 'Southern Escarpment Erosion Barrier',
    location: 'South Boundary Slope · 1,240 m elevation (Demo)',
    status: 'Planning',
    treesPlanted: 480,
    targetTrees: 4500,
    area: '3.2 ha',
    progress: 18,
    startDate: 'Planned Next Season (Demo)',
    volunteersCount: 16,
    species: ['Artocarpus nobilis', 'Mesua ferrea', 'Vetiver contour strips', 'Native climbers'],
    image: IMAGES.heroMountain,
    additionalImages: [
      {
        src: IMAGES.heroMountain,
        caption: 'Surveyed southern boundary ridgeline prior to contour terracing.',
      },
      {
        src: IMAGES.projectRidge,
        caption: 'Reference restoration approach used on neighboring upper slopes.',
      },
    ],
    shortDescription:
      'Upcoming contour-planting and landslide-prevention buffer protecting steep southern boundary trails above village farmland.',
    fullDescription:
      'Currently in site survey and nursery stock preparation, the Southern Escarpment section targets steep gully edges vulnerable to heavy monsoon slips. Initial volunteer teams are establishing deep-rooting vetiver grass contour lines before introducing deep-taproot native hardwoods.',
    objectives: [
      'Map gully erosion hotspots before soil preparation.',
      'Establish contour vegetative strips to slow surface runoff.',
      'Prepare 4,000+ deep-rooting native saplings in camp nursery.',
    ],
    updates: [
      {
        date: 'Planning Log (Demo)',
        title: 'Baseline slope survey and soil test pits completed',
        note: 'Section ready for community review and initial wet-season contour marking.',
      },
    ],
  },
];

export const STAGE2_GALLERY_ITEMS = [
  {
    id: 'gal-1',
    category: 'Landscapes',
    section: 'North Ridge & Escarpment',
    title: 'Morning Mist Over Central Mountain Ridges',
    caption: 'High-elevation mist sustains the fragile cloud-forest ecosystem we work to reconnect.',
    image: IMAGES.heroMountain,
  },
  {
    id: 'gal-2',
    category: 'Volunteers',
    section: 'East Slope Terrace',
    title: 'Community Planting Morning on East Slope',
    caption: 'Visiting volunteers and local field staff planting pioneer native saplings.',
    image: IMAGES.volunteersPlanting,
  },
  {
    id: 'gal-3',
    category: 'Nursery',
    section: 'Basecamp Terrace',
    title: 'Biodegradable Coir Seedling Beds',
    caption: 'Healthy native highland saplings raised under bamboo shade netting before monsoon planting.',
    image: IMAGES.nurserySeedlings,
  },
  {
    id: 'gal-4',
    category: 'Camp',
    section: 'Basecamp Hub',
    title: 'Mountain Reforestation Basecamp',
    caption: 'Low-impact timber shelter serving as kitchen, briefing room, and tool depot.',
    image: IMAGES.aboutCamp,
  },
  {
    id: 'gal-5',
    category: 'Reforestation',
    section: 'North Ridge Section',
    title: 'Upper Ridge Protected Sapling Plot',
    caption: 'Young montane trees staked and mulched along an exposed highland ridge.',
    image: IMAGES.projectRidge,
  },
  {
    id: 'gal-6',
    category: 'Reforestation',
    section: 'West Valley Watershed',
    title: 'Recovering Mountain Stream Corridor',
    caption: 'Restored riparian fern and broadleaf cover protecting clear headwater flow.',
    image: IMAGES.projectWatershed,
  },
];

export const IMPACT_PILLARS = [
  {
    title: 'Survival Over Raw Counts',
    detail:
      'Every planted sapling is tracked by mountain section with follow-up mulching and weeding rather than counting one-day plantings alone.',
  },
  {
    title: '100% Native Biodiversity',
    detail:
      'Seeds are collected locally from surrounding highland forest remnants so planted groves support native birds, insects, and soil fungi.',
  },
  {
    title: 'Transparent Reporting',
    detail:
      'Section metrics are structured to connect directly to verified field logs so donors and volunteers can follow real progress.',
  },
];

