/* ==========================================================================
   Main Application Controller — Routing, State & Navigation (Vanilla JS)
   ========================================================================== */

(function () {
  const { MockData, Components, ViewsAuth, ViewsStudent, ViewsAdvisor, ViewsAdmin } = window.AdvisorApp;

  const App = {
    state: {
      currentUserId: null,
      route: 'login',
      history: [],
      users: JSON.parse(JSON.stringify(MockData.users)),
      advisorSchedules: JSON.parse(JSON.stringify(MockData.advisorSchedules)),
      appointments: JSON.parse(JSON.stringify(MockData.appointments)),
      summaries: JSON.parse(JSON.stringify(MockData.summaries)),
      notifications: JSON.parse(JSON.stringify(MockData.notifications)),
      adminStats: JSON.parse(JSON.stringify(MockData.adminStats)),

      /* UI State */
      studentSearchFilter: { query: '', onlyAssigned: false, dayFilter: '' },
      bookingDraft: { advisorId: '', date: '', time: '', endTime: '', mode: 'onsite', topic: '' },
      studentAppointmentsTab: 'upcoming',
      advisorRequestsTab: 'pending',
      advisorDecisionAction: '',
      notificationUnreadOnly: false,
      selectedAppointmentId: null,
      lastCreatedAppointmentId: null,
      adminPeriod: 'this-month',
      adminUserRoleFilter: ''
    },

    get currentUser() {
      return this.state.users.find((u) => u.id === this.state.currentUserId) || null;
    },

    getUserById(id) {
      return this.state.users.find((u) => u.id === id) || null;
    },

    getAppointmentsForStudent(studentId) {
      return this.state.appointments.filter((a) => a.studentId === studentId);
    },

    getAppointmentsForAdvisor(advisorId) {
      return this.state.appointments.filter((a) => a.advisorId === advisorId);
    },

    init() {
      this.bindGlobalDelegation();
      this.bindModal();
      this.render();
    },

    loginAs(userId) {
      this.state.currentUserId = userId;
      this.state.history = [];
      const role = this.currentUser.role;
      if (role === 'student') this.navigate('student-home');
      else if (role === 'advisor') this.navigate('advisor-home');
      else this.navigate('admin-overview');
    },

    logout() {
      this.state.currentUserId = null;
      this.state.history = [];
      this.state.route = 'login';
      this.render();
    },

    navigate(route, { pushHistory = true } = {}) {
      if (pushHistory && this.state.route && this.state.route !== route) {
        this.state.history.push(this.state.route);
      }
      this.state.route = route;
      this.state.advisorDecisionAction = '';
      this.render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },

    goBack() {
      const prev = this.state.history.pop();
      if (prev) {
        this.navigate(prev, { pushHistory: false });
      } else if (this.currentUser) {
        const homeMap = { student: 'student-home', advisor: 'advisor-home', admin: 'admin-overview' };
        this.navigate(homeMap[this.currentUser.role], { pushHistory: false });
      }
    },

    getNavItems(role) {
      if (role === 'student') {
        return [
          { route: 'student-home', label: 'หน้าแรก', icon: '🏠' },
          { route: 'student-search', label: 'จองคิว', icon: '📅' },
          { route: 'student-appointments', label: 'นัดของฉัน', icon: '📋' },
          { route: 'student-profile', label: 'โปรไฟล์', icon: '👤' }
        ];
      }
      if (role === 'advisor') {
        return [
          { route: 'advisor-home', label: 'หน้าแรก', icon: '🏠' },
          { route: 'advisor-requests', label: 'คำขอ', icon: '📥' },
          { route: 'advisor-schedule', label: 'ตารางเวลา', icon: '🕒' },
          { route: 'advisor-history', label: 'ประวัติ', icon: '📚' }
        ];
      }
      return [
        { route: 'admin-overview', label: 'ภาพรวม', icon: '📊' },
        { route: 'admin-users', label: 'ผู้ใช้', icon: '👥' },
        { route: 'admin-reports', label: 'รายงาน', icon: '📈' },
        { route: 'admin-settings', label: 'ตั้งค่า', icon: '⚙️' }
      ];
    },

    getRouteMeta(route) {
      const titles = {
        'student-home': { title: 'นัดหมายครูที่ปรึกษา', showBack: false, hideBottomNav: false },
        'student-search': { title: 'ค้นหาครูที่ปรึกษา', showBack: true, hideBottomNav: false },
        'student-book': { title: 'จองนัดหมาย', showBack: true, hideBottomNav: true },
        'student-booking-result': { title: 'ผลการส่งคำขอ', showBack: false, hideBottomNav: false },
        'student-appointments': { title: 'นัดหมายของฉัน', showBack: false, hideBottomNav: false },
        'student-detail': { title: 'รายละเอียดนัดหมาย', showBack: true, hideBottomNav: false },
        'student-notifications': { title: 'การแจ้งเตือน', showBack: true, hideBottomNav: false },
        'student-summary': { title: 'บันทึกสรุปผล', showBack: true, hideBottomNav: true },
        'student-profile': { title: 'โปรไฟล์', showBack: false, hideBottomNav: false },

        'advisor-home': { title: 'ครูที่ปรึกษา', showBack: false, hideBottomNav: false },
        'advisor-requests': { title: 'คำขอและนัดหมาย', showBack: false, hideBottomNav: false },
        'advisor-request-detail': { title: 'รายละเอียดคำขอ', showBack: true, hideBottomNav: true },
        'advisor-schedule': { title: 'จัดการเวลาว่าง', showBack: false, hideBottomNav: true },
        'advisor-history': { title: 'ประวัติการปรึกษา', showBack: false, hideBottomNav: false },
        'advisor-summary': { title: 'บันทึกสรุปผล', showBack: true, hideBottomNav: true },

        'admin-overview': { title: 'ภาพรวมระบบ', showBack: false, hideBottomNav: false },
        'admin-users': { title: 'จัดการผู้ใช้งาน', showBack: false, hideBottomNav: false },
        'admin-reports': { title: 'รายงานสถิติ', showBack: false, hideBottomNav: false },
        'admin-settings': { title: 'ตั้งค่าระบบ', showBack: false, hideBottomNav: false }
      };
      return titles[route] || { title: 'ระบบนัดหมายครูที่ปรึกษา', showBack: false, hideBottomNav: false };
    },

    render() {
      const shell = document.getElementById('app');
      const header = document.getElementById('app-header');
      const sideNav = document.getElementById('side-nav');
      const bottomNav = document.getElementById('bottom-nav');
      const main = document.getElementById('main-content');

      if (!this.currentUser || this.state.route === 'login') {
        shell.classList.remove('app-shell--authenticated');
        header.hidden = true;
        sideNav.hidden = true;
        bottomNav.hidden = true;
        main.classList.add('main-content--no-nav');
        main.innerHTML = ViewsAuth.renderLogin(this);
        ViewsAuth.bindLogin(this);
        return;
      }

      const user = this.currentUser;
      const meta = this.getRouteMeta(this.state.route);
      const navItems = this.getNavItems(user.role);
      const unreadCount = this.state.notifications.filter((n) => n.userId === user.id && !n.read).length;

      shell.classList.add('app-shell--authenticated');
      header.hidden = false;
      sideNav.hidden = false;
      bottomNav.hidden = meta.hideBottomNav;
      main.classList.toggle('main-content--no-nav', meta.hideBottomNav);

      /* Render Header */
      header.innerHTML = `
        <div class="app-header__left">
          ${
            meta.showBack
              ? `<button type="button" class="icon-btn" id="header-back-btn" aria-label="ย้อนกลับ">←</button>`
              : ''
          }
          <span class="app-header__title">${Components.escapeHtml(meta.title)}</span>
        </div>
        <div class="app-header__actions">
          ${
            user.role !== 'admin'
              ? `<button type="button" class="icon-btn" data-nav="student-notifications" aria-label="เปิดการแจ้งเตือน">
                  🔔
                  ${unreadCount > 0 ? `<span class="badge-count">${unreadCount}</span>` : ''}
                </button>`
              : ''
          }
          <button type="button" class="btn btn--ghost btn--sm" id="header-switch-role" title="สลับบทบาทจำลอง">
            สลับผู้ใช้
          </button>
        </div>
      `;

      /* Render Side Nav (Desktop) */
      sideNav.innerHTML = `
        <div class="side-nav__brand">📅 นัดหมายครูที่ปรึกษา</div>
        ${navItems
          .map(
            (item) => `
              <button
                type="button"
                class="side-nav__item"
                data-nav="${item.route}"
                ${this.state.route === item.route ? 'aria-current="page"' : ''}
              >
                <span aria-hidden="true">${item.icon}</span>
                <span>${Components.escapeHtml(item.label)}</span>
              </button>
            `
          )
          .join('')}
        <div style="margin-top:auto; padding-top:12px; border-top:1px solid var(--color-border-light);">
          <p class="text-subtle">${Components.escapeHtml(user.name)}</p>
          <button type="button" class="btn btn--outline-danger btn--sm btn--full" style="margin-top:8px;" id="side-logout-btn">
            ออกจากระบบ
          </button>
        </div>
      `;

      /* Render Bottom Nav (Mobile) */
      bottomNav.innerHTML = navItems
        .map(
          (item) => `
            <button
              type="button"
              class="bottom-nav__item"
              data-nav="${item.route}"
              ${this.state.route === item.route ? 'aria-current="page"' : ''}
            >
              <span class="bottom-nav__icon" aria-hidden="true">${item.icon}</span>
              <span>${Components.escapeHtml(item.label)}</span>
            </button>
          `
        )
        .join('');

      document.getElementById('header-back-btn')?.addEventListener('click', () => this.goBack());
      document.getElementById('header-switch-role')?.addEventListener('click', () => this.logout());
      document.getElementById('side-logout-btn')?.addEventListener('click', () => this.logout());

      /* Render Active View */
      this.renderRouteView(main);
    },

    renderRouteView(main) {
      const r = this.state.route;
      switch (r) {
        case 'student-home':
          main.innerHTML = ViewsStudent.renderHome(this);
          break;
        case 'student-search':
          main.innerHTML = ViewsStudent.renderSearch(this);
          ViewsStudent.bindSearch(this);
          break;
        case 'student-book':
          main.innerHTML = ViewsStudent.renderBooking(this);
          ViewsStudent.bindBooking(this);
          break;
        case 'student-booking-result':
          main.innerHTML = ViewsStudent.renderBookingResult(this);
          break;
        case 'student-appointments':
          main.innerHTML = ViewsStudent.renderAppointments(this);
          ViewsStudent.bindAppointments(this);
          break;
        case 'student-detail':
          main.innerHTML = ViewsStudent.renderDetail(this);
          ViewsStudent.bindDetail(this);
          break;
        case 'student-notifications':
          main.innerHTML = ViewsStudent.renderNotifications(this);
          ViewsStudent.bindNotifications(this);
          break;
        case 'student-summary':
          main.innerHTML = ViewsStudent.renderSummary(this);
          ViewsStudent.bindSummary(this);
          break;
        case 'student-profile':
          main.innerHTML = ViewsStudent.renderProfile(this);
          ViewsStudent.bindProfile(this);
          break;

        case 'advisor-home':
          main.innerHTML = ViewsAdvisor.renderHome(this);
          break;
        case 'advisor-requests':
          main.innerHTML = ViewsAdvisor.renderRequests(this);
          ViewsAdvisor.bindRequests(this);
          break;
        case 'advisor-request-detail':
          main.innerHTML = ViewsAdvisor.renderRequestDetail(this);
          ViewsAdvisor.bindRequestDetail(this);
          break;
        case 'advisor-schedule':
          main.innerHTML = ViewsAdvisor.renderSchedule(this);
          ViewsAdvisor.bindSchedule(this);
          break;
        case 'advisor-history':
          main.innerHTML = ViewsAdvisor.renderHistory(this);
          break;
        case 'advisor-summary':
          main.innerHTML = ViewsAdvisor.renderSummary(this);
          ViewsAdvisor.bindSummary(this);
          break;

        case 'admin-overview':
        case 'admin-reports':
          main.innerHTML = ViewsAdmin.renderOverview(this);
          ViewsAdmin.bindOverview(this);
          break;
        case 'admin-users':
          main.innerHTML = ViewsAdmin.renderUsers(this);
          ViewsAdmin.bindUsers(this);
          break;
        case 'admin-settings':
          main.innerHTML = ViewsAdmin.renderSettings(this);
          ViewsAdmin.bindSettings(this);
          break;
        default:
          main.innerHTML = ViewsAuth.renderLogin(this);
          ViewsAuth.bindLogin(this);
      }
    },

    bindGlobalDelegation() {
      document.addEventListener('click', (e) => {
        const navEl = e.target.closest('[data-nav]');
        if (!navEl) return;
        const targetRoute = navEl.getAttribute('data-nav');
        const aptId = navEl.getAttribute('data-apt-id');
        const advId = navEl.getAttribute('data-advisor-id');
        if (aptId) this.state.selectedAppointmentId = aptId;
        if (advId) {
          this.state.bookingDraft.advisorId = advId;
          this.state.bookingDraft.date = '';
          this.state.bookingDraft.time = '';
        }
        this.navigate(targetRoute);
      });
    },

    bindModal() {
      const root = document.getElementById('modal-root');
      const closeBtn = document.getElementById('modal-close-btn');
      closeBtn?.addEventListener('click', () => this.closeModal());
      root?.addEventListener('click', (e) => {
        if (e.target === root) this.closeModal();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !root.hidden) this.closeModal();
      });
    },

    openModal(title, bodyHtml) {
      const root = document.getElementById('modal-root');
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').innerHTML = bodyHtml;
      root.hidden = false;
      root.setAttribute('aria-hidden', 'false');
      document.getElementById('modal-close-btn')?.focus();
    },

    closeModal() {
      const root = document.getElementById('modal-root');
      root.hidden = true;
      root.setAttribute('aria-hidden', 'true');
    },

    showToast(message) {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => toast.remove(), 3500);
    }
  };

  window.AdvisorApp.App = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
})();
