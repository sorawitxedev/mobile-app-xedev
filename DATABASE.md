# DATABASE.md — เอกสารออกแบบฐานข้อมูลระบบนัดหมายครูที่ปรึกษา

**ชื่อระบบ:** ระบบนัดหมายครูที่ปรึกษา (Advisor Appointment System)  
**ฐานข้อมูลเป้าหมาย:** MySQL / MariaDB (รองรับ XAMPP)  
**ชื่อฐานข้อมูล:** `advisor_appointment_db`  
**Character Set / Collation:** `utf8mb4` / `utf8mb4_unicode_ci`  
**Storage Engine:** `InnoDB` (รองรับ Foreign Key และ Transaction)  
**ไฟล์สคริปต์ SQL:** [`schema.sql`](schema.sql)  
**เอกสารอ้างอิง:** [`docs/00-Natsinee-Requirements.md`](docs/00-Natsinee-Requirements.md) และ [`docs/01-Natsinee-Design.md`](docs/01-Natsinee-Design.md)

---

## 1. การวิเคราะห์ข้อมูลที่ระบบจำเป็นต้องจัดเก็บ (Data Requirements Analysis)

จากการวิเคราะห์เอกสารข้อกำหนดระบบ (FR-01 ถึง FR-06, NFR-01 ถึง NFR-05 และ US-01 ถึง US-04) พบกลุ่มข้อมูลหลักที่จำเป็นต้องจัดเก็บ **5 กลุ่ม** โดยไม่เพิ่มตารางนอกขอบเขต Requirements:

1. **ข้อมูลผู้ใช้งานและสิทธิ์การเข้าถึง (Users & Roles):**  
   จัดเก็บบัญชีของนักเรียน ครูที่ปรึกษา และผู้ดูแลระบบ พร้อมข้อมูลยืนยันตัวตน (Username/Email และ Password Hash) ข้อมูลห้องพัก/ขอบเขตการให้คำปรึกษาของครู ความสัมพันธ์ระหว่างนักเรียนกับครูที่ปรึกษาประจำตัว และช่องทางรับแจ้งเตือน (Email / LINE OA)
2. **ข้อมูลตารางเวลาว่างของครูที่ปรึกษา (Advisor Schedules):**  
   จัดเก็บวันในสัปดาห์ที่ครูเปิดรับนัดหมาย ช่วงเวลาทำงาน ระยะเวลาต่อรอบ (เช่น 30 นาที) และช่วงเวลาพัก เพื่อใช้คำนวณช่วงเวลาที่เปิดจองและป้องกันการรบกวนนอกเวลาทำงาน
3. **ข้อมูลรายการนัดหมาย (Appointments):**  
   จัดเก็บคำขอจองคิว วันเวลาที่นัด รูปแบบการพบ (`onsite` / `online`) สถานที่หรือข้อมูลลิงก์ประชุมออนไลน์ หัวข้อการปรึกษา สถานะนัดหมาย เหตุผลประกอบการปฏิเสธหรือขอเลื่อนนัด วันเวลาใหม่ที่ครูเสนอ และบันทึกเวลาที่ส่งแจ้งเตือนล่วงหน้า (1 วัน / 1 ชั่วโมง)
4. **ข้อมูลบันทึกสรุปผลการปรึกษา (Consultation Summaries):**  
   จัดเก็บข้อคิดเห็นของครู ข้อคิดเห็นของนักเรียน และแนวทางช่วยเหลือ/ข้อตกลงร่วมกันหลังเสร็จสิ้นนัดหมาย โดยแยกตารางออกจาก `appointments` เพื่อควบคุมสิทธิ์การเข้าถึงข้อมูลส่วนบุคคล (PDPA)
5. **ข้อมูลการแจ้งเตือน (Notifications):**  
   จัดเก็บประวัติการแจ้งเตือนในระบบและสถานะการส่งแจ้งเตือนผ่าน Email และ LINE OA โดยไม่เก็บเนื้อหาหัวข้อปรึกษาที่อ่อนไหวไว้ในข้อความแจ้งเตือน

---

## 2. สมมติฐานและขอบเขตการออกแบบ (Assumptions & Open Questions)

