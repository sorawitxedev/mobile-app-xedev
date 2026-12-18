-- ============================================================================
-- ระบบนัดหมายครูที่ปรึกษา (Advisor Appointment System)
-- Database Schema & Seed Data สำหรับ MySQL / MariaDB (XAMPP)
-- Character Set: utf8mb4 / Collation: utf8mb4_unicode_ci
-- Engine: InnoDB
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- 1. สร้างฐานข้อมูล
CREATE DATABASE IF NOT EXISTS `advisor_appointment_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `advisor_appointment_db`;

-- ปิดการตรวจสอบ Foreign Key ชั่วคราวระหว่างลบตารางเดิม (กรณีรันสคริปต์ซ้ำเพื่อทดสอบ)
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `consultation_summaries`;
DROP TABLE IF EXISTS `appointments`;
DROP TABLE IF EXISTS `advisor_schedules`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 2. สร้างตาราง (Tables)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ตารางที่ 1: users
-- จัดเก็บผู้ใช้งานทั้ง 3 บทบาท (student, advisor, admin) ในตารางเดียว
-- รองรับ: การยืนยันตัวตน (NFR-03), ค้นหาครู (FR-02), การตั้งค่าแจ้งเตือน (FR-04)
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `user_id`             INT UNSIGNED     NOT NULL AUTO_INCREMENT COMMENT 'รหัสผู้ใช้ (PK)',
  `username`            VARCHAR(50)      NOT NULL COMMENT 'ชื่อผู้ใช้ หรือ รหัสนักเรียน (ใช้เข้าสู่ระบบ)',
  `email`               VARCHAR(120)     NOT NULL COMMENT 'อีเมลสำหรับเข้าสู่ระบบและรับแจ้งเตือน',
  `password_hash`       VARCHAR(255)     NOT NULL COMMENT 'รหัสผ่านที่เข้ารหัสแบบ Hash (bcrypt/Argon2)',
  `full_name`           VARCHAR(120)     NOT NULL COMMENT 'ชื่อ-นามสกุล',
  `role`                ENUM('student', 'advisor', 'admin') NOT NULL COMMENT 'บทบาทผู้ใช้',
  `department`          VARCHAR(150)     NULL     COMMENT 'ชั้นเรียน/สายการเรียน (นักเรียน) หรือ กลุ่มสาระฯ/แผนก (ครู/แอดมิน)',
  `office_location`     VARCHAR(150)     NULL     COMMENT 'ห้องพักครู/สถานที่นัดพบ (สำหรับครูที่ปรึกษา)',
  `bio`                 VARCHAR(255)     NULL     COMMENT 'คำอธิบายความเชี่ยวชาญ/ขอบเขตการให้คำปรึกษา (สำหรับครู)',
  `assigned_advisor_id` INT UNSIGNED     NULL     COMMENT 'FK อ้างอิงครูที่ปรึกษาประจำตัวของนักเรียน (Self-referencing)',
  `line_user_id`        VARCHAR(100)     NULL     COMMENT 'LINE User ID สำหรับส่งแจ้งเตือนผ่าน LINE OA',
  `notify_email`        TINYINT(1)       NOT NULL DEFAULT 1 COMMENT 'รับแจ้งเตือนทาง Email (1=เปิด, 0=ปิด)',
  `notify_line`         TINYINT(1)       NOT NULL DEFAULT 0 COMMENT 'รับแจ้งเตือนทาง LINE OA (1=เปิด, 0=ปิด)',
  `is_active`           TINYINT(1)       NOT NULL DEFAULT 1 COMMENT 'สถานะการใช้งานบัญชี (1=ใช้งาน, 0=ระงับ)',
  `created_at`          DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'วันเวลาที่สร้างบัญชี',
  `updated_at`          DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'วันเวลาที่แก้ไขล่าสุด',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role_active` (`role`, `is_active`),
  KEY `idx_users_assigned_advisor` (`assigned_advisor_id`),
  CONSTRAINT `fk_users_assigned_advisor`
    FOREIGN KEY (`assigned_advisor_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ข้อมูลผู้ใช้งานระบบทั้งหมด (นักเรียน ครูที่ปรึกษา ผู้ดูแลระบบ)';

-- ----------------------------------------------------------------------------
-- ตารางที่ 2: advisor_schedules
-- จัดเก็บตารางเวลาว่าง ระยะเวลาต่อรอบ และช่วงพักประจำสัปดาห์ของครูที่ปรึกษา
-- รองรับ: FR-01 (Slot & Schedule Management), US-02
-- ----------------------------------------------------------------------------
CREATE TABLE `advisor_schedules` (
  `schedule_id`       INT UNSIGNED      NOT NULL AUTO_INCREMENT COMMENT 'รหัสตารางเวลา (PK)',
  `advisor_id`        INT UNSIGNED      NOT NULL COMMENT 'FK อ้างอิงครูที่ปรึกษา (users.user_id)',
  `day_of_week`       TINYINT UNSIGNED  NOT NULL COMMENT 'วันในสัปดาห์ตาม ISO-8601 (1=จันทร์ ... 7=อาทิตย์)',
  `start_time`        TIME              NOT NULL COMMENT 'เวลาเริ่มเปิดรับนัดหมาย',
  `end_time`          TIME              NOT NULL COMMENT 'เวลาสิ้นสุดการเปิดรับนัดหมาย',
  `slot_duration_min` SMALLINT UNSIGNED NOT NULL DEFAULT 30 COMMENT 'ระยะเวลาต่อรอบการปรึกษา (นาที)',
  `break_start_time`  TIME              NULL     COMMENT 'เวลาเริ่มพัก (ถ้ามี)',
  `break_end_time`    TIME              NULL     COMMENT 'เวลาสิ้นสุดพัก (ถ้ามี)',
  `is_active`         TINYINT(1)        NOT NULL DEFAULT 1 COMMENT 'เปิดรับนัดในวันนี้หรือไม่ (1=เปิด, 0=ปิด)',
  `created_at`        DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`schedule_id`),
  UNIQUE KEY `uq_advisor_schedules_day` (`advisor_id`, `day_of_week`),
  CONSTRAINT `fk_advisor_schedules_advisor`
    FOREIGN KEY (`advisor_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `chk_schedule_day_of_week` CHECK (`day_of_week` BETWEEN 1 AND 7),
  CONSTRAINT `chk_schedule_time_range`  CHECK (`end_time` > `start_time`),
  CONSTRAINT `chk_schedule_duration`    CHECK (`slot_duration_min` BETWEEN 15 AND 120),
  CONSTRAINT `chk_schedule_break_range` CHECK (
    (`break_start_time` IS NULL AND `break_end_time` IS NULL)
    OR (`break_start_time` IS NOT NULL AND `break_end_time` IS NOT NULL
        AND `break_end_time` > `break_start_time`
        AND `break_start_time` >= `start_time`
        AND `break_end_time` <= `end_time`)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ตารางเวลาว่างและช่วงพักประจำสัปดาห์ของครูที่ปรึกษา';

-- ----------------------------------------------------------------------------
-- ตารางที่ 3: appointments
-- จัดเก็บคำขอและรายการนัดหมายทั้งหมด พร้อมสถานะ การขอเลื่อนนัด และลิงก์ประชุมออนไลน์
-- รองรับ: FR-02, FR-03, FR-04 (ตัวติดตาม Reminder), FR-06, US-01, US-04
-- ----------------------------------------------------------------------------
CREATE TABLE `appointments` (
  `appointment_id`      INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสนัดหมายภายใน (PK)',
  `appointment_code`    VARCHAR(20)  NOT NULL COMMENT 'รหัสอ้างอิงนัดหมายสำหรับแสดงผล เช่น APT-2026-001',
  `student_id`          INT UNSIGNED NOT NULL COMMENT 'FK นักเรียนผู้จอง (users.user_id)',
  `advisor_id`          INT UNSIGNED NOT NULL COMMENT 'FK ครูที่ปรึกษาผู้รับนัด (users.user_id)',
  `appointment_date`    DATE         NOT NULL COMMENT 'วันที่นัดหมาย',
  `start_time`          TIME         NOT NULL COMMENT 'เวลาเริ่มนัดหมาย',
  `end_time`            TIME         NOT NULL COMMENT 'เวลาสิ้นสุดนัดหมาย',
  `meeting_mode`        ENUM('onsite', 'online') NOT NULL COMMENT 'รูปแบบการเข้าพบ (On-site / Online)',
  `location`            VARCHAR(150) NULL     COMMENT 'สถานที่พบ (กรณี On-site)',
  `meeting_url`         VARCHAR(500) NULL     COMMENT 'ลิงก์วิดีโอคอลออนไลน์ (กรณี Online หลังอนุมัติ)',
  `meeting_provider`    VARCHAR(50)  NULL     COMMENT 'ผู้ให้บริการประชุมออนไลน์ เช่น Google Meet, MS Teams',
  `meeting_link_status` ENUM('not_applicable', 'pending', 'ready', 'failed')
                        NOT NULL DEFAULT 'not_applicable' COMMENT 'สถานะการสร้างลิงก์ประชุมออนไลน์',
  `topic`               VARCHAR(500) NOT NULL COMMENT 'หัวข้อที่ต้องการปรึกษา',
  `status`              ENUM('pending', 'confirmed', 'rejected', 'reschedule_proposed', 'completed', 'cancelled')
                        NOT NULL DEFAULT 'pending' COMMENT 'สถานะนัดหมาย',
  `decision_reason`     VARCHAR(500) NULL     COMMENT 'เหตุผลประกอบการปฏิเสธ ขอเลื่อนนัด หรือยกเลิก',
  `proposed_date`       DATE         NULL     COMMENT 'วันที่ใหม่ที่ครูเสนอ (กรณี status = reschedule_proposed)',
  `proposed_start_time` TIME         NULL     COMMENT 'เวลาเริ่มใหม่ที่ครูเสนอ',
  `proposed_end_time`   TIME         NULL     COMMENT 'เวลาสิ้นสุดใหม่ที่ครูเสนอ',
  `reminded_1d_at`      DATETIME     NULL     COMMENT 'วันเวลาที่ส่งแจ้งเตือนล่วงหน้า 1 วันแล้ว',
  `reminded_1h_at`      DATETIME     NULL     COMMENT 'วันเวลาที่ส่งแจ้งเตือนล่วงหน้า 1 ชั่วโมงแล้ว',
  `created_at`          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`appointment_id`),
  UNIQUE KEY `uq_appointments_code` (`appointment_code`),
  KEY `idx_appointments_advisor_slot` (`advisor_id`, `appointment_date`, `start_time`, `status`),
  KEY `idx_appointments_student_date` (`student_id`, `appointment_date`),
  KEY `idx_appointments_status_date` (`status`, `appointment_date`, `start_time`),
  CONSTRAINT `fk_appointments_student`
    FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT `fk_appointments_advisor`
    FOREIGN KEY (`advisor_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT `chk_appointment_time_range` CHECK (`end_time` > `start_time`),
  CONSTRAINT `chk_appointment_proposed_time` CHECK (
    `proposed_start_time` IS NULL OR `proposed_end_time` IS NULL
    OR `proposed_end_time` > `proposed_start_time`
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='รายการนัดหมายระหว่างนักเรียนและครูที่ปรึกษา';

-- ----------------------------------------------------------------------------
-- ตารางที่ 4: consultation_summaries
-- จัดเก็บบันทึกสรุปผลการให้คำปรึกษาและข้อตกลงร่วมกัน (แยกตารางเพื่อความเป็นส่วนตัว PDPA)
-- รองรับ: FR-05 (Consultation Summary & History), NFR-03, US-03
-- ----------------------------------------------------------------------------
CREATE TABLE `consultation_summaries` (
  `summary_id`     INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสบันทึกสรุปผล (PK)',
  `appointment_id` INT UNSIGNED NOT NULL COMMENT 'FK อ้างอิงนัดหมาย (1:1 กับ appointments)',
  `advisor_note`   TEXT         NULL     COMMENT 'บันทึกสรุปข้อคิดเห็นของครูที่ปรึกษา',
  `student_note`   TEXT         NULL     COMMENT 'บันทึกสรุปข้อคิดเห็นของนักเรียน',
  `action_plan`    TEXT         NULL     COMMENT 'ข้อตกลงร่วมกัน / แนวทางช่วยเหลือและติดตามผล',
  `created_at`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`summary_id`),
  UNIQUE KEY `uq_summaries_appointment` (`appointment_id`),
  CONSTRAINT `fk_summaries_appointment`
    FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`appointment_id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='บันทึกสรุปผลและแนวทางติดตามการปรึกษา (จำกัดสิทธิ์เฉพาะคู่กรณี)';

-- ----------------------------------------------------------------------------
-- ตารางที่ 5: notifications
-- จัดเก็บรายการแจ้งเตือนในระบบและบันทึกสถานะการส่งผ่าน Email / LINE OA
-- รองรับ: FR-04 (Automated Notification System)
-- ----------------------------------------------------------------------------
CREATE TABLE `notifications` (
  `notification_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสการแจ้งเตือน (PK)',
  `user_id`         INT UNSIGNED NOT NULL COMMENT 'FK ผู้รับการแจ้งเตือน (users.user_id)',
  `appointment_id`  INT UNSIGNED NULL     COMMENT 'FK นัดหมายที่เกี่ยวข้อง (appointments.appointment_id)',
  `event_type`      ENUM('booking_created', 'status_updated', 'reminder_1d', 'reminder_1h')
                    NOT NULL COMMENT 'ประเภทเหตุการณ์ที่ทำให้เกิดการแจ้งเตือน',
  `channel`         ENUM('in_app', 'email', 'line') NOT NULL DEFAULT 'in_app' COMMENT 'ช่องทางการแจ้งเตือน',
  `title`           VARCHAR(150) NOT NULL COMMENT 'หัวข้อการแจ้งเตือน (ไม่เปิดเผยเนื้อหาอ่อนไหว)',
  `message`         VARCHAR(500) NOT NULL COMMENT 'ข้อความแจ้งเตือนโดยย่อ (วันเวลา สถานะ)',
  `delivery_status` ENUM('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending' COMMENT 'สถานะการส่งแจ้งเตือน',
  `is_read`         TINYINT(1)   NOT NULL DEFAULT 0 COMMENT 'สถานะการอ่านในระบบ (1=อ่านแล้ว, 0=ยังไม่อ่าน)',
  `sent_at`         DATETIME     NULL     COMMENT 'วันเวลาที่ส่งแจ้งเตือนสำเร็จ',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `idx_notifications_user_read` (`user_id`, `is_read`, `created_at`),
  KEY `idx_notifications_appointment` (`appointment_id`),
  KEY `idx_notifications_delivery` (`delivery_status`, `channel`),
  CONSTRAINT `fk_notifications_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_notifications_appointment`
    FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`appointment_id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='บันทึกการแจ้งเตือนทั้งในระบบ Email และ LINE OA';

-- ============================================================================
-- 3. ข้อมูลจำลองสำหรับทดสอบ (Mock / Seed Data)
-- หมายเหตุ: password_hash ด้านล่างเป็นตัวอย่าง bcrypt hash ของคำว่า "password123"
-- ============================================================================

-- 3.1 ผู้ใช้งาน (เพิ่มครูและแอดมินก่อน เพื่อให้นักเรียนอ้างอิง assigned_advisor_id ได้)
INSERT INTO `users`
  (`user_id`, `username`, `email`, `password_hash`, `full_name`, `role`, `department`, `office_location`, `bio`, `assigned_advisor_id`, `line_user_id`, `notify_email`, `notify_line`, `is_active`)
VALUES
  (1, 'admin', 'admin@school.ac.th',
   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'ผู้ดูแลระบบ (งานวิชาการ)', 'admin', 'ฝ่ายบริหารงานวิชาการและเทคโนโลยี',
   NULL, NULL, NULL, NULL, 1, 0, 1),

  (2, 'advisor.somchai', 'somchai.k@school.ac.th',
   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'อ.สมชาย ก้าวหน้า', 'advisor', 'กลุ่มสาระฯ วิทยาศาสตร์ / ครูที่ปรึกษา ม.6/1',
   'อาคาร 2 ห้องพักครู 204',
   'ให้คำปรึกษาด้านการเรียน การเลือกคณะ และการวางแผนอนาคต',
   NULL, 'U_LINE_ADV_001', 1, 1, 1),

  (3, 'advisor.suda', 'suda.p@school.ac.th',
   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'อ.สุดา พัฒนา', 'advisor', 'กลุ่มงานแนะแนวและพัฒนาผู้เรียน',
   'อาคาร 1 ห้องแนะแนว 102',
   'ให้คำปรึกษาด้านทุนการศึกษา สุขภาพใจ และการปรับตัว',
   NULL, NULL, 1, 0, 1),

  (4, '66010123', 'natsinee.s@school.ac.th',
   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'ณัฐสินี ใจดี', 'student', 'ชั้น ม.6/1 • สายวิทย์-คณิต',
   NULL, NULL, 2, 'U_LINE_STU_001', 1, 1, 1),

  (5, '66010456', 'kittipong.m@school.ac.th',
   '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'กิตติพงษ์ มั่นคง', 'student', 'ชั้น ม.6/1 • สายวิทย์-คณิต',
   NULL, NULL, 2, NULL, 1, 0, 1);

-- 3.2 ตารางเวลาว่างของครูที่ปรึกษา (FR-01)
-- day_of_week: 1=จันทร์, 2=อังคาร, 3=พุธ, 4=พฤหัสบดี, 5=ศุกร์
INSERT INTO `advisor_schedules`
  (`advisor_id`, `day_of_week`, `start_time`, `end_time`, `slot_duration_min`, `break_start_time`, `break_end_time`, `is_active`)
VALUES
  -- อ.สมชาย (user_id = 2): เปิดรับนัด จันทร์, พฤหัสบดี, ศุกร์ รอบละ 30 นาที พักเที่ยง 12:00-13:00
  (2, 1, '09:00:00', '16:00:00', 30, '12:00:00', '13:00:00', 1),
  (2, 4, '09:00:00', '16:00:00', 30, '12:00:00', '13:00:00', 1),
  (2, 5, '09:00:00', '12:00:00', 30, NULL, NULL, 1),
  -- อ.สุดา (user_id = 3): เปิดรับนัด อังคาร, ศุกร์ รอบละ 30 นาที พักเที่ยง 12:00-13:00
  (3, 2, '10:00:00', '15:00:00', 30, '12:00:00', '13:00:00', 1),
  (3, 5, '10:00:00', '15:00:00', 30, '12:00:00', '13:00:00', 1);

-- 3.3 รายการนัดหมายจำลอง (ครอบคลุมสถานะ confirmed, pending, reschedule_proposed, completed, rejected)
INSERT INTO `appointments`
  (`appointment_id`, `appointment_code`, `student_id`, `advisor_id`, `appointment_date`, `start_time`, `end_time`,
   `meeting_mode`, `location`, `meeting_url`, `meeting_provider`, `meeting_link_status`,
   `topic`, `status`, `decision_reason`, `proposed_date`, `proposed_start_time`, `proposed_end_time`,
   `reminded_1d_at`, `reminded_1h_at`, `created_at`)
VALUES
  -- 1) ยืนยันแล้ว + Online พร้อมลิงก์ประชุม (FR-02, FR-03, FR-06)
  (1, 'APT-2026-001', 4, 2, '2026-11-12', '09:30:00', '10:00:00',
   'online', NULL, 'https://meet.google.com/abc-defg-hij', 'Google Meet', 'ready',
   'ปรึกษาการเตรียม Portfolio ยื่นรอบ TCAS1', 'confirmed', NULL,
   NULL, NULL, NULL, '2026-11-11 09:30:00', NULL, '2026-11-08 10:15:00'),

  -- 2) รออนุมัติ + On-site (FR-02)
  (2, 'APT-2026-002', 4, 3, '2026-11-13', '11:00:00', '11:30:00',
   'onsite', 'อาคาร 1 ห้องแนะแนว 102', NULL, NULL, 'not_applicable',
   'สอบถามข้อมูลทุนการศึกษาต่อระดับอุดมศึกษา', 'pending', NULL,
   NULL, NULL, NULL, NULL, NULL, '2026-11-09 14:20:00'),

  -- 3) ครูเสนอเลื่อนนัดพร้อมเหตุผลและเวลาใหม่ (FR-03)
  (3, 'APT-2026-003', 4, 2, '2026-11-16', '14:00:00', '14:30:00',
   'onsite', 'อาคาร 2 ห้องพักครู 204', NULL, NULL, 'not_applicable',
   'ติดตามผลการเรียนวิชาฟิสิกส์กลางภาค', 'reschedule_proposed',
   'ครูติดประชุมวิชาการช่วง 14:00 น. ขอเลื่อนเป็นเวลาใหม่ที่สะดวก',
   '2026-11-17', '10:00:00', '10:30:00', NULL, NULL, '2026-11-07 09:00:00'),

  -- 4) เสร็จสิ้นแล้ว + มีบันทึกสรุปผลการปรึกษา (FR-05)
  (4, 'APT-2026-004', 4, 2, '2026-11-05', '10:00:00', '10:30:00',
   'onsite', 'อาคาร 2 ห้องพักครู 204', NULL, NULL, 'not_applicable',
   'วางแผนตารางอ่านหนังสือสอบปลายภาค', 'completed', NULL,
   NULL, NULL, NULL, '2026-11-04 10:00:00', '2026-11-05 09:00:00', '2026-11-01 11:00:00'),

  -- 5) รออนุมัติ + Online จากนักเรียนคนที่ 2 (FR-02)
  (5, 'APT-2026-005', 5, 2, '2026-11-13', '11:00:00', '11:30:00',
   'online', NULL, NULL, NULL, 'pending',
   'ขอคำปรึกษาเรื่องการแบ่งเวลาทำโครงงานวิทยาศาสตร์', 'pending', NULL,
   NULL, NULL, NULL, NULL, NULL, '2026-11-10 08:30:00'),

  -- 6) ปฏิเสธพร้อมเหตุผล (FR-03)
  (6, 'APT-2026-006', 5, 3, '2026-11-10', '13:30:00', '14:00:00',
   'onsite', 'อาคาร 1 ห้องแนะแนว 102', NULL, NULL, 'not_applicable',
   'ขอคำแนะนำเรื่องการสมัครค่ายวิชาการ', 'rejected',
   'ครูติดภารกิจราชการนอกสถานที่ในวันดังกล่าว กรุณาเลือกวันอื่นที่ว่าง',
   NULL, NULL, NULL, NULL, NULL, '2026-11-06 15:10:00');

