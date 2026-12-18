/* ==========================================================================
   Advisor Views (T01 - T10 per Design.md §6 & §7.2)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.ViewsAdvisor = {
  /* T01 — หน้าแรกครู (WF-T01) */
  renderHome(app) {
    const C = window.AdvisorApp.Components;
    const adv = app.currentUser;
    const myApts = app.getAppointmentsForAdvisor(adv.id);
    const pendingList = myApts.filter((a) => a.status === 'pending');
    const todayConfirmed = myApts.filter((a) => a.status === 'confirmed' && a.date === '2026-11-12');

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">สวัสดี ${C.escapeHtml(adv.name)}</h1>
          <p class="text-muted">${C.escapeHtml(adv.department)}</p>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-card__value" style="color:var(--color-pending);">${pendingList.length}</div>
            <div class="kpi-card__label">คำขอรออนุมัติ</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__value" style="color:var(--color-primary);">${todayConfirmed.length}</div>
            <div class="kpi-card__label">นัดวันนี้ (12 พ.ย.)</div>
          </div>
        </div>

        <section class="stack-sm">
          <div class="row-between">
            <h2 class="section-title">คำขอใหม่รออนุมัติ</h2>
            <button type="button" class="btn btn--ghost btn--sm" data-nav="advisor-requests">ดูทั้งหมด</button>
          </div>
          ${
            pendingList.length
              ? pendingList
                  .map((apt) => {
                    const stu = app.getUserById(apt.studentId);
                    return C.appointmentCard(apt, {
                      counterpartName: stu?.name || 'นักเรียน',
                      actionHtml: `<button type="button" class="btn btn--primary btn--sm" data-nav="advisor-request-detail" data-apt-id="${apt.id}">ตรวจสอบคำขอ</button>`
                    });
                  })
                  .join('')
              : C.emptyState({
                  icon: '✅',
                  title: 'ไม่มีคำขอค้างพิจารณา',
                  description: 'คำขอนัดหมายใหม่จะแสดงที่นี่เมื่อนักเรียนส่งคำขอเข้ามา'
                })
          }
        </section>

        <button type="button" class="btn btn--secondary btn--full" data-nav="advisor-schedule">
          🕒 จัดการเวลาว่าง (FR-01)
        </button>
      </div>
    `;
  },

  /* T04 — คำขอรออนุมัติ / นัดหมายทั้งหมด (T04/T06) */
  renderRequests(app) {
    const C = window.AdvisorApp.Components;
    const tab = app.state.advisorRequestsTab;
    const myApts = app.getAppointmentsForAdvisor(app.currentUser.id);
    const filtered = myApts.filter((a) => {
      if (tab === 'pending') return a.status === 'pending';
      if (tab === 'confirmed') return a.status === 'confirmed' || a.status === 'reschedule';
      return a.status === 'completed' || a.status === 'rejected';
    });

    return `
      <div class="stack">
        <h1 class="page-title">คำขอและตารางนัดหมาย</h1>

        <div class="tabs" role="tablist">
          <button type="button" role="tab" class="tab-btn" data-adv-tab="pending" aria-selected="${tab === 'pending'}">รออนุมัติ</button>
          <button type="button" role="tab" class="tab-btn" data-adv-tab="confirmed" aria-selected="${tab === 'confirmed'}">ยืนยัน/เลื่อนนัด</button>
          <button type="button" role="tab" class="tab-btn" data-adv-tab="past" aria-selected="${tab === 'past'}">เสร็จสิ้น/ปฏิเสธ</button>
        </div>

        <div class="grid-cards">
          ${
            filtered.length
              ? filtered
                  .map((apt) => {
                    const stu = app.getUserById(apt.studentId);
                    return C.appointmentCard(apt, {
                      counterpartName: stu?.name || 'นักเรียน',
                      actionHtml: `<button type="button" class="btn btn--secondary btn--sm" data-nav="advisor-request-detail" data-apt-id="${apt.id}">จัดการ / ดูรายละเอียด</button>`
                    });
                  })
                  .join('')
              : C.emptyState({
                  icon: '📋',
                  title: 'ไม่มีรายการในหมวดนี้',
                  description: 'ลองสลับแท็บเพื่อดูรายการนัดหมายอื่น'
                })
          }
        </div>
      </div>
    `;
  },

  bindRequests(app) {
    document.querySelectorAll('[data-adv-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.advisorRequestsTab = btn.getAttribute('data-adv-tab');
        app.render();
      });
    });
  },

  /* T05 / T07 — รายละเอียดคำขอ & ตัดสินใจ อนุมัติ / เสนอเลื่อน / ปฏิเสธ (WF-T05) */
  renderRequestDetail(app) {
    const C = window.AdvisorApp.Components;
    const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
    if (!apt || apt.advisorId !== app.currentUser.id) {
      return C.emptyState({ icon: '🔒', title: 'ไม่สามารถเข้าถึงข้อมูลนี้ได้', description: 'ไม่พบคำขอหรือคุณไม่มีสิทธิ์เข้าถึง' });
    }
    const stu = app.getUserById(apt.studentId);
    const decisionAction = app.state.advisorDecisionAction;

    return `
      <div class="stack">
        <div class="card stack-sm">
          <div class="card__header">
            <div>
              <p class="text-subtle">รหัส: ${C.escapeHtml(apt.id)}</p>
              <h1 class="page-title">${C.escapeHtml(stu?.name || '')}</h1>
              <p class="text-muted">${C.escapeHtml(stu?.department || '')}</p>
            </div>
            ${C.statusBadge(apt.status)}
          </div>
          <p><strong>วันเวลา:</strong> ${C.escapeHtml(apt.dateLabel)} | ${C.escapeHtml(apt.time)}–${C.escapeHtml(apt.endTime)} น.</p>
          <p><strong>รูปแบบ:</strong> ${C.modeLabel(apt.mode)}</p>
          <p><strong>หัวข้อ:</strong> ${C.escapeHtml(apt.topic)}</p>
          ${apt.reason ? `<p class="text-muted"><strong>หมายเหตุ/เหตุผล:</strong> ${C.escapeHtml(apt.reason)}</p>` : ''}
        </div>

        ${
          apt.status === 'pending'
            ? `<div class="card stack">
                <h2 class="section-title">พิจารณาคำขอ (FR-03)</h2>
                <div class="stack-sm">
                  <button type="button" class="btn btn--success btn--full" id="btn-approve-apt">✓ อนุมัตินัด (จำลอง)</button>
                  <button type="button" class="btn btn--secondary btn--full" data-decision-mode="reschedule">↗ เสนอเลื่อนนัด</button>
                  <button type="button" class="btn btn--outline-danger btn--full" data-decision-mode="reject">✕ ปฏิเสธ</button>
                </div>

                ${
                  decisionAction === 'reject' || decisionAction === 'reschedule'
                    ? `<form id="decision-form" class="stack" style="padding-top:12px; border-top:1px solid var(--color-border-light);" novalidate>
                        <h3 class="section-title">${decisionAction === 'reject' ? 'ระบุเหตุผลที่ปฏิเสธ' : 'ระบุเหตุผลและวันเวลาใหม่'}</h3>

                        ${
                          decisionAction === 'reschedule'
                            ? `<div class="grid-cards">
                                <div class="form-group" style="margin-bottom:0;">
                                  <label for="proposed-date" class="form-label">วันใหม่ที่เสนอ <span class="form-required">*</span></label>
                                  <input id="proposed-date" name="proposedDate" type="text" class="form-control" placeholder="เช่น อ. 17 พ.ย." required />
                                  <p class="form-error" data-error-for="proposedDate" hidden></p>
                                </div>
                                <div class="form-group" style="margin-bottom:0;">
                                  <label for="proposed-time" class="form-label">เวลาใหม่ที่เสนอ <span class="form-required">*</span></label>
                                  <input id="proposed-time" name="proposedTime" type="time" class="form-control" value="10:00" required />
                                  <p class="form-error" data-error-for="proposedTime" hidden></p>
                                </div>
                              </div>`
                            : ''
                        }

                        <div class="form-group" style="margin-bottom:0;">
                          <label for="decision-reason" class="form-label">เหตุผล <span class="form-required">*</span></label>
                          <textarea id="decision-reason" name="reason" class="form-control" placeholder="ระบุเหตุผลเพื่อแจ้งให้นักเรียนทราบ" required></textarea>
                          <p class="form-error" data-error-for="reason" hidden></p>
                        </div>

                        ${C.mockNoticeBox('การยืนยันรายการจะเปลี่ยนสถานะในข้อมูลจำลองเท่านั้น')}
                        <button type="submit" class="btn btn--primary btn--full">ยืนยันการทำรายการ (จำลอง)</button>
                      </form>`
                    : ''
                }
              </div>`
            : ''
        }

        ${
          apt.status === 'confirmed'
            ? `<div class="card stack-sm">
                <h2 class="section-title">การดำเนินการหลังอนุมัติ</h2>
                ${
                  apt.mode === 'online'
                    ? `<div class="alert alert--warning">⚠️ FR-06: รอเชื่อมต่อผู้ให้บริการประชุมออนไลน์ฝั่ง Backend เพื่อสร้างลิงก์อัตโนมัติ</div>`
                    : `<p class="text-muted">นัดพบที่: ${C.escapeHtml(apt.location || app.currentUser.office)}</p>`
                }
                <button type="button" class="btn btn--secondary btn--full" id="btn-mark-completed">
                  ✔ จำลองว่าเข้าพบเสร็จสิ้น (เพื่อทดลองบันทึกสรุป)
                </button>
              </div>`
            : ''
        }

        ${
          apt.status === 'completed'
            ? `<button type="button" class="btn btn--primary btn--full" data-nav="advisor-summary" data-apt-id="${apt.id}">
                📝 บันทึกสรุปผลการปรึกษา (T08)
              </button>`
            : ''
        }
      </div>
    `;
  },

  bindRequestDetail(app) {
    const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
    if (!apt) return;

    document.getElementById('btn-approve-apt')?.addEventListener('click', () => {
      apt.status = 'confirmed';
      app.state.advisorDecisionAction = '';
      app.showToast('อนุมัตินัดหมายในโหมดจำลองแล้ว (ยังไม่บันทึกฐานข้อมูลจริง)');
      app.render();
    });

    document.querySelectorAll('[data-decision-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.advisorDecisionAction = btn.getAttribute('data-decision-mode');
        app.render();
      });
    });

    document.getElementById('btn-mark-completed')?.addEventListener('click', () => {
      apt.status = 'completed';
      app.showToast('เปลี่ยนสถานะเป็น "เสร็จสิ้น" ในโหมดจำลองแล้ว');
      app.render();
    });

    const form = document.getElementById('decision-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const V = window.AdvisorApp.Validators;
      V.clearErrors(form);
      const action = app.state.advisorDecisionAction;
      const payload = {
        action,
        reason: form.reason.value,
        proposedDate: form.proposedDate?.value,
        proposedTime: form.proposedTime?.value
      };
      const errors = V.validateDecision(payload);
      if (Object.keys(errors).length > 0) {
        Object.entries(errors).forEach(([k, msg]) => V.setFieldError(form, k, msg));
        V.focusFirstError(form);
        return;
      }

      if (action === 'reject') {
        apt.status = 'rejected';
        apt.reason = payload.reason.trim();
      } else if (action === 'reschedule') {
        apt.status = 'reschedule';
        apt.reason = payload.reason.trim();
        apt.proposedDateLabel = payload.proposedDate.trim();
        apt.proposedTime = payload.proposedTime;
        apt.proposedEndTime = payload.proposedTime;
      }
      app.state.advisorDecisionAction = '';
      app.showToast('บันทึกการตัดสินใจในโหมดจำลองแล้ว (ยังไม่บันทึกฐานข้อมูลจริง)');
      app.render();
    });
  },

  /* T02 / T03 — ตารางเวลาของฉัน & ตั้งเวลาว่าง (WF-T03) */
  renderSchedule(app) {
    const C = window.AdvisorApp.Components;
    const sch = app.state.advisorSchedules[app.currentUser.id] || {
      dayOfWeek: 'จันทร์',
      startTime: '09:00',
      endTime: '16:00',
      durationMinutes: 30,
      breaks: [{ start: '12:00', end: '13:00' }]
    };
    const brk = sch.breaks[0] || { start: '12:00', end: '13:00' };
    const previewSlots = this.generatePreviewSlots(sch.startTime, sch.endTime, Number(sch.durationMinutes), brk.start, brk.end);

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">จัดการเวลาว่าง (FR-01)</h1>
          <p class="text-muted">กำหนดวัน เวลาทำงาน ระยะเวลาต่อรอบ และช่วงเวลาพัก</p>
        </div>

        <form id="schedule-form" class="card stack" novalidate>
          <div class="form-group" style="margin-bottom:0;">
            <label for="sch-day" class="form-label">เลือกวันประจำสัปดาห์</label>
            <select id="sch-day" name="dayOfWeek" class="form-control">
              ${['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์']
                .map((d) => `<option value="${d}" ${sch.dayOfWeek === d ? 'selected' : ''}>${d}</option>`)
                .join('')}
            </select>
          </div>

          <div class="grid-cards">
            <div class="form-group" style="margin-bottom:0;">
              <label for="sch-start" class="form-label">เวลาเริ่ม <span class="form-required">*</span></label>
              <input id="sch-start" name="startTime" type="time" class="form-control" value="${C.escapeHtml(sch.startTime)}" required />
              <p class="form-error" data-error-for="startTime" hidden></p>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label for="sch-end" class="form-label">เวลาสิ้นสุด <span class="form-required">*</span></label>
              <input id="sch-end" name="endTime" type="time" class="form-control" value="${C.escapeHtml(sch.endTime)}" required />
              <p class="form-error" data-error-for="endTime" hidden></p>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label for="sch-duration" class="form-label">ระยะเวลาต่อรอบ</label>
            <select id="sch-duration" name="durationMinutes" class="form-control">
              ${[15, 30, 45, 60]
                .map((m) => `<option value="${m}" ${Number(sch.durationMinutes) === m ? 'selected' : ''}>${m} นาที</option>`)
                .join('')}
            </select>
          </div>

          <div class="grid-cards">
            <div class="form-group" style="margin-bottom:0;">
              <label for="brk-start" class="form-label">เวลาพัก (เริ่ม)</label>
              <input id="brk-start" name="breakStart" type="time" class="form-control" value="${C.escapeHtml(brk.start)}" />
              <p class="form-error" data-error-for="breakStart" hidden></p>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label for="brk-end" class="form-label">เวลาพัก (สิ้นสุด)</label>
              <input id="brk-end" name="breakEnd" type="time" class="form-control" value="${C.escapeHtml(brk.end)}" />
              <p class="form-error" data-error-for="breakEnd" hidden></p>
            </div>
          </div>

          <div class="stack-sm">
            <span class="form-label">ตัวอย่างคิวที่จะเปิดรับ (${previewSlots.length} ช่วง)</span>
            <div class="chip-group">
              ${previewSlots.slice(0, 10).map((t) => `<span class="chip">${t}</span>`).join('')}
              ${previewSlots.length > 10 ? `<span class="text-muted">... (+${previewSlots.length - 10} ช่วง)</span>` : ''}
            </div>
          </div>

          ${C.mockNoticeBox('การบันทึกตารางเวลาเป็นการจำลองบนหน้าจอเท่านั้น ยังไม่บันทึกลงฐานข้อมูลจริง')}
          <button type="submit" class="btn btn--primary btn--full">บันทึกตารางเวลา (โหมดจำลอง)</button>
        </form>
      </div>
    `;
  },

  bindSchedule(app) {
    const form = document.getElementById('schedule-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const V = window.AdvisorApp.Validators;
      V.clearErrors(form);

      const values = {
        startTime: form.startTime.value,
        endTime: form.endTime.value,
        breakStart: form.breakStart.value,
        breakEnd: form.breakEnd.value
      };
      const errors = V.validateSchedule(values);
      if (Object.keys(errors).length > 0) {
        Object.entries(errors).forEach(([k, msg]) => V.setFieldError(form, k, msg));
        V.focusFirstError(form);
        return;
      }

      const sch = app.state.advisorSchedules[app.currentUser.id];
      if (sch) {
        sch.dayOfWeek = form.dayOfWeek.value;
        sch.startTime = values.startTime;
        sch.endTime = values.endTime;
        sch.durationMinutes = Number(form.durationMinutes.value);
        sch.breaks = [{ start: values.breakStart, end: values.breakEnd }];
      }
      app.showToast('อัปเดตตัวอย่างตารางเวลาในโหมดจำลองแล้ว (ยังไม่บันทึกฐานข้อมูล)');
      app.render();
    });
  },

  generatePreviewSlots(start, end, stepMin, brkStart, brkEnd) {
    const toMin = (hhmm) => {
      const [h, m] = (hhmm || '00:00').split(':').map(Number);
      return h * 60 + m;
    };
    const toStr = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    const s = toMin(start);
    const e = toMin(end);
    const bs = brkStart ? toMin(brkStart) : -1;
    const be = brkEnd ? toMin(brkEnd) : -1;
    const result = [];
    if (!stepMin || s >= e) return result;
    for (let cur = s; cur + stepMin <= e; cur += stepMin) {
      const slotEnd = cur + stepMin;
      const inBreak = bs >= 0 && be > bs && cur < be && slotEnd > bs;
      if (!inBreak) result.push(toStr(cur));
    }
    return result;
  },

  /* T08 / T09 — ประวัติการปรึกษา & บันทึกสรุปผล (WF-T08) */
  renderHistory(app) {
    const C = window.AdvisorApp.Components;
    const completed = app.getAppointmentsForAdvisor(app.currentUser.id).filter((a) => a.status === 'completed');

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">ประวัติการให้คำปรึกษา</h1>
          <p class="text-muted">🔒 แสดงเฉพาะนักเรียนและนัดหมายที่ครูมีสิทธิ์เข้าถึง (NFR-03)</p>
        </div>

        <div class="grid-cards">
          ${
            completed.length
              ? completed
                  .map((apt) => {
                    const stu = app.getUserById(apt.studentId);
                    return C.appointmentCard(apt, {
                      counterpartName: stu?.name || 'นักเรียน',
                      actionHtml: `<button type="button" class="btn btn--primary btn--sm" data-nav="advisor-summary" data-apt-id="${apt.id}">บันทึก / ดูสรุปผล</button>`
                    });
                  })
                  .join('')
              : C.emptyState({
                  icon: '📚',
                  title: 'ยังไม่มีประวัติที่เสร็จสิ้น',
                  description: 'เมื่อการนัดหมายเสร็จสิ้น สามารถเข้ามาบันทึกสรุปผลได้ที่นี่'
                })
          }
        </div>
      </div>
    `;
  },

  renderSummary(app) {
    const C = window.AdvisorApp.Components;
    const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
    if (!apt || apt.advisorId !== app.currentUser.id) {
      return C.emptyState({ icon: '🔒', title: 'ไม่สามารถเข้าถึงข้อมูลนี้ได้', description: 'สิทธิ์เข้าถึงจำกัดเฉพาะคู่กรณีเท่านั้น' });
    }
    const stu = app.getUserById(apt.studentId);
    const summary = app.state.summaries.find((s) => s.appointmentId === apt.id);

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">บันทึกสรุปผลการปรึกษา (T08)</h1>
          <p class="text-muted">${C.escapeHtml(stu?.name || '')} | ${C.escapeHtml(apt.dateLabel)}</p>
        </div>

        ${
          summary?.studentNote
            ? `<div class="card stack-sm">
                <h2 class="section-title">ข้อความจากนักเรียน</h2>
                <p>${C.escapeHtml(summary.studentNote)}</p>
              </div>`
            : ''
        }

        <form id="advisor-summary-form" class="card stack" novalidate>
          <div class="form-group" style="margin-bottom:0;">
            <label for="adv-note" class="form-label">บันทึกความเห็นครูที่ปรึกษา <span class="form-required">*</span></label>
            <textarea id="adv-note" name="note" class="form-control" required>${C.escapeHtml(summary?.advisorNote || '')}</textarea>
            <p class="form-error" data-error-for="note" hidden></p>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="adv-plan" class="form-label">แนวทางช่วยเหลือ / ข้อตกลงติดตามผล</label>
            <textarea id="adv-plan" name="actionPlan" class="form-control">${C.escapeHtml(summary?.actionPlan || '')}</textarea>
          </div>
          ${C.mockNoticeBox('บันทึกในโหมดจำลองเท่านั้น ยังไม่บันทึกลงฐานข้อมูลจริง')}
          <button type="submit" class="btn btn--primary btn--full">บันทึกสรุปผล (โหมดจำลอง)</button>
        </form>
      </div>
    `;
  },

  bindSummary(app) {
    const form = document.getElementById('advisor-summary-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const V = window.AdvisorApp.Validators;
      V.clearErrors(form);
      const note = form.note.value;
      const errors = V.validateSummary({ note });
      if (Object.keys(errors).length > 0) {
        Object.entries(errors).forEach(([k, msg]) => V.setFieldError(form, k, msg));
        V.focusFirstError(form);
        return;
      }

      const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
      let summary = app.state.summaries.find((s) => s.appointmentId === apt.id);
      if (!summary) {
        summary = {
          appointmentId: apt.id,
          studentId: apt.studentId,
          advisorId: apt.advisorId,
          dateLabel: apt.dateLabel,
          studentNote: '',
          advisorNote: '',
          actionPlan: ''
        };
        app.state.summaries.push(summary);
      }
      summary.advisorNote = note.trim();
      summary.actionPlan = form.actionPlan.value.trim();
      app.showToast('บันทึกสรุปผลการปรึกษาในโหมดจำลองแล้ว (ยังไม่บันทึกฐานข้อมูล)');
      app.render();
    });
  }
};
