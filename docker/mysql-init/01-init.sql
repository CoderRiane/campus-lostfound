SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS lost_found DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE lost_found;

ALTER DATABASE lost_found CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    type VARCHAR(20) NOT NULL,
    title VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    location VARCHAR(100) NOT NULL,
    event_time VARCHAR(30) NOT NULL,
    publisher_id BIGINT NULL,
    publisher_name VARCHAR(50) NULL,
    publisher_phone VARCHAR(30) NULL,
    description VARCHAR(500) NOT NULL,
    quantity VARCHAR(30) NULL,
    brand VARCHAR(100) NULL,
    material VARCHAR(100) NULL,
    model VARCHAR(100) NULL,
    image_url VARCHAR(255) NULL,
    is_sensitive TINYINT(1) NOT NULL DEFAULT 0,
    is_valuable TINYINT(1) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT '招领中',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claim_record (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    item_id BIGINT NOT NULL,
    item_title VARCHAR(100) NOT NULL,
    claimer_user_id BIGINT NOT NULL,
    claimer_name VARCHAR(50) NOT NULL,
    contact_phone VARCHAR(30) NOT NULL,
    claim_description VARCHAR(500) NOT NULL,
    appointment_time VARCHAR(30) NOT NULL,
    evidence_summary VARCHAR(500) NULL,
    status VARCHAR(20) NOT NULL DEFAULT '待审核',
    review_remark VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(200) NOT NULL,
    real_name VARCHAR(50) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    role VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT '正常',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS handover_record (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    item_id BIGINT NOT NULL,
    item_title VARCHAR(100) NOT NULL,
    police_station VARCHAR(100) NOT NULL,
    receipt_number VARCHAR(100) NOT NULL,
    handler_name VARCHAR(50) NOT NULL,
    remark VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO sys_user (username, password, real_name, phone, role, status)
VALUES ('admin', 'admin123', '系统管理员', '13800000000', 'ADMIN', '正常')
ON DUPLICATE KEY UPDATE username = VALUES(username);

INSERT INTO sys_user (username, password, real_name, phone, role, status)
VALUES ('student01', 'admin123', '测试学生', '13900000000', 'USER', '正常')
ON DUPLICATE KEY UPDATE username = VALUES(username);

INSERT INTO item (type, title, category, location, event_time, description, quantity, brand, material, model, status)
SELECT '招领', '黑色校园卡卡套', '证件', '图书馆一楼服务台', '2026-04-01 16:20', '卡套内有校园卡，已对卡号区域做脱敏处理。', '1', '无', '皮质', '卡套款', '招领中'
WHERE NOT EXISTS (SELECT 1 FROM item WHERE title = '黑色校园卡卡套');

INSERT INTO item (type, title, category, location, event_time, publisher_id, publisher_name, publisher_phone, description, quantity, brand, material, model, status)
SELECT '寻物', '银色 U 盘', '电子产品', '教学楼 A302', '2026-04-02 09:10', u.id, u.real_name, u.phone, '金属外壳，容量 64G，侧面有蓝色贴纸。', '1', '闪迪', '金属', '64G', '寻找中'
FROM sys_user u
WHERE u.username = 'student01'
  AND NOT EXISTS (SELECT 1 FROM item WHERE title = '银色 U 盘');

UPDATE item i
JOIN sys_user u ON u.username = 'student01'
SET i.publisher_id = u.id,
    i.publisher_name = u.real_name,
    i.publisher_phone = u.phone
WHERE i.title = '银色 U 盘'
  AND i.type = '寻物'
  AND (i.publisher_id IS NULL OR i.publisher_name IS NULL OR i.publisher_phone IS NULL);

INSERT INTO item (type, title, category, location, event_time, description, quantity, brand, material, model, status)
SELECT '招领', '深蓝色水杯', '生活用品', '操场看台', '2026-03-30 18:00', '保温杯，杯盖有划痕，已登记待认领。', '1', '富光', '不锈钢', '保温杯', '已归还'
WHERE NOT EXISTS (SELECT 1 FROM item WHERE title = '深蓝色水杯');