เนื่องจากเอกสาร Requirements ยังไม่ได้ระบุรายละเอียดเชิงเทคนิคบางประการ (สอดคล้องกับ `01-Natsinee-Design.md §2.5`) การออกแบบนี้จึงตั้งสมมติฐานที่เหมาะสมกับ **โปรเจกต์ขนาดเล็ก** ดังนี้:

| หัวข้อ | สมมติฐานที่ใช้ในการออกแบบ | ประเด็นที่ควรยืนยันก่อนพัฒนา PHP/Backend |
|---|---|---|
| **ความสัมพันธ์ครู–นักเรียน** | นักเรียน 1 คนมีครูที่ปรึกษาประจำตัว 1 คน (เก็บผ่าน `users.assigned_advisor_id`) แต่สามารถค้นหาและจองครูท่านอื่นในระบบได้ตาม FR-02 | นักเรียนจองได้เฉพาะครูประจำตัว หรือจองครูท่านอื่น/ครูแนะแนวได้ด้วย |
| **ตารางเวลาของครู (FR-01)** | ครูแต่ละคนกำหนดเวลาทำงานหลัก 1 ช่วง และเวลาพัก 1 ช่วงต่อวันในสัปดาห์ (1 วัน = 1 แถวต่อครู) | ต้องรองรับวันหยุดพิเศษรายวันที่ไม่ซ้ำรายสัปดาห์หรือไม่ |
| **การสร้าง Slot เวลาว่าง** | ไม่สร้างตาราง `time_slots` แยก แต่ให้ Application คำนวณช่วงเวลาว่างจาก `advisor_schedules` หักลบด้วยช่วงที่ถูกจองแล้วใน `appointments` | ยืนยันระยะเวลาต่อรอบที่อนุญาต (กำหนดเบื้องต้น 15–120 นาที) |
| **สถานะยกเลิก (Cancelled)** | เพิ่มสถานะ `cancelled` ใน `appointments.status` ตามที่เสนอใน `Design.md §3.3` เพื่อให้วงจรนัดหมายสมบูรณ์ | ยืนยันว่าอนุญาตให้นักเรียน/ครูยกเลิกนัดที่ยืนยันแล้วได้หรือไม่ และต้องแจ้งล่วงหน้ากี่ชั่วโมง |
| **การเลื่อนนัด (FR-03)** | เก็บเวลาใหม่ที่ครูเสนอ (`proposed_date`, `proposed_start_time`, `proposed_end_time`) ไว้ใน `appointments` เมื่อนักเรียนกดยืนยันจึงอัปเดตกลับไปเป็นวันเวลาหลัก | ยืนยันว่าต้องให้นักเรียนกดยืนยันเวลาใหม่ก่อนเปลี่ยนเป็น `confirmed` หรือไม่ |
| **สถิติสำหรับ Admin (US-04)** | ไม่สร้างตารางสถิติแยก ใช้ SQL `COUNT` / `GROUP BY` จากตาราง `appointments` โดยตรงโดยไม่เข้าถึง `consultation_summaries` | ยืนยันตัวชี้วัดที่ Admin ต้องการดู (เช่น รายเดือน รายแผนก แยกตามสถานะ/รูปแบบ) |

---

## 3. Entity, Attribute และเหตุผลของการออกแบบ Schema

### 3.1 ภาพรวมตารางทั้ง 5 ตาราง

| ลำดับ | ชื่อตาราง | หน้าที่หลัก | ความสัมพันธ์หลัก |
|---|---|---|---|
| 1 | `users` | เก็บข้อมูลผู้ใช้งานทุกบทบาท (`student`, `advisor`, `admin`) | Self-referencing (`assigned_advisor_id` → `users.user_id`) |
| 2 | `advisor_schedules` | เก็บตารางเวลาว่างและเวลาพักประจำสัปดาห์ของครู | N:1 กับ `users` (เฉพาะบทบาท `advisor`) |
| 3 | `appointments` | เก็บคำขอและรายการนัดหมาย สถานะ และลิงก์ Online | N:1 กับ `users` (ทั้ง `student_id` และ `advisor_id`) |
| 4 | `consultation_summaries` | เก็บสรุปผลการปรึกษาและข้อตกลงร่วมกัน | 1:1 กับ `appointments` |
| 5 | `notifications` | เก็บการแจ้งเตือนในระบบและสถานะการส่ง Email/LINE | N:1 กับ `users` และ N:1 กับ `appointments` |

