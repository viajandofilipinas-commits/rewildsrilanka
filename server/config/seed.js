import { getDb } from './db.js';
import { hashPassword } from '../middleware/auth.js';

export function seedInitialData() {
  const db = getDb();

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@rewildsrilanka.org').toLowerCase();
  const adminName = process.env.ADMIN_NAME || 'Camp Administrator';

  const existingAdmin = db
    .prepare('SELECT id FROM admin_users WHERE email = ?')
    .get(adminEmail);
  if (!existingAdmin) {
    const adminPassword =
      process.env.ADMIN_PASSWORD ||
      (process.env.NODE_ENV === 'production' ? '' : 'RewildAdmin2026!');
    if (!adminPassword) {
      throw new Error('ADMIN_PASSWORD is required to create the production admin account.');
    }

    db.prepare(
      'INSERT INTO admin_users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run(adminName, adminEmail, hashPassword(adminPassword), 'admin');
    console.log(`[seed] Created default admin account: ${adminEmail}`);
  }

  const settingsCount = db.prepare('SELECT COUNT(*) AS c FROM site_settings').get().c;
  if (settingsCount === 0) {
    const defaultUpdates = [
      {
        date: 'Autumn Planting Window (Sample)',
        category: 'Field Progress',
        title: 'Monsoon Preparation & 2,400 Saplings Hardened in Basecamp Nursery',
        excerpt:
          'Shade netting was gradually opened over the past three weeks to prepare highland saplings for upcoming ridge planting sessions.',
        image: '/uploads/nursery-seedlings.jpg',
      },
      {
        date: 'Community & Schools (Sample)',
        category: 'Volunteer Activity',
        title: 'Weekend Slope Restoration Workshop with Local University Ecology Club',
        excerpt:
          'Twenty-two students spent two days learning contour mulching techniques and clearing invasive grass along the East Slope terrace.',
        image: '/uploads/volunteers-planting.jpg',
      },
      {
        date: 'Watershed Care (Sample)',
        category: 'Announcement',
        title: 'New Riparian Monitoring Trail Marked Along West Valley Stream',
        excerpt:
          'Volunteers mapped 14 natural spring outlets to prioritize native stream-bank planting ahead of the next rainy season.',
        image: '/uploads/project-watershed.jpg',
      },
    ];

    db.prepare(
      `INSERT INTO site_settings (
        key, camp_name, tagline, hero_headline, contact_email, contact_phone,
        address, restored_areas_note, updates_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'default',
      'Rewild Sri Lanka',
      'Mountain Reforestation Camp',
      'Together, We Can Rewild Sri Lanka.',
      'hello@rewildsrilanka.org',
      '+94 77 777 1348',
      'Central Highlands Camp, Sri Lanka',
      '27.2 ha',
      JSON.stringify(defaultUpdates)
    );
  } else {
    db.prepare(
      "UPDATE site_settings SET contact_phone = '+94 77 777 1348' WHERE key = 'default' AND contact_phone = '+94 77 000 0000'"
    ).run();
  }

  const projectCount = db.prepare('SELECT COUNT(*) AS c FROM projects').get().c;
  if (projectCount === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (
        slug, name, location, short_description, full_description, cover_image,
        additional_images_json, start_date, status, area, trees_planted, target_trees,
        species_json, volunteers_count, objectives_json, progress, updates_json, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedProjects = [
      [
        'upper-ridge-corridor',
        'Upper Ridge Cloud-Forest Corridor',
        'North Ridge Section · 1,350–1,520 m elevation (Sample)',
        'Reconnecting fragmented montane forest patches along exposed high-elevation ridges using wind-tolerant native saplings.',
        'Exposed mountain ridges suffer wind and topsoil erosion once original cloud-forest canopy is lost. This section uses hardy pioneer and mid-canopy highland species staked with bamboo and mulched with invasive grass.',
        '/uploads/project-ridge.jpg',
        JSON.stringify([
          { src: '/uploads/project-ridge.jpg', caption: 'Staked native saplings establishing along the windward ridge.' },
          { src: '/uploads/hero-mountain.jpg', caption: 'Adjacent cloud-forest canopy remnant targeted for corridor reconnection.' },
        ]),
        '2025-03-01',
        'Active',
        '8.5 ha',
        6420,
        10000,
        JSON.stringify(['Syzygium spp.', 'Calophyllum walkeri', 'Rhododendron arboreum', 'Michelia nilagirica']),
        112,
        JSON.stringify([
          'Stabilize steep eroded slopes before monsoon rains.',
          'Re-establish wildlife movement corridors between upper forest remnants.',
          'Maintain 85%+ sapling survival through first-year mulching and weeding.',
        ]),
        64,
        JSON.stringify([
          {
            date: '2026-10-14',
            title: 'Bamboo windbreak staking completed across Upper Plot B',
            note: 'Volunteers reinforced 480 exposed saplings with biodegradable coir twine and grass mulch rings.',
          },
        ]),
        1,
      ],
      [
        'headwater-stream-buffer',
        'Headwater Stream & Riparian Buffer',
        'West Valley Watershed · 1,050–1,180 m elevation (Sample)',
        'Protecting freshwater springs and restoring dense streamside vegetation that feeds downstream village water systems.',
        'Teams restore 20-meter vegetated buffers on both sides of seasonal and perennial mountain tributaries, slowing storm runoff and filtering sediment.',
        '/uploads/project-watershed.jpg',
        JSON.stringify([
          { src: '/uploads/project-watershed.jpg', caption: 'Clear mountain stream flowing through recovering riparian ferns.' },
        ]),
        '2025-01-15',
        'In Progress',
        '6.0 ha',
        5180,
        7000,
        JSON.stringify(['Terminalia arjuna', 'Madhuca longifolia', 'Native mountain bamboo', 'Cyathea tree ferns']),
        94,
        JSON.stringify([
          'Reduce sediment runoff along 1.8 km of seasonal mountain streams.',
          'Establish shaded riparian canopy for endemic amphibians.',
          'Partner with neighboring communities for long-term watershed care.',
        ]),
        74,
        JSON.stringify([
          {
            date: '2026-09-28',
            title: '14 natural spring outlets mapped along West tributary',
            note: 'Priority exclusion zones marked so invasive clearing preserves wet-rock flora.',
          },
        ]),
        1,
      ],
      [
        'grassland-transition-zone',
        'Degraded Grassland Transition Zone',
        'East Slope Terrace · 1,120–1,280 m elevation (Sample)',
        'Converting invasive fire-prone grasslands back into diverse pioneer woodland with community and school volunteer teams.',
        'Volunteers cut firebreaks, turn cut grass into mulch collars, and plant fast-growing native pioneer trees that shade out invasive grass.',
        '/uploads/volunteers-planting.jpg',
        JSON.stringify([
          { src: '/uploads/volunteers-planting.jpg', caption: 'Visiting university and international volunteers planting pioneer nurse trees.' },
        ]),
        '2025-07-01',
        'Active',
        '7.0 ha',
        4650,
        11000,
        JSON.stringify(['Macaranga indica', 'Litsea spp.', 'Cinnamomum verum', 'Ficus hispida']),
        78,
        JSON.stringify([
          'Suppress invasive grasses through dense pioneer-species nurse planting.',
          'Create shaded microclimates for slower-growing climax forest trees.',
          'Host weekly educational field days for visiting schools.',
        ]),
        42,
        JSON.stringify([
          {
            date: '2026-10-02',
            title: 'University ecology weekend cleared 0.8 ha contour firebreak',
            note: 'Twenty-two visiting students planted and mulched 390 pioneer saplings.',
          },
        ]),
        1,
      ],
      [
        'native-nursery-expansion',
        'Highland Seed Bank & Native Nursery Plot',
        'Basecamp Terrace · Nursery Zone (Sample)',
        'Propagating locally gathered wild seeds in biodegradable pots so every mountain section receives genetically adapted native stock.',
        'Our basecamp nursery gathers wild seeds from healthy nearby forest remnants and raises saplings in biodegradable coir and woven bamboo containers.',
        '/uploads/nursery-seedlings.jpg',
        JSON.stringify([
          { src: '/uploads/nursery-seedlings.jpg', caption: 'Biodegradable coir pots arranged under bamboo shade netting.' },
        ]),
        '2025-10-01',
        'In Progress',
        '2.5 ha',
        2200,
        6000,
        JSON.stringify(['25+ wild-collected highland native species']),
        44,
        JSON.stringify([
          'Scale seasonal nursery capacity from 8,000 to 20,000 seedlings.',
          'Eliminate single-use plastic polybags.',
          'Train volunteers in seed collection and hardening care.',
        ]),
        58,
        JSON.stringify([]),
        1,
      ],
      [
        'southern-escarpment-barrier',
        'Southern Escarpment Erosion Barrier',
        'South Boundary Slope · 1,240 m elevation (Sample)',
        'Upcoming contour-planting and landslide-prevention buffer protecting steep southern boundary trails above village farmland.',
        'In baseline site survey and stock preparation, targeting steep gully edges vulnerable to heavy monsoon slips.',
        '/uploads/hero-mountain.jpg',
        JSON.stringify([]),
        '2026-02-01',
        'Planning',
        '3.2 ha',
        480,
        4500,
        JSON.stringify(['Artocarpus nobilis', 'Mesua ferrea', 'Vetiver contour strips']),
        16,
        JSON.stringify([
          'Map gully erosion hotspots before soil preparation.',
          'Establish contour vegetative strips to slow surface runoff.',
        ]),
        18,
        JSON.stringify([]),
        1,
      ],
    ];

    for (const row of seedProjects) {
      insertProject.run(...row);
    }
  }

  const projects = db.prepare('SELECT id FROM projects ORDER BY id ASC LIMIT 3').all();
  const firstId = projects[0]?.id || null;
  const secondId = projects[1]?.id || null;
  const thirdId = projects[2]?.id || firstId;

  if (db.prepare('SELECT COUNT(*) AS c FROM gallery_items').get().c === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    const galleryRows = [
      ['Morning Mist Over Central Mountain Ridges', 'Landscapes', 'North Ridge & Escarpment', 'High-elevation mist sustains the fragile cloud-forest ecosystem we work to reconnect.', '/uploads/hero-mountain.jpg'],
      ['Community Planting Morning on East Slope', 'Volunteers', 'East Slope Terrace', 'Visiting volunteers and local field staff planting pioneer native saplings.', '/uploads/volunteers-planting.jpg'],
      ['Biodegradable Coir Seedling Beds', 'Nursery', 'Basecamp Terrace', 'Healthy native highland saplings raised under bamboo shade netting.', '/uploads/nursery-seedlings.jpg'],
      ['Mountain Reforestation Basecamp', 'Camp', 'Basecamp Hub', 'Low-impact timber shelter serving as kitchen, briefing room, and tool depot.', '/uploads/about-camp.jpg'],
      ['Upper Ridge Protected Sapling Plot', 'Reforestation', 'North Ridge Section', 'Young montane trees staked and mulched along an exposed highland ridge.', '/uploads/project-ridge.jpg'],
      ['Recovering Mountain Stream Corridor', 'Reforestation', 'West Valley Watershed', 'Restored riparian fern and broadleaf cover protecting clear headwater flow.', '/uploads/project-watershed.jpg'],
    ];
    for (const g of galleryRows) {
      insertGallery.run(...g);
    }
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM volunteer_applications').get().c === 0) {
    const insertApp = db.prepare(`
      INSERT INTO volunteer_applications (
        full_name, email, phone, country, application_type, group_name,
        participants_count, contact_person, additional_info, arrival_date,
        duration, experience, motivation, preferred_project_id, status, admin_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const app1 = insertApp.run(
      'Kasun Wijesinghe (Sample)',
      'kasun.sample@example.com',
      '+94 77 123 4567',
      'Sri Lanka',
      'Individual',
      '',
      1,
      '',
      '',
      '2026-12-18',
      '2 weeks',
      'Botany undergraduate, weekend trail maintenance',
      'Interested in native montane nursery propagation and ridge planting.',
      firstId,
      'Approved',
      'Sample approved record created during initial setup.'
    );

    insertApp.run(
      'Elena Vance (Sample)',
      'elena.sample@example.com',
      '+44 7700 900112',
      'United Kingdom',
      'Individual',
      '',
      1,
      '',
      '',
      '2027-01-10',
      '1 month',
      'Permaculture gardening and outdoor field surveys',
      'Want to contribute hands-on hours to tropical highland restoration.',
      secondId,
      'New',
      ''
    );

    insertApp.run(
      'Dr. Nimali Fernando (Sample)',
      'nimali.school@example.lk',
      '+94 71 555 2211',
      'Sri Lanka',
      'School / Educational Institution',
      'Kandy Highland Ecology Club',
      18,
      'Dr. Nimali Fernando',
      'Day visit with 16 students and 2 faculty chaperones.',
      '2027-01-24',
      'Custom',
      '',
      'Hands-on biodiversity and watershed workshop for A-Level biology students.',
      thirdId,
      'Under Review',
      ''
    );

    if (db.prepare('SELECT COUNT(*) AS c FROM volunteers').get().c === 0) {
      const volRes = db
        .prepare(
          `INSERT INTO volunteers (
            full_name, email, phone, country, volunteer_type, assigned_project_id,
            application_ref_id, arrival_date, hours_logged, status, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          'Kasun Wijesinghe (Sample)',
          'kasun.sample@example.com',
          '+94 77 123 4567',
          'Sri Lanka',
          'Individual',
          firstId,
          Number(app1.lastInsertRowid),
          '2026-12-18',
          42,
          'Active',
          'Sample active volunteer record.'
        );

      db.prepare('UPDATE volunteer_applications SET volunteer_ref_id = ? WHERE id = ?').run(
        Number(volRes.lastInsertRowid),
        Number(app1.lastInsertRowid)
      );

      db.prepare(
        `INSERT INTO volunteers (
          full_name, email, phone, country, volunteer_type, group_name,
          participants_count, assigned_project_id, arrival_date, departure_date,
          hours_logged, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        'Maya & Lukas Lindqvist (Sample)',
        'maya.sample@example.org',
        '+46 70 123 9988',
        'Sweden',
        'Group',
        'Nordic Trail Volunteers',
        2,
        secondId,
        '2026-11-28',
        '2026-12-12',
        68,
        'Completed',
        'Sample completed stay.'
      );
    }
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM donations').get().c === 0) {
    const insertDon = db.prepare(`
      INSERT INTO donations (
        donor_name, donor_email, amount, currency, frequency, purpose,
        project_ref_id, status, payment_reference, notes, donated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertDon.run(
      'Saman Jayasuriya (Sample)',
      'saman.donor@example.com',
      120,
      'USD',
      'One-Time',
      'Native Seedlings & Nursery Care',
      firstId,
      'Recorded',
      'SAMPLE-REF-001',
      'Illustrative donation log entry.',
      '2026-11-20'
    );
    insertDon.run(
      'Green Trail Collective (Sample)',
      'hello@greentrail.example.org',
      250,
      'USD',
      'One-Time',
      'Tools & Camp Maintenance',
      secondId,
      'Verified',
      'SAMPLE-REF-002',
      'Illustrative corporate sponsorship record.',
      '2026-12-01'
    );
  }

  if (db.prepare('SELECT COUNT(*) AS c FROM prospects').get().c === 0) {
    const insertPros = db.prepare(`
      INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPros.run(
      'Rohan Perera (Sample)',
      'rohan.prospect@example.lk',
      '+94 76 444 8899',
      'Colombo Eco Runners',
      'Group / Corporate',
      'Interested in organizing a weekend planting day for 12 team members in February.',
      'Website Form',
      'New'
    );
    insertPros.run(
      'Claire Bennett (Sample)',
      'claire.b@example.com',
      '',
      '',
      'Volunteering',
      'Checking seasonal weather conditions for March mountain volunteering.',
      'Website Form',
      'Contacted'
    );
  }
}
