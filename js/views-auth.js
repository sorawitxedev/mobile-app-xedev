/* ==========================================================================
   Auth / Public Views (WF-00: Login, Help, Privacy Notice)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.ViewsAuth = {
  renderLogin(app) {
    return `
      <section class="auth-container" aria-labelledby="login-heading">
        <div class="auth-brand">
          <div class="auth-brand__logo" aria-hidden="true">📅</div>
          <h1 id="login-heading" class="page-title">นัดหมายครูที่ปรึกษา</h1>
          <p class="text-muted">Advisor Appointment System (Prototype)</p>
        </div>

        <div class="card">
          <form id="login-form" novalidate>
            <div class="form-group">
              <label for="login-identifier" class="form-label">
                รหัสผู้ใช้งาน / อีเมล <span class="form-required">*</span>
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                class="form-control"
                placeholder="เช่น 66010123 หรือ advisor.somchai"
                autocomplete="username"
                required
              />
              <p class="form-error" data-error-for="identifier" hidden></p>
            </div>

            <div class="form-group">
              <label for="login-password" class="form-label">
                รหัสผ่าน <span class="form-required">*</span>
              </label>
              <div class="input-with-action">
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  class="form-control"
                  placeholder="กรอกรหัสผ่าน (อย่างน้อย 4 ตัวอักษร)"
                  autocomplete="current-password"
                  required
                />
                <button
                  type="button"
                  id="toggle-password-btn"
                  class="icon-btn input-with-action__btn"
                  aria-label="แสดงรหัสผ่าน"
                  aria-pressed="false"
                >👁</button>
              </div>
              <p class="form-error" data-error-for="password" hidden></p>
            </div>

            <button type="submit" class="btn btn--primary btn--full">เข้าสู่ระบบ (โหมดจำลอง)</button>
          </form>

          <div class="stack-sm" style="margin-top: 16px; text-align: center;">
            <button type="button" class="btn btn--ghost btn--sm" data-action="open-login-help">
              มีปัญหาในการเข้าสู่ระบบ?
            </button>
            <button type="button" class="btn btn--ghost btn--sm" data-action="open-privacy-info">
              🔒 ข้อมูลการใช้และความเป็นส่วนตัว (PDPA)
            </button>
          </div>
        </div>

        <!-- Quick Demo Role Switcher for Testing Wireframes -->
        <div class="card card--highlight">
          <h2 class="section-title" style="margin-bottom: 8px;">ทดลองใช้งานตามบทบาท (Demo Quick Login)</h2>
          <p class="text-muted" style="margin-bottom: 12px;">
            เลือกบทบาทจำลองเพื่อทดสอบหน้าจอทั้งหมดตามเอกสาร Design.md (ไม่ต้องเชื่อมต่อ Backend)
          </p>
          <div class="stack-sm">
            <button type="button" class="btn btn--secondary btn--full" data-demo-role="student">
              🎓 เข้าสู่ระบบจำลอง: นักเรียน (ณัฐสินี ใจดี)
            </button>
            <button type="button" class="btn btn--secondary btn--full" data-demo-role="advisor">
              👩‍🏫 เข้าสู่ระบบจำลอง: ครูที่ปรึกษา (อ.สมชาย ก้าวหน้า)
            </button>
            <button type="button" class="btn btn--secondary btn--full" data-demo-role="admin">
              🛡️ เข้าสู่ระบบจำลอง: ผู้ดูแลระบบ (Admin)
            </button>
          </div>
        </div>
      </section>
    `;
  },

  bindLogin(app) {
    const form = document.getElementById('login-form');
    const toggleBtn = document.getElementById('toggle-password-btn');
    const pwInput = document.getElementById('login-password');

    if (toggleBtn && pwInput) {
      toggleBtn.addEventListener('click', () => {
        const isHidden = pwInput.type === 'password';
        pwInput.type = isHidden ? 'text' : 'password';
        toggleBtn.setAttribute('aria-pressed', String(isHidden));
        toggleBtn.setAttribute('aria-label', isHidden ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const V = window.AdvisorApp.Validators;
        V.clearErrors(form);

        const identifier = form.identifier.value;
        const password = form.password.value;
        const errors = V.validateLogin({ identifier, password });

        if (Object.keys(errors).length > 0) {
          Object.entries(errors).forEach(([k, msg]) => V.setFieldError(form, k, msg));
          V.focusFirstError(form);
          return;
        }

        const user = app.state.users.find(
          (u) =>
            u.username.toLowerCase() === identifier.trim().toLowerCase() ||
            u.email.toLowerCase() === identifier.trim().toLowerCase()
        );

        if (!user) {
          V.setFieldError(
            form,
            'identifier',
            'ไม่พบบัญชีในข้อมูลจำลอง ลองใช้ปุ่ม "ทดลองใช้งานตามบทบาท" ด้านล่าง'
          );
          V.focusFirstError(form);
          return;
        }

        app.loginAs(user.id);
      });
    }

    document.querySelectorAll('[data-demo-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const role = btn.getAttribute('data-demo-role');
        const user = app.state.users.find((u) => u.role === role);
        if (user) app.loginAs(user.id);
      });
    });

    document.querySelector('[data-action="open-login-help"]')?.addEventListener('click', () => {
      app.openModal(
        'ความช่วยเหลือการเข้าสู่ระบบ',
        `
          <div class="stack-sm">
            <p>ในโหมด Prototype สามารถกรอกรหัสผู้ใช้จำลองต่อไปนี้ (รหัสผ่านใดก็ได้ 4 ตัวขึ้นไป):</p>
            <ul class="stack-sm" style="padding-left: 16px; list-style: disc;">
              <li><strong>นักเรียน:</strong> <code>66010123</code></li>
              <li><strong>ครูที่ปรึกษา:</strong> <code>advisor.somchai</code></li>
              <li><strong>ผู้ดูแลระบบ:</strong> <code>admin</code></li>
            </ul>
            <p class="text-muted">หมายเหตุ: การยืนยันตัวตนจริง (SSO/รหัสผ่านสถานศึกษา) ต้องเชื่อมต่อในขั้นพัฒนา Backend</p>
          </div>
        `
      );
    });

    document.querySelector('[data-action="open-privacy-info"]')?.addEventListener('click', () => {
      app.openModal(
        'ข้อมูลการใช้งานและความเป็นส่วนตัว (PDPA)',
        `
          <div class="stack-sm">
            <p>ตามข้อกำหนด <strong>NFR-03</strong> ระบบนัดหมายครูที่ปรึกษาออกแบบโดยยึดหลัก Privacy by Design:</p>
            <ul class="stack-sm" style="padding-left: 16px; list-style: disc;">
              <li>หัวข้อและบันทึกสรุปผลการปรึกษาเข้าถึงได้เฉพาะนักเรียนและครูที่ปรึกษาที่เป็นคู่กรณีเท่านั้น</li>
              <li>ผู้ดูแลระบบเห็นเฉพาะรายงานสถิติภาพรวม ไม่สามารถเปิดอ่านเนื้อหาการปรึกษารายบุคคลได้</li>
              <li>ข้อความแจ้งเตือนภายนอก (Email / LINE OA) จะไม่แสดงเนื้อหาหัวข้อที่ละเอียดอ่อน</li>
            </ul>
          </div>
        `
      );
    });
  }
};