### 3.2 เหตุผลของการออกแบบ (Design Rationale)

1. **รวมผู้ใช้งาน 3 บทบาทไว้ในตาราง `users` ตารางเดียว (Single Table Inheritance):**  
   เหมาะกับโปรเจกต์ขนาดเล็ก ช่วยให้ระบบ Login ตรวจสอบจากตารางเดียว ไม่ต้อง `JOIN` หลายตารางทุกครั้งที่ยืนยันตัวตน และลดความซับซ้อนในการดูแลรักษา
2. **ไม่สร้างตาราง `time_slots` ล่วงหน้า:**  
   หากสร้างตารางเก็บทุกช่วงเวลา 30 นาทีของครูทุกคนล่วงหน้าหลายเดือน จะเกิดข้อมูลจำนวนมากและต้องมีระบบสร้าง/ลบ Slot อัตโนมัติ การเก็บเฉพาะกฎประจำสัปดาห์ใน `advisor_schedules` และตรวจสอบเวลาที่ถูกจองใน `appointments` เรียบง่ายและดูแลง่ายกว่ามาก
3. **แยกตาราง `consultation_summaries` ออกจาก `appointments` (1:1):**  
   - **รองรับ PDPA (NFR-03):** แยกข้อมูลการปรึกษาที่มีความอ่อนไหวออกจากข้อมูลนัดหมายเชิงธุรการ ทำให้รายงานสถิติของ Admin สามารถ Query ตาราง `appointments` ได้โดยไม่ต้องเข้าถึงเนื้อหาการปรึกษา
   - **ลดค่า `NULL`:** มีเฉพาะนัดหมายที่ `completed` เท่านั้นที่มีบันทึกสรุปผล
4. **ไม่ใส่ `UNIQUE` แบบตายตัวบน `(advisor_id, appointment_date, start_time)`:**  
   เนื่องจากหากคำขอก่อนหน้าถูก `rejected` หรือ `cancelled` ช่วงเวลานั้นต้องเปิดว่างให้นักเรียนคนอื่นจองใหม่ได้ จึงใช้ Composite Index `idx_appointments_advisor_slot` ร่วมกับการตรวจสอบภายใน Database Transaction ในฝั่ง Backend สำหรับสถานะที่ยังจองคิวอยู่ (`pending`, `confirmed`, `reschedule_proposed`)
5. **เก็บ `reminded_1d_at` และ `reminded_1h_at` ใน `appointments`:**  
   ช่วยให้สคริปต์แจ้งเตือนอัตโนมัติ (Cron Job) ตรวจสอบได้ทันทีว่านัดหมายใดส่งแจ้งเตือนล่วงหน้า 1 วันหรือ 1 ชั่วโมงไปแล้ว ป้องกันการส่งแจ้งเตือนซ้ำซ้อน
6. **ใช้ `utf8mb4_unicode_ci` และ `InnoDB`:**  
   รองรับภาษาไทย อักขระพิเศษ และ Emoji อย่างสมบูรณ์บน XAMPP (MariaDB/MySQL) พร้อมรองรับ Foreign Key Constraint และ Transaction

---

## 4. ER Diagram

