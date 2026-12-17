import heroMountain from '../assets/images/hero-mountain.jpg';
import aboutCamp from '../assets/images/about-camp.jpg';
import volunteersPlanting from '../assets/images/volunteers-planting.jpg';
import nurserySeedlings from '../assets/images/nursery-seedlings.jpg';
import projectRidge from '../assets/images/project-ridge.jpg';
import projectWatershed from '../assets/images/project-watershed.jpg';

export const IMAGES = {
  heroMountain,
  aboutCamp,
  volunteersPlanting,
  nurserySeedlings,
  projectRidge,
  projectWatershed,
};

export const DEMO_IMPACT_STATS = [
  {
    id: 'trees',
    value: '18,450',
    label: 'Native Trees Planted',
    note: 'Sample demonstration metric',
  },
  {
    id: 'projects',
    value: '04',
    label: 'Active Mountain Sections',
    note: 'Sample demonstration metric',
  },
  {
    id: 'volunteers',
    value: '320+',
    label: 'Volunteers Involved',
    note: 'Sample demonstration metric',
  },
  {
    id: 'hours',
    value: '6,800',
    label: 'Volunteer Field Hours',
    note: 'Sample demonstration metric',
  },
  {
    id: 'area',
    value: '24 ha',
    label: 'Restored Mountain Area',
    note: 'Sample demonstration metric',
  },
];

export const DEMO_PROJECTS = [
  {
    id: 'upper-ridge-corridor',
    name: 'Upper Ridge Cloud-Forest Corridor',
    location: 'North Ridge Section — Central Highlands',
    status: 'Active',
    treesPlanted: 6420,
    targetTrees: 10000,
    area: '8.5 ha',
    progress: 64,
    startDate: 'March 2025 (Demo)',
    volunteersCount: 112,
    species: ['Syzygium', 'Calophyllum', 'Rhododendron arboreum', 'Michelia'],
    image: projectRidge,
    shortDescription:
      'Reconnecting fragmented montane forest patches along exposed high-elevation ridges using wind-tolerant native saplings.',
    objectives: [
      'Stabilize steep eroded slopes before monsoon rains.',
      'Re-establish wildlife movement corridors between upper forest remnants.',
      'Maintain 85%+ sapling survival through first-year mulching and weeding.',
    ],
  },
  {
    id: 'headwater-stream-buffer',
    name: 'Headwater Stream & Riparian Buffer',
    location: 'West Valley Watershed — Mountain Base',
    status: 'In Progress',
    treesPlanted: 5180,
    targetTrees: 7000,
    area: '6.0 ha',
    progress: 74,
    startDate: 'January 2025 (Demo)',
    volunteersCount: 94,
    species: ['Terminalia arjuna', 'Madhuca', 'Native bamboo', 'Tree ferns'],
    image: projectWatershed,
    shortDescription:
      'Protecting freshwater springs and restoring dense streamside vegetation that feeds downstream village water systems.',
    objectives: [
      'Reduce sediment runoff along 1.8 km of seasonal mountain streams.',
      'Establish shaded riparian canopy for endemic amphibians and aquatic life.',
      'Partner with neighboring communities for long-term watershed care.',
    ],
  },
  {
    id: 'grassland-transition-zone',
    name: 'Degraded Grassland Transition Zone',
    location: 'East Slope Terrace — Camp Buffer',
    status: 'Active',
    treesPlanted: 4650,
    targetTrees: 11000,
    area: '7.0 ha',
    progress: 42,
    startDate: 'July 2025 (Demo)',
    volunteersCount: 78,
    species: ['Macaranga', 'Litsea', 'Cinnamomum', 'Wild fig species'],
    image: volunteersPlanting,
    shortDescription:
      'Converting invasive fire-prone grasslands back into diverse pioneer woodland with community and school volunteer teams.',
    objectives: [
      'Suppress invasive grasses through dense pioneer-species nurse planting.',
      'Create shaded microclimates for slower-growing climax forest trees.',
      'Host weekly educational field days for visiting schools and youth groups.',
    ],
  },
  {
    id: 'native-nursery-expansion',
    name: 'Highland Seed Bank & Nursery Plot',
    location: 'Basecamp Terrace — Nursery Zone',
    status: 'Planning',
    treesPlanted: 2200,
    targetTrees: 6000,
    area: '2.5 ha',
    progress: 37,
    startDate: 'October 2025 (Demo)',
    volunteersCount: 36,
    species: ['25+ collected local highland species'],
    image: nurserySeedlings,
    shortDescription:
      'Propagating locally gathered wild seeds in biodegradable pots so every mountain section receives genetically adapted native stock.',
    objectives: [
      'Scale seasonal nursery capacity from 8,000 to 20,000 seedlings.',
      'Replace single-use polybags with woven bamboo and coir containers.',
      'Train volunteers in seed collection, germination, and potting care.',
    ],
  },
];

