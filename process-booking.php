<?php
/**
 * PHP Form Handler สำหรับรับและตรวจสอบข้อมูลจากฟอร์มจองคิวนัดหมาย (S04)
 * - ใช้ Vanilla PHP (ไม่ใช้ Framework, ไม่เชื่อมต่อ Database)
 * - ตรวจสอบข้อมูลฝั่ง Server ก่อนแสดงผล
 * - ป้องกัน XSS ด้วย htmlspecialchars() ทุกครั้งที่แสดงข้อมูลจากผู้ใช้
 */

declare(strict_types=1);

/**
 * ฟังก์ชันช่วยแปลงอักขระพิเศษในข้อความให้ปลอดภัยก่อนแสดงผลใน HTML (ป้องกัน XSS)
 */
function e(?string $value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES, 'UTF-8');
}

// ตรวจสอบว่าผู้ใช้ส่งข้อมูลมาด้วย HTTP POST หรือไม่
$isPost = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';

$errors = [];
$data = [
    'advisorName' => '',
    'date'        => '',
    'dateLabel'   => '',
    'time'        => '',
    'endTime'     => '',
    'mode'        => '',
    'topic'       => '',
];

if ($isPost) {
    // 1. รับข้อมูลจาก $_POST และตัดช่องว่างหัว-ท้ายด้วย trim()
    $data['advisorName'] = trim((string) ($_POST['advisorName'] ?? ''));
    $data['date']        = trim((string) ($_POST['date'] ?? ''));
    $data['dateLabel']   = trim((string) ($_POST['dateLabel'] ?? ''));
    $data['time']        = trim((string) ($_POST['time'] ?? ''));
    $data['endTime']     = trim((string) ($_POST['endTime'] ?? ''));
    $data['mode']        = trim((string) ($_POST['mode'] ?? ''));
    $data['topic']       = trim((string) ($_POST['topic'] ?? ''));

    // 2. ตรวจสอบข้อมูลฝั่ง Server (Server-side Validation)
    if ($data['date'] === '') {
        $errors['date'] = 'กรุณาเลือกวันที่ต้องการนัดหมาย';
    } elseif (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data['date'])) {
        $errors['date'] = 'รูปแบบวันที่ไม่ถูกต้อง';
    }

    if ($data['time'] === '') {
        $errors['time'] = 'กรุณาเลือกช่วงเวลาที่ว่าง';
    } elseif (!preg_match('/^\d{2}:\d{2}$/', $data['time'])) {
        $errors['time'] = 'รูปแบบเวลาไม่ถูกต้อง';
    }

    $allowedModes = ['onsite', 'online'];
    if ($data['mode'] === '' || !in_array($data['mode'], $allowedModes, true)) {
        $errors['mode'] = 'กรุณาเลือกรูปแบบการพบ (สถานศึกษา หรือ Online)';
    }

    if ($data['topic'] === '') {
        $errors['topic'] = 'กรุณาระบุหัวข้อที่ต้องการปรึกษา';
    } elseif (mb_strlen($data['topic'], 'UTF-8') < 5) {
        $errors['topic'] = 'กรุณาระบุหัวข้ออย่างน้อย 5 ตัวอักษร เพื่อให้ครูเตรียมข้อมูลได้';
    }
}

$modeText = $data['mode'] === 'online'
    ? '💻 Online (วิดีโอคอล)'
    : '🏫 พบที่สถานศึกษา (On-site)';
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ผลการส่งข้อมูลฟอร์ม (PHP) | ระบบนัดหมายครูที่ปรึกษา</title>

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet" />

  <link rel="stylesheet" href="css/tokens.css" />
  <link rel="stylesheet" href="css/base.css" />
  <link rel="stylesheet" href="css/components.css" />
  <link rel="stylesheet" href="css/layout.css" />
