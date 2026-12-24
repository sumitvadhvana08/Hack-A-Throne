-- =====================================================================
-- KalaSetu Curated Sample Market Benchmarks (45 rows: 9 per category)
-- NOTE: These are curated REFERENCE sample records, NOT live market prices.
-- Safe to run once on a clean comparable_market_items table.
-- =====================================================================

USE kalasetu;

INSERT INTO comparable_market_items (title, category, origin, material_keywords_json, labor_hours, price, channel, demand_trend_pct)
VALUES
  -- TEXTILE (9)
  ('Handwoven Banarasi Kadhwa Silk Saree', 'textile', 'Varanasi, UP', '["silk","zari","banarasi","handloom","saree"]', 48.0, 14500.00, 'B2B Boutique', 12.50),
  ('Kutch Ahir Mirror-Work Wool Shawl', 'textile', 'Bhuj, Gujarat', '["wool","mirror","embroidery","kutch","shawl"]', 18.0, 3600.00, 'D2C Craft Portal', 9.00),
  ('Chanderi Cotton-Silk Dupatta', 'textile', 'Chanderi, MP', '["cotton","silk","dupatta","handloom","zari"]', 14.0, 2200.00, 'Retail Boutique', 10.20),
  ('Pochampally Ikat Cotton Saree', 'textile', 'Pochampally, Telangana', '["cotton","ikat","handloom","saree","weave"]', 24.0, 3800.00, 'Wholesale Ethnic', 8.50),
  ('Bhagalpuri Tussar Silk Stole', 'textile', 'Bhagalpur, Bihar', '["tussar","silk","stole","handwoven"]', 8.0, 1450.00, 'Corporate Gifting', 11.40),
  ('Maheshwari Handloom Saree', 'textile', 'Maheshwar, MP', '["cotton","silk","maheshwari","saree","border"]', 20.0, 4200.00, 'B2B Boutique', 9.80),
  ('Bagru Block Print Cotton Table Runner', 'textile', 'Jaipur, Rajasthan', '["cotton","block print","indigo","natural dye"]', 5.0, 680.00, 'Hospitality B2B', 13.00),
  ('Kantha Embroidered Cushion Cover Pair', 'textile', 'Santiniketan, WB', '["cotton","kantha","embroidery","cushion"]', 6.0, 950.00, 'Home Decor Retail', 7.60),
  ('Pashmina Hand-Spun Plain Stole', 'textile', 'Srinagar, J&K', '["pashmina","wool","handspun","stole"]', 32.0, 7800.00, 'Export Gallery', 14.00),

  -- POTTERY (9)
  ('Jaipur Blue Pottery Floral Vase', 'pottery', 'Jaipur, Rajasthan', '["quartz","blue pottery","glazed","ceramic","vase"]', 8.0, 1950.00, 'Hospitality B2B', 14.20),
  ('Khurja Hand-Painted Ceramic Tea Set', 'pottery', 'Khurja, UP', '["ceramic","glazed","tea set","painted"]', 10.0, 2400.00, 'Cafe & Retail', 11.80),
  ('Bankura Terracotta Decorative Horse', 'pottery', 'Bankura, WB', '["terracotta","clay","folk","sculpture"]', 12.0, 1650.00, 'Export Gallery', 9.30),
  ('Longpi Black Stoneware Serving Bowl', 'pottery', 'Ukhrul, Manipur', '["stoneware","black pottery","clay","bowl"]', 7.0, 1400.00, 'Hospitality B2B', 12.70),
  ('Molela Terracotta Wall Plaque', 'pottery', 'Rajsamand, Rajasthan', '["terracotta","clay","wall art","relief"]', 14.0, 2600.00, 'Interior Designers', 8.90),
  ('Nizamabad Black Clay Diya Set (6 pcs)', 'pottery', 'Azamgarh, UP', '["black clay","terracotta","diya","festive"]', 4.0, 520.00, 'Festive Gifting', 15.10),
  ('Kutch Hand-Painted Water Matka', 'pottery', 'Bhuj, Gujarat', '["terracotta","clay","matka","painted"]', 6.0, 890.00, 'D2C Eco Living', 7.40),
  ('Studio Glazed Ceramic Dinner Plate Set', 'pottery', 'Andretta, HP', '["ceramic","stoneware","plate","glazed"]', 9.0, 2900.00, 'Boutique Dining', 10.50),
  ('Blue Pottery Soap Dispenser & Tray', 'pottery', 'Jaipur, Rajasthan', '["blue pottery","quartz","bathroom","decor"]', 5.0, 1150.00, 'Hospitality B2B', 13.40),

  -- METALWORK (9)
  ('Bastar Dhokra Brass Ritual Lamp', 'metalwork', 'Bastar, Chhattisgarh', '["brass","dhokra","lost-wax","lamp"]', 16.0, 4800.00, 'Export Gallery', 11.00),
  ('Moradabad Hammered Brass Urli Bowl', 'metalwork', 'Moradabad, UP', '["brass","hammered","urli","decor"]', 10.0, 2750.00, 'Hospitality B2B', 13.20),
  ('Bidriware Silver Inlay Jewel Box', 'metalwork', 'Bidar, Karnataka', '["zinc","copper","silver inlay","bidri","box"]', 22.0, 5400.00, 'Luxury Gifting', 9.60),
  ('Nachiar Koil Kuthuvilakku Brass Lamp', 'metalwork', 'Thanjavur, TN', '["brass","lamp","temple","cast"]', 18.0, 4200.00, 'Heritage Retail', 8.80),
  ('Aligarh Cast Brass Door Knocker', 'metalwork', 'Aligarh, UP', '["brass","hardware","cast","vintage"]', 6.0, 1280.00, 'Interior Designers', 10.10),
  ('Swamimalai Lost-Wax Bronze Figurine', 'metalwork', 'Thanjavur, TN', '["bronze","lost-wax","sculpture","art"]', 36.0, 12500.00, 'Art Collectors', 12.00),
  ('Kutch Copper Coated Wind Bell', 'metalwork', 'Bhuj, Gujarat', '["copper","iron","bell","outdoor"]', 4.0, 650.00, 'D2C Craft Portal', 7.90),
  ('Jaipur Meenakari Brass Serving Tray', 'metalwork', 'Jaipur, Rajasthan', '["brass","meenakari","enamel","tray"]', 9.0, 2100.00, 'Corporate Gifting', 11.50),
  ('Tikamgarh Dhokra Tribal Musician Set', 'metalwork', 'Tikamgarh, MP', '["brass","dhokra","tribal","figurine"]', 14.0, 3400.00, 'Ethical Retail', 10.40),

  -- WOOD (9)
  ('Mysuru Rosewood Inlay Elephant', 'wood', 'Mysuru, Karnataka', '["rosewood","inlay","woodcraft","elephant"]', 14.0, 3200.00, 'Corporate Gifting', 8.40),
  ('Saharanpur Carved Sheesham Spice Box', 'wood', 'Saharanpur, UP', '["sheesham","carved","wood","spice box"]', 7.0, 1350.00, 'D2C Home Kitchen', 11.20),
  ('Channapatna Lacquered Wooden Toy Set', 'wood', 'Ramanagara, Karnataka', '["wood","lacquer","toy","painted"]', 5.0, 780.00, 'Kids Retail B2B', 13.80),
  ('Kashmir Walnut Wood Carved Jewelry Box', 'wood', 'Srinagar, J&K', '["walnut","wood","carved","box"]', 18.0, 4100.00, 'Export Gallery', 9.90),
  ('Kondapalli Hand-Painted Wooden Doll', 'wood', 'Krishna, AP', '["softwood","painted","doll","folk"]', 6.0, 920.00, 'Cultural Retail', 7.50),
  ('Jodhpur Mango Wood Serving Platter', 'wood', 'Jodhpur, Rajasthan', '["mango wood","platter","serving","decor"]', 4.5, 860.00, 'Hospitality B2B', 12.10),
  ('Bastar Carved Wooden Wall Panel', 'wood', 'Bastar, Chhattisgarh', '["teak","carved","wall panel","tribal"]', 20.0, 4900.00, 'Interior Designers', 8.70),
  ('Etikoppaka Lacquer Wooden Bangles Box', 'wood', 'Visakhapatnam, AP', '["wood","lacquer","box","storage"]', 5.5, 980.00, 'Boutique Gifting', 10.30),
  ('Kerala Hand-Carved Wooden Kathakali Mask', 'wood', 'Thrissur, Kerala', '["wood","painted","mask","decor"]', 15.0, 3600.00, 'Tourism & Export', 9.20),

  -- JEWELRY (9)
  ('Bankura Terracotta Statement Necklace', 'jewelry', 'Bankura, WB', '["terracotta","clay","necklace","beads"]', 6.0, 1250.00, 'Ethical Retail', 10.60),
  ('Jaipur Meenakari Kundan Jhumka Earrings', 'jewelry', 'Jaipur, Rajasthan', '["brass","meenakari","kundan","earrings"]', 5.0, 980.00, 'Boutique Fashion', 13.50),
  ('Tribal Oxidised Brass Choker Set', 'jewelry', 'Kutch, Gujarat', '["brass","oxidised","choker","tribal"]', 7.0, 1450.00, 'D2C Craft Portal', 11.90),
  ('Bidri Pendant With Cotton Cord', 'jewelry', 'Bidar, Karnataka', '["zinc","silver inlay","pendant","necklace"]', 8.0, 1850.00, 'Gallery Boutique', 8.20),
  ('Hyderabadi Lac Glass Bangle Set', 'jewelry', 'Hyderabad, Telangana', '["lac","glass","bangles","festive"]', 4.0, 620.00, 'Wholesale Retail', 12.40),
  ('Dhokra Brass Tribal Cuff Bracelet', 'jewelry', 'Bastar, Chhattisgarh', '["brass","dhokra","bracelet","cuff"]', 6.0, 1100.00, 'Export Fashion', 9.70),
  ('Hand-Painted Wooden Beaded Necklace', 'jewelry', 'Shantiniketan, WB', '["wood","beads","painted","necklace"]', 4.5, 740.00, 'Ethical Retail', 8.80),
  ('Silver-Plated Filigree Drop Earrings', 'jewelry', 'Cuttack, Odisha', '["silver","filigree","earrings","artisan"]', 9.0, 2200.00, 'Luxury Boutique', 14.10),
  ('Beedwork Tribal Statement Collar', 'jewelry', 'Jhabua, MP', '["beads","thread","collar","tribal"]', 8.0, 1320.00, 'Festival Fashion', 10.00);