export const VOLUNTEER_PROGRAMS = [
  {
    id: 'individual',
    title: 'Individual Volunteers',
    tag: '1–12 Weeks',
    description:
      'Join daily mountain fieldwork—seedling potting, slope planting, invasive grass clearing, and trail stewardship—alongside camp coordinators.',
    highlights: ['No prior forestry experience needed', 'Shared mountain camp meals & lodging', 'Hands-on ecological orientation'],
  },
  {
    id: 'groups',
    title: 'Groups & Organizations',
    tag: '4–20 Participants',
    description:
      'Organized retreats and conservation teams can adopt a dedicated planting window or help build camp nursery infrastructure.',
    highlights: ['Coordinated group schedule', 'Dedicated section briefing', 'Tailored field logistics'],
  },
  {
    id: 'schools',
    title: 'Schools & Universities',
    tag: 'Educational Programs',
    description:
      'Field immersion programs combining active tree planting with outdoor workshops on montane biodiversity, soil health, and watershed science.',
    highlights: ['Curriculum-friendly field sessions', 'Safe supervised camp terrain', 'Student project observation'],
  },
  {
    id: 'corporate',
    title: 'Corporate & Community Teams',
    tag: 'Impact Days & Sponsorships',
    description:
      'Structured team-building days in nature where organizations contribute both physical effort and funding toward measurable mountain sections.',
    highlights: ['Full-day or weekend immersion', 'Transparent section tracking', 'Direct local community benefit'],
  },
];

export const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    category: 'Landscapes',
    title: 'Morning Mist Over Central Mountain Ridges',
    caption: 'High-elevation mist sustains the fragile cloud-forest ecosystem we work to reconnect.',
    image: heroMountain,
  },
  {
    id: 'gal-2',
    category: 'Volunteers',
    title: 'Community Planting Morning on East Slope',
    caption: 'Visiting volunteers and local field staff planting pioneer native saplings.',
    image: volunteersPlanting,
  },
  {
    id: 'gal-3',
    category: 'Nursery',
    title: 'Basecamp Seedling Nursery Beds',
    caption: 'Healthy native highland saplings raised in shade houses before monsoon planting.',
    image: nurserySeedlings,
  },
  {
    id: 'gal-4',
    category: 'Camp',
    title: 'Mountain Reforestation Basecamp',
    caption: 'Low-impact timber shelter serving as kitchen, briefing room, and tool depot.',
    image: aboutCamp,
  },
  {
    id: 'gal-5',
    category: 'Reforestation',
    title: 'Upper Ridge Protected Sapling Plot',
    caption: 'Young montane trees staked and mulched along an exposed highland ridge.',
    image: projectRidge,
  },
  {
    id: 'gal-6',
    category: 'Reforestation',
    title: 'Recovering Mountain Stream Corridor',
    caption: 'Restored riparian fern and broadleaf cover protecting clear headwater flow.',
    image: projectWatershed,
  },
];

export const DONATION_AMOUNTS = [
  { amount: 25, impact: 'Supports ~15 native nursery seedlings & compost care (illustrative)' },
  { amount: 50, impact: 'Helps equip a volunteer team with hand tools & stakes (illustrative)' },
  { amount: 120, impact: 'Contributes toward restoring a small ridge plot & maintenance (illustrative)' },
  { amount: 250, impact: 'Supports camp food, tools, and nursery expansion for a week (illustrative)' },
];

export const DONATION_ALLOCATIONS = [
  {
    title: 'Seeds & Native Seedlings',
    detail: 'Wild seed collection, coir pots, organic soil mix, and shade-house propagation.',
  },
  {
    title: 'Tools & Field Equipment',
    detail: 'Mammoties, pruning shears, bamboo tree guards, and slope safety gear.',
  },
  {
    title: 'Camp Maintenance',
    detail: 'Maintaining sustainable mountain shelters, rainwater harvesting, and tool storage.',
  },
  {
    title: 'Food & Volunteer Facilities',
    detail: 'Wholesome locally sourced meals and clean shared facilities for volunteers.',
  },
  {
    title: 'Ongoing Reforestation Care',
    detail: 'Post-planting weeding, mulching, and survival monitoring across mountain seasons.',
  },
];

export const LATEST_UPDATES = [
  {
    id: 'upd-1',
    date: 'Demonstration Update · Autumn Planting Window',
    category: 'Field Progress',
    title: 'Monsoon Preparation & 2,400 Saplings Hardened in Basecamp Nursery',
    excerpt:
      'Shade netting was gradually opened over the past three weeks to prepare highland saplings for upcoming ridge planting sessions.',
    image: nurserySeedlings,
  },
  {
    id: 'upd-2',
    date: 'Demonstration Update · Community & Schools',
    category: 'Volunteer Activity',
    title: 'Weekend Slope Restoration Workshop with Local University Ecology Club',
    excerpt:
      'Twenty-two students spent two days learning contour mulching techniques and clearing invasive grass along the East Slope terrace.',
    image: volunteersPlanting,
  },
  {
    id: 'upd-3',
    date: 'Demonstration Update · Watershed Care',
    category: 'Announcement',
    title: 'New Riparian Monitoring Trail Marked Along West Valley Stream',
    excerpt:
      'Volunteers mapped 14 natural spring outlets to prioritize native stream-bank planting ahead of the next rainy season.',
    image: projectWatershed,
  },
];
