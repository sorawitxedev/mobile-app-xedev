/* ==========================================================================
   Form Validation Helpers & Microcopy (Design.md §8.4 - §8.5)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.Validators = {
  clearErrors(formEl) {
    if (!formEl) return;
    formEl.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
      el.removeAttribute('aria-invalid');
    });
    formEl.querySelectorAll('.form-error').forEach((el) => {
      el.textContent = '';
      el.hidden = true;
    });
  },

  setFieldError(formEl, fieldName, message) {
    const field = formEl.querySelector(`[name="${fieldName}"]`);
    const errorEl = formEl.querySelector(`[data-error-for="${fieldName}"]`);
    if (field) {
      field.setAttribute('aria-invalid', 'true');
    }
    if (errorEl) {
      errorEl.textContent = `⚠ ${message}`;
      errorEl.hidden = false;
    }
  },

  focusFirstError(formEl) {
    const firstInvalid = formEl.querySelector('[aria-invalid="true"], .form-error:not([hidden])');
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (typeof firstInvalid.focus === 'function') {
        firstInvalid.focus();
      }
    }
  },

  validateLogin({ identifier, password }) {
    const errors = {};
    if (!identifier || !identifier.trim()) {
      errors.identifier = 'กรุณากรอกรหัสผู้ใช้งานหรืออีเมล';
    }
    if (!password || password.length < 4) {
      errors.password = 'กรุณากรอกรหัสผ่านอย่างน้อย 4 ตัวอักษร';
    }
    return errors;
  },

  validateBooking({ date, time, mode, topic }) {
    const errors = {};
    if (!date) {
      errors.date = 'กรุณาเลือกวันที่ต้องการนัดหมาย';
    }
    if (!time) {
      errors.time = 'กรุณาเลือกช่วงเวลาที่ว่าง';
    }
    if (!mode) {
      errors.mode = 'กรุณาเลือกรูปแบบการพบ (สถานศึกษา หรือ Online)';
    }
    if (!topic || !topic.trim()) {
      errors.topic = 'กรุณาระบุหัวข้อที่ต้องการปรึกษา';
    } else if (topic.trim().length < 5) {
      errors.topic = 'กรุณาระบุหัวข้ออย่างน้อย 5 ตัวอักษร เพื่อให้ครูเตรียมข้อมูลได้';
    }
    return errors;
  },

  validateSchedule({ startTime, endTime, breakStart, breakEnd }) {
    const errors = {};
    if (!startTime) errors.startTime = 'กรุณาเลือกเวลาเริ่ม';
    if (!endTime) errors.endTime = 'กรุณาเลือกเวลาสิ้นสุด';
    if (startTime && endTime && startTime >= endTime) {
      errors.endTime = 'เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม';
    }
    if (breakStart && breakEnd) {
      if (breakStart >= breakEnd) {
        errors.breakEnd = 'เวลาสิ้นสุดช่วงพักต้องมากกว่าเวลาเริ่มพัก';
      } else if (startTime && endTime && (breakStart < startTime || breakEnd > endTime)) {
        errors.breakEnd = 'ช่วงเวลาพักต้องอยู่ภายในช่วงเวลาทำงานที่กำหนด';
      }
    }
    return errors;
  },

  validateDecision({ action, reason, proposedDate, proposedTime }) {
    const errors = {};
    if ((action === 'reject' || action === 'reschedule') && (!reason || !reason.trim())) {
      errors.reason = 'กรุณาระบุเหตุผลประกอบการตัดสินใจ (FR-03)';
    }
    if (action === 'reschedule') {
      if (!proposedDate) errors.proposedDate = 'กรุณาระบุวันที่ใหม่ที่ต้องการเสนอ';
      if (!proposedTime) errors.proposedTime = 'กรุณาระบุเวลาใหม่ที่ต้องการเสนอ';
    }
    return errors;
  },

  validateSummary({ note }) {
    const errors = {};
    if (!note || !note.trim()) {
      errors.note = 'กรุณากรอกข้อความสรุปหรือข้อคิดเห็นก่อนดำเนินการ';
    } else if (note.trim().length < 5) {
      errors.note = 'กรุณากรอกรายละเอียดอย่างน้อย 5 ตัวอักษร';
    }
    return errors;
  }
};