</head>
<body>
  <div class="prototype-banner" role="status" aria-live="polite">
    <span class="prototype-banner__badge">PHP HANDLER</span>
    <span class="prototype-banner__text">
      รับและตรวจสอบข้อมูลฝั่ง Server ด้วย Vanilla PHP เรียบร้อย — ยังไม่บันทึกลงฐานข้อมูลจริง
    </span>
  </div>

  <div class="app-shell">
    <main class="main-content" style="max-width: 640px; margin: 24px auto; padding: 0 16px;">
      <div class="stack">

        <?php if (!$isPost): ?>
          <!-- กรณีเปิดไฟล์นี้โดยตรงด้วย GET (ไม่ได้ส่งฟอร์มมา) -->
          <div class="card stack">
            <h1 class="page-title">ยังไม่มีข้อมูลที่ส่งมาจากฟอร์ม</h1>
            <div class="alert alert--warning" role="alert">
              <span aria-hidden="true">⚠️</span>
              <div>กรุณากรอกข้อมูลผ่านหน้าฟอร์มจองคิวนัดหมายก่อน แล้วกดส่งข้อมูลด้วยวิธี POST</div>
            </div>
            <a href="index.html" class="btn btn--primary btn--full">กลับไปยังหน้าหลัก</a>
          </div>

        <?php elseif (!empty($errors)): ?>
          <!-- กรณีตรวจสอบข้อมูลฝั่ง Server แล้วพบข้อผิดพลาด -->
          <div class="card stack">
            <h1 class="page-title">ข้อมูลไม่ครบถ้วนหรือไม่ถูกต้อง</h1>
            <div class="alert alert--danger" role="alert">
              <span aria-hidden="true">✕</span>
              <div>
                <strong>พบข้อผิดพลาดในการตรวจสอบข้อมูลฝั่ง Server:</strong>
                <ul style="margin: 8px 0 0 18px; list-style: disc;">
                  <?php foreach ($errors as $errorMessage): ?>
                    <li><?= e($errorMessage) ?></li>
                  <?php endforeach; ?>
                </ul>
              </div>
            </div>
            <a href="index.html" class="btn btn--secondary btn--full">กลับไปแก้ไขข้อมูล</a>
          </div>

        <?php else: ?>
          <!-- กรณีข้อมูลถูกต้องครบถ้วน แสดงผลข้อมูลที่ผู้ใช้ส่งมา -->
          <div class="card stack">
            <div style="text-align: center;">
              <div style="font-size: 2.5rem;" aria-hidden="true">📨</div>
              <h1 class="page-title" style="margin-top: 8px;">รับข้อมูลจากฟอร์มเรียบร้อย (PHP)</h1>
              <div style="margin: 12px 0;">
                <span class="status-badge status-badge--pending">⏳ ตรวจสอบฝั่ง Server ผ่านแล้ว</span>
              </div>
            </div>

            <div class="card stack-sm" style="background: var(--color-bg);">
              <?php if ($data['advisorName'] !== ''): ?>
                <p><strong>ครูที่ปรึกษา:</strong> <?= e($data['advisorName']) ?></p>
              <?php endif; ?>

              <p>
                <strong>วันที่นัดหมาย:</strong>
                <?= e($data['dateLabel'] !== '' ? $data['dateLabel'] : $data['date']) ?>
                (<?= e($data['date']) ?>)
              </p>

              <p>
                <strong>ช่วงเวลา:</strong>
                <?= e($data['time']) ?><?= $data['endTime'] !== '' ? '–' . e($data['endTime']) : '' ?> น.
              </p>

              <p><strong>รูปแบบการพบ:</strong> <?= e($modeText) ?></p>

              <p><strong>หัวข้อที่ต้องการปรึกษา:</strong><br /><?= nl2br(e($data['topic'])) ?></p>
            </div>

            <div class="alert alert--warning" role="note">
              <span aria-hidden="true">ℹ️</span>
              <div>
                <strong>หมายเหตุ:</strong> ข้อมูลนี้ผ่านการตรวจสอบฝั่ง Server ด้วย PHP แล้ว
                และแสดงผลเพื่อทดสอบการทำงานเท่านั้น <strong>ยังไม่ได้บันทึกลงฐานข้อมูลจริง</strong>
              </div>
            </div>

            <a href="index.html" class="btn btn--primary btn--full">กลับไปยังหน้าหลัก</a>
          </div>
        <?php endif; ?>

      </div>
    </main>
  </div>
</body>
</html>
