(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  const appState = {
    view: 'today', // 'today' | 'calendar' | 'notes'
    sceneFilter: 'all', // 'all' | 'work' | 'life'
    collapsedPeriods: {},
    inboxExpanded: false,
    selectedTaskId: null,
    selectedCalendarDate: null,
    calendarMonth: null,
    noteMoodFilter: 'all'
  };

  function toast(msg) {
    const host = document.getElementById('toast-host');
    if (!host) return;
    const pill = document.createElement('div');
    pill.className = 'toast-pill';
    pill.textContent = msg;
    host.appendChild(pill);
    setTimeout(() => {
      pill.style.opacity = '0';
      pill.style.transform = 'translateY(-6px)';
      pill.style.transition = 'all 0.2s ease';
      setTimeout(() => pill.remove(), 220);
    }, 2400);
  }

  SoftDay.toast = toast;

  function isDesktopLayout() {
    return window.matchMedia('(min-width: 900px)').matches;
  }

  function render() {
    const u = SoftDay.utils;
    const store = SoftDay.store;
    const today = u.todayStr();

    if (!appState.selectedCalendarDate) appState.selectedCalendarDate = today;
    if (!appState.calendarMonth) appState.calendarMonth = today.slice(0, 7);

    // 同步导航高亮与计数
    const todayRemaining = store.computeScheduledInstancesForDate(today, 'all').filter((i) => !i.isDone).length;
    const maturityCount = store.getUpcomingMaturities(45).length;
    const notesCount = store.getState().notes.length;

    const countTodayEl = document.getElementById('nav-count-today');
    const countCalEl = document.getElementById('nav-count-calendar');
    const countNotesEl = document.getElementById('nav-count-notes');
    if (countTodayEl) countTodayEl.textContent = todayRemaining;
    if (countCalEl) countCalEl.textContent = maturityCount;
    if (countNotesEl) countNotesEl.textContent = notesCount;

    document.querySelectorAll('[data-nav-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-nav-view') === appState.view);
    });

    const mainEl = document.getElementById('main-inner');
    if (appState.view === 'today') {
      SoftDay.uiToday.renderTodayView(mainEl, appState);
    } else if (appState.view === 'calendar') {
      SoftDay.uiCalendar.renderCalendarView(mainEl, appState);
    } else {
      SoftDay.uiNotes.renderNotesView(mainEl, appState);
    }

    const inspectorEl = document.getElementById('mac-inspector');
    if (inspectorEl) {
      SoftDay.uiDetail.renderInspector(inspectorEl, appState.selectedTaskId);
    }

    bindInboxForm();
    bindSwipeGestures();
  }

  SoftDay.render = render;

  function bindInboxForm() {
    const form = document.getElementById('inbox-quick-form');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('inbox-quick-input');
      const val = (input.value || '').trim();
      if (!val) return;
      const parsed = SoftDay.nlp.parseQuickInput(val, SoftDay.utils.todayStr());
      SoftDay.store.addTask({
        title: parsed.title || val,
        category: parsed.category || 'personal',
        status: 'inbox'
      });
      toast('已先放进「顺手记着」📌');
    });
  }

  function bindSwipeGestures() {
    let startX = 0;
    let startY = 0;
    let activeCard = null;
    let swiping = false;

    document.querySelectorAll('.swipe-row').forEach((row) => {
      const card = row.querySelector('.task-card');
      if (!card) return;

      row.addEventListener(
        'touchstart',
        (e) => {
          if (!e.touches || !e.touches[0]) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          activeCard = card;
          swiping = false;
        },
        { passive: true }
      );

      row.addEventListener(
        'touchmove',
        (e) => {
          if (!activeCard || !e.touches || !e.touches[0]) return;
          const dx = e.touches[0].clientX - startX;
          const dy = e.touches[0].clientY - startY;
          if (!swiping && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
            swiping = true;
          }
          if (swiping && dx < 0) {
            const tx = Math.max(-148, dx);
            activeCard.style.transition = 'none';
            activeCard.style.transform = `translateX(${tx}px)`;
          }
        },
        { passive: true }
      );

      row.addEventListener('touchend', (e) => {
        if (!activeCard) return;
        const endX = (e.changedTouches && e.changedTouches[0] && e.changedTouches[0].clientX) || startX;
        const dx = endX - startX;
        activeCard.style.transition = '';
        if (swiping && dx < -54) {
          activeCard.style.transform = 'translateX(-146px)';
        } else {
          activeCard.style.transform = 'translateX(0)';
        }
        activeCard = null;
        swiping = false;
      });
    });
  }

  function handleAction(actionEl) {
    const action = actionEl.getAttribute('data-action');
    const taskId = actionEl.getAttribute('data-task-id');
    const dateStr = actionEl.getAttribute('data-date');
    const store = SoftDay.store;
    const u = SoftDay.utils;

    switch (action) {
      case 'toggle-complete': {
        store.toggleComplete(taskId, dateStr || u.todayStr());
        return;
      }
      case 'copy-script': {
        const task = store.getState().tasks.find((t) => t.id === taskId);
        if (task && task.script) {
          u.copyToClipboard(task.script).then((ok) => {
            toast(ok ? '话术已复制，可以直接去微信粘贴啦 💬' : '复制失败，请手动长按复制');
          });
        }
        return;
      }
      case 'copy-and-done': {
        const task = store.getState().tasks.find((t) => t.id === taskId);
        if (task && task.script) {
          u.copyToClipboard(task.script).then(() => {
            store.markInstanceDone(taskId, dateStr || u.todayStr());
            toast('话术已复制并划掉这一项 ✨');
          });
        }
        return;
      }
      case 'toggle-top3': {
        const res = store.toggleTop3(taskId);
        if (!res.ok && res.reason) toast(res.reason);
        else if (res.ok) toast(res.isTop3 ? '已标为今日重点 ⭐' : '已取消重点标记');
        return;
      }
      case 'postpone': {
        store.postponeToTomorrow(taskId);
        toast('已温柔顺延到明天 🌿');
        return;
      }
      case 'delete-task': {
        store.deleteTask(taskId);
        if (appState.selectedTaskId === taskId) appState.selectedTaskId = null;
        SoftDay.uiDetail.closeDetailModal();
        toast('已删除');
        return;
      }
      case 'open-detail': {
        appState.selectedTaskId = taskId;
        if (isDesktopLayout()) {
          render();
        } else {
          SoftDay.uiDetail.openDetailModal(taskId);
        }
        return;
      }
      case 'close-detail': {
        SoftDay.uiDetail.closeDetailModal();
        return;
      }
      case 'set-scene': {
        appState.sceneFilter = actionEl.getAttribute('data-scene') || 'all';
        render();
        return;
      }
      case 'toggle-period': {
        const p = actionEl.getAttribute('data-period');
        appState.collapsedPeriods[p] = !appState.collapsedPeriods[p];
        render();
        return;
      }
      case 'toggle-inbox': {
        appState.inboxExpanded = !appState.inboxExpanded;
        render();
        return;
      }
      case 'inbox-to-today': {
        store.moveInboxToToday(taskId);
        toast('已移到「今日」✨');
        return;
      }
      case 'select-cal-date': {
        appState.selectedCalendarDate = dateStr;
        appState.calendarMonth = dateStr.slice(0, 7);
        render();
        return;
      }
      case 'cal-prev-month': {
        const [y, m] = appState.calendarMonth.split('-').map(Number);
        const prev = new Date(y, m - 2, 1);
        appState.calendarMonth = prev.getFullYear() + '-' + u.pad2(prev.getMonth() + 1);
        render();
        return;
      }
      case 'cal-next-month': {
        const [y, m] = appState.calendarMonth.split('-').map(Number);
        const next = new Date(y, m, 1);
        appState.calendarMonth = next.getFullYear() + '-' + u.pad2(next.getMonth() + 1);
        render();
        return;
      }
      case 'cal-jump-today': {
        const t = u.todayStr();
        appState.selectedCalendarDate = t;
        appState.calendarMonth = t.slice(0, 7);
        render();
        return;
      }
      case 'open-composer': {
        SoftDay.uiComposer.openComposer();
        return;
      }
      case 'open-composer-date': {
        SoftDay.uiComposer.openComposer({ date: dateStr });
        return;
      }
      case 'close-composer': {
        SoftDay.uiComposer.closeComposer();
        return;
      }
      case 'open-evening': {
        SoftDay.uiEvening.openEvening();
        return;
      }
      case 'close-evening': {
        SoftDay.uiEvening.closeEvening();
        return;
      }
      case 'open-settings': {
        SoftDay.uiSettings.openSettings();
        return;
      }
      case 'close-settings': {
        SoftDay.uiSettings.closeSettings();
        return;
      }
      case 'export-all-ics': {
        const tasks = store.getState().tasks.filter((t) => t.status !== 'inbox');
        SoftDay.ics.downloadICS(tasks, 'SoftDay日程.ics');
        toast('已生成苹果日历文件 (.ics) 📅');
        return;
      }
      case 'export-task-ics': {
        const task = store.getState().tasks.find((t) => t.id === taskId);
        if (task) {
          SoftDay.ics.downloadICS([task], 'SoftDay-' + task.title.slice(0, 12) + '.ics');
          toast('已导出到苹果日历 (.ics) 📅');
        }
        return;
      }
      case 'pick-note-mood': {
        SoftDay.uiNotes.setDraftMood(actionEl.getAttribute('data-mood'));
        render();
        return;
      }
      case 'remove-draft-photo': {
        SoftDay.uiNotes.removeDraftPhoto(Number(actionEl.getAttribute('data-idx')));
        render();
        return;
      }
      case 'filter-note-mood': {
        appState.noteMoodFilter = actionEl.getAttribute('data-mood') || 'all';
        render();
        return;
      }
      case 'delete-note': {
        store.deleteNote(actionEl.getAttribute('data-note-id'));
        toast('已删除这条随笔');
        return;
      }
      default:
        break;
    }
  }

  function init() {
    SoftDay.store.initStore();
    SoftDay.store.subscribe(render);

    // 全局点击委派（含按钮优先拦截，避免点完成圆圈/星标时误触打开详情）
    document.addEventListener('click', (e) => {
      const backdrop = e.target.classList && e.target.classList.contains('modal-backdrop') ? e.target : null;
      if (backdrop) {
        backdrop.classList.remove('is-open');
        return;
      }

      const navBtn = e.target.closest('[data-nav-view]');
      if (navBtn) {
        appState.view = navBtn.getAttribute('data-nav-view');
        render();
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        e.stopPropagation();
        handleAction(actionEl);
      }
    });

    // macOS 快捷键：⌘K / Ctrl+K 打开快速记录，Esc 关闭弹窗
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        SoftDay.uiComposer.openComposer();
      } else if (e.key === 'Escape') {
        SoftDay.uiComposer.closeComposer();
        SoftDay.uiDetail.closeDetailModal();
        SoftDay.uiEvening.closeEvening();
        SoftDay.uiSettings.closeSettings();
      }
    });

    // 仅在 HTTP(S) 下注册 PWA Service Worker
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' || window.location.protocol === 'http:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
