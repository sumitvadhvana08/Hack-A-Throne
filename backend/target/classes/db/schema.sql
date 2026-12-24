-- =====================================================================
-- KalaSetu Complete MySQL 8 Database Schema (Phase 1 + Phase 2)
-- Matches Spring Data JPA entities in com.kalasetu.api.entity
-- =====================================================================

CREATE DATABASE IF NOT EXISTS kalasetu
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kalasetu;

-- ---------------------------------------------------------------------
-- 1. Users (Phase 1: Google OAuth2 + Email OTP, passwordless)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NULL,
    email VARCHAR(191) NOT NULL,
    password_hash VARCHAR(255) NULL,
    google_id VARCHAR(128) NULL,
    profile_picture_url VARCHAR(512) NULL,
    role ENUM('SELLER', 'BUYER', 'ADMIN') NULL,
    auth_provider ENUM('GOOGLE', 'EMAIL_OTP', 'LOCAL', 'BOTH') NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT uk_users_google_id UNIQUE (google_id),
    INDEX idx_users_email (email),
    INDEX idx_users_google_id (google_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Email OTPs (Phase 1 & 2: hashed single-use codes)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_otps (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    purpose ENUM('REGISTER_VERIFY', 'LOGIN_VERIFY') NULL,
    expires_at TIMESTAMP NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email_otps_email_created (email, created_at),
    INDEX idx_email_otps_email_active (email, used, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Artisans (Seller Profiles)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS artisans (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL,
    name VARCHAR(120) NOT NULL,
    cluster VARCHAR(120) NOT NULL,
    state VARCHAR(80) NOT NULL DEFAULT 'India',
    craft_focus ENUM('textile', 'pottery', 'metalwork', 'wood', 'jewelry') NOT NULL DEFAULT 'textile',
    phone_masked VARCHAR(32) NULL,
    preferred_language ENUM('en', 'hi', 'gu') NOT NULL DEFAULT 'hi',
    verified_gi BOOLEAN NOT NULL DEFAULT FALSE,
    verified_status ENUM('verified', 'pending', 'standard') NOT NULL DEFAULT 'pending',
    onboarded_at DATE NOT NULL DEFAULT (CURRENT_DATE),
    monthly_revenue DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    completed_orders INT NOT NULL DEFAULT 0,
    active_listings INT NOT NULL DEFAULT 0,
    production_capacity VARCHAR(120) NULL,
    bio TEXT NULL,
    avatar_url VARCHAR(512) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_artisans_user UNIQUE (user_id),
    CONSTRAINT fk_artisans_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Buyer Profiles (B2B Sourcing Accounts)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS buyer_profiles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL,
    business_name VARCHAR(160) NOT NULL,
    contact_person VARCHAR(120) NOT NULL,
    business_category VARCHAR(120) NULL,
    business_type ENUM('retailer', 'wholesaler', 'exporter', 'hospitality', 'institutional') NOT NULL DEFAULT 'retailer',
    location VARCHAR(160) NULL,
    preferred_categories_json TEXT NULL,
    expected_monthly_qty VARCHAR(80) NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_buyers_user UNIQUE (user_id),
    CONSTRAINT fk_buyers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Products (Craft Listings)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(64) NOT NULL,
    artisan_id BIGINT NOT NULL,
    artisan_name VARCHAR(120) NOT NULL,
    cluster VARCHAR(120) NOT NULL,
    state VARCHAR(80) NOT NULL DEFAULT 'India',
    category ENUM('textile', 'pottery', 'metalwork', 'wood', 'jewelry') NOT NULL,
    image_url MEDIUMTEXT NOT NULL,
    original_image_url MEDIUMTEXT NULL,
    title_en VARCHAR(200) NOT NULL,
    title_hi VARCHAR(200) NOT NULL,
    description_en TEXT NULL,
    description_hi TEXT NULL,
    bullets_en_json TEXT NULL,
    bullets_hi_json TEXT NULL,
    tags_json TEXT NULL,
    materials_json TEXT NULL,
    color VARCHAR(64) NULL DEFAULT 'Natural',
    dimensions VARCHAR(120) NULL,
    weight VARCHAR(64) NULL,
    production_days INT NOT NULL DEFAULT 10,
    hsn_code VARCHAR(32) NULL,
    gem_category VARCHAR(160) NULL,
    raw_material_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    labor_hours DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
    hourly_labor_rate DECIMAL(8, 2) NOT NULL DEFAULT 60.00,
    packaging_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    transport_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    suggested_price DECIMAL(10, 2) NOT NULL,
    price_range_min DECIMAL(10, 2) NOT NULL,
    price_range_max DECIMAL(10, 2) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    moq INT NOT NULL DEFAULT 1,
    stock INT NOT NULL DEFAULT 5,
    in_stock BOOLEAN NOT NULL DEFAULT TRUE,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    moderated BOOLEAN NOT NULL DEFAULT TRUE,
    status ENUM('draft', 'published', 'out_of_stock', 'queued_offline') NOT NULL DEFAULT 'published',
    data_origin VARCHAR(32) NOT NULL DEFAULT 'live_gemini',
    views INT NOT NULL DEFAULT 0,
    inquiries_count INT NOT NULL DEFAULT 0,
    voice_transcript TEXT NULL,
    source_language ENUM('en', 'hi', 'gu') NULL,
    pricing_reason TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_products_sku UNIQUE (sku),
    CONSTRAINT fk_products_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    INDEX idx_products_category_pub (category, published),
    INDEX idx_products_artisan (artisan_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Saved Products (Buyer Bookmarks, Many-to-Many)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS saved_products (
    buyer_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (buyer_id, product_id),
    CONSTRAINT fk_saved_prod_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_prod_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. Saved Artisans (Buyer Bookmarks, Many-to-Many)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS saved_artisans (
    buyer_id BIGINT NOT NULL,
    artisan_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (buyer_id, artisan_id),
    CONSTRAINT fk_saved_art_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_art_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. Buyer Inquiries / Bulk RFQs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS buyer_inquiries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    product_title VARCHAR(200) NOT NULL,
    product_image MEDIUMTEXT NULL,
    artisan_id BIGINT NOT NULL,
    artisan_name VARCHAR(120) NOT NULL,
    buyer_id BIGINT NULL,
    buyer_name VARCHAR(120) NOT NULL,
    organization VARCHAR(160) NOT NULL,
    buyer_type ENUM('b2b_retailer', 'exporter', 'government_gem', 'boutique') NOT NULL DEFAULT 'b2b_retailer',
    quantity INT NOT NULL,
    offered_price_per_unit DECIMAL(10, 2) NOT NULL,
    counter_price_per_unit DECIMAL(10, 2) NULL,
    delivery_location VARCHAR(160) NULL,
    required_by_date DATE NULL,
    production_timeline_days INT NULL,
    message TEXT NOT NULL,
    status ENUM('new', 'countered', 'accepted', 'declined') NOT NULL DEFAULT 'new',
    artisan_response TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_inq_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_inq_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    CONSTRAINT fk_inq_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE SET NULL,
    INDEX idx_inq_artisan (artisan_id),
    INDEX idx_inq_buyer (buyer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. Quotation Events (Negotiation Audit Trail)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quotation_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    inquiry_id BIGINT NOT NULL,
    actor ENUM('buyer', 'seller') NOT NULL,
    action VARCHAR(160) NOT NULL,
    price_per_unit DECIMAL(10, 2) NULL,
    note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_qevent_inquiry FOREIGN KEY (inquiry_id) REFERENCES buyer_inquiries(id) ON DELETE CASCADE,
    INDEX idx_qevent_inquiry (inquiry_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. Marketplace Orders
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketplace_orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL,
    inquiry_id BIGINT NULL,
    product_id BIGINT NOT NULL,
    product_title VARCHAR(200) NOT NULL,
    product_image MEDIUMTEXT NULL,
    artisan_id BIGINT NOT NULL,
    artisan_name VARCHAR(120) NOT NULL,
    buyer_id BIGINT NULL,
    buyer_organization VARCHAR(160) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    delivery_location VARCHAR(160) NOT NULL,
    status ENUM('confirmed', 'in_production', 'shipped', 'completed') NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_orders_number UNIQUE (order_number),
    CONSTRAINT uk_orders_inquiry UNIQUE (inquiry_id),
    CONSTRAINT fk_ord_inquiry FOREIGN KEY (inquiry_id) REFERENCES buyer_inquiries(id) ON DELETE SET NULL,
    CONSTRAINT fk_ord_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ord_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ord_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE SET NULL,
    INDEX idx_orders_artisan (artisan_id),
    INDEX idx_orders_buyer (buyer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. Chat Messages
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    thread_id VARCHAR(80) NOT NULL,
    artisan_id BIGINT NOT NULL,
    artisan_name VARCHAR(120) NOT NULL,
    buyer_id BIGINT NULL,
    buyer_org VARCHAR(160) NOT NULL,
    product_id BIGINT NULL,
    product_title VARCHAR(200) NULL,
    sender_role ENUM('buyer', 'seller') NOT NULL,
    sender_name VARCHAR(120) NOT NULL,
    text TEXT NOT NULL,
    language ENUM('en', 'hi', 'gu') NOT NULL DEFAULT 'en',
    translated_text TEXT NULL,
    translated_lang ENUM('en', 'hi', 'gu') NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id) ON DELETE SET NULL,
    CONSTRAINT fk_msg_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    INDEX idx_msg_thread (thread_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 12. Artisan Notifications
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS artisan_notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    artisan_id BIGINT NOT NULL,
    type ENUM('inquiry', 'order', 'tip', 'sync') NOT NULL,
    title_key VARCHAR(80) NOT NULL,
    messages_json TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_artisan FOREIGN KEY (artisan_id) REFERENCES artisans(id) ON DELETE CASCADE,
    INDEX idx_notif_artisan (artisan_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 13. Comparable Market Items (Pricing Benchmark Seed Data)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comparable_market_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    category ENUM('textile', 'pottery', 'metalwork', 'wood', 'jewelry') NOT NULL,
    origin VARCHAR(120) NOT NULL,
    material_keywords_json TEXT NOT NULL,
    labor_hours DECIMAL(6, 2) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    channel VARCHAR(100) NOT NULL,
    demand_trend_pct DECIMAL(5, 2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 14. Newsletter Subscribers
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(191) NOT NULL,
    subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_newsletter_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 15. AI Jobs Audit Log
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_jobs (
    id VARCHAR(64) PRIMARY KEY,
    user_id BIGINT NULL,
    type ENUM('image_analysis', 'transcribe', 'catalog', 'pricing', 'tts', 'search', 'translate') NOT NULL,
    status ENUM('queued', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'queued',
    error_message TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_aijob_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- Seed Comparable Market Items (for Pricing Engine)
-- =====================================================================
INSERT INTO comparable_market_items (title, category, origin, material_keywords_json, labor_hours, price, channel, demand_trend_pct)
VALUES
  ('Handwoven Banarasi Kadhwa Silk Saree', 'textile', 'Varanasi, UP', '["silk","zari","banarasi","handloom"]', 48.0, 14500.00, 'B2B Boutique', 12.50),
  ('Kutch Mirror-Work Wool Shawl', 'textile', 'Bhuj, Gujarat', '["wool","mirror","embroidery","kutch"]', 18.0, 3600.00, 'D2C Craft Portal', 9.00),
  ('Jaipur Blue Pottery Floral Vase', 'pottery', 'Jaipur, Rajasthan', '["quartz","blue pottery","glazed","ceramic"]', 8.0, 1950.00, 'Hospitality B2B', 14.20),
  ('Bastar Dhokra Brass Ritual Lamp', 'metalwork', 'Bastar, Chhattisgarh', '["brass","dhokra","lost-wax"]', 16.0, 4800.00, 'Export Gallery', 11.00),
  ('Mysuru Rosewood Inlay Elephant', 'wood', 'Mysuru, Karnataka', '["rosewood","inlay","woodcraft"]', 14.0, 3200.00, 'Corporate Gifting', 8.40),
  ('Bankura Terracotta Statement Necklace', 'jewelry', 'Bankura, WB', '["terracotta","clay","necklace","beads"]', 6.0, 1250.00, 'Ethical Retail', 10.60);
