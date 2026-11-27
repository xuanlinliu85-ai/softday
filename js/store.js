(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  const listeners = new Set();
  let state = null;

  function initStore() {
    const saved = SoftDay.StorageRepo.load();
    if (saved && Array.isArray(saved.tasks)) {
      state = saved;
      if (!state.settings) state.settings = { nickname: '', theme: 'auto', eveningHour: 20 };
      if (!Array.isArray(state.templates)) state.templates = SoftDay.seed.createCleanState().templates;
      if (!Array.isArray(state.notes)) state.notes = [];
      if (!state.settings.cleanedSeedV1) {
        state.tasks = state.tasks.filter((t) => !(t.id && t.id.startsWith('seed_')));
        state.notes = state.notes.filter((n) => !(n.id && n.id.startsWith('seed_')));
        state.settings.cleanedSeedV1 = true;
        SoftDay.StorageRepo.save(state);
      }
    } else {
      state = SoftDay.seed.createCleanState();
      SoftDay.StorageRepo.save(state);
    }
    applyTheme();
  }

  function applyTheme() {
    const theme = (state && state.settings && state.settings.theme) || 'auto';
    if (theme === 'auto') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  function persist() {
    SoftDay.StorageRepo.save(state);
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function matchesRecurrence(task, targetDateStr) {
    const u = SoftDay.utils;
    if (!task.date || targetDateStr < task.date) return false;
    if (task.recurrence === 'daily') return true;
    const start = u.parseDate(task.date);
    const target = u.parseDate(targetDateStr);
    if (!start || !target) return false;
    if (task.recurrence === 'weekly') return start.getDay() === target.getDay();
    if (task.recurrence === 'monthly') return start.getDate() === target.getDate();
    if (task.recurrence === 'yearly') {
      return start.getMonth() === target.getMonth() && start.getDate() === target.getDate();
    }
    return false;
  }

  function isInstanceDone(task, dateStr) {
    if (task.isMaturity || (task.recurrence && task.recurrence !== 'none')) {
      return Array.isArray(task.completedDates) && task.completedDates.includes(dateStr);
    }
    return task.status === 'done';
  }

  function computeScheduledInstancesForDate(dateStr, sceneFilter) {
    const u = SoftDay.utils;
    const filter = sceneFilter || 'all';
    const out = [];

    state.tasks.forEach((task) => {
      if (task.status === 'inbox') return;

      const catInfo = u.CATEGORIES[task.category] || u.CATEGORIES.personal;
      if (filter !== 'all' && catInfo.scene !== filter) return;

      if (task.isMaturity && task.maturityDate) {
        const offsets = task.alertOffsets && task.alertOffsets.length ? task.alertOffsets : [0];
        offsets.forEach((offset) => {
          const triggerDate = u.addDays(task.maturityDate, -offset);
          if (triggerDate === dateStr) {
            out.push({
              task,
              dateStr,
              isDone: isInstanceDone(task, dateStr),
              isMilestone: true,
              milestoneOffset: offset,
              milestoneLabel: offset === 0 ? '今日到期' : '距到期 ' + offset + ' 天',
              instanceKey: task.id + '@' + dateStr
            });
          }
        });
        return;
      }

      const isDirect = task.date === dateStr;
      const isRecurring = task.recurrence && task.recurrence !== 'none' && matchesRecurrence(task, dateStr);
      if (isDirect || isRecurring) {
        out.push({
          task,
          dateStr,
          isDone: isInstanceDone(task, dateStr),
          isMilestone: false,
          milestoneOffset: null,
          milestoneLabel: '',
          instanceKey: task.id + '@' + dateStr
        });
      }
    });

    out.sort((a, b) => {
      if (a.isDone !== b.isDone) return a.isDone ? 1 : -1;
      if (a.task.isTop3 !== b.task.isTop3) return a.task.isTop3 ? -1 : 1;
      const ta = a.task.time || '99:99';
      const tb = b.task.time || '99:99';
      if (ta !== tb) return ta.localeCompare(tb);
      return (a.task.createdAt || 0) - (b.task.createdAt || 0);
    });

    return out;
  }

  function getFocusInstanceForToday(sceneFilter) {
    const today = SoftDay.utils.todayStr();
    const list = computeScheduledInstancesForDate(today, sceneFilter).filter((item) => !item.isDone);
    if (!list.length) return null;

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    // 优先挑选距离当前时间最近（含刚刚到点 30 分钟内）的待办；否则选 Top3 或第一条
    let best = null;
    let bestScore = Infinity;

    list.forEach((item) => {
      let score = 5000;
      if (item.task.time) {
        const parts = item.task.time.split(':').map(Number);
        const targetMin = parts[0] * 60 + parts[1];
        const diff = targetMin - nowMin;
        if (diff >= -30) {
          score = diff;
        } else {
          score = 2000 + Math.abs(diff);
        }
      }
      if (item.task.isTop3) score -= 45;
      if (item.isMilestone) score -= 25;
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    });

    return best || list[0];
  }

  function getTodayActiveTop3Count() {
    const today = SoftDay.utils.todayStr();
    return computeScheduledInstancesForDate(today, 'all').filter(
      (i) => i.task.isTop3 && !i.isDone
    ).length;
  }

  function getInboxTasks() {
    return state.tasks
      .filter((t) => t.status === 'inbox')
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function getUpcomingMaturities(horizonDays) {
    const u = SoftDay.utils;
    const today = u.todayStr();
    const limit = horizonDays || 45;
    return state.tasks
      .filter((t) => t.isMaturity && t.maturityDate && t.status !== 'inbox')
      .map((t) => {
        const daysLeft = u.diffDays(today, t.maturityDate);
        return { task: t, daysLeft };
      })
      .filter((x) => x.daysLeft >= -1 && x.daysLeft <= limit)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }

  function addTask(payload) {
    const u = SoftDay.utils;
    if (payload.isTop3 && payload.date === u.todayStr() && getTodayActiveTop3Count() >= 3) {
      payload.isTop3 = false;
    }
    const newTask = {
      id: u.uid('task'),
      title: (payload.title || '').trim(),
      category: payload.category || 'personal',
      date: payload.status === 'inbox' ? null : payload.date || u.todayStr(),
      time: payload.time || '',
      isTop3: Boolean(payload.isTop3),
      status: payload.status === 'inbox' ? 'inbox' : 'active',
      completedDates: [],
      tip: (payload.tip || '').trim(),
      script: (payload.script || '').trim(),
      isMaturity: Boolean(payload.isMaturity),
      maturityDate: payload.isMaturity ? payload.maturityDate || payload.date || u.todayStr() : null,
      alertOffsets: payload.isMaturity
        ? Array.isArray(payload.alertOffsets) && payload.alertOffsets.length
          ? payload.alertOffsets
          : [3, 0]
        : [],
      recurrence: payload.recurrence || 'none',
      createdAt: Date.now()
    };
    state.tasks.unshift(newTask);
    persist();
    return newTask;
  }

  function updateTask(id, patch) {
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    state.tasks[idx] = Object.assign({}, state.tasks[idx], patch);
    persist();
    return state.tasks[idx];
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    persist();
  }

  function toggleComplete(taskId, dateStr) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const d = dateStr || SoftDay.utils.todayStr();
    if (task.isMaturity || (task.recurrence && task.recurrence !== 'none')) {
      const arr = Array.isArray(task.completedDates) ? [...task.completedDates] : [];
      const idx = arr.indexOf(d);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(d);
      task.completedDates = arr;
    } else {
      task.status = task.status === 'done' ? 'active' : 'done';
      task.completedDates = task.status === 'done' ? [d] : [];
    }
    persist();
  }

  function markInstanceDone(taskId, dateStr) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const d = dateStr || SoftDay.utils.todayStr();
    if (task.isMaturity || (task.recurrence && task.recurrence !== 'none')) {
      const arr = Array.isArray(task.completedDates) ? [...task.completedDates] : [];
      if (!arr.includes(d)) arr.push(d);
      task.completedDates = arr;
    } else {
      task.status = 'done';
      task.completedDates = [d];
    }
    persist();
  }

  function toggleTop3(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return { ok: false };
    if (!task.isTop3 && getTodayActiveTop3Count() >= 3) {
      return {
        ok: false,
        reason: '今日重点最多挑 3 件就好啦，先专注把手头这 3 件做好 ✨'
      };
    }
    task.isTop3 = !task.isTop3;
    persist();
    return { ok: true, isTop3: task.isTop3 };
  }

  function postponeToTomorrow(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const tomorrow = SoftDay.utils.addDays(SoftDay.utils.todayStr(), 1);
    if (task.isMaturity) {
      // 到期倒计时事项将当日提醒标记顺延为次日补一条非到期普通跟进或直接更新提醒日期
      task.alertOffsets = Array.from(new Set([...(task.alertOffsets || [0]), SoftDay.utils.diffDays(tomorrow, task.maturityDate)])).filter((n) => n >= 0);
    } else {
      task.date = tomorrow;
      task.status = 'active';
      task.isTop3 = false;
    }
    persist();
  }

  function moveInboxToToday(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    task.status = 'active';
    task.date = SoftDay.utils.todayStr();
    persist();
  }

  function rollOverTodayUnfinished(targetMode) {
    const today = SoftDay.utils.todayStr();
    const tomorrow = SoftDay.utils.addDays(today, 1);
    const items = computeScheduledInstancesForDate(today, 'all').filter((i) => !i.isDone);
    let moved = 0;

    items.forEach(({ task }) => {
      if (task.isMaturity || (task.recurrence && task.recurrence !== 'none')) return;
      if (targetMode === 'inbox') {
        task.status = 'inbox';
        task.date = null;
        task.isTop3 = false;
      } else {
        task.date = tomorrow;
        task.status = 'active';
        task.isTop3 = false;
      }
      moved += 1;
    });

    persist();
    return moved;
  }

  // 话术模板管理
  function addTemplate(name, content) {
    state.templates.push({
      id: SoftDay.utils.uid('tpl'),
      name: (name || '常用话术').trim(),
      content: (content || '').trim()
    });
    persist();
  }

  function updateTemplate(id, name, content) {
    const idx = state.templates.findIndex((t) => t.id === id);
    if (idx === -1) return;
    state.templates[idx] = {
      id,
      name: (name || '').trim(),
      content: (content || '').trim()
    };
    persist();
  }

  function deleteTemplate(id) {
    state.templates = state.templates.filter((t) => t.id !== id);
    persist();
  }

  // 随笔管理
  function addNote(payload) {
    const u = SoftDay.utils;
    const note = {
      id: u.uid('note'),
      date: payload.date || u.todayStr(),
      mood: payload.mood || 'fulfilled',
      text: (payload.text || '').trim(),
      tags: Array.isArray(payload.tags) ? payload.tags.filter(Boolean) : [],
      photos: Array.isArray(payload.photos) ? payload.photos : [],
      createdAt: Date.now()
    };
    state.notes.unshift(note);
    persist();
    return note;
  }

  function deleteNote(id) {
    state.notes = state.notes.filter((n) => n.id !== id);
    persist();
  }

  function getWeeklySummaryStats() {
    const u = SoftDay.utils;
    const today = u.todayStr();
    const weekStart = u.addDays(today, -6);
    let completedCount = 0;
    const clientsSet = new Set();

    state.tasks.forEach((t) => {
      const dates = Array.isArray(t.completedDates) ? t.completedDates : [];
      const recentDone = dates.filter((d) => d >= weekStart && d <= today);
      if (recentDone.length > 0) {
        completedCount += recentDone.length;
        if (t.category === 'client_meet' || t.category === 'client_remind') {
          clientsSet.add(t.id);
        }
      } else if (t.status === 'done' && t.date && t.date >= weekStart && t.date <= today) {
        completedCount += 1;
        if (t.category === 'client_meet' || t.category === 'client_remind') {
          clientsSet.add(t.id);
        }
      }
    });

    const notesCount = state.notes.filter((n) => n.date >= weekStart && n.date <= today).length;
    return {
      completedCount,
      clientCount: clientsSet.size,
      notesCount
    };
  }

  function updateSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch);
    applyTheme();
    persist();
  }

  function replaceState(newData) {
    state = newData;
    applyTheme();
    persist();
  }

  function resetDemoData() {
    state = SoftDay.seed.createStarterState();
    state.settings.cleanedSeedV1 = true;
    applyTheme();
    persist();
  }

  function clearAllUserDataKeepTemplates() {
    state.tasks = [];
    state.notes = [];
    persist();
  }

  SoftDay.store = {
    initStore,
    subscribe,
    getState,
    computeScheduledInstancesForDate,
    getFocusInstanceForToday,
    getTodayActiveTop3Count,
    getInboxTasks,
    getUpcomingMaturities,
    addTask,
    updateTask,
    deleteTask,
    toggleComplete,
    markInstanceDone,
    toggleTop3,
    postponeToTomorrow,
    moveInboxToToday,
    rollOverTodayUnfinished,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    addNote,
    deleteNote,
    getWeeklySummaryStats,
    updateSettings,
    replaceState,
    resetDemoData,
    clearAllUserDataKeepTemplates
  };
})(window);