```mermaid
erDiagram
    users ||--o{ users : "assigned_advisor_id (ดูแลนักเรียน)"
    users ||--o{ advisor_schedules : "advisor_id (ตั้งเวลาว่าง)"
    users ||--o{ appointments : "student_id (จองนัด)"
    users ||--o{ appointments : "advisor_id (รับนัด)"
    appointments ||--o| consultation_summaries : "appointment_id (สรุปผล 1:1)"
    users ||--o{ notifications : "user_id (รับแจ้งเตือน)"
    appointments ||--o{ notifications : "appointment_id (อ้างอิงนัด)"

    users {
        INT_UNSIGNED user_id PK
        VARCHAR_50 username UK
        VARCHAR_120 email UK
        VARCHAR_255 password_hash
        VARCHAR_120 full_name
        ENUM role
        VARCHAR_150 department
        VARCHAR_150 office_location
        VARCHAR_255 bio
        INT_UNSIGNED assigned_advisor_id FK
        VARCHAR_100 line_user_id
        TINYINT_1 notify_email
        TINYINT_1 notify_line
        TINYINT_1 is_active
        DATETIME created_at
        DATETIME updated_at
    }

    advisor_schedules {
        INT_UNSIGNED schedule_id PK
        INT_UNSIGNED advisor_id FK
        TINYINT_UNSIGNED day_of_week
        TIME start_time
        TIME end_time
        SMALLINT_UNSIGNED slot_duration_min
        TIME break_start_time
        TIME break_end_time
        TINYINT_1 is_active
        DATETIME created_at
        DATETIME updated_at
    }

    appointments {
        INT_UNSIGNED appointment_id PK
        VARCHAR_20 appointment_code UK
        INT_UNSIGNED student_id FK
        INT_UNSIGNED advisor_id FK
        DATE appointment_date
        TIME start_time
        TIME end_time
        ENUM meeting_mode
        VARCHAR_150 location
        VARCHAR_500 meeting_url
        VARCHAR_50 meeting_provider
        ENUM meeting_link_status
        VARCHAR_500 topic
        ENUM status
        VARCHAR_500 decision_reason
        DATE proposed_date
        TIME proposed_start_time
        TIME proposed_end_time
        DATETIME reminded_1d_at
        DATETIME reminded_1h_at
        DATETIME created_at
        DATETIME updated_at
    }

    consultation_summaries {
        INT_UNSIGNED summary_id PK
        INT_UNSIGNED appointment_id PK_FK_UK
        TEXT advisor_note
        TEXT student_note
        TEXT action_plan
        DATETIME created_at
        DATETIME updated_at
    }

    notifications {
        INT_UNSIGNED notification_id PK
        INT_UNSIGNED user_id FK
        INT_UNSIGNED appointment_id FK
        ENUM event_type
        ENUM channel
        VARCHAR_150 title
        VARCHAR_500 message
        ENUM delivery_status
        TINYINT_1 is_read
        DATETIME sent_at
        DATETIME created_at
    }
```

### สรุปความสัมพันธ์ (Cardinality)

- `users (advisor)` **1 : N** `users (student)` — ครู 1 คนดูแลนักเรียนได้หลายคน นักเรียน 1 คนมีครูที่ปรึกษาประจำตัว 0 หรือ 1 คน
- `users (advisor)` **1 : N** `advisor_schedules` — ครู 1 คนตั้งตารางเวลาได้หลายวันในสัปดาห์ (สูงสุด 7 แถว)
- `users (student)` **1 : N** `appointments` — นักเรียน 1 คนจองนัดหมายได้หลายรายการ
- `users (advisor)` **1 : N** `appointments` — ครู 1 คนรับนัดหมายได้หลายรายการ
- `appointments` **1 : 0..1** `consultation_summaries` — นัดหมาย 1 รายการมีบันทึกสรุปผลได้ไม่เกิน 1 รายการ (สร้างหลังนัดเสร็จสิ้น)
- `users` **1 : N** `notifications` — ผู้ใช้ 1 คนรับการแจ้งเตือนได้หลายรายการ
- `appointments` **1 : N** `notifications` — นัดหมาย 1 รายการก่อให้เกิดการแจ้งเตือนได้หลายครั้ง (สร้างนัด เปลี่ยนสถานะ เตือน 1 วัน เตือน 1 ชั่วโมง)

---

## 5. พจนานุกรมข้อมูล (Data Dictionary, Data Types, PK & FK)

### 5.1 ตาราง `users`

