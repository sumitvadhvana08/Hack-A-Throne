-- =====================================================================
-- KalaSetu Demo Seed Data for Project Video (MySQL 8)
-- Includes 16 verified artisans (2 per category across all 8 buyer tabs):
--   Textiles, Pottery, Woodcraft, Jewelry, Metalwork,
--   Paintings, Home Decor, Bamboo & Cane
-- And 16 published products (matching tags so every tab is populated).
-- Includes created_at & updated_at = NOW() for Hibernate-created tables.
-- Safe to run multiple times (no duplicates created).
-- =====================================================================

USE kalasetu;

-- =====================================================================
-- 1. TEXTILES (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Meera Devi', 'Varanasi Handloom', 'Uttar Pradesh', 'textile', '+91 98•••• 4120', 'hi', TRUE, 'verified', CURDATE(), 185000.00, 34, 1, '40 sarees / month',
       'Third-generation Banarasi kadhwa silk weaver specializing in heirloom zari motifs.',
       '/src/assets/images/craft_banarasi_silk_1797765146892.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Meera Devi' AND cluster = 'Varanasi Handloom');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Bhavna Ben', 'Kutch Weavers', 'Gujarat', 'textile', '+91 99•••• 5541', 'gu', TRUE, 'verified', CURDATE(), 128000.00, 24, 1, '90 shawls / month',
       'Leads a women-led collective creating handwoven wool shawls and Rabari mirror-work textiles.',
       '/src/assets/images/craft_kutch_shawl_1797765150017.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Bhavna Ben' AND cluster = 'Kutch Weavers');

-- =====================================================================
-- 2. POTTERY (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Ramesh Kumhar', 'Jaipur Blue Pottery', 'Rajasthan', 'pottery', '+91 94•••• 7811', 'hi', TRUE, 'verified', CURDATE(), 112000.00, 28, 1, '150 vessels / month',
       'Quartz-glazed turquoise and cobalt blue pottery crafted for hospitality and retail.',
       '/src/assets/images/craft_blue_pottery_1797765149344.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Ramesh Kumhar' AND cluster = 'Jaipur Blue Pottery');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Kavita Prajapati', 'Khurja Ceramic Hub', 'Uttar Pradesh', 'pottery', '+91 93•••• 6612', 'hi', FALSE, 'verified', CURDATE(), 89000.00, 21, 1, '220 pieces / month',
       'Hand-thrown glazed tableware, tea sets, and boutique ceramic planters.',
       '/src/assets/images/craft_blue_pottery_1797765149344.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Kavita Prajapati' AND cluster = 'Khurja Ceramic Hub');

-- =====================================================================
-- 3. WOODCRAFT (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Nagaraj Rao', 'Mysuru Rosewood Inlay', 'Karnataka', 'wood', '+91 96•••• 3308', 'en', TRUE, 'verified', CURDATE(), 78000.00, 15, 1, '50 carvings / month',
       'Fine rosewood inlay elephants and corporate heritage decor.',
       '/src/assets/images/craft_wooden_elephant_1797765149498.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Nagaraj Rao' AND cluster = 'Mysuru Rosewood Inlay');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Farooq Ahmad', 'Saharanpur Woodcraft', 'Uttar Pradesh', 'wood', '+91 92•••• 4401', 'hi', TRUE, 'verified', CURDATE(), 105000.00, 26, 1, '110 boxes / month',
       'Master Sheesham wood carver specializing in jali panels, trays, and heirloom boxes.',
       '/src/assets/images/craft_wooden_elephant_1797765149498.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Farooq Ahmad' AND cluster = 'Saharanpur Woodcraft');

