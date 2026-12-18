/* ==========================================================================
   Reusable UI Component Renderers (Design.md §8.3)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.Components = {
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  statusBadge(status) {
    const map = {
      pending: { cls: 'status-badge--pending', icon: '⏳', text: 'รอครูยืนยัน' },
      confirmed: { cls: 'status-badge--confirmed', icon: '✓', text: 'ยืนยันแล้ว' },
      rejected: { cls: 'status-badge--rejected', icon: '✕', text: 'ปฏิเสธ' },
      reschedule: { cls: 'status-badge--reschedule', icon: '↗', text: 'เสนอเลื่อนนัด' },
      completed: { cls: 'status-badge--completed', icon: '✔', text: 'เสร็จสิ้น' }
    };
    const item = map[status] || { cls: 'status-badge--pending', icon: '•', text: status };
    return `<span class="status-badge ${item.cls}"><span aria-hidden="true">${item.icon}</span> ${item.text}</span>`;
  },

  modeLabel(mode) {
    return mode === 'online' ? '💻 Online (วิดีโอคอล)' : '🏫 พบที่สถานศึกษา (On-site)';
  },

  mockNoticeBox(message) {
    return `
      <div class="alert alert--warning" role="note">
        <span aria-hidden="true">ℹ️</span>
        <div>
          <strong>โหมดจำลอง (ไม่มี Backend):</strong> ${this.escapeHtml(message)}
        </div>
      </div>
    `;
  },

  emptyState({ icon = '📭', title, description, actionHtml = '' }) {
    return `
      <div class="empty-state">
        <div class="empty-state__icon" aria-hidden="true">${icon}</div>
        <h3 class="section-title">${this.escapeHtml(title)}</h3>
        <p class="text-muted">${this.escapeHtml(description)}</p>
        ${actionHtml}
      </div>
    `;
  },

  appointmentCard(apt, { counterpartName, actionHtml = '', hideTopic = false }) {
    const esc = this.escapeHtml;
    return `
      <article class="card">
        <div class="card__header">
          <div>
            <p class="text-muted">${esc(apt.dateLabel)} | ${esc(apt.time)}–${esc(apt.endTime)} น.</p>
            <h3 class="section-title" style="margin-top:4px;">${esc(counterpartName)}</h3>
          </div>
          ${this.statusBadge(apt.status)}
        </div>
        <div class="stack-sm">
          <p class="text-muted">${this.modeLabel(apt.mode)}</p>
          ${!hideTopic ? `<p class="text-muted">หัวข้อ: ${esc(apt.topic)}</p>` : ''}
        </div>
        ${actionHtml ? `<div class="card__footer">${actionHtml}</div>` : ''}
      </article>
    `;
  }
};
