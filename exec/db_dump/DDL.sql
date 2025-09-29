CREATE DATABASE IF NOT EXISTS S13P21A201
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE S13P21A201;

-- 1. 사용자(집) 테이블
CREATE TABLE users (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    location_id VARCHAR(255) NOT NULL UNIQUE,
    nickname VARCHAR(100),
    profile_img_url VARCHAR(2048),
    household_members INT NOT NULL DEFAULT 1,
    st_access_token VARCHAR(2048),
    st_refresh_token VARCHAR(2048),
    connection_code VARCHAR(10) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. 제품 정보 테이블 (CSV 통합 구조 반영)
CREATE TABLE products (
    product_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category ENUM('AIRCON','FRIDGE','TV','WASHER','OTHER') NOT NULL,
    external_code VARCHAR(64) NOT NULL,
    product_name VARCHAR(255),
    brand VARCHAR(100),
    price INT,
    currency VARCHAR(3) DEFAULT 'KRW',
    release_date DATE,
    power_watts DECIMAL(10,2),
    image_url VARCHAR(2048),
    specifications JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_category_code UNIQUE (category, external_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. 기기 테이블
CREATE TABLE devices (
    device_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    product_id BIGINT NULL,
    st_device_id VARCHAR(255) NOT NULL,
    device_name VARCHAR(100),
    model_name VARCHAR(100),
    manufacturer VARCHAR(100),
    category VARCHAR(50),
    release_year INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_device_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_device_product FOREIGN KEY (product_id) REFERENCES products(product_id),
    CONSTRAINT uq_user_device UNIQUE (user_id, st_device_id)
);

-- 4. 추천 테이블
CREATE TABLE IF NOT EXISTS recommendations (
    rec_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT NOT NULL,
    device_id  BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    score      DOUBLE NULL,
    rationale  TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_reco_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_reco_device FOREIGN KEY (device_id) REFERENCES devices(device_id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_reco_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 5. 즐겨찾기 테이블
CREATE TABLE favorites (
    favorite_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    rec_id BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_recommendation FOREIGN KEY (rec_id) REFERENCES recommendations(rec_id) ON DELETE CASCADE,
    CONSTRAINT uq_fav UNIQUE (user_id, rec_id)
);