-- =====================================================================
-- 4. JEWELRY (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Lakshmi Das', 'Bankura Terracotta', 'West Bengal', 'jewelry', '+91 95•••• 8814', 'en', FALSE, 'verified', CURDATE(), 62000.00, 22, 1, '200 sets / month',
       'Hand-fired terracotta necklaces and lightweight artisan jewelry sets.',
       '/src/assets/images/craft_terracotta_necklace_1797765148686.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Lakshmi Das' AND cluster = 'Bankura Terracotta');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Sunita Soni', 'Jaipur Kundan Guild', 'Rajasthan', 'jewelry', '+91 91•••• 7725', 'hi', TRUE, 'verified', CURDATE(), 142000.00, 31, 1, '120 sets / month',
       'Handcrafted brass-based Meenakari and terracotta-fusion statement earrings and necklaces.',
       '/src/assets/images/craft_terracotta_necklace_1797765148686.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Sunita Soni' AND cluster = 'Jaipur Kundan Guild');

-- =====================================================================
-- 5. METALWORK (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Sukhram Baghel', 'Bastar Dhokra', 'Chhattisgarh', 'metalwork', '+91 97•••• 2290', 'hi', TRUE, 'verified', CURDATE(), 94000.00, 19, 1, '60 brass pieces / month',
       'Lost-wax Dhokra brass casting preserving tribal sculptural heritage.',
       '/src/assets/images/craft_dhokra_brass_1797765148418.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Sukhram Baghel' AND cluster = 'Bastar Dhokra');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Imran Qureshi', 'Bidar Bidriware', 'Karnataka', 'metalwork', '+91 90•••• 3319', 'en', TRUE, 'verified', CURDATE(), 118000.00, 17, 1, '45 vases / month',
       'Pure silver inlay on blackened zinc-copper alloy creating iconic Bidriware metal art.',
       '/src/assets/images/landing_craft_bidri_vase_1797875784721.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Imran Qureshi' AND cluster = 'Bidar Bidriware');

-- =====================================================================
-- 6. PAINTINGS (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Rekha Jha', 'Mithila Madhubani Hub', 'Bihar', 'textile', '+91 98•••• 1102', 'hi', TRUE, 'verified', CURDATE(), 83000.00, 29, 1, '70 paintings / month',
       'Natural-pigment Madhubani paintings on handmade paper and tussar silk.',
       '/src/assets/images/landing_craft_madhubani_1797875768353.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Rekha Jha' AND cluster = 'Mithila Madhubani Hub');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Balaram Maharana', 'Raghurajpur Pattachitra', 'Odisha', 'textile', '+91 94•••• 9921', 'en', TRUE, 'verified', CURDATE(), 91000.00, 18, 1, '40 scrolls / month',
       'Fine Pattachitra folk paintings crafted using stone colors and palm-leaf etching.',
       '/src/assets/images/landing_craft_madhubani_1797875768353.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Balaram Maharana' AND cluster = 'Raghurajpur Pattachitra');

-- =====================================================================
-- 7. HOME DECOR (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Asha Verma', 'Sanganer Block Print', 'Rajasthan', 'textile', '+91 97•••• 5508', 'hi', TRUE, 'verified', CURDATE(), 134000.00, 38, 1, '300 runners / month',
       'Hand block-printed home decor linens, table runners, and cushion covers using natural dyes.',
       '/src/assets/images/landing_craft_blockprint_1797875763904.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Asha Verma' AND cluster = 'Sanganer Block Print');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Deepak Vishwakarma', 'Moradabad Brass Decor', 'Uttar Pradesh', 'metalwork', '+91 95•••• 6674', 'hi', FALSE, 'verified', CURDATE(), 156000.00, 27, 1, '180 lanterns / month',
       'Hammered brass lanterns, candle holders, and statement hospitality decor pieces.',
       '/src/assets/images/landing_craft_bidri_vase_1797875784721.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Deepak Vishwakarma' AND cluster = 'Moradabad Brass Decor');

