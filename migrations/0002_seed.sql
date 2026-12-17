INSERT OR IGNORE INTO site_settings (
  key, camp_name, tagline, hero_headline, contact_email, contact_phone,
  address, restored_areas_note, updates_json
) VALUES (
  'default',
  'Rewild Sri Lanka',
  'Mountain Reforestation Camp',
  'Together, We Can Rewild Sri Lanka.',
  'hello@rewildsrilanka.org',
  '+94 77 777 1348',
  'Central Highlands Camp, Sri Lanka',
  '27.2 ha',
  '[{"date":"Autumn Planting Window (Sample)","category":"Field Progress","title":"Monsoon Preparation & 2,400 Saplings Hardened in Basecamp Nursery","excerpt":"Shade netting was gradually opened over the past three weeks to prepare highland saplings for upcoming ridge planting sessions.","image":"/uploads/nursery-seedlings.jpg"},{"date":"Community & Schools (Sample)","category":"Volunteer Activity","title":"Weekend Slope Restoration Workshop with Local University Ecology Club","excerpt":"Twenty-two students spent two days learning contour mulching techniques and clearing invasive grass along the East Slope terrace.","image":"/uploads/volunteers-planting.jpg"},{"date":"Watershed Care (Sample)","category":"Announcement","title":"New Riparian Monitoring Trail Marked Along West Valley Stream","excerpt":"Volunteers mapped 14 natural spring outlets to prioritize native stream-bank planting ahead of the next rainy season.","image":"/uploads/project-watershed.jpg"}]'
);

