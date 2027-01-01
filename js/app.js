(function() {
  'use strict';

  const App = {
    currentView: 'dashboard',
    previousScreen: 'auth',

    async init() {
      Landing.init();
      Onboarding.init();
      Dashboard.init();
      MealLogger.init();
      Diary.init();
      Analytics.init();
      Achievements.init();
      Goals.init();
      AICoach.init();

      this.bindAuthForms();
      this.bindAccountMenu();
      this.bindNavigation();
      this.bindLegalPages();
      this.bindGlobalEvents();
      this.initTheme();
      this.initMobileViewport();

      Auth.onAuthStateChanged((user) => this.onAuthChanged(user));
      await Auth.initSession();

      if (typeof lucide !== 'undefined') lucide.createIcons();
    },

    onAuthChanged(user) {
      if (!user) {
        if (window.AICoach && typeof window.AICoach.resetMemory === 'function') {
          window.AICoach.resetMemory();
        }
        this.updateAccountHeader(null);
        this.showScreen('auth');
        return;
      }

      if (window.AICoach && typeof window.AICoach.reload === 'function') {
        window.AICoach.reload();
      }
      if (window.Goals && typeof window.Goals.init === 'function') {
        window.Goals.init();
      }

      const profile = Store.getProfile();
      this.updateAccountHeader(user, profile);
      if (!profile) {
        this.showScreen('onboarding');
        const ni = document.getElementById('ob-name');
        if (ni && user.name) ni.value = user.name;
      } else {
        this.showScreen('app');
        const savedView = localStorage.getItem('caltrack_current_view') || 'dashboard';
        this.navigateTo(savedView);
      }
    },

    _formatDisplayName(raw) {
      return String(raw || '').trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    },

    updateAccountHeader(user, profile) {
      const nameEl = document.getElementById('header-user-name');
      const emailEl = document.getElementById('account-menu-email');
      const sideNameEl = document.getElementById('sidebar-user-name');
      const sideEmailEl = document.getElementById('sidebar-user-email');
      const fullName = this._formatDisplayName(user?.name || profile?.name || 'Account');
      const emailText = user?.email || 'Account settings';
      if (nameEl) nameEl.textContent = fullName;
      if (emailEl) emailEl.textContent = emailText;
      if (sideNameEl) sideNameEl.textContent = fullName;
      if (sideEmailEl) sideEmailEl.textContent = emailText;
    },

    bindAccountMenu() {
      const btn = document.getElementById('account-menu-btn');
      const menu = document.getElementById('account-menu');
      if (!btn || !menu) return;

      const closeMenu = () => {
        menu.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
      };

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = menu.classList.toggle('hidden');
        btn.setAttribute('aria-expanded', String(!isHidden));
      });

      document.addEventListener('click', (e) => {
        if (!menu.classList.contains('hidden') && !menu.contains(e.target) && !btn.contains(e.target)) {
          closeMenu();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !menu.classList.contains('hidden')) {
          closeMenu();
          btn.focus();
        }
      });

      document.getElementById('account-goals-btn')?.addEventListener('click', () => {
        closeMenu();
        this.navigateTo('analytics');
        setTimeout(() => {
          document.getElementById('goals-settings-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      });

      menu.querySelectorAll('.account-menu-item').forEach(item => {
        if (item.id !== 'account-goals-btn') {
          item.addEventListener('click', closeMenu);
        }
      });
    },

    showScreen(screen) {
      if (screen === 'auth' || screen === 'onboarding' || screen === 'app') {
        this.previousScreen = screen;
      }
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      const map = {
        auth: 'auth-screen',
        onboarding: 'onboarding-screen',
        app: 'app-shell',
        privacy: 'privacy-screen',
        terms: 'terms-screen'
      };
      const el = document.getElementById(map[screen]);
      if (el) {
        el.classList.add('active');
        if (screen === 'privacy' || screen === 'terms') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
      if (typeof lucide !== 'undefined') lucide.createIcons();
    },

    bindLegalPages() {
      const openPrivacy = () => this.showScreen('privacy');
      const openTerms = () => this.showScreen('terms');
      const returnFromLegal = () => this.showScreen(this.previousScreen || 'auth');

      ['nav-privacy-btn', 'landing-privacy-link', 'header-privacy-btn', 'app-privacy-link', 'account-privacy-btn'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', openPrivacy);
      });
      ['nav-terms-btn', 'landing-terms-link', 'header-terms-btn', 'app-terms-link', 'account-terms-btn'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', openTerms);
      });

      document.getElementById('privacy-back-btn')?.addEventListener('click', returnFromLegal);
      document.getElementById('terms-back-btn')?.addEventListener('click', returnFromLegal);
    },

    bindAuthForms() {
      document.getElementById('show-signup').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('auth-login-form').classList.add('hidden');
        document.getElementById('auth-signup-form').classList.remove('hidden');
      });
      document.getElementById('show-login').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('auth-signup-form').classList.add('hidden');
        document.getElementById('auth-login-form').classList.remove('hidden');
      });

      document.getElementById('auth-login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const pw = document.getElementById('login-password').value;
        if (!email || !pw) { Utils.showToast('Please fill all fields', 'warning'); return; }
        const loginBtn = e.target.querySelector('button[type="submit"]');
        const labelSpan = loginBtn?.querySelector('span');
        if (loginBtn) {
          loginBtn.disabled = true;
          if (labelSpan) labelSpan.textContent = 'Signing in...';
          else loginBtn.textContent = 'Signing in...';
        }
        const r = await Auth.signIn(email, pw);
        if (loginBtn) {
          loginBtn.disabled = false;
          if (labelSpan) labelSpan.textContent = 'Sign In';
          else loginBtn.textContent = 'Sign In';
        }
        if (!r.success) { Utils.showToast(r.error, 'error'); return; }
        Utils.showToast('Signed in successfully', 'success');
      });

      document.getElementById('auth-signup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const pw = document.getElementById('signup-password').value;
        if (!name || !email || !pw) { Utils.showToast('Please fill all fields', 'warning'); return; }
        if (pw.length < 6) { Utils.showToast('Password must be at least 6 characters', 'warning'); return; }
        const signupBtn = e.target.querySelector('button[type="submit"]');
        const labelSpan = signupBtn?.querySelector('span');
        if (signupBtn) {
          signupBtn.disabled = true;
          if (labelSpan) labelSpan.textContent = 'Creating account...';
          else signupBtn.textContent = 'Creating account...';
        }
        const r = await Auth.signUp(name, email, pw);
        if (signupBtn) {
          signupBtn.disabled = false;
          if (labelSpan) labelSpan.textContent = 'Get Started';
          else signupBtn.textContent = 'Get Started';
        }
        if (!r.success) { Utils.showToast(r.error, 'error'); return; }
        Utils.showToast('Account created', 'success');
      });

      document.getElementById('logout-btn').addEventListener('click', () => {
        App._showConfirm('Sign Out', 'Are you sure you want to sign out?', async () => {
          await Auth.signOut();
          Utils.showToast('Signed out', 'info');
        });
      });

      document.getElementById('reset-data-btn')?.addEventListener('click', () => {
        App._showConfirm(
          'Reset All Data',
          'This will delete all your meals, macros, weight logs, achievements, and settings. You will need to set up your profile again.\n\nThis cannot be undone.',
          async () => {
            await Store.resetAllData();
            Utils.showToast('All data has been reset', 'info');
            setTimeout(() => window.location.reload(), 500);
          },
          'Delete Everything'
        );
      });
    },

    bindNavigation() {
      document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => this.navigateTo(item.dataset.view));
      });
    },

    navigateTo(view) {
      this.currentView = view;
      localStorage.setItem('caltrack_current_view', view);
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      const nav = document.querySelector(`.nav-item[data-view="${view}"]`);
      if (nav) nav.classList.add('active');

      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      const el = document.getElementById(view + '-view');
      if (el) el.classList.add('active');

      const footer = document.getElementById('app-footer');
      if (footer) footer.classList.toggle('hidden', view === 'coach');

      switch (view) {
        case 'dashboard': Dashboard.refresh(); break;
        case 'diary': Diary.render(); break;
        case 'analytics': Analytics.refresh(); Goals.init(); break;
        case 'coach': AICoach.refresh(); break;
        case 'achievements': Achievements.render(); break;
      }

      if (typeof lucide !== 'undefined') lucide.createIcons();
    },

    bindGlobalEvents() {
      document.addEventListener('onboarding-complete', () => {
        this.updateAccountHeader(Auth.getCurrentUser(), Store.getProfile());
        this.showScreen('app');
        this.navigateTo('dashboard');
        Utils.showToast('Your targets are saved. Ready to log meals.', 'success', 4000);
      });
      document.addEventListener('navigate', (e) => this.navigateTo(e.detail.view));
      document.addEventListener('meal-logged', () => {
        if (this.currentView === 'dashboard') Dashboard.refresh();
      });

      document.addEventListener('keydown', (e) => {
        if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'number') {
          if (e.key === '-' || e.key === 'e' || e.key === 'E' || e.key === '+') {
            e.preventDefault();
          }
        }
      });
      document.addEventListener('input', (e) => {
        if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'number') {
          if (e.target.value.includes('-')) {
            e.target.value = e.target.value.replace(/-/g, '');
          }
        }
      });
      document.addEventListener('change', (e) => {
        const el = e.target;
        if (!el || el.tagName !== 'INPUT' || el.type !== 'number' || el.value === '') return;
        const val = parseFloat(el.value);
        if (!Number.isFinite(val)) {
          el.value = '';
          return;
        }
        const hasMin = el.min !== '' && Number.isFinite(parseFloat(el.min));
        const hasMax = el.max !== '' && Number.isFinite(parseFloat(el.max));
        const min = hasMin ? parseFloat(el.min) : -Infinity;
        const max = hasMax ? parseFloat(el.max) : Infinity;
        if (val < min) {
          el.value = String(min);
          Utils.showToast(`Value adjusted to minimum allowed (${min})`, 'warning', 2500);
        } else if (val > max) {
          el.value = String(max);
          Utils.showToast(`Value adjusted to maximum allowed (${max})`, 'warning', 2500);
        }
      });
    },

    initTheme() {
      const stored = localStorage.getItem('caltrack_theme');
      const saved = stored === 'dark' ? 'dark' : 'cream';
      const applyTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('caltrack_theme', theme);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#111111' : '#F3EEE3');
        const iosStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
        if (iosStatus) iosStatus.setAttribute('content', theme === 'dark' ? 'black' : 'default');
        this.updateThemeIcon(theme);
        if (this.currentView === 'analytics' && window.Analytics) {
          window.Analytics.refresh();
        }
      };

      applyTheme(saved);

      const handleToggle = () => {
        const current = document.documentElement.getAttribute('data-theme') || 'cream';
        const next = current === 'dark' ? 'cream' : 'dark';
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduceMotion && typeof document.startViewTransition === 'function') {
          document.startViewTransition(() => applyTheme(next));
        } else {
          applyTheme(next);
        }
      };

      document.getElementById('theme-toggle-btn')?.addEventListener('click', handleToggle);
      document.getElementById('landing-theme-toggle-btn')?.addEventListener('click', handleToggle);
    },

    initMobileViewport() {
      const root = document.documentElement;
      const vv = window.visualViewport;
      if (!vv) return;

      const updateViewport = () => {
        root.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
        const active = document.activeElement;
        const isInputFocused = active && (
          active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT'
        );
        const keyboardOpen = Boolean(isInputFocused && vv.height < window.innerHeight * 0.78);
        document.body.classList.toggle('keyboard-open', keyboardOpen);
      };

      vv.addEventListener('resize', updateViewport);
      document.addEventListener('focusin', updateViewport);
      document.addEventListener('focusout', () => {
        setTimeout(updateViewport, 80);
      });
      updateViewport();
    },

    updateThemeIcon(theme) {
      const buttons = [
        document.getElementById('theme-toggle-btn'),
        document.getElementById('landing-theme-toggle-btn')
      ].filter(Boolean);
      if (buttons.length === 0) return;

      const ns = 'http://www.w3.org/2000/svg';
      buttons.forEach(btn => {
        btn.textContent = '';

        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.75');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.classList.add('svg-icon');

        if (theme === 'dark') {
          const circle = document.createElementNS(ns, 'circle');
          circle.setAttribute('cx', '12');
          circle.setAttribute('cy', '12');
          circle.setAttribute('r', '4');
          const rays = document.createElementNS(ns, 'path');
          rays.setAttribute('d', 'M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1');
          svg.appendChild(circle);
          svg.appendChild(rays);
          btn.setAttribute('title', 'Switch to light mode');
        } else {
          const moon = document.createElementNS(ns, 'path');
          moon.setAttribute('d', 'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z');
          svg.appendChild(moon);
          btn.setAttribute('title', 'Switch to dark mode');
        }

        btn.appendChild(svg);
      });
    },

    _showConfirm(title, message, onConfirm, confirmText) {
      const modal = document.getElementById('confirm-modal');
      document.getElementById('confirm-modal-title').textContent = title;
      document.getElementById('confirm-modal-msg').textContent = message;
      const okBtn = document.getElementById('confirm-modal-ok');
      okBtn.textContent = confirmText || 'Confirm';

      if (confirmText === 'Delete Everything') {
        okBtn.style.background = 'var(--accent)';
        okBtn.style.color = 'var(--on-accent)';
        okBtn.style.borderColor = 'var(--rule)';
      } else {
        okBtn.style.background = '';
        okBtn.style.color = '';
        okBtn.style.borderColor = '';
      }
      modal.classList.remove('hidden');

      const cleanup = () => {
        modal.classList.add('hidden');
        okBtn.onclick = null;
        document.getElementById('confirm-modal-cancel').onclick = null;
        modal.onclick = null;
      };

      okBtn.onclick = () => { cleanup(); onConfirm(); };
      document.getElementById('confirm-modal-cancel').onclick = cleanup;
      modal.onclick = (e) => { if (e.target === modal) cleanup(); };
    }
  };

  document.addEventListener('DOMContentLoaded', () => App.init());
})();