-- =====================================================================
-- 8. BAMBOO & CANE (2 Artisans)
-- =====================================================================
INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Pankaj Baruah', 'Assam Bamboo Collective', 'Assam', 'wood', '+91 98•••• 3340', 'en', TRUE, 'verified', CURDATE(), 72000.00, 23, 1, '250 baskets / month',
       'Eco-friendly handwoven bamboo baskets, storage hampers, and pendant lampshades.',
       '/src/assets/images/landing_craft_cane_basket_1797875758851.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Pankaj Baruah' AND cluster = 'Assam Bamboo Collective');

INSERT INTO artisans (name, cluster, state, craft_focus, phone_masked, preferred_language, verified_gi, verified_status, onboarded_at, monthly_revenue, completed_orders, active_listings, production_capacity, bio, avatar_url, created_at, updated_at)
SELECT 'Mina Debbarma', 'Tripura Cane Artisans', 'Tripura', 'wood', '+91 96•••• 2215', 'en', TRUE, 'verified', CURDATE(), 68000.00, 19, 1, '180 trays / month',
       'Lightweight braided cane serving trays, planters, and sustainable home organizers.',
       '/src/assets/images/landing_craft_cane_basket_1797875758851.jpg', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM artisans WHERE name = 'Mina Debbarma' AND cluster = 'Tripura Cane Artisans');

