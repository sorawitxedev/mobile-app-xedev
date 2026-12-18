/* ==========================================================================
   Administrator Views (A01 - A05 per Design.md §6 & §7.3)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.ViewsAdmin = {
  /* A01 / A04 — แดชบอร์ดภาพรวมและรายงานสถิติ (WF-A01/A04) */
  renderOverview(app) {
    const C = window.AdvisorApp.Components;
    const periodKey = app.state.adminPeriod;
    const stats = app.state.adminStats.periods[periodKey];
    const maxWeekly = Math.max(...stats.weekly.map((w) => w.count), 1);

    return `
      <div class="stack">
        <div class="row-between">
          <div>
            <h1 class="page-title">ภาพรวมระบบ (Admin)</h1>
            <p class="text-muted">รายงานสถิตินัดหมายรวม (US-04)</p>
          </div>
          <select id="admin-period-select" class="form-control" style="width:auto; min-height:44px;" aria-label="เลือกช่วงเวลา">
            <option value="this-month" ${periodKey === 'this-month' ? 'selected' : ''}>พฤศจิกายน 2026</option>
            <option value="last-month" ${periodKey === 'last-month' ? 'selected' : ''}>ตุลาคม 2026</option>
          </select>
        </div>

        <div class="alert alert--info">
          <span aria-hidden="true">🔒</span>
          <div><strong>นโยบายความเป็นส่วนตัว (NFR-03):</strong> ข้อมูลนี้เป็นสถิติภาพรวม ไม่แสดงหัวข้อหรือเนื้อหาการปรึกษารายบุคคล</div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-card__value">${stats.total}</div>
            <div class="kpi-card__label">นัดทั้งหมด (จำลอง)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__value" style="color:var(--color-success);">${stats.confirmed}</div>
            <div class="kpi-card__label">ยืนยันแล้ว</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__value" style="color:var(--color-pending);">${stats.pending}</div>
            <div class="kpi-card__label">รออนุมัติ</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__value" style="color:var(--color-primary);">${stats.completed}</div>
            <div class="kpi-card__label">เสร็จสิ้น</div>
          </div>
        </div>

        <section class="card stack-sm" aria-label="กราฟสรุปจำนวนการนัดหมาย">
          <h2 class="section-title">สถิติการนัดหมายตามช่วงเวลา (${C.escapeHtml(stats.label)})</h2>
          <div class="bar-chart">
            ${stats.weekly
              .map(
                (w) => `
                  <div class="bar-row">
                    <span>${C.escapeHtml(w.label)}</span>
                    <div class="bar-track" role="img" aria-label="${C.escapeHtml(w.label)} ${w.count} ครั้ง">
                      <div class="bar-fill" style="width:${Math.round((w.count / maxWeekly) * 100)}%"></div>
                    </div>
                    <strong style="text-align:right;">${w.count}</strong>
                  </div>
                `
              )
              .join('')}
          </div>
        </section>
      </div>
    `;
  },

  bindOverview(app) {
    document.getElementById('admin-period-select')?.addEventListener('change', (e) => {
      app.state.adminPeriod = e.target.value;
      app.render();
    });
  },

  /* A02 / A03 — จัดการผู้ใช้งาน & ความสัมพันธ์ครูที่ปรึกษา–นักเรียน */
  renderUsers(app) {
    const C = window.AdvisorApp.Components;
    const roleFilter = app.state.adminUserRoleFilter;
    const users = app.state.users.filter((u) => !roleFilter || u.role === roleFilter);

    return `
      <div class="stack">
        <h1 class="page-title">ผู้ใช้งานและความสัมพันธ์ที่ปรึกษา</h1>

        <div class="tabs" role="tablist">
          <button type="button" class="tab-btn" data-role-filter="" aria-selected="${roleFilter === ''}">ทั้งหมด</button>
          <button type="button" class="tab-btn" data-role-filter="student" aria-selected="${roleFilter === 'student'}">นักเรียน</button>
          <button type="button" class="tab-btn" data-role-filter="advisor" aria-selected="${roleFilter === 'advisor'}">ครูที่ปรึกษา</button>
        </div>

        <div class="grid-cards">
          ${users
            .map((u) => {
              const assignedAdv = u.assignedAdvisorId ? app.getUserById(u.assignedAdvisorId) : null;
              return `
                <article class="card stack-sm">
                  <div class="row-between">
                    <strong>${C.escapeHtml(u.name)}</strong>
                    <span class="status-badge status-badge--confirmed">${C.escapeHtml(u.role.toUpperCase())}</span>
                  </div>
                  <p class="text-muted">${C.escapeHtml(u.department)}</p>
                  ${assignedAdv ? `<p class="text-subtle">ครูที่ปรึกษาที่ผูก [A03]: ${C.escapeHtml(assignedAdv.name)}</p>` : ''}
                </article>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  },

  bindUsers(app) {
    document.querySelectorAll('[data-role-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.adminUserRoleFilter = btn.getAttribute('data-role-filter');
        app.render();
      });
    });
  },

  /* A05 — ตั้งค่าระบบ [PROPOSED] */
  renderSettings(app) {
    const C = window.AdvisorApp.Components;
    return `
      <div class="stack">
        <h1 class="page-title">ตั้งค่าระบบ [PROPOSED]</h1>
        ${C.mockNoticeBox('การเชื่อมต่อภายนอก (Email, LINE OA, Video Call) แสดงสถานะเพื่อการทบทวน Design เท่านั้น')}

        <div class="card stack-sm">
          <h2 class="section-title">สถานะการเชื่อมต่อบริการภายนอก</h2>
          <div class="row-between">
            <span>📧 Email Gateway (FR-04)</span>
            <span class="status-badge status-badge--pending">รอเชื่อมต่อ Backend</span>
          </div>
          <div class="row-between">
            <span>💬 LINE Official Account (FR-04)</span>
            <span class="status-badge status-badge--pending">รอยืนยัน Q06</span>
          </div>
          <div class="row-between">
            <span>📹 Video Conferencing API (FR-06)</span>
            <span class="status-badge status-badge--pending">รอยืนยัน Q07 (Meet/Teams)</span>
          </div>
        </div>

        <button type="button" class="btn btn--outline-danger btn--full" id="btn-admin-logout">ออกจากระบบ</button>
      </div>
    `;
  },

  bindSettings(app) {
    document.getElementById('btn-admin-logout')?.addEventListener('click', () => app.logout());
  }
};