| คอลัมน์ | Data Type | Key / Constraint | Null | Default | คำอธิบาย |
|---|---|---|---|---|---|
| `user_id` | `INT UNSIGNED` | PK, AUTO_INCREMENT | NO | — | รหัสผู้ใช้ |
| `username` | `VARCHAR(50)` | UNIQUE | NO | — | ชื่อผู้ใช้ หรือ รหัสนักเรียน |
| `email` | `VARCHAR(120)` | UNIQUE | NO | — | อีเมล (ใช้เข้าสู่ระบบและส่งแจ้งเตือน) |
| `password_hash` | `VARCHAR(255)` | — | NO | — | รหัสผ่านแบบ Hash (bcrypt/Argon2) |
| `full_name` | `VARCHAR(120)` | — | NO | — | ชื่อ-นามสกุล |
| `role` | `ENUM('student','advisor','admin')` | INDEX | NO | — | บทบาทผู้ใช้งาน |
| `department` | `VARCHAR(150)` | — | YES | `NULL` | ชั้นเรียน/สายการเรียน หรือ กลุ่มสาระฯ/แผนก |
| `office_location` | `VARCHAR(150)` | — | YES | `NULL` | ห้องพักครู/สถานที่พบ (สำหรับครู) |
| `bio` | `VARCHAR(255)` | — | YES | `NULL` | ขอบเขตการให้คำปรึกษา (สำหรับครู) |
| `assigned_advisor_id` | `INT UNSIGNED` | FK → `users(user_id)` | YES | `NULL` | ครูที่ปรึกษาประจำตัวของนักเรียน (`ON DELETE SET NULL`) |
| `line_user_id` | `VARCHAR(100)` | — | YES | `NULL` | LINE User ID สำหรับส่งแจ้งเตือน LINE OA |
| `notify_email` | `TINYINT(1)` | — | NO | `1` | เปิดรับแจ้งเตือนทาง Email (`1`=เปิด, `0`=ปิด) |
| `notify_line` | `TINYINT(1)` | — | NO | `0` | เปิดรับแจ้งเตือนทาง LINE OA (`1`=เปิด, `0`=ปิด) |
| `is_active` | `TINYINT(1)` | INDEX | NO | `1` | สถานะการใช้งานบัญชี (`1`=ใช้งาน, `0`=ระงับ) |
| `created_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาสร้างบัญชี |
| `updated_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาแก้ไขล่าสุด |

### 5.2 ตาราง `advisor_schedules`

| คอลัมน์ | Data Type | Key / Constraint | Null | Default | คำอธิบาย |
|---|---|---|---|---|---|
| `schedule_id` | `INT UNSIGNED` | PK, AUTO_INCREMENT | NO | — | รหัสตารางเวลา |
| `advisor_id` | `INT UNSIGNED` | FK → `users(user_id)`, UQ ร่วมกับ `day_of_week` | NO | — | รหัสครูที่ปรึกษา (`ON DELETE CASCADE`) |
| `day_of_week` | `TINYINT UNSIGNED` | CHECK (`1..7`), UQ ร่วมกับ `advisor_id` | NO | — | วันในสัปดาห์ ISO-8601 (`1`=จันทร์ .. `7`=อาทิตย์) |
| `start_time` | `TIME` | — | NO | — | เวลาเริ่มเปิดรับนัด |
| `end_time` | `TIME` | CHECK (`> start_time`) | NO | — | เวลาสิ้นสุดเปิดรับนัด |
| `slot_duration_min` | `SMALLINT UNSIGNED` | CHECK (`15..120`) | NO | `30` | ระยะเวลาต่อรอบ (นาที) |
| `break_start_time` | `TIME` | CHECK | YES | `NULL` | เวลาเริ่มพัก |
| `break_end_time` | `TIME` | CHECK (`> break_start_time`) | YES | `NULL` | เวลาสิ้นสุดพัก |
| `is_active` | `TINYINT(1)` | — | NO | `1` | เปิดรับนัดในวันนี้หรือไม่ |
| `created_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาสร้าง |
| `updated_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาแก้ไขล่าสุด |

### 5.3 ตาราง `appointments`