-- =====================================================================
-- PRODUCTS (16 Published Products — 2 per buyer category tab)
-- =====================================================================
INSERT IGNORE INTO products (
    sku, artisan_id, artisan_name, cluster, state, category,
    image_url, title_en, title_hi, description_en, description_hi,
    bullets_en_json, bullets_hi_json, tags_json, materials_json,
    color, dimensions, weight, production_days, hsn_code, gem_category,
    raw_material_cost, labor_hours, hourly_labor_rate, packaging_cost, transport_cost,
    suggested_price, price_range_min, price_range_max, price,
    moq, stock, in_stock, published, moderated, status, data_origin,
    views, inquiries_count, created_at, updated_at
)
VALUES
('KS-VAR-1001', (SELECT id FROM artisans WHERE name='Meera Devi' LIMIT 1), 'Meera Devi', 'Varanasi Handloom', 'Uttar Pradesh', 'textile',
 '/src/assets/images/craft_banarasi_silk_1797765146892.jpg',
 'Banarasi Kadhwa Silk Saree', 'बनारसी कढ़वा सिल्क साड़ी',
 'Handwoven mulberry silk saree with antique gold zari floral motifs woven on wooden pit looms.',
 'लकड़ी के पिट लूम पर बुनी गई शुद्ध मलबरी सिल्क बनारसी साड़ी।',
 '["100% pure mulberry silk","GI-tagged Varanasi weave","Gift-ready cotton wrap"]', '["शुद्ध मलबरी सिल्क","जीआई टैग"]',
 '["silk","zari","banarasi","handloom","textile","saree"]', '["Mulberry Silk","Gold Zari"]',
 'Indigo & Gold', '6.3 m', '650 g', 14, '5007', 'Handloom Silk Sarees',
 4800, 36, 90, 220, 150, 14500, 12800, 16500, 14500, 2, 12, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-KUT-1002', (SELECT id FROM artisans WHERE name='Bhavna Ben' LIMIT 1), 'Bhavna Ben', 'Kutch Weavers', 'Gujarat', 'textile',
 '/src/assets/images/craft_kutch_shawl_1797765150017.jpg',
 'Kutch Mirror-Work Wool Shawl', 'कच्छ मिरर-वर्क ऊनी शॉल',
 'Warm handwoven wool shawl finished with authentic Rabari geometric mirror embroidery.',
 'प्रामाणिक रबारी मिरर कढ़ाई से सजी ऊनी शॉल।',
 '["Hand-spun wool","Authentic Abhla mirror work","Women-led collective"]', '["हाथ से काता ऊन","मिरर वर्क"]',
 '["shawl","kutch","embroidery","wool","textile"]', '["Wool","Glass Mirrors"]',
 'Black & Crimson', '2.1 m x 1 m', '480 g', 10, '6214', 'Handloom Shawls',
 950, 14, 70, 90, 70, 3600, 3150, 4150, 3600, 8, 30, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-JAI-1003', (SELECT id FROM artisans WHERE name='Ramesh Kumhar' LIMIT 1), 'Ramesh Kumhar', 'Jaipur Blue Pottery', 'Rajasthan', 'pottery',
 '/src/assets/images/craft_blue_pottery_1797765149344.jpg',
 'Jaipur Blue Pottery Floral Vase', 'जयपुर ब्लू पॉटरी फूलदान',
 'Lead-free quartz-glazed ceramic vase hand-painted in cobalt and turquoise floral motifs.',
 'कोबाल्ट और फ़िरोज़ी डिज़ाइन वाला जयपुर ब्लू पॉटरी फूलदान।',
 '["Lead-free quartz glaze","Hand-painted floral motif","Export foam packing"]', '["लेड-फ्री ग्लेज़","हैंड-पेंटेड"]',
 '["pottery","jaipur","vase","ceramic"]', '["Quartz","Natural Glaze"]',
 'Cobalt Blue', '25 cm H', '900 g', 8, '6913', 'Ceramic Handicrafts',
 450, 8, 70, 110, 80, 1950, 1700, 2250, 1950, 10, 45, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-KHU-1004', (SELECT id FROM artisans WHERE name='Kavita Prajapati' LIMIT 1), 'Kavita Prajapati', 'Khurja Ceramic Hub', 'Uttar Pradesh', 'pottery',
 '/src/assets/images/craft_blue_pottery_1797765149344.jpg',
 'Glazed Ceramic Tea Set (6 pcs)', 'ग्लेज़्ड सिरेमिक टी सेट',
 'Hand-thrown stoneware tea set designed for boutique cafes and ethical gifting.',
 'बुटिक कैफे और गिफ्टिंग के लिए हस्तनिर्मित सिरेमिक टी सेट।',
 '["Food-safe glaze","Microwave safe","Bulk hotel sets"]', '["फूड-सेफ ग्लेज़","माइक्रोवेव सेफ"]',
 '["pottery","ceramic","tableware","tea set"]', '["Stoneware Clay"]',
 'Teal & Cream', '6 cups + kettle', '1.8 kg', 7, '6912', 'Tableware & Pottery',
 520, 9, 65, 130, 90, 2250, 1980, 2580, 2250, 6, 35, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-MYS-1005', (SELECT id FROM artisans WHERE name='Nagaraj Rao' LIMIT 1), 'Nagaraj Rao', 'Mysuru Rosewood Inlay', 'Karnataka', 'wood',
 '/src/assets/images/craft_wooden_elephant_1797765149498.jpg',
 'Mysuru Rosewood Inlay Elephant', 'मैसूर रोज़वुड इनले हाथी',
 'Hand-carved rosewood elephant sculpture detailed with delicate natural wood inlay craftsmanship.',
 'प्राकृतिक इनले कार्य से सजी रोज़वुड हाथी मूर्ति।',
 '["Sustainably sourced rosewood","Natural oil polish","Export crate ready"]', '["ऑयल पॉलिश","हस्तकला"]',
 '["wood","woodcraft","rosewood","mysuru","elephant"]', '["Rosewood","Inlay"]',
 'Dark Walnut', '15 cm x 18 cm', '750 g', 9, '4420', 'Wood Handicrafts',
 850, 12, 75, 100, 80, 3200, 2800, 3680, 3200, 6, 25, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-SAH-1006', (SELECT id FROM artisans WHERE name='Farooq Ahmad' LIMIT 1), 'Farooq Ahmad', 'Saharanpur Woodcraft', 'Uttar Pradesh', 'wood',
 '/src/assets/images/craft_wooden_elephant_1797765149498.jpg',
 'Carved Sheesham Jali Keepsake Box', 'नक्काशीदार शीशम बॉक्स',
 'Hand-carved Sheesham wooden jewelry and spice box with classic brass latch.',
 'पीतल के लॉक के साथ हाथ से तराशा गया शीशम लकड़ी का बॉक्स।',
 '["Solid Sheesham wood","Hand-carved lid","Corporate gift ready"]', '["शीशम की लकड़ी","हाथ की नक्काशी"]',
 '["wood","woodcraft","sheesham","box","carving"]', '["Sheesham Wood","Brass"]',
 'Warm Chestnut', '20 cm x 12 cm', '520 g', 6, '4420', 'Wooden Boxes & Decor',
 410, 7, 70, 75, 55, 1680, 1480, 1940, 1680, 10, 40, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-BAN-1007', (SELECT id FROM artisans WHERE name='Lakshmi Das' LIMIT 1), 'Lakshmi Das', 'Bankura Terracotta', 'West Bengal', 'jewelry',
 '/src/assets/images/craft_terracotta_necklace_1797765148686.jpg',
 'Bankura Terracotta Statement Necklace', 'बांकुरा टेराकोटा हार',
 'Hand-molded kiln-fired terracotta necklace hand-painted with natural earth pigments.',
 'प्राकृतिक मिट्टी के रंगों से चित्रित बांकुरा टेराकोटा हार।',
 '["Ultra-lightweight clay","Skin-friendly dyes","Adjustable cotton dori"]', '["हल्की मिट्टी","प्राकृतिक रंग"]',
 '["jewelry","terracotta","necklace","clay"]', '["Terracotta","Cotton Cord"]',
 'Earth Red & Gold', 'Adjustable 45 cm', '85 g', 4, '7117', 'Artisan Jewelry',
 180, 5, 60, 45, 35, 1250, 1100, 1450, 1250, 15, 60, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-JAI-1008', (SELECT id FROM artisans WHERE name='Sunita Soni' LIMIT 1), 'Sunita Soni', 'Jaipur Kundan Guild', 'Rajasthan', 'jewelry',
 '/src/assets/images/craft_terracotta_necklace_1797765148686.jpg',
 'Meenakari Hand-Painted Earring Set', 'मीनाकारी झुमका सेट',
 'Traditional hand-enameled brass jhumka earrings finished with pearl drops.',
 'मोती लटकन के साथ हाथ से मीनाकारी किए गए पीतल के झुमके।',
 '["Nickel-free brass","Hand-painted enamel","Velvet gift pouch"]', '["निकल-फ्री पीतल","गिफ्ट पाउच"]',
 '["jewelry","meenakari","earrings","jhumka"]', '["Brass","Enamel"]',
 'Emerald & Gold', '6 cm drop', '42 g', 5, '7117', 'Ethnic Jewelry',
 290, 6, 70, 50, 40, 1450, 1270, 1660, 1450, 12, 55, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-BAS-1009', (SELECT id FROM artisans WHERE name='Sukhram Baghel' LIMIT 1), 'Sukhram Baghel', 'Bastar Dhokra', 'Chhattisgarh', 'metalwork',
 '/src/assets/images/craft_dhokra_brass_1797765148418.jpg',
 'Bastar Dhokra Brass Ritual Lamp', 'बस्तर ढोकरा पीतल दीपक',
 'Traditional lost-wax cast brass diya lamp showcasing authentic Bastar tribal artistry.',
 'पारंपरिक लॉस्ट-वैक्स ढोकरा कला से निर्मित पीतल दीपक।',
 '["Lost-wax casting","Antique patina finish","Unique mold per piece"]', '["लॉस्ट-वैक्स कास्टिंग","एंटीक फिनिश"]',
 '["metalwork","brass","dhokra","lamp"]', '["Recycled Brass"]',
 'Antique Brass', '22 cm H', '1.1 kg', 12, '8306', 'Metal Handicrafts',
 1250, 16, 75, 150, 120, 4800, 4200, 5500, 4800, 5, 20, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-BID-1010', (SELECT id FROM artisans WHERE name='Imran Qureshi' LIMIT 1), 'Imran Qureshi', 'Bidar Bidriware', 'Karnataka', 'metalwork',
 '/src/assets/images/landing_craft_bidri_vase_1797875784721.jpg',
 'Bidriware Silver Inlay Surahi Vase', 'बिदरीवेअर सिल्वर इनले सुराही',
 'Matte blackened alloy vase inlaid with intricate pure silver geometric patterns.',
 'शुद्ध चांदी की जड़ाई वाला हस्तनिर्मित बिदरीवेअर फूलदान।',
 '["Pure silver inlay","GI-certified Bidar craft","Luxury gift box"]', '["शुद्ध चांदी इनले","जीआई प्रमाणित"]',
 '["metalwork","bidriware","vase","silver"]', '["Zinc-Copper Alloy","Silver"]',
 'Matte Black & Silver', '24 cm H', '1.3 kg', 15, '8306', 'Bidriware Metal Art',
 1900, 22, 85, 180, 140, 6900, 6070, 7900, 6900, 3, 10, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-MIT-1011', (SELECT id FROM artisans WHERE name='Rekha Jha' LIMIT 1), 'Rekha Jha', 'Mithila Madhubani Hub', 'Bihar', 'textile',
 '/src/assets/images/landing_craft_madhubani_1797875768353.jpg',
 'Madhubani Tree of Life Folk Painting', 'मधुबनी ट्री ऑफ लाइफ पेंटिंग',
 'Original hand-painted Madhubani wall artwork rendered with natural mineral pigments.',
 'प्राकृतिक खनिज रंगों से निर्मित मूल मधुबनी पेंटिंग।',
 '["Natural mineral pigments","Acid-free cotton paper","Signed by artist"]', '["प्राकृतिक रंग","कलाकार द्वारा हस्ताक्षरित"]',
 '["painting","paintings","madhubani","folk art","wall art"]', '["Handmade Paper","Natural Colors"]',
 'Multi-Color', '45 cm x 60 cm', '280 g', 8, '9701', 'Hand-Painted Folk Art',
 420, 14, 70, 90, 60, 2950, 2600, 3400, 2950, 4, 18, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-RAG-1012', (SELECT id FROM artisans WHERE name='Balaram Maharana' LIMIT 1), 'Balaram Maharana', 'Raghurajpur Pattachitra', 'Odisha', 'textile',
 '/src/assets/images/landing_craft_madhubani_1797875768353.jpg',
 'Odisha Pattachitra Heritage Scroll', 'ओडिशा पट्टचित्र स्क्रॉल पेंटिंग',
 'Traditional Pattachitra mythological painting executed on layered tamarind-seed canvas.',
 'पारंपरिक रंगों से तैयार हस्तनिर्मित ओडिशा पट्टचित्र पेंटिंग।',
 '["Handmade tussar canvas","Stone & vegetable dyes","Tube shipped safely"]', '["प्राकृतिक पत्थर रंग","सुरक्षित पैकिंग"]',
 '["painting","paintings","pattachitra","wall art","odisha"]', '["Treated Cotton Canvas","Stone Colors"]',
 'Terracotta & Indigo', '50 cm x 70 cm', '340 g', 12, '9701', 'Traditional Paintings',
 650, 18, 75, 110, 75, 3850, 3380, 4420, 3850, 3, 14, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-SAN-1013', (SELECT id FROM artisans WHERE name='Asha Verma' LIMIT 1), 'Asha Verma', 'Sanganer Block Print', 'Rajasthan', 'textile',
 '/src/assets/images/landing_craft_blockprint_1797875763904.jpg',
 'Block-Printed Cotton Table Runner & Napkins', 'ब्लॉक-प्रिंट कॉटन टेबल रनर',
 'Artisan hand block-printed home decor dining runner paired with four matching napkins.',
 'हाथ के ब्लॉक प्रिंट से तैयार होम डेकोर टेबल रनर और नैपकिन सेट।',
 '["AZO-free natural dyes","Pre-shrunk cotton","Hospitality bulk orders"]', '["प्राकृतिक रंग","हैंड ब्लॉक प्रिंट"]',
 '["home decor","decor","runner","blockprint","tableware"]', '["Organic Cotton"]',
 'Indigo & Ivory', '180 cm x 35 cm', '420 g', 5, '6304', 'Home Decor Textiles',
 380, 7, 65, 65, 45, 1650, 1450, 1900, 1650, 10, 45, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-MOR-1014', (SELECT id FROM artisans WHERE name='Deepak Vishwakarma' LIMIT 1), 'Deepak Vishwakarma', 'Moradabad Brass Decor', 'Uttar Pradesh', 'metalwork',
 '/src/assets/images/landing_craft_bidri_vase_1797875784721.jpg',
 'Hammered Brass Hanging Lantern', 'हस्तनिर्मित पीतल लालटेन',
 'Pierced antique brass home decor lantern casting warm geometric shadows.',
 'गर्म रोशनी और सुंदर परछाई देने वाली हस्तनिर्मित पीतल की लालटेन।',
 '["Hand-hammered sheet brass","Heat-resistant finish","Hotel lobby ready"]', '["हैंड-हैमर्ड पीतल","एंटीक फिनिश"]',
 '["home decor","decor","lantern","brass","lighting"]', '["Solid Brass"]',
 'Antique Gold', '32 cm H', '1.2 kg', 9, '9405', 'Decorative Lighting',
 920, 11, 70, 120, 90, 3450, 3030, 3960, 3450, 6, 28, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-ASS-1015', (SELECT id FROM artisans WHERE name='Pankaj Baruah' LIMIT 1), 'Pankaj Baruah', 'Assam Bamboo Collective', 'Assam', 'wood',
 '/src/assets/images/landing_craft_cane_basket_1797875758851.jpg',
 'Handwoven Assam Bamboo Storage Basket', 'असम बांस स्टोरेज बास्केट',
 'Zero-plastic braided bamboo storage basket designed for eco-resorts and minimalist homes.',
 'इको-रिसॉर्ट और घर के लिए हाथ से बुनी गई बांस की टोकरी।',
 '["100% biodegradable bamboo","Termite-treated finish","Stackable bulk shipping"]', '["100% प्राकृतिक बांस","इको-फ्रेंडली"]',
 '["bamboo","cane","basket","bamboo & cane","eco"]', '["Seasoned Assam Bamboo"]',
 'Natural Honey', '30 cm D x 25 cm H', '450 g', 4, '4602', 'Bamboo & Cane Products',
 180, 5, 60, 60, 50, 980, 860, 1120, 980, 15, 70, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW()),

('KS-TRI-1016', (SELECT id FROM artisans WHERE name='Mina Debbarma' LIMIT 1), 'Mina Debbarma', 'Tripura Cane Artisans', 'Tripura', 'wood',
 '/src/assets/images/landing_craft_cane_basket_1797875758851.jpg',
 'Braided Cane Serving Tray Pair', 'बेंत की बुनी हुई सर्विंग ट्रे जोड़ी',
 'Hand-braided cane breakfast and serving trays with reinforced woven side handles.',
 'मजबूत हैंडल के साथ हाथ से बुनी गई बेंत की सर्विंग ट्रे की जोड़ी।',
 '["Natural matte lacquer","Lightweight yet durable","Boutique cafe packs"]', '["मजबूत और हल्का","प्राकृतिक फिनिश"]',
 '["bamboo","cane","tray","bamboo & cane","serving"]', '["Natural Cane"]',
 'Warm Rattan', '40 cm x 28 cm', '620 g', 5, '4602', 'Cane Handicrafts',
 290, 7, 65, 70, 55, 1490, 1310, 1710, 1490, 10, 40, TRUE, TRUE, TRUE, 'published', 'simulated_seed', 0, 0, NOW(), NOW());
