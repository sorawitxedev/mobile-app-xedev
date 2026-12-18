/* ==========================================================================
   Mock Data — แทน Database ชั่วคราวสำหรับ Prototype (ไม่เชื่อมต่อ Backend)
   ========================================================================== */

window.AdvisorApp = window.AdvisorApp || {};

window.AdvisorApp.MockData = {
  users: [
    {
      id: 'stu-01',
      username: '66010123',
      email: 'natsinee.s@school.ac.th',
      name: 'ณัฐสินี ใจดี',
      role: 'student',
      department: 'ชั้น ม.6/1 • สายวิทย์-คณิต',
      assignedAdvisorId: 'adv-01',
      notifyChannels: { email: true, line: true },
      active: true
    },
    {
      id: 'stu-02',
      username: '66010456',
      email: 'kittipong.m@school.ac.th',
      name: 'กิตติพงษ์ มั่นคง',
      role: 'student',
      department: 'ชั้น ม.6/1 • สายวิทย์-คณิต',
      assignedAdvisorId: 'adv-01',
      notifyChannels: { email: true, line: false },
      active: true
    },
    {
      id: 'adv-01',
      username: 'advisor.somchai',
      email: 'somchai.k@school.ac.th',
      name: 'อ.สมชาย ก้าวหน้า',
      role: 'advisor',
      department: 'กลุ่มสาระฯ วิทยาศาสตร์ / ครูที่ปรึกษา ม.6/1',
      office: 'อาคาร 2 ห้องพักครู 204',
      bio: 'ให้คำปรึกษาด้านการเรียน การเลือกคณะ และการวางแผนอนาคต',
      notifyChannels: { email: true, line: true },
      active: true
    },
    {
      id: 'adv-02',
      username: 'advisor.suda',
      email: 'suda.p@school.ac.th',
      name: 'อ.สุดา พัฒนา',
      role: 'advisor',
      department: 'กลุ่มงานแนะแนวและพัฒนาผู้เรียน',
      office: 'อาคาร 1 ห้องแนะแนว 102',
      bio: 'ให้คำปรึกษาด้านทุนการศึกษา สุขภาพใจ และการปรับตัว',
      notifyChannels: { email: true, line: false },
      active: true
    },
    {
      id: 'adm-01',
      username: 'admin',
      email: 'admin@school.ac.th',
      name: 'ผู้ดูแลระบบ (งานวิชาการ)',
      role: 'admin',
      department: 'ฝ่ายบริหารงานวิชาการและเทคโนโลยี',
      notifyChannels: { email: true, line: false },
      active: true
    }
  ],

  /* ตารางเวลาว่างที่ครูกำหนดไว้ (FR-01) */
  advisorSchedules: {
    'adv-01': {
      dayOfWeek: 'จันทร์',
      startTime: '09:00',
      endTime: '16:00',
      durationMinutes: 30,
      breaks: [{ start: '12:00', end: '13:00' }],
      days: [
        {
          date: '2026-11-12',
          label: 'พฤ. 12 พ.ย.',
          slots: [
            { time: '09:00', endTime: '09:30', status: 'available' },
            { time: '09:30', endTime: '10:00', status: 'booked' },
            { time: '10:00', endTime: '10:30', status: 'available' },
            { time: '13:00', endTime: '13:30', status: 'available' },
            { time: '14:00', endTime: '14:30', status: 'available' }
          ]
        },
        {
          date: '2026-11-13',
          label: 'ศ. 13 พ.ย.',
          slots: [
            { time: '09:00', endTime: '09:30', status: 'available' },
            { time: '10:00', endTime: '10:30', status: 'available' },
            { time: '11:00', endTime: '11:30', status: 'booked' }
          ]
        },
        {
          date: '2026-11-16',
          label: 'จ. 16 พ.ย.',
          slots: [
            { time: '13:30', endTime: '14:00', status: 'available' },
            { time: '15:00', endTime: '15:30', status: 'available' }
          ]
        }
      ]
    },
    'adv-02': {
      dayOfWeek: 'อังคาร',
      startTime: '10:00',
      endTime: '15:00',
      durationMinutes: 30,
      breaks: [{ start: '12:00', end: '13:00' }],
      days: [
        {
          date: '2026-11-12',
          label: 'พฤ. 12 พ.ย.',
          slots: [] /* ทดสอบ Empty State ไม่มีคิวว่าง */
        },
        {
          date: '2026-11-13',
          label: 'ศ. 13 พ.ย.',
          slots: [
            { time: '10:00', endTime: '10:30', status: 'available' },
            { time: '10:30', endTime: '11:00', status: 'available' },
            { time: '13:30', endTime: '14:00', status: 'available' }
          ]
        }
      ]
    }
  },

  /* รายการนัดหมายจำลอง ครอบคลุมทุกสถานะใน Design.md §3.3 */
  appointments: [
    {
      id: 'APT-2026-001',
      studentId: 'stu-01',
      advisorId: 'adv-01',
      date: '2026-11-12',
      dateLabel: 'พฤ. 12 พ.ย.',
      time: '09:30',
      endTime: '10:00',
      mode: 'online',
      topic: 'ปรึกษาการเตรียม Portfolio ยื่นรอบ TCAS1',
      status: 'confirmed',
      reason: '',
      meetingLinkReady: false, /* ตาม BR-P07 / AC-10: ยังไม่สร้างลิงก์ปลอมจนกว่าจะมี Backend */
      meetingNote: 'รอเชื่อมต่อผู้ให้บริการประชุมออนไลน์ฝั่ง Backend (Google Meet / MS Teams)',
      createdAt: '2026-11-08T10:15:00'
    },
    {
      id: 'APT-2026-002',
      studentId: 'stu-01',
      advisorId: 'adv-02',
      date: '2026-11-13',
      dateLabel: 'ศ. 13 พ.ย.',
      time: '11:00',
      endTime: '11:30',
      mode: 'onsite',
      location: 'อาคาร 1 ห้องแนะแนว 102',
      topic: 'สอบถามข้อมูลทุนการศึกษาต่อระดับอุดมศึกษา',
      status: 'pending',
      reason: '',
      meetingLinkReady: false,
      createdAt: '2026-11-09T14:20:00'
    },
    {
      id: 'APT-2026-003',
      studentId: 'stu-01',
      advisorId: 'adv-01',
      date: '2026-11-16',
      dateLabel: 'จ. 16 พ.ย.',
      time: '14:00',
      endTime: '14:30',
      mode: 'onsite',
      location: 'อาคาร 2 ห้องพักครู 204',
      topic: 'ติดตามผลการเรียนวิชาฟิสิกส์กลางภาค',
      status: 'reschedule',
      reason: 'ครูติดประชุมวิชาการช่วง 14:00 น. ขอเลื่อนเป็นเวลาใหม่ที่สะดวก',
      proposedDateLabel: 'อ. 17 พ.ย.',
      proposedTime: '10:00',
      proposedEndTime: '10:30',
      meetingLinkReady: false,
      createdAt: '2026-11-07T09:00:00'
    },
    {
      id: 'APT-2026-004',
      studentId: 'stu-01',
      advisorId: 'adv-01',
      date: '2026-11-05',
      dateLabel: 'พฤ. 5 พ.ย.',
      time: '10:00',
      endTime: '10:30',
      mode: 'onsite',
      location: 'อาคาร 2 ห้องพักครู 204',
      topic: 'วางแผนตารางอ่านหนังสือสอบปลายภาค',
      status: 'completed',
      reason: '',
      meetingLinkReady: false,
      createdAt: '2026-11-01T11:00:00'
    },
    {
      id: 'APT-2026-005',
      studentId: 'stu-02',
      advisorId: 'adv-01',
      date: '2026-11-13',
      dateLabel: 'ศ. 13 พ.ย.',
      time: '11:00',
      endTime: '11:30',
      mode: 'online',
      topic: 'ขอคำปรึกษาเรื่องการแบ่งเวลาทำโครงงานวิทยาศาสตร์',
      status: 'pending',
      reason: '',
      meetingLinkReady: false,
      createdAt: '2026-11-10T08:30:00'
    }
  ],

  /* บันทึกสรุปผลการปรึกษา (FR-05, NFR-03: เข้าถึงเฉพาะคู่กรณี) */
  summaries: [
    {
      appointmentId: 'APT-2026-004',
      studentId: 'stu-01',
      advisorId: 'adv-01',
      dateLabel: 'พฤ. 5 พ.ย.',
      studentNote: 'ได้แนวทางจัดลำดับความสำคัญวิชาที่ต้องทบทวนก่อน',
      advisorNote: 'นักเรียนมีความตั้งใจดี แนะนำให้ทำสรุปย่อรายสัปดาห์และมาติดตามผลอีกครั้งหลังสอบย่อย',
      actionPlan: 'ทบทวนวิชาคณิตศาสตร์และฟิสิกส์สัปดาห์ละ 3 วัน วันละ 45 นาที',
      updatedAt: '2026-11-05 11:00 (ข้อมูลจำลอง)'
    }
  ],

  /* ศูนย์แจ้งเตือน (Design.md §8.3 & §10.2: ไม่แสดงเนื้อหาหัวข้ออ่อนไหวในข้อความ) */
  notifications: [
    {
      id: 'NTF-01',
      userId: 'stu-01',
      title: 'ครูยืนยันนัดหมายแล้ว',
      body: 'นัดหมาย พฤ. 12 พ.ย. เวลา 09:30 น. (Online) ได้รับการยืนยัน',
      appointmentId: 'APT-2026-001',
      read: false,
      timeLabel: '2 ชั่วโมงที่แล้ว'
    },
    {
      id: 'NTF-02',
      userId: 'stu-01',
      title: 'ครูเสนอเวลาใหม่ กรุณาตรวจสอบรายละเอียด',
      body: 'นัดหมาย จ. 16 พ.ย. มีข้อเสนอเปลี่ยนเป็น อ. 17 พ.ย. เวลา 10:00 น.',
      appointmentId: 'APT-2026-003',
      read: false,
      timeLabel: 'เมื่อวานนี้'
    },
    {
      id: 'NTF-03',
      userId: 'stu-01',
      title: 'ส่งคำขอนัดหมายเรียบร้อย',
      body: 'คำขอนัดหมาย ศ. 13 พ.ย. เวลา 11:00 น. กำลังรอครูอนุมัติ',
      appointmentId: 'APT-2026-002',
      read: true,
      timeLabel: '2 วันที่แล้ว'
    },
    {
      id: 'NTF-04',
      userId: 'adv-01',
      title: 'มีคำขอนัดหมายใหม่รอตรวจสอบ',
      body: 'คำขอจาก กิตติพงษ์ มั่นคง • ศ. 13 พ.ย. เวลา 11:00 น. (Online)',
      appointmentId: 'APT-2026-005',
      read: false,
      timeLabel: '1 ชั่วโมงที่แล้ว'
    }
  ],

  /* สถิติภาพรวมสำหรับ Admin (US-04, NFR-03: ไม่มีข้อมูลเนื้อหาส่วนบุคคล) */
  adminStats: {
    periods: {
      'this-month': {
        label: 'เดือนพฤศจิกายน 2026',
        total: 120,
        confirmed: 85,
        pending: 20,
        completed: 15,
        weekly: [
          { label: 'สัปดาห์ 1', count: 24 },
          { label: 'สัปดาห์ 2', count: 35 },
          { label: 'สัปดาห์ 3', count: 38 },
          { label: 'สัปดาห์ 4', count: 23 }
        ]
      },
      'last-month': {
        label: 'เดือนตุลาคม 2026',
        total: 94,
        confirmed: 22,
        pending: 4,
        completed: 68,
        weekly: [
          { label: 'สัปดาห์ 1', count: 18 },
          { label: 'สัปดาห์ 2', count: 25 },
          { label: 'สัปดาห์ 3', count: 29 },
          { label: 'สัปดาห์ 4', count: 22 }
        ]
      }
    }
  }
};