| คอลัมน์ | Data Type | Key / Constraint | Null | Default | คำอธิบาย |
|---|---|---|---|---|---|
| `appointment_id` | `INT UNSIGNED` | PK, AUTO_INCREMENT | NO | — | รหัสนัดหมายภายใน |
| `appointment_code` | `VARCHAR(20)` | UNIQUE | NO | — | รหัสอ้างอิงที่แสดงผล เช่น `APT-2026-001` |
| `student_id` | `INT UNSIGNED` | FK → `users(user_id)`, INDEX | NO | — | นักเรียนผู้จอง (`ON DELETE RESTRICT`) |
| `advisor_id` | `INT UNSIGNED` | FK → `users(user_id)`, INDEX | NO | — | ครูที่ปรึกษาผู้รับนัด (`ON DELETE RESTRICT`) |
| `appointment_date` | `DATE` | INDEX | NO | — | วันที่นัดหมาย |
| `start_time` | `TIME` | INDEX | NO | — | เวลาเริ่มนัดหมาย |
| `end_time` | `TIME` | CHECK (`> start_time`) | NO | — | เวลาสิ้นสุดนัดหมาย |
| `meeting_mode` | `ENUM('onsite','online')` | — | NO | — | รูปแบบการพบ |
| `location` | `VARCHAR(150)` | — | YES | `NULL` | สถานที่นัดพบ (กรณี On-site) |
| `meeting_url` | `VARCHAR(500)` | — | YES | `NULL` | ลิงก์ประชุมออนไลน์ (กรณี Online หลังอนุมัติ) |
| `meeting_provider` | `VARCHAR(50)` | — | YES | `NULL` | ผู้ให้บริการ เช่น `Google Meet`, `MS Teams` |
| `meeting_link_status` | `ENUM('not_applicable','pending','ready','failed')` | — | NO | `'not_applicable'` | สถานะการสร้างลิงก์ออนไลน์ |
| `topic` | `VARCHAR(500)` | — | NO | — | หัวข้อการปรึกษา |
| `status` | `ENUM('pending','confirmed','rejected','reschedule_proposed','completed','cancelled')` | INDEX | NO | `'pending'` | สถานะนัดหมาย |
| `decision_reason` | `VARCHAR(500)` | — | YES | `NULL` | เหตุผลประกอบการปฏิเสธ ขอเลื่อนนัด หรือยกเลิก |
| `proposed_date` | `DATE` | — | YES | `NULL` | วันที่ใหม่ที่ครูเสนอเลื่อน |
| `proposed_start_time` | `TIME` | — | YES | `NULL` | เวลาเริ่มใหม่ที่ครูเสนอเลื่อน |
| `proposed_end_time` | `TIME` | CHECK (`> proposed_start_time`) | YES | `NULL` | เวลาสิ้นสุดใหม่ที่ครูเสนอเลื่อน |
| `reminded_1d_at` | `DATETIME` | — | YES | `NULL` | เวลาที่ส่งแจ้งเตือนล่วงหน้า 1 วันแล้ว |
| `reminded_1h_at` | `DATETIME` | — | YES | `NULL` | เวลาที่ส่งแจ้งเตือนล่วงหน้า 1 ชั่วโมงแล้ว |
| `created_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาส่งคำขอ |
| `updated_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาอัปเดตล่าสุด |

### 5.4 ตาราง `consultation_summaries`

| คอลัมน์ | Data Type | Key / Constraint | Null | Default | คำอธิบาย |
|---|---|---|---|---|---|
| `summary_id` | `INT UNSIGNED` | PK, AUTO_INCREMENT | NO | — | รหัสบันทึกสรุปผล |
| `appointment_id` | `INT UNSIGNED` | FK → `appointments(appointment_id)`, UNIQUE | NO | — | รหัสนัดหมาย (`ON DELETE CASCADE`, 1:1) |
| `advisor_note` | `TEXT` | — | YES | `NULL` | บันทึกสรุปข้อคิดเห็นของครูที่ปรึกษา |
| `student_note` | `TEXT` | — | YES | `NULL` | บันทึกสรุปข้อคิดเห็นของนักเรียน |
| `action_plan` | `TEXT` | — | YES | `NULL` | ข้อตกลงร่วมกัน / แนวทางช่วยเหลือติดตามผล |
| `created_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาสร้างบันทึก |
| `updated_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาแก้ไขล่าสุด |

### 5.5 ตาราง `notifications`