INSERT OR IGNORE INTO projects (
  slug, name, location, short_description, full_description, cover_image,
  additional_images_json, start_date, status, area, trees_planted, target_trees,
  species_json, volunteers_count, objectives_json, progress, updates_json, is_published
) VALUES
(
  'upper-ridge-corridor',
  'Upper Ridge Cloud-Forest Corridor',
  'North Ridge Section · 1,350–1,520 m elevation (Sample)',
  'Reconnecting fragmented montane forest patches along exposed high-elevation ridges using wind-tolerant native saplings.',
  'Exposed mountain ridges suffer wind and topsoil erosion once original cloud-forest canopy is lost. This section uses hardy pioneer and mid-canopy highland species staked with bamboo and mulched with invasive grass.',
  '/uploads/project-ridge.jpg',
  '[{"src":"/uploads/project-ridge.jpg","caption":"Staked native saplings establishing along the windward ridge."},{"src":"/uploads/hero-mountain.jpg","caption":"Adjacent cloud-forest canopy remnant targeted for corridor reconnection."}]',
  '2025-03-01', 'Active', '8.5 ha', 6420, 10000,
  '["Syzygium spp.","Calophyllum walkeri","Rhododendron arboreum","Michelia nilagirica"]',
  112,
  '["Stabilize steep eroded slopes before monsoon rains.","Re-establish wildlife movement corridors between upper forest remnants.","Maintain 85%+ sapling survival through first-year mulching and weeding."]',
  64,
  '[{"date":"2026-10-14","title":"Bamboo windbreak staking completed across Upper Plot B","note":"Volunteers reinforced 480 exposed saplings with biodegradable coir twine and grass mulch rings."}]',
  1
),
(
  'headwater-stream-buffer',
  'Headwater Stream & Riparian Buffer',
  'West Valley Watershed · 1,050–1,180 m elevation (Sample)',
  'Protecting freshwater springs and restoring dense streamside vegetation that feeds downstream village water systems.',
  'Teams restore 20-meter vegetated buffers on both sides of seasonal and perennial mountain tributaries, slowing storm runoff and filtering sediment.',
  '/uploads/project-watershed.jpg',
  '[{"src":"/uploads/project-watershed.jpg","caption":"Clear mountain stream flowing through recovering riparian ferns."}]',
  '2025-01-15', 'In Progress', '6.0 ha', 5180, 7000,
  '["Terminalia arjuna","Madhuca longifolia","Native mountain bamboo","Cyathea tree ferns"]',
  94,
  '["Reduce sediment runoff along 1.8 km of seasonal mountain streams.","Establish shaded riparian canopy for endemic amphibians.","Partner with neighboring communities for long-term watershed care."]',
  74,
  '[{"date":"2026-09-28","title":"14 natural spring outlets mapped along West tributary","note":"Priority exclusion zones marked so invasive clearing preserves wet-rock flora."}]',
  1
),
(
  'grassland-transition-zone',
  'Degraded Grassland Transition Zone',
  'East Slope Terrace · 1,120–1,280 m elevation (Sample)',
  'Converting invasive fire-prone grasslands back into diverse pioneer woodland with community and school volunteer teams.',
  'Volunteers cut firebreaks, turn cut grass into mulch collars, and plant fast-growing native pioneer trees that shade out invasive grass.',
  '/uploads/volunteers-planting.jpg',
  '[{"src":"/uploads/volunteers-planting.jpg","caption":"Visiting university and international volunteers planting pioneer nurse trees."}]',
  '2025-07-01', 'Active', '7.0 ha', 4650, 11000,
  '["Macaranga indica","Litsea spp.","Cinnamomum verum","Ficus hispida"]',
  78,
  '["Suppress invasive grasses through dense pioneer-species nurse planting.","Create shaded microclimates for slower-growing climax forest trees.","Host weekly educational field days for visiting schools."]',
  42,
  '[{"date":"2026-10-02","title":"University ecology weekend cleared 0.8 ha contour firebreak","note":"Twenty-two visiting students planted and mulched 390 pioneer saplings."}]',
  1
),
(
  'native-nursery-expansion',
  'Highland Seed Bank & Native Nursery Plot',
  'Basecamp Terrace · Nursery Zone (Sample)',
  'Propagating locally gathered wild seeds in biodegradable pots so every mountain section receives genetically adapted native stock.',
  'Our basecamp nursery gathers wild seeds from healthy nearby forest remnants and raises saplings in biodegradable coir and woven bamboo containers.',
  '/uploads/nursery-seedlings.jpg',
  '[{"src":"/uploads/nursery-seedlings.jpg","caption":"Biodegradable coir pots arranged under bamboo shade netting."}]',
  '2025-10-01', 'In Progress', '2.5 ha', 2200, 6000,
  '["25+ wild-collected highland native species"]',
  44,
  '["Scale seasonal nursery capacity from 8,000 to 20,000 seedlings.","Eliminate single-use plastic polybags.","Train volunteers in seed collection and hardening care."]',
  58,
  '[]',
  1
),
(
  'southern-escarpment-barrier',
  'Southern Escarpment Erosion Barrier',
  'South Boundary Slope · 1,240 m elevation (Sample)',
  'Upcoming contour-planting and landslide-prevention buffer protecting steep southern boundary trails above village farmland.',
  'In baseline site survey and stock preparation, targeting steep gully edges vulnerable to heavy monsoon slips.',
  '/uploads/hero-mountain.jpg',
  '[]',
  '2026-02-01', 'Planning', '3.2 ha', 480, 4500,
  '["Artocarpus nobilis","Mesua ferrea","Vetiver contour strips"]',
  16,
  '["Map gully erosion hotspots before soil preparation.","Establish contour vegetative strips to slow surface runoff."]',
  18,
  '[]',
  1
);

INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
SELECT 'Morning Mist Over Central Mountain Ridges', 'Landscapes', 'North Ridge & Escarpment', 'High-elevation mist sustains the fragile cloud-forest ecosystem we work to reconnect.', '/uploads/hero-mountain.jpg', 1
WHERE NOT EXISTS (SELECT 1 FROM gallery_items);

INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
SELECT 'Community Planting Morning on East Slope', 'Volunteers', 'East Slope Terrace', 'Visiting volunteers and local field staff planting pioneer native saplings.', '/uploads/volunteers-planting.jpg', 1
WHERE (SELECT COUNT(*) FROM gallery_items) = 1;

INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
SELECT 'Biodegradable Coir Seedling Beds', 'Nursery', 'Basecamp Terrace', 'Healthy native highland saplings raised under bamboo shade netting.', '/uploads/nursery-seedlings.jpg', 1
WHERE (SELECT COUNT(*) FROM gallery_items) = 2;

INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
SELECT 'Mountain Reforestation Basecamp', 'Camp', 'Basecamp Hub', 'Low-impact timber shelter serving as kitchen, briefing room, and tool depot.', '/uploads/about-camp.jpg', 1
WHERE (SELECT COUNT(*) FROM gallery_items) = 3;

INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
SELECT 'Upper Ridge Protected Sapling Plot', 'Reforestation', 'North Ridge Section', 'Young montane trees staked and mulched along an exposed highland ridge.', '/uploads/project-ridge.jpg', 1
WHERE (SELECT COUNT(*) FROM gallery_items) = 4;

INSERT INTO gallery_items (title, category, section, caption, image_url, is_published)
SELECT 'Recovering Mountain Stream Corridor', 'Reforestation', 'West Valley Watershed', 'Restored riparian fern and broadleaf cover protecting clear headwater flow.', '/uploads/project-watershed.jpg', 1
WHERE (SELECT COUNT(*) FROM gallery_items) = 5;

INSERT INTO volunteer_applications (
  full_name, email, phone, country, application_type, group_name,
  participants_count, contact_person, additional_info, arrival_date,
  duration, experience, motivation, preferred_project_id, status, admin_notes
)
SELECT
  'Kasun Wijesinghe (Sample)', 'kasun.sample@example.com', '+94 77 123 4567', 'Sri Lanka',
  'Individual', '', 1, '', '', '2026-12-18', '2 weeks',
  'Botany undergraduate, weekend trail maintenance',
  'Interested in native montane nursery propagation and ridge planting.',
  1, 'Approved', 'Sample approved record created during initial setup.'
WHERE NOT EXISTS (SELECT 1 FROM volunteer_applications);

INSERT INTO volunteer_applications (
  full_name, email, phone, country, application_type, group_name,
  participants_count, contact_person, additional_info, arrival_date,
  duration, experience, motivation, preferred_project_id, status, admin_notes
)
SELECT
  'Elena Vance (Sample)', 'elena.sample@example.com', '+44 7700 900112', 'United Kingdom',
  'Individual', '', 1, '', '', '2027-01-10', '1 month',
  'Permaculture gardening and outdoor field surveys',
  'Want to contribute hands-on hours to tropical highland restoration.',
  2, 'New', ''
WHERE (SELECT COUNT(*) FROM volunteer_applications) = 1;

INSERT INTO volunteer_applications (
  full_name, email, phone, country, application_type, group_name,
  participants_count, contact_person, additional_info, arrival_date,
  duration, experience, motivation, preferred_project_id, status, admin_notes
)
SELECT
  'Dr. Nimali Fernando (Sample)', 'nimali.school@example.lk', '+94 71 555 2211', 'Sri Lanka',
  'School / Educational Institution', 'Kandy Highland Ecology Club', 18,
  'Dr. Nimali Fernando', 'Day visit with 16 students and 2 faculty chaperones.',
  '2027-01-24', 'Custom', '',
  'Hands-on biodiversity and watershed workshop for A-Level biology students.',
  3, 'Under Review', ''
WHERE (SELECT COUNT(*) FROM volunteer_applications) = 2;

INSERT INTO volunteers (
  full_name, email, phone, country, volunteer_type, assigned_project_id,
  application_ref_id, arrival_date, hours_logged, status, notes
)
SELECT
  'Kasun Wijesinghe (Sample)', 'kasun.sample@example.com', '+94 77 123 4567', 'Sri Lanka',
  'Individual', 1, 1, '2026-12-18', 42, 'Active', 'Sample active volunteer record.'
WHERE NOT EXISTS (SELECT 1 FROM volunteers);

INSERT INTO donations (
  donor_name, donor_email, amount, currency, frequency, purpose,
  project_ref_id, status, payment_reference, notes, donated_at
)
SELECT
  'Saman Jayasuriya (Sample)', 'saman.donor@example.com', 120, 'USD', 'One-Time',
  'Native Seedlings & Nursery Care', 1, 'Recorded', 'SAMPLE-REF-001',
  'Illustrative donation log entry.', '2026-11-20'
WHERE NOT EXISTS (SELECT 1 FROM donations);

INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status)
SELECT
  'Rohan Perera (Sample)', 'rohan.prospect@example.lk', '+94 76 444 8899',
  'Colombo Eco Runners', 'Group / Corporate',
  'Interested in organizing a weekend planting day for 12 team members in February.',
  'Website Form', 'New'
WHERE NOT EXISTS (SELECT 1 FROM prospects);

