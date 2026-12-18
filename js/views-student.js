/* ==========================================================================
   Student Views (S01 - S10 per Design.md §6 & §7.1)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.ViewsStudent = {
  /* S01 — หน้าแรกนักเรียน (WF-S01) */
  renderHome(app) {
    const C = window.AdvisorApp.Components;
    const user = app.currentUser;
    const myApts = app.getAppointmentsForStudent(user.id);
    const nextApt = myApts.find((a) => ['pending', 'confirmed', 'reschedule'].includes(a.status));
    const recentApts = myApts.slice(0, 3);

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">สวัสดี ${C.escapeHtml(user.name)}</h1>
          <p class="text-muted">${C.escapeHtml(user.department)}</p>
        </div>

        ${
          nextApt
            ? (() => {
                const adv = app.getUserById(nextApt.advisorId);
                return `
                  <section class="card card--highlight" aria-label="นัดหมายถัดไป">
                    <div class="card__header">
                      <div>
                        <p class="text-subtle">นัดหมายถัดไป</p>
                        <h2 class="section-title">${C.escapeHtml(nextApt.dateLabel)} | ${C.escapeHtml(nextApt.time)}–${C.escapeHtml(nextApt.endTime)}</h2>
                        <p class="text-muted">${C.escapeHtml(adv?.name || 'ครูที่ปรึกษา')}</p>
                      </div>
                      ${C.statusBadge(nextApt.status)}
                    </div>
                    <p class="text-subtle">🔒 ซ่อนหัวข้อบนหน้าแรกเพื่อความเป็นส่วนตัว</p>
                    <div class="card__footer">
                      <button type="button" class="btn btn--secondary btn--sm" data-nav="student-detail" data-apt-id="${nextApt.id}">
                        ดูรายละเอียด
                      </button>
                    </div>
                  </section>
                `;
              })()
            : C.emptyState({
                icon: '📅',
                title: 'ยังไม่มีนัดหมาย',
                description: 'ยังไม่มีนัดหมาย กด "จองคิว" เพื่อเลือกเวลาที่สะดวก',
                actionHtml: `<button type="button" class="btn btn--primary" data-nav="student-search">+ จองนัดหมายใหม่</button>`
              })
        }

        <button type="button" class="btn btn--primary btn--full" data-nav="student-search">
          + จองนัดหมายใหม่
        </button>

        <section class="stack-sm" aria-label="นัดหมายล่าสุด">
          <div class="row-between">
            <h2 class="section-title">นัดหมายล่าสุด</h2>
            <button type="button" class="btn btn--ghost btn--sm" data-nav="student-appointments">ดูทั้งหมด</button>
          </div>
          ${
            recentApts.length
              ? recentApts
                  .map((apt) => {
                    const adv = app.getUserById(apt.advisorId);
                    return `
                      <div class="card row-between">
                        <div>
                          <strong>${C.escapeHtml(apt.dateLabel)} • ${C.escapeHtml(apt.time)}</strong>
                          <p class="text-muted">${C.escapeHtml(adv?.name || '')}</p>
                        </div>
                        <div class="row-between">
                          ${C.statusBadge(apt.status)}
                          <button type="button" class="btn btn--secondary btn--sm" data-nav="student-detail" data-apt-id="${apt.id}">ดู</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')
              : `<p class="text-muted">ยังไม่มีประวัตินัดหมาย</p>`
          }
        </section>
      </div>
    `;
  },

  /* S02 — ค้นหาครูที่ปรึกษา (WF-S02) */
  renderSearch(app) {
    const C = window.AdvisorApp.Components;
    const user = app.currentUser;
    const advisors = app.state.users.filter((u) => u.role === 'advisor');
    const { query, onlyAssigned, dayFilter } = app.state.studentSearchFilter;

    const filtered = advisors.filter((adv) => {
      const matchQuery =
        !query ||
        adv.name.toLowerCase().includes(query.toLowerCase()) ||
        adv.department.toLowerCase().includes(query.toLowerCase());
      const matchAssigned = !onlyAssigned || adv.id === user.assignedAdvisorId;
      const schedule = app.state.advisorSchedules[adv.id];
      const matchDay =
        !dayFilter ||
        (schedule && schedule.days.some((d) => d.date === dayFilter && d.slots.some((s) => s.status === 'available')));
      return matchQuery && matchAssigned && matchDay;
    });

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">ค้นหาครูที่ปรึกษา</h1>
          <p class="text-muted">เลือกครูและดูช่วงเวลาว่างที่เปิดรับนัดหมาย</p>
        </div>

        <div class="card stack-sm">
          <div class="form-group" style="margin-bottom:0;">
            <label for="search-advisor-input" class="form-label">ค้นหาชื่อครู หรือหน่วยงาน</label>
            <input
              id="search-advisor-input"
              type="search"
              class="form-control"
              placeholder="พิมพ์ชื่อครูที่ปรึกษา..."
              value="${C.escapeHtml(query)}"
            />
          </div>

          <div class="chip-group" role="group" aria-label="ตัวกรองครู">
            <button
              type="button"
              class="chip"
              id="filter-my-advisor"
              aria-pressed="${onlyAssigned}"
            >
              ${onlyAssigned ? '✓ ' : ''}ครูที่ปรึกษาของฉัน
            </button>
            <select id="filter-day-select" class="form-control" style="width:auto; min-height:44px;" aria-label="กรองตามวัน">
              <option value="">ทุกวัน</option>
              <option value="2026-11-12" ${dayFilter === '2026-11-12' ? 'selected' : ''}>พฤ. 12 พ.ย.</option>
              <option value="2026-11-13" ${dayFilter === '2026-11-13' ? 'selected' : ''}>ศ. 13 พ.ย.</option>
              <option value="2026-11-16" ${dayFilter === '2026-11-16' ? 'selected' : ''}>จ. 16 พ.ย.</option>
            </select>
          </div>
        </div>

        <div class="grid-cards">
          ${
            filtered.length
              ? filtered
                  .map((adv) => {
                    const schedule = app.state.advisorSchedules[adv.id];
                    const availableCount = schedule
                      ? schedule.days.reduce(
                          (sum, d) => sum + d.slots.filter((s) => s.status === 'available').length,
                          0
                        )
                      : 0;
                    const isMine = adv.id === user.assignedAdvisorId;
                    return `
                      <article class="card">
                        <div class="card__header">
                          <div style="display:flex; gap:12px; align-items:center;">
                            <div class="avatar" aria-hidden="true">${C.escapeHtml(adv.name.slice(0, 2))}</div>
                            <div>
                              <h2 class="section-title">${C.escapeHtml(adv.name)}</h2>
                              <p class="text-muted">${C.escapeHtml(adv.department)}</p>
                            </div>
                          </div>
                          ${isMine ? '<span class="status-badge status-badge--confirmed">ที่ปรึกษาของฉัน</span>' : ''}
                        </div>
                        <p class="text-muted">ว่างเปิดรับ: <strong>${availableCount} ช่วงเวลา</strong></p>
                        <div class="card__footer">
                          <button type="button" class="btn btn--primary btn--full" data-nav="student-book" data-advisor-id="${adv.id}">
                            ดูเวลาว่าง / จอง
                          </button>
                        </div>
                      </article>
                    `;
                  })
                  .join('')
              : C.emptyState({
                  icon: '🔎',
                  title: 'ไม่พบครูที่ปรึกษาตามเงื่อนไข',
                  description: 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองวันที่',
                  actionHtml: `<button type="button" class="btn btn--secondary" id="reset-search-filters">ล้างตัวกรอง</button>`
                })
          }
        </div>
      </div>
    `;
  },

  bindSearch(app) {
    document.getElementById('search-advisor-input')?.addEventListener('input', (e) => {
      app.state.studentSearchFilter.query = e.target.value;
      app.render();
      const input = document.getElementById('search-advisor-input');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    document.getElementById('filter-my-advisor')?.addEventListener('click', () => {
      app.state.studentSearchFilter.onlyAssigned = !app.state.studentSearchFilter.onlyAssigned;
      app.render();
    });

    document.getElementById('filter-day-select')?.addEventListener('change', (e) => {
      app.state.studentSearchFilter.dayFilter = e.target.value;
      app.render();
    });

    document.getElementById('reset-search-filters')?.addEventListener('click', () => {
      app.state.studentSearchFilter = { query: '', onlyAssigned: false, dayFilter: '' };
      app.render();
    });
  },

  /* S03/S04 — รายละเอียดครู + จองคิวแบบรวมหน้าจอ (WF-S03/S04) */
  renderBooking(app) {
    const C = window.AdvisorApp.Components;
    const advId = app.state.bookingDraft.advisorId || app.currentUser.assignedAdvisorId;
    const adv = app.getUserById(advId);
    const schedule = app.state.advisorSchedules[advId];
    const days = schedule?.days || [];

    if (!app.state.bookingDraft.date && days.length > 0) {
      app.state.bookingDraft.date = days[0].date;
    }

    const selectedDay = days.find((d) => d.date === app.state.bookingDraft.date) || days[0];
    const slots = selectedDay ? selectedDay.slots : [];
    const draft = app.state.bookingDraft;

    return `
      <div class="stack">
        <div class="card row-between">
          <div style="display:flex; gap:12px; align-items:center;">
            <div class="avatar" aria-hidden="true">${C.escapeHtml(adv?.name.slice(0, 2) || 'อ.')}</div>
            <div>
              <h1 class="section-title">${C.escapeHtml(adv?.name || '')}</h1>
              <p class="text-muted">${C.escapeHtml(adv?.office || '')}</p>
            </div>
          </div>
          <button type="button" class="btn btn--secondary btn--sm" id="btn-view-advisor-info">ดูข้อมูลครู</button>
        </div>

        <form id="booking-form" class="card stack" method="POST" action="process-booking.php" novalidate>
          <input type="hidden" name="advisorName" value="${C.escapeHtml(adv?.name || '')}" />
          <input type="hidden" name="dateLabel" value="${C.escapeHtml(selectedDay?.label || '')}" />
          <input type="hidden" name="endTime" value="${C.escapeHtml(draft.endTime)}" />
          <!-- เลือกวัน -->
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">เลือกวัน <span class="form-required">*</span></label>
            <div class="chip-group" role="group" aria-label="เลือกวันนัดหมาย">
              ${days
                .map(
                  (d) => `
                    <button
                      type="button"
                      class="chip"
                      data-select-date="${d.date}"
                      aria-pressed="${draft.date === d.date}"
                    >${C.escapeHtml(d.label)}</button>
                  `
                )
                .join('')}
            </div>
            <input type="hidden" name="date" value="${C.escapeHtml(draft.date)}" />
            <p class="form-error" data-error-for="date" hidden></p>
          </div>

          <!-- ช่วงเวลาที่ว่าง -->
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">ช่วงเวลาที่ว่าง <span class="form-required">*</span></label>
            ${
              slots.length > 0
                ? `<div class="chip-group" role="group" aria-label="เลือกช่วงเวลา">
                    ${slots
                      .map((s) => {
                        const isBooked = s.status !== 'available';
                        const isSelected = draft.time === s.time;
                        return `
                          <button
                            type="button"
                            class="chip ${isBooked ? 'chip--disabled' : ''}"
                            data-select-time="${s.time}"
                            data-end-time="${s.endTime}"
                            aria-pressed="${isSelected}"
                            ${isBooked ? 'disabled title="ช่วงเวลานี้ถูกจองแล้ว"' : ''}
                          >${C.escapeHtml(s.time)}${isBooked ? ' (ไม่ว่าง)' : ''}</button>
                        `;
                      })
                      .join('')}
                  </div>`
                : `<div class="alert alert--warning">วันนี้ไม่มีช่วงเวลาว่าง ลองเลือกวันอื่น</div>`
            }
            <input type="hidden" name="time" value="${C.escapeHtml(draft.time)}" />
            <p class="form-error" data-error-for="time" hidden></p>
          </div>

          <!-- รูปแบบการพบ -->
          <div class="form-group" style="margin-bottom:0;">
            <span class="form-label">รูปแบบการพบ <span class="form-required">*</span></span>
            <div class="radio-group">
              <label class="radio-card">
                <input type="radio" name="mode" value="onsite" ${draft.mode === 'onsite' ? 'checked' : ''} />
                <span>🏫 พบที่สถานศึกษา</span>
              </label>
              <label class="radio-card">
                <input type="radio" name="mode" value="online" ${draft.mode === 'online' ? 'checked' : ''} />
                <span>💻 Online</span>
              </label>
            </div>
            <p class="form-error" data-error-for="mode" hidden></p>
          </div>

          <!-- หัวข้อที่ต้องการปรึกษา -->
          <div class="form-group" style="margin-bottom:0;">
            <label for="booking-topic" class="form-label">
              หัวข้อที่ต้องการปรึกษา <span class="form-required">*</span>
            </label>
            <textarea
              id="booking-topic"
              name="topic"
              class="form-control"
              placeholder="ระบุเรื่องที่ต้องการปรึกษาโดยย่อ (เช่น วางแผนการเรียน, ทุนการศึกษา)"
              required
            >${C.escapeHtml(draft.topic)}</textarea>
            <span class="form-hint">🔒 ข้อมูลนี้เข้าถึงได้เฉพาะคุณและครูที่ปรึกษาเท่านั้น</span>
            <p class="form-error" data-error-for="topic" hidden></p>
          </div>

          <!-- Live Summary -->
          <div class="alert alert--info" aria-live="polite">
            <span aria-hidden="true">📋</span>
            <div>
              <strong>สรุปคำขอ:</strong>
              ${C.escapeHtml(selectedDay?.label || '-')} |
              ${draft.time ? `${C.escapeHtml(draft.time)}–${C.escapeHtml(draft.endTime)} น.` : 'ยังไม่เลือกเวลา'} |
              ${draft.mode === 'online' ? 'Online' : 'พบที่สถานศึกษา'}
            </div>
          </div>

          ${C.mockNoticeBox('การกดส่งคำขอจะจำลองสถานะ "รอครูอนุมัติ" ในหน่วยความจำชั่วคราวเท่านั้น ยังไม่บันทึกลงฐานข้อมูลจริง')}

          <button type="submit" class="btn btn--primary btn--full">ส่งคำขอนัดหมาย (จำลอง)</button>
        </form>
      </div>
    `;
  },

  bindBooking(app) {
    const advId = app.state.bookingDraft.advisorId || app.currentUser.assignedAdvisorId;
    const adv = app.getUserById(advId);

    document.getElementById('btn-view-advisor-info')?.addEventListener('click', () => {
      app.openModal(
        adv?.name || 'ข้อมูลครูที่ปรึกษา',
        `
          <div class="stack-sm">
            <p><strong>หน่วยงาน:</strong> ${window.AdvisorApp.Components.escapeHtml(adv?.department || '-')}</p>
            <p><strong>สถานที่พบ (On-site):</strong> ${window.AdvisorApp.Components.escapeHtml(adv?.office || '-')}</p>
            <p><strong>ความเชี่ยวชาญ:</strong> ${window.AdvisorApp.Components.escapeHtml(adv?.bio || '-')}</p>
          </div>
        `
      );
    });

    document.querySelectorAll('[data-select-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.bookingDraft.date = btn.getAttribute('data-select-date');
        app.state.bookingDraft.time = '';
        app.state.bookingDraft.endTime = '';
        app.render();
      });
    });

    document.querySelectorAll('[data-select-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.bookingDraft.time = btn.getAttribute('data-select-time');
        app.state.bookingDraft.endTime = btn.getAttribute('data-end-time');
        app.render();
      });
    });

    document.querySelectorAll('input[name="mode"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        app.state.bookingDraft.mode = e.target.value;
        app.render();
      });
    });

    document.getElementById('booking-topic')?.addEventListener('input', (e) => {
      app.state.bookingDraft.topic = e.target.value;
    });

    const form = document.getElementById('booking-form');
    form?.addEventListener('submit', (e) => {
      const V = window.AdvisorApp.Validators;
      V.clearErrors(form);

      const draft = app.state.bookingDraft;
      const errors = V.validateBooking({
        date: draft.date,
        time: draft.time,
        mode: draft.mode,
        topic: form.topic.value
      });

      if (Object.keys(errors).length > 0) {
        e.preventDefault();
        Object.entries(errors).forEach(([k, msg]) => V.setFieldError(form, k, msg));
        V.focusFirstError(form);
        return;
      }

      /* BR-P02: ตรวจสอบช่วงเวลาว่างอีกครั้ง ณ จังหวะส่งคำขอ */
      const schedule = app.state.advisorSchedules[advId];
      const dayObj = schedule?.days.find((d) => d.date === draft.date);
      const slotObj = dayObj?.slots.find((s) => s.time === draft.time);
      if (!slotObj || slotObj.status !== 'available') {
        e.preventDefault();
        V.setFieldError(form, 'time', 'ช่วงเวลานี้ไม่ว่างแล้ว กรุณาเลือกเวลาใหม่');
        V.focusFirstError(form);
        return;
      }

      /* ผ่านการตรวจสอบฝั่ง Client แล้ว — ปล่อยให้ฟอร์มส่งข้อมูลแบบ HTTP POST ไปยัง process-booking.php */
    });
  },

  /* S05 — ผลส่งคำขอ (WF-S05: ใช้คำว่า "ส่งคำขอ (จำลอง)" ไม่ใช่ "จองสำเร็จจริง") */
  renderBookingResult(app) {
    const C = window.AdvisorApp.Components;
    const apt = app.state.appointments.find((a) => a.id === app.state.lastCreatedAppointmentId) || app.state.appointments[0];
    const adv = app.getUserById(apt?.advisorId);

    return `
      <div class="stack">
        <div class="card" style="text-align:center;">
          <div style="font-size:2.5rem;" aria-hidden="true">📨</div>
          <h1 class="page-title" style="margin-top:8px;">ส่งคำขอเรียบร้อย (โหมดจำลอง)</h1>
          <div style="margin: 12px 0;">${C.statusBadge('pending')}</div>
          <p class="text-muted">หมายเลขอ้างอิงจำลอง: <strong>${C.escapeHtml(apt?.id || '-')}</strong></p>

          <div class="card" style="margin-top:16px; text-align:left; background:var(--color-bg);">
            <p><strong>ครูที่ปรึกษา:</strong> ${C.escapeHtml(adv?.name || '-')}</p>
            <p><strong>วันเวลา:</strong> ${C.escapeHtml(apt?.dateLabel || '-')} | ${C.escapeHtml(apt?.time || '')}–${C.escapeHtml(apt?.endTime || '')} น.</p>
            <p><strong>รูปแบบ:</strong> ${C.modeLabel(apt?.mode)}</p>
          </div>

          <div style="margin-top:16px; text-align:left;">
            ${C.mockNoticeBox('หน้านี้แสดงผลลัพธ์จำลองตาม WF-S05 เท่านั้น ระบบยังไม่ได้ส่งคำขอไปยังเซิร์ฟเวอร์หรือฐานข้อมูลจริง')}
          </div>

          <div class="stack-sm" style="margin-top:16px;">
            <button type="button" class="btn btn--primary btn--full" data-nav="student-appointments">ดูนัดหมายของฉัน</button>
            <button type="button" class="btn btn--secondary btn--full" data-nav="student-home">กลับหน้าแรก</button>
          </div>
        </div>
      </div>
    `;
  },

  /* S06 — นัดหมายของฉัน (WF-S06) */
  renderAppointments(app) {
    const C = window.AdvisorApp.Components;
    const tab = app.state.studentAppointmentsTab;
    const myApts = app.getAppointmentsForStudent(app.currentUser.id);

    const filtered = myApts.filter((a) => {
      if (tab === 'upcoming') return a.status === 'confirmed' || a.status === 'reschedule';
      if (tab === 'pending') return a.status === 'pending';
      return a.status === 'completed' || a.status === 'rejected';
    });

    return `
      <div class="stack">
        <h1 class="page-title">นัดหมายของฉัน</h1>

        <div class="tabs" role="tablist" aria-label="สถานะนัดหมาย">
          <button type="button" role="tab" class="tab-btn" data-apt-tab="upcoming" aria-selected="${tab === 'upcoming'}">กำลังจะมาถึง</button>
          <button type="button" role="tab" class="tab-btn" data-apt-tab="pending" aria-selected="${tab === 'pending'}">รออนุมัติ</button>
          <button type="button" role="tab" class="tab-btn" data-apt-tab="past" aria-selected="${tab === 'past'}">อดีต / ปฏิเสธ</button>
        </div>

        <div class="grid-cards">
          ${
            filtered.length
              ? filtered
                  .map((apt) => {
                    const adv = app.getUserById(apt.advisorId);
                    return C.appointmentCard(apt, {
                      counterpartName: adv?.name || 'ครูที่ปรึกษา',
                      actionHtml: `<button type="button" class="btn btn--secondary btn--sm" data-nav="student-detail" data-apt-id="${apt.id}">ดูรายละเอียด</button>`
                    });
                  })
                  .join('')
              : C.emptyState({
                  icon: '🗓️',
                  title: 'ไม่มีรายการในหมวดนี้',
                  description: 'คุณสามารถค้นหาครูที่ปรึกษาเพื่อส่งคำขอนัดหมายใหม่ได้',
                  actionHtml: `<button type="button" class="btn btn--primary" data-nav="student-search">จองคิวใหม่</button>`
                })
          }
        </div>
      </div>
    `;
  },

  bindAppointments(app) {
    document.querySelectorAll('[data-apt-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.studentAppointmentsTab = btn.getAttribute('data-apt-tab');
        app.render();
      });
    });
  },

  /* S07 — รายละเอียดนัดหมาย / ลิงก์ Online (WF-S07) */
  renderDetail(app) {
    const C = window.AdvisorApp.Components;
    const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
    if (!apt || apt.studentId !== app.currentUser.id) {
      return C.emptyState({
        icon: '🔒',
        title: 'ไม่สามารถเข้าถึงข้อมูลนี้ได้',
        description: 'ไม่พบนัดหมาย หรือคุณไม่มีสิทธิ์เข้าถึงรายการนี้ (NFR-03)',
        actionHtml: `<button type="button" class="btn btn--secondary" data-nav="student-appointments">กลับไปหน้านัดของฉัน</button>`
      });
    }

    const adv = app.getUserById(apt.advisorId);
    return `
      <div class="stack">
        <div class="card stack-sm">
          <div class="card__header">
            <div>
              <p class="text-subtle">รหัสนัดหมาย: ${C.escapeHtml(apt.id)}</p>
              <h1 class="page-title">${C.escapeHtml(adv?.name || '')}</h1>
            </div>
            ${C.statusBadge(apt.status)}
          </div>
          <p><strong>วันเวลา:</strong> ${C.escapeHtml(apt.dateLabel)} | ${C.escapeHtml(apt.time)}–${C.escapeHtml(apt.endTime)} น.</p>
          <p><strong>รูปแบบ:</strong> ${C.modeLabel(apt.mode)}</p>
          ${apt.mode === 'onsite' ? `<p><strong>สถานที่:</strong> ${C.escapeHtml(apt.location || adv?.office || '-')}</p>` : ''}
          <p><strong>หัวข้อ:</strong> ${C.escapeHtml(apt.topic)}</p>
        </div>

        ${
          apt.status === 'confirmed' && apt.mode === 'online'
            ? `<div class="card stack-sm">
                <h2 class="section-title">การประชุมออนไลน์ (FR-06)</h2>
                ${
                  apt.meetingLinkReady
                    ? `<button type="button" class="btn btn--primary btn--full">เข้าร่วมประชุม</button>`
                    : `<div class="alert alert--warning">
                        <span aria-hidden="true">⚠️</span>
                        <div>ลิงก์ประชุมยังไม่พร้อมใช้งาน — ${C.escapeHtml(apt.meetingNote || 'รอเชื่อมต่อผู้ให้บริการวิดีโอคอลฝั่ง Backend')}</div>
                      </div>`
                }
              </div>`
            : ''
        }

        ${
          apt.status === 'reschedule'
            ? `<div class="card card--highlight stack-sm">
                <h2 class="section-title">ครูเสนอเลื่อนนัดหมาย (BR-P03)</h2>
                <p><strong>เวลาใหม่ที่เสนอ:</strong> ${C.escapeHtml(apt.proposedDateLabel)} | ${C.escapeHtml(apt.proposedTime)}–${C.escapeHtml(apt.proposedEndTime)} น.</p>
                <p><strong>เหตุผลจากครู:</strong> ${C.escapeHtml(apt.reason)}</p>
                <div class="card__footer">
                  <button type="button" class="btn btn--success btn--sm" id="btn-accept-reschedule">✓ ตอบรับเวลาใหม่ (จำลอง)</button>
                  <button type="button" class="btn btn--outline-danger btn--sm" id="btn-decline-reschedule">✕ ไม่สะดวก / ปฏิเสธ</button>
                </div>
              </div>`
            : ''
        }

        ${
          apt.status === 'rejected'
            ? `<div class="alert alert--error">
                <span aria-hidden="true">✕</span>
                <div><strong>เหตุผลที่ปฏิเสธ:</strong> ${C.escapeHtml(apt.reason || 'ไม่ระบุ')}</div>
              </div>`
            : ''
        }

        ${
          apt.status === 'completed'
            ? `<button type="button" class="btn btn--primary btn--full" data-nav="student-summary" data-apt-id="${apt.id}">
                📝 ดู / บันทึกสรุปผลการปรึกษา
              </button>`
            : ''
        }
      </div>
    `;
  },

  bindDetail(app) {
    const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
    if (!apt) return;

    document.getElementById('btn-accept-reschedule')?.addEventListener('click', () => {
      apt.dateLabel = apt.proposedDateLabel || apt.dateLabel;
      apt.time = apt.proposedTime || apt.time;
      apt.endTime = apt.proposedEndTime || apt.endTime;
      apt.status = 'confirmed';
      app.showToast('อัปเดตสถานะเป็น "ยืนยันแล้ว" ในโหมดจำลอง (ยังไม่บันทึกฐานข้อมูล)');
      app.render();
    });

    document.getElementById('btn-decline-reschedule')?.addEventListener('click', () => {
      apt.status = 'rejected';
      apt.reason = `${apt.reason} (นักเรียนไม่สะดวกตามเวลาใหม่ที่เสนอ)`;
      app.showToast('อัปเดตสถานะในโหมดจำลองเรียบร้อย');
      app.render();
    });
  },

  /* S08 — การแจ้งเตือน (WF-S08) */
  renderNotifications(app) {
    const C = window.AdvisorApp.Components;
    const onlyUnread = app.state.notificationUnreadOnly;
    const list = app.state.notifications.filter(
      (n) => n.userId === app.currentUser.id && (!onlyUnread || !n.read)
    );

    return `
      <div class="stack">
        <div class="row-between">
          <h1 class="page-title">การแจ้งเตือน</h1>
          <div class="tabs" style="flex:0 0 auto;">
            <button type="button" class="tab-btn" data-notif-filter="all" aria-selected="${!onlyUnread}">ทั้งหมด</button>
            <button type="button" class="tab-btn" data-notif-filter="unread" aria-selected="${onlyUnread}">ยังไม่อ่าน</button>
          </div>
        </div>

        <p class="text-subtle">🔒 เพื่อความเป็นส่วนตัว ข้อความแจ้งเตือนจะไม่แสดงหัวข้อการปรึกษา (BR-P06)</p>

        <div class="stack-sm">
          ${
            list.length
              ? list
                  .map(
                    (n) => `
                      <article class="card ${!n.read ? 'card--highlight' : ''}">
                        <div class="row-between">
                          <strong>${!n.read ? '🔵 ' : '⚪ '}${C.escapeHtml(n.title)}</strong>
                          <span class="text-subtle">${C.escapeHtml(n.timeLabel)}</span>
                        </div>
                        <p class="text-muted" style="margin-top:6px;">${C.escapeHtml(n.body)}</p>
                        <div class="card__footer">
                          <button type="button" class="btn btn--secondary btn--sm" data-open-notif="${n.id}" data-apt-id="${n.appointmentId}">
                            เปิดนัดหมาย
                          </button>
                        </div>
                      </article>
                    `
                  )
                  .join('')
              : C.emptyState({
                  icon: '🔔',
                  title: 'ไม่มีการแจ้งเตือน',
                  description: onlyUnread ? 'คุณอ่านการแจ้งเตือนทั้งหมดแล้ว' : 'ยังไม่มีรายการแจ้งเตือนในขณะนี้'
                })
          }
        </div>
      </div>
    `;
  },

  bindNotifications(app) {
    document.querySelectorAll('[data-notif-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        app.state.notificationUnreadOnly = btn.getAttribute('data-notif-filter') === 'unread';
        app.render();
      });
    });

    document.querySelectorAll('[data-open-notif]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-notif');
        const aptId = btn.getAttribute('data-apt-id');
        const notif = app.state.notifications.find((n) => n.id === id);
        if (notif) notif.read = true;
        app.state.selectedAppointmentId = aptId;
        app.navigate(app.currentUser.role === 'advisor' ? 'advisor-request-detail' : 'student-detail');
      });
    });
  },

  /* S09 — ประวัติและบันทึกสรุปการปรึกษา (WF-S09) */
  renderSummary(app) {
    const C = window.AdvisorApp.Components;
    const apt = app.state.appointments.find((a) => a.id === app.state.selectedAppointmentId);
    if (!apt || apt.studentId !== app.currentUser.id) {
      return C.emptyState({ icon: '🔒', title: 'ไม่สามารถเข้าถึงข้อมูลนี้ได้', description: 'สิทธิ์เข้าถึงจำกัดเฉพาะคู่กรณีเท่านั้น' });
    }
    const adv = app.getUserById(apt.advisorId);
    const summary = app.state.summaries.find((s) => s.appointmentId === apt.id);
    const history = app.state.summaries.filter((s) => s.studentId === app.currentUser.id);

    return `
      <div class="stack">
        <div>
          <h1 class="page-title">บันทึกสรุปการปรึกษา</h1>
          <p class="text-muted">${C.escapeHtml(adv?.name || '')} | ${C.escapeHtml(apt.dateLabel)} | เสร็จสิ้น</p>
        </div>

        <div class="alert alert--info">
          <span aria-hidden="true">🔒</span>
          <div>เฉพาะผู้มีสิทธิ์ในนัดนี้ (นักเรียนและครูที่ปรึกษาคู่กรณี) เท่านั้นที่เปิดอ่านได้</div>
        </div>

        ${
          summary?.advisorNote
            ? `<div class="card stack-sm">
                <h2 class="section-title">ความเห็นและข้อตกลงจากครู</h2>
                <p>${C.escapeHtml(summary.advisorNote)}</p>
                <p class="text-muted"><strong>แนวทางติดตามผล:</strong> ${C.escapeHtml(summary.actionPlan || '-')}</p>
              </div>`
            : ''
        }

        <form id="student-summary-form" class="card stack" novalidate>
          <div class="form-group" style="margin-bottom:0;">
            <label for="student-summary-note" class="form-label">
              ความคิดเห็น / ข้อสรุปของฉัน <span class="form-required">*</span>
            </label>
            <textarea id="student-summary-note" name="note" class="form-control" required>${C.escapeHtml(summary?.studentNote || '')}</textarea>
            <p class="form-error" data-error-for="note" hidden></p>
          </div>
          ${C.mockNoticeBox('การบันทึกสรุปจะอัปเดตเฉพาะในข้อมูลจำลองของเซสชันนี้ ยังไม่บันทึกลงฐานข้อมูลจริง')}
          <button type="submit" class="btn btn--primary btn--full">บันทึกสรุป (โหมดจำลอง)</button>
        </form>

        <section class="stack-sm">
          <h2 class="section-title">ประวัติการปรึกษาก่อนหน้า (${history.length})</h2>
          ${history
            .map(
              (h) => `
                <div class="card stack-sm">
                  <strong>${C.escapeHtml(h.dateLabel)}</strong>
                  <p class="text-muted">ข้อตกลง: ${C.escapeHtml(h.actionPlan || '-')}</p>
                </div>
              `
            )
            .join('')}
        </section>
      </div>
    `;
  },

  bindSummary(app) {
    const form = document.getElementById('student-summary-form');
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

      const aptId = app.state.selectedAppointmentId;
      const apt = app.state.appointments.find((a) => a.id === aptId);
      let summary = app.state.summaries.find((s) => s.appointmentId === aptId);
      if (!summary && apt) {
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
      if (summary) summary.studentNote = note.trim();
      app.showToast('อัปเดตข้อความสรุปในโหมดจำลองเรียบร้อย (ยังไม่บันทึกฐานข้อมูล)');
      app.render();
    });
  },

  /* S10 — โปรไฟล์และการตั้งค่าการแจ้งเตือน */
  renderProfile(app) {
    const C = window.AdvisorApp.Components;
    const u = app.currentUser;
    const advisor = app.getUserById(u.assignedAdvisorId);
    return `
      <div class="stack">
        <h1 class="page-title">โปรไฟล์ของฉัน</h1>
        <div class="card stack-sm">
          <div style="display:flex; gap:12px; align-items:center;">
            <div class="avatar" aria-hidden="true">${C.escapeHtml(u.name.slice(0, 2))}</div>
            <div>
              <h2 class="section-title">${C.escapeHtml(u.name)}</h2>
              <p class="text-muted">${C.escapeHtml(u.department)}</p>
            </div>
          </div>
          <p class="text-muted"><strong>รหัสนักเรียน:</strong> ${C.escapeHtml(u.username)}</p>
          <p class="text-muted"><strong>อีเมล:</strong> ${C.escapeHtml(u.email)}</p>
          <p class="text-muted"><strong>ครูที่ปรึกษาประจำตัว:</strong> ${C.escapeHtml(advisor?.name || '-')}</p>
        </div>

        <div class="card stack-sm">
          <h2 class="section-title">ช่องทางการแจ้งเตือน [PROPOSED]</h2>
          <p class="text-subtle">FR-04: แจ้งเตือนเมื่อเปลี่ยนสถานะ และก่อนนัด 1 วัน / 1 ชั่วโมง</p>
          <label class="radio-card" style="justify-content:space-between;">
            <span>📧 Email (${C.escapeHtml(u.email)})</span>
            <input type="checkbox" id="pref-email" ${u.notifyChannels.email ? 'checked' : ''} />
          </label>
          <label class="radio-card" style="justify-content:space-between;">
            <span>💬 LINE Official Account</span>
            <input type="checkbox" id="pref-line" ${u.notifyChannels.line ? 'checked' : ''} />
          </label>
        </div>

        <button type="button" class="btn btn--outline-danger btn--full" id="btn-logout">ออกจากระบบ</button>
      </div>
    `;
  },

  bindProfile(app) {
    document.getElementById('pref-email')?.addEventListener('change', (e) => {
      app.currentUser.notifyChannels.email = e.target.checked;
      app.showToast('ปรับการตั้งค่าแจ้งเตือนในโหมดจำลองแล้ว');
    });
    document.getElementById('pref-line')?.addEventListener('change', (e) => {
      app.currentUser.notifyChannels.line = e.target.checked;
      app.showToast('ปรับการตั้งค่าแจ้งเตือนในโหมดจำลองแล้ว');
    });
    document.getElementById('btn-logout')?.addEventListener('click', () => app.logout());
  }
};