| คอลัมน์ | Data Type | Key / Constraint | Null | Default | คำอธิบาย |
|---|---|---|---|---|---|
| `notification_id` | `INT UNSIGNED` | PK, AUTO_INCREMENT | NO | — | รหัสการแจ้งเตือน |
| `user_id` | `INT UNSIGNED` | FK → `users(user_id)`, INDEX | NO | — | ผู้รับการแจ้งเตือน (`ON DELETE CASCADE`) |
| `appointment_id` | `INT UNSIGNED` | FK → `appointments(appointment_id)`, INDEX | YES | `NULL` | นัดหมายที่เกี่ยวข้อง (`ON DELETE CASCADE`) |
| `event_type` | `ENUM('booking_created','status_updated','reminder_1d','reminder_1h')` | — | NO | — | ประเภทเหตุการณ์แจ้งเตือน |
| `channel` | `ENUM('in_app','email','line')` | INDEX | NO | `'in_app'` | ช่องทางการแจ้งเตือน |
| `title` | `VARCHAR(150)` | — | NO | — | หัวข้อแจ้งเตือน (ไม่เปิดเผยเนื้อหาอ่อนไหว) |
| `message` | `VARCHAR(500)` | — | NO | — | ข้อความแจ้งเตือนโดยย่อ |
| `delivery_status` | `ENUM('pending','sent','failed')` | INDEX | NO | `'pending'` | สถานะการส่ง |
| `is_read` | `TINYINT(1)` | INDEX | NO | `0` | สถานะการอ่านในระบบ (`1`=อ่านแล้ว, `0`=ยังไม่อ่าน) |
| `sent_at` | `DATETIME` | — | YES | `NULL` | วันเวลาที่ส่งสำเร็จ |
| `created_at` | `DATETIME` | — | NO | `CURRENT_TIMESTAMP` | วันเวลาที่สร้างรายการ |

---

## 6. ข้อมูลจำลองสำหรับทดสอบ (Mock / Seed Data)

ไฟล์ [`schema.sql`](schema.sql) มีข้อมูลจำลองที่สอดคล้องกับ Prototype (`js/mock-data.js`) เพื่อให้ทดสอบครบทุกสถานะและทุกบทบาท:

- **`users` (5 รายการ):** Admin 1 คน (`admin`), ครูที่ปรึกษา 2 คน (`advisor.somchai`, `advisor.suda`), นักเรียน 2 คน (`66010123`, `66010456` ผูกกับ `advisor.somchai`) โดยใช้ตัวอย่าง bcrypt hash ของ `password123`
- **`advisor_schedules` (5 รายการ):** ตารางวันจันทร์/พฤหัสบดี/ศุกร์ ของ อ.สมชาย และวันอังคาร/ศุกร์ ของ อ.สุดา (รอบละ 30 นาที มีช่วงพักเที่ยง 12:00–13:00)
- **`appointments` (6 รายการ):** ครอบคลุมครบทุกสถานะหลัก ได้แก่ `confirmed` (Online พร้อมลิงก์ Google Meet), `pending` (On-site และ Online), `reschedule_proposed` (พร้อมเหตุผลและเวลาใหม่), `completed` และ `rejected` (พร้อมเหตุผล)
- **`consultation_summaries` (1 รายการ):** บันทึกสรุปผลของนัดหมาย `APT-2026-004` ที่เสร็จสิ้นแล้ว (มีทั้ง `advisor_note`, `student_note` และ `action_plan`)
- **`notifications` (5 รายการ):** ครอบคลุมทั้งช่องทาง `in_app`, `email`, `line` และเหตุการณ์ `booking_created`, `status_updated`, `reminder_1d`

---

## 7. วิธีนำเข้าฐานข้อมูลบน XAMPP

### วิธีที่ 1: ผ่าน phpMyAdmin (แนะนำ)
1. เปิด **XAMPP Control Panel** และกด Start ที่ **Apache** และ **MySQL**
2. เปิดเบราว์เซอร์ไปที่ `http://localhost/phpmyadmin/`
3. คลิกแท็บ **Import** (นำเข้า)
4. เลือกไฟล์ `c:\xampp\htdocs\mobile-app-sora\schema.sql`
5. ตรวจสอบว่า Character set เป็น `utf-8` แล้วกด **Import / Go**

### วิธีที่ 2: ผ่าน Command Line (Windows PowerShell)
```powershell
Get-Content -Raw -Encoding UTF8 "c:\xampp\htdocs\mobile-app-sora\schema.sql" | & "C:\xampp\mysql\bin\mysql.exe" -u root --default-character-set=utf8mb4
```

---

## 8. การตรวจสอบความสอดคล้องกับ Requirements (Traceability Matrix)

### 8.1 Functional Requirements (FR) และ User Stories (US)

