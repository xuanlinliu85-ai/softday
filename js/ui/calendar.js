(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  function renderCalendarView(container, appState) {
    const u = SoftDay.utils;
    const store = SoftDay.store;
    const today = u.todayStr();
    const selectedDate = appState.selectedCalendarDate || today;
    const monthAnchor = appState.calendarMonth || today.slice(0, 7); // YYYY-MM

    const [year, month] = monthAnchor.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const startWeekday = firstDay.getDay(); // 0=周日
    const daysInMonth = new Date(year, month, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    const cellsHtml = [];
    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(year, month - 1, 1 - startWeekday + i);
      const cellStr = u.formatDate(cellDate);
      const isOtherMonth = cellDate.getMonth() !== month - 1;
      const isToday = cellStr === today;
      const isSelected = cellStr === selectedDate;
      const instances = store.computeScheduledInstancesForDate(cellStr, 'all');

      const dotColors = [];
      const seen = new Set();
      instances.forEach((inst) => {
        const cat = u.CATEGORIES[inst.task.category] || u.CATEGORIES.personal;
        const color = inst.isMilestone ? '#C98A55' : cat.dotColor;
        if (!seen.has(color) && dotColors.length < 3) {
          seen.add(color);
          dotColors.push(color);
        }
      });

      cellsHtml.push(`
        <button class="cal-cell ${isOtherMonth ? 'is-other-month' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" data-action="select-cal-date" data-date="${cellStr}">
          <span class="tnum">${cellDate.getDate()}</span>
          <span class="cal-dots">
            ${dotColors.map((c) => `<span class="cal-dot" style="background:${c};"></span>`).join('')}
          </span>
        </button>
      `);
    }

    const dayInstances = store.computeScheduledInstancesForDate(selectedDate, 'all');
    const upcomingMaturities = store.getUpcomingMaturities(45);

    container.innerHTML = `
      <header class="today-header">
        <div class="greeting-wrap">
          <div class="date-kicker">全局视野与提醒日历</div>
          <h1 class="greeting-title">日程与到期节点</h1>
        </div>
        <div class="header-actions">
          <button class="btn btn-soft" data-action="export-all-ics">${SoftDay.icon('download')} 导出苹果日历</button>
          <button class="icon-pill-btn" title="设置" aria-label="设置" data-action="open-settings">${SoftDay.icon('sliders')}</button>
        </div>
      </header>

      <section class="calendar-card">
        <div class="cal-header">
          <button class="icon-pill-btn" style="width:32px;height:32px;" aria-label="上个月" data-action="cal-prev-month">${SoftDay.icon('chevronLeft')}</button>
          <div class="cal-month-title tnum">${year}年 ${month}月</div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-soft" style="height:32px;padding:0 11px;font-size:12px;" data-action="cal-jump-today">回今天</button>
            <button class="icon-pill-btn" style="width:32px;height:32px;" aria-label="下个月" data-action="cal-next-month">${SoftDay.icon('chevronRight')}</button>
          </div>
        </div>
        <div class="cal-weekdays">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid">
          ${cellsHtml.join('')}
        </div>
      </section>

      <div class="section-head">
        <span class="section-title">${u.formatDateCN(selectedDate)} · ${u.getWeekdayCN(selectedDate)}（${u.formatDateFriendly(selectedDate)}）</span>
        <button class="btn btn-soft" style="height:30px;padding:0 11px;font-size:12px;" data-action="open-composer-date" data-date="${selectedDate}">${SoftDay.icon('plus')} 给这天加一条</button>
      </div>
      ${
        dayInstances.length
          ? `<div class="task-stack">${dayInstances.map((i) => SoftDay.uiToday.renderTaskRow(i, appState.selectedTaskId)).join('')}</div>`
          : `<div class="empty-state">这一天暂时还没有安排，选一个日子点右上角就能添一条。</div>`
      }

      <div class="section-head" style="margin-top:24px;">
        <span class="section-title">${SoftDay.icon('bell')} 客户到期日倒计时与提醒日历</span>
        <span class="section-meta tnum">未来 45 天 · ${upcomingMaturities.length} 项</span>
      </div>
      <div class="task-stack">
        ${
          upcomingMaturities.length
            ? upcomingMaturities
                .map(({ task, daysLeft }) => {
                  const offsets = task.alertOffsets && task.alertOffsets.length ? task.alertOffsets : [0];
                  const dLabel =
                    daysLeft === 0
                      ? '今日到期'
                      : daysLeft < 0
                        ? '已到期 ' + Math.abs(daysLeft) + ' 天'
                        : '距到期 ' + daysLeft + ' 天';
                  return `
                    <div class="maturity-card">
                      <div class="maturity-top">
                        <div style="cursor:pointer;" data-action="open-detail" data-task-id="${u.escapeHtml(task.id)}">
                          <div style="font-size:15px;font-weight:600;">${u.escapeHtml(task.title)}</div>
                          <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:3px;">到期日：${u.formatDateCN(task.maturityDate)}（${u.getWeekdayCN(task.maturityDate)}）${task.time ? ' · ' + task.time : ''}</div>
                        </div>
                        <span class="d-day-badge tnum ${daysLeft <= 1 ? 'is-urgent' : ''}">${dLabel}</span>
                      </div>
                      <div class="milestone-pills">
                        ${offsets
                          .slice()
                          .sort((a, b) => b - a)
                          .map((off) => {
                            const d = u.addDays(task.maturityDate, -off);
                            const tag = off === 0 ? '到期当天' : '提前 ' + off + ' 天';
                            return `<span class="milestone-pill tnum">${tag}（${u.formatDateCN(d)}）</span>`;
                          })
                          .join('')}
                      </div>
                      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
                        ${
                          task.script
                            ? `<button class="btn btn-soft" style="height:32px;font-size:12.5px;" data-action="copy-script" data-task-id="${u.escapeHtml(task.id)}">${SoftDay.icon('copy')} 复制提醒话术</button>`
                            : ''
                        }
                        <button class="btn btn-soft" style="height:32px;font-size:12.5px;" data-action="export-task-ics" data-task-id="${u.escapeHtml(task.id)}">${SoftDay.icon('calendar')} 加入苹果日历</button>
                        <button class="btn btn-ghost" style="height:32px;font-size:12.5px;" data-action="open-detail" data-task-id="${u.escapeHtml(task.id)}">编辑节点</button>
                      </div>
                    </div>
                  `;
                })
                .join('')
            : `<div class="empty-state">目前没有设好到期倒计时的客户事项。点右下角「＋」开启“到期日倒计时”，输入到期日就会自动铺进日历里。</div>`
        }
      </div>
    `;
  }

  SoftDay.uiCalendar = { renderCalendarView };
})(window);