-- 3.4 บันทึกสรุปผลการให้คำปรึกษา (FR-05, NFR-03)
INSERT INTO `consultation_summaries`
  (`appointment_id`, `advisor_note`, `student_note`, `action_plan`, `created_at`)
VALUES
  (4,
   'นักเรียนมีความตั้งใจดี แนะนำให้ทำสรุปย่อรายสัปดาห์และมาติดตามผลอีกครั้งหลังสอบย่อย',
   'ได้แนวทางจัดลำดับความสำคัญวิชาที่ต้องทบทวนก่อน',
   'ทบทวนวิชาคณิตศาสตร์และฟิสิกส์สัปดาห์ละ 3 วัน วันละ 45 นาที',
   '2026-11-05 11:00:00');

-- 3.5 การแจ้งเตือน (FR-04 — ไม่เปิดเผยหัวข้ออ่อนไหวในข้อความ)
INSERT INTO `notifications`
  (`user_id`, `appointment_id`, `event_type`, `channel`, `title`, `message`, `delivery_status`, `is_read`, `sent_at`, `created_at`)
VALUES
  (4, 1, 'status_updated', 'in_app',
   'ครูยืนยันนัดหมายแล้ว',
   'นัดหมายวันที่ 12 พ.ย. 2026 เวลา 09:30 น. (Online) ได้รับการยืนยันแล้ว',
   'sent', 0, '2026-11-08 11:00:00', '2026-11-08 11:00:00'),

  (4, 1, 'reminder_1d', 'line',
   'แจ้งเตือนนัดหมายพรุ่งนี้',
   'คุณมีนัดหมายครูที่ปรึกษาวันที่ 12 พ.ย. 2026 เวลา 09:30 น. (Online) กรุณาเข้าสู่ระบบเพื่อดูลิงก์ประชุม',
   'sent', 0, '2026-11-11 09:30:00', '2026-11-11 09:30:00'),

  (4, 3, 'status_updated', 'email',
   'ครูเสนอเวลาใหม่ กรุณาตรวจสอบรายละเอียด',
   'นัดหมายวันที่ 16 พ.ย. 2026 มีข้อเสนอเปลี่ยนเป็นวันที่ 17 พ.ย. 2026 เวลา 10:00 น.',
   'sent', 0, '2026-11-07 13:00:00', '2026-11-07 13:00:00'),

  (4, 2, 'booking_created', 'in_app',
   'ส่งคำขอนัดหมายเรียบร้อย',
   'คำขอนัดหมายวันที่ 13 พ.ย. 2026 เวลา 11:00 น. กำลังรอครูอนุมัติ',
   'sent', 1, '2026-11-09 14:20:00', '2026-11-09 14:20:00'),

  (2, 5, 'booking_created', 'in_app',
   'มีคำขอนัดหมายใหม่รอตรวจสอบ',
   'คำขอจาก กิตติพงษ์ มั่นคง วันที่ 13 พ.ย. 2026 เวลา 11:00 น. (Online)',
   'sent', 0, '2026-11-10 08:30:00', '2026-11-10 08:30:00');