| รหัส | ข้อกำหนดหลัก | ตารางและคอลัมน์ที่รองรับ | ผลการตรวจสอบ |
|---|---|---|---|
| **FR-01** / **US-02** | ครูกำหนดวัน-เวลาว่าง ระยะเวลาต่อรอบ และช่วงพัก | `advisor_schedules` (`day_of_week`, `start_time`, `end_time`, `slot_duration_min`, `break_start_time`, `break_end_time`, `is_active`) | ครบถ้วน |
| **FR-02** / **US-01** | นักเรียนค้นหาครู ดูเวลาว่าง เลือก Online/On-site และส่งคำขอพร้อมหัวข้อ | `users` (`role='advisor'`, `full_name`, `department`, `bio`, `office_location`), `advisor_schedules`, `appointments` (`meeting_mode`, `topic`, `appointment_date`, `start_time`, `end_time`) | ครบถ้วน |
| **FR-03** | ครูอนุมัติ ปฏิเสธ หรือขอเลื่อนนัดพร้อมเหตุผล | `appointments` (`status`, `decision_reason`, `proposed_date`, `proposed_start_time`, `proposed_end_time`) | ครบถ้วน |
| **FR-04** | แจ้งเตือนผ่าน Email / LINE OA เมื่อสร้างนัด เปลี่ยนสถานะ และก่อนนัด 1 วัน / 1 ชั่วโมง | `users` (`email`, `line_user_id`, `notify_email`, `notify_line`), `appointments` (`reminded_1d_at`, `reminded_1h_at`), `notifications` (`event_type`, `channel`, `delivery_status`, `sent_at`) | ครบถ้วน |
| **FR-05** / **US-03** | ครูและนักเรียนบันทึกสรุปผล/ข้อตกลงและดูประวัติ | `consultation_summaries` (`appointment_id`, `advisor_note`, `student_note`, `action_plan`) เชื่อมกับ `appointments` | ครบถ้วน |
| **FR-06** | สร้างและส่งลิงก์วิดีโอคอลอัตโนมัติเมื่ออนุมัตินัด Online | `appointments` (`meeting_mode='online'`, `meeting_url`, `meeting_provider`, `meeting_link_status`) | ครบถ้วน |
| **US-04** | Admin ดูรายงานสถิติการเข้าพบในภาพรวม | Query แบบ Aggregate (`COUNT`, `GROUP BY`) บนตาราง `appointments` และ `users` โดยไม่แตะต้อง `consultation_summaries` | ครบถ้วน |

### 8.2 Non-Functional Requirements ด้านข้อมูล (NFR-03 & NFR-05)

| รหัส | ข้อกำหนด | การรองรับในระดับฐานข้อมูล |
|---|---|---|
| **NFR-03** | Authentication, Encryption, PDPA และจำกัดสิทธิ์เข้าถึงประวัติ | 1) เก็บ `password_hash` ไม่เก็บรหัสผ่านแบบ Plain Text<br>2) แยกตาราง `consultation_summaries` ออกจาก `appointments` เพื่อจำกัดสิทธิ์เฉพาะคู่กรณี (`student_id` / `advisor_id`)<br>3) `notifications` เก็บเฉพาะข้อความแจ้งเตือนทั่วไป ไม่เปิดเผยหัวข้ออ่อนไหว |
| **NFR-05** | สำรองข้อมูลอัตโนมัติรายวัน (RTO ≤ 2 ชม.) | ใช้ InnoDB รองรับการสำรองข้อมูลแบบสม่ำเสมอด้วย `mysqldump --single-transaction advisor_appointment_db` |

### 8.3 ตัวอย่าง SQL Query สำหรับรายงานสถิติของ Admin (US-04 — ไม่เปิดเผยเนื้อหาการปรึกษา)

```sql
-- สรุปจำนวนนัดหมายรายเดือน แยกตามสถานะและรูปแบบการเข้าพบ
SELECT
  DATE_FORMAT(appointment_date, '%Y-%m') AS month_year,
  status,
  meeting_mode,
  COUNT(*) AS total_appointments
FROM appointments
GROUP BY DATE_FORMAT(appointment_date, '%Y-%m'), status, meeting_mode
ORDER BY month_year DESC, status;
```
