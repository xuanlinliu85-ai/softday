(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  const PERIOD_LABELS = {
    morning: '上午',
    afternoon: '下午',
    evening: '晚上',
    anytime: '随时可做'
  };

  function renderTaskRow(instance, selectedTaskId) {
    const u = SoftDay.utils;
    const { task, dateStr, isDone, milestoneLabel } = instance;
    const cat = u.CATEGORIES[task.category] || u.CATEGORIES.personal;
    const isSelected = selectedTaskId === task.id;
    const recLabel =
      task.recurrence && task.recurrence !== 'none'
        ? { daily: '每天', weekly: '每周', monthly: '每月', yearly: '每年' }[task.recurrence] || ''
        : '';

    return `
      <div class="swipe-row" data-task-id="${u.escapeHtml(task.id)}" data-date="${u.escapeHtml(dateStr)}">
        <div class="swipe-actions-bg">
          <button class="swipe-action-pill is-postpone" data-action="postpone" data-task-id="${u.escapeHtml(task.id)}">推迟明天</button>
          <button class="swipe-action-pill is-time" data-action="open-detail" data-task-id="${u.escapeHtml(task.id)}">改时间</button>
        </div>
        <div class="task-card ${isDone ? 'is-done' : ''} ${isSelected ? 'is-selected' : ''}" data-action="open-detail" data-task-id="${u.escapeHtml(task.id)}">
          <button class="check-circle ${isDone ? 'is-checked' : ''}" aria-label="标记完成" data-action="toggle-complete" data-task-id="${u.escapeHtml(task.id)}" data-date="${u.escapeHtml(dateStr)}">
            ${SoftDay.icon('check')}
          </button>
          <div class="task-card-body">
            <div class="task-card-top">
              <div class="task-card-title">${u.escapeHtml(task.title)}</div>
              <div class="task-card-right">
                <div class="desktop-hover-actions">
                  <button class="mini-action-btn" data-action="postpone" data-task-id="${u.escapeHtml(task.id)}">推迟明天</button>
                </div>
                <button class="star-btn ${task.isTop3 ? 'is-starred' : ''}" title="设为今日重点（最多3件）" aria-label="设为今日重点" data-action="toggle-top3" data-task-id="${u.escapeHtml(task.id)}">
                  ${SoftDay.icon(task.isTop3 ? 'starFilled' : 'star')}
                </button>
              </div>
            </div>
            <div class="task-card-meta">
              ${task.time ? `<span class="task-time-chip tnum">${u.escapeHtml(task.time)}</span>` : ''}
              <span class="cat-badge cat-${u.escapeHtml(cat.key)}">${u.escapeHtml(cat.label)}</span>
              ${milestoneLabel ? `<span class="nlp-pill">${u.escapeHtml(milestoneLabel)}</span>` : ''}
              ${recLabel ? `<span class="note-tag">${recLabel}</span>` : ''}
              ${task.script ? `<span class="note-tag">含话术</span>` : ''}
            </div>
            ${task.tip ? `<div class="task-tip-inline">💡 别忘了：${u.escapeHtml(task.tip)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function renderTodayView(container, appState) {
    const u = SoftDay.utils;
    const store = SoftDay.store;
    const state = store.getState();
    const today = u.todayStr();
    const greeting = u.getGreetingByHour(state.settings.nickname);

    const allToday = store.computeScheduledInstancesForDate(today, 'all');
    const totalCount = allToday.length;
    const doneCount = allToday.filter((i) => i.isDone).length;
    const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
    const radius = 19;
    const circ = 2 * Math.PI * radius;
    const dashOffset = circ - (pct / 100) * circ;

    const filteredToday = store.computeScheduledInstancesForDate(today, appState.sceneFilter);
    const focusInst = store.getFocusInstanceForToday(appState.sceneFilter);
    const focusKey = focusInst ? focusInst.instanceKey : null;

    const remainingList = filteredToday.filter((item) => item.instanceKey !== focusKey);
    const top3List = remainingList.filter((item) => item.task.isTop3 && !item.isDone);

    const grouped = { morning: [], afternoon: [], evening: [], anytime: [] };
    remainingList.forEach((item) => {
      if (item.task.isTop3 && !item.isDone) return;
      const p = u.getTimePeriod(item.task.time);
      grouped[p].push(item);
    });

    const inboxTasks = store.getInboxTasks();
    const unfinishedCount = allToday.filter((i) => !i.isDone).length;
    const currentHour = new Date().getHours();
    const showEveningHighlight = currentHour >= (state.settings.eveningHour || 20) || unfinishedCount > 0;

    let focusHtml = '';
    if (focusInst) {
      const ft = focusInst.task;
      const fCat = u.CATEGORIES[ft.category] || u.CATEGORIES.personal;
      const countdown = u.formatTimeCountdown(today, ft.time);
      focusHtml = `
        <section class="focus-hero" aria-label="此刻聚焦">
          <div class="focus-top-row">
            <span class="focus-eyebrow">${SoftDay.icon('sparkle')} 此刻聚焦 · 先做这一件</span>
            <span class="countdown-pill tnum">${u.escapeHtml(focusInst.milestoneLabel || countdown)}</span>
          </div>
          <h2 class="focus-title">${u.escapeHtml(ft.title)}</h2>
          <div class="focus-meta-row">
            <span class="cat-badge cat-${u.escapeHtml(fCat.key)}">${u.escapeHtml(fCat.label)}</span>
            ${ft.time ? `<span class="tnum">${SoftDay.icon('clock')} ${u.escapeHtml(ft.time)}</span>` : ''}
            ${ft.isTop3 ? `<span class="note-tag">⭐ 今日重点</span>` : ''}
          </div>
          ${
            ft.tip
              ? `<div class="tip-strip"><span class="tip-strip-tag">别忘了</span><span>${u.escapeHtml(ft.tip)}</span></div>`
              : ''
          }
          ${ft.script ? `<div class="script-preview-box">${u.escapeHtml(ft.script)}</div>` : ''}
          <div class="focus-actions">
            ${
              ft.script
                ? `<button class="btn btn-warm" data-action="copy-and-done" data-task-id="${u.escapeHtml(ft.id)}" data-date="${u.escapeHtml(today)}">${SoftDay.icon('copy')} 复制话术并完成</button>
                   <button class="btn btn-soft" data-action="copy-script" data-task-id="${u.escapeHtml(ft.id)}">${SoftDay.icon('copy')} 仅复制话术</button>`
                : `<button class="btn btn-warm" data-action="toggle-complete" data-task-id="${u.escapeHtml(ft.id)}" data-date="${u.escapeHtml(today)}">${SoftDay.icon('check')} 标记完成</button>`
            }
            <button class="btn btn-soft" data-action="open-detail" data-task-id="${u.escapeHtml(ft.id)}">查看详情</button>
          </div>
        </section>
      `;
    } else {
      focusHtml = `
        <section class="focus-hero" aria-label="今日完成">
          <div class="focus-top-row">
            <span class="focus-eyebrow">${SoftDay.icon('sparkle')} 今日节奏刚刚好</span>
          </div>
          <h2 class="focus-title">${totalCount === 0 ? '今天暂时没有安排事项，留一点空白给自己吧 🌿' : '今天的安排都稳稳完成啦 ✨'}</h2>
          <p class="greeting-sub" style="margin-bottom:14px;">点右下角「＋」可以随时记一条新安排，或去「随笔」留下一两句今天的心情。</p>
          <div class="focus-actions">
            <button class="btn btn-warm" data-action="open-composer">${SoftDay.icon('plus')} 记一条新事项</button>
            <button class="btn btn-soft" data-action="open-evening">${SoftDay.icon('moon')} 写一句今日收尾</button>
          </div>
        </section>
      `;
    }

    const periodSectionsHtml = ['morning', 'afternoon', 'evening', 'anytime']
      .map((period) => {
        const items = grouped[period];
        if (!items.length) return '';
        const isCollapsed = Boolean(appState.collapsedPeriods[period]);
        const doneInPeriod = items.filter((i) => i.isDone).length;
        return `
          <div class="section-head">
            <button class="collapse-toggle ${isCollapsed ? 'is-collapsed' : ''}" data-action="toggle-period" data-period="${period}">
              ${SoftDay.icon('chevronDown')}
              <span>${PERIOD_LABELS[period]}</span>
            </button>
            <span class="section-meta tnum">${doneInPeriod}/${items.length}</span>
          </div>
          ${
            isCollapsed
              ? ''
              : `<div class="task-stack">${items.map((item) => renderTaskRow(item, appState.selectedTaskId)).join('')}</div>`
          }
        `;
      })
      .join('');

    container.innerHTML = `
      <header class="today-header">
        <div class="greeting-wrap">
          <div class="date-kicker tnum">${u.formatDateCN(today)} · ${u.getWeekdayCN(today)}</div>
          <h1 class="greeting-title">${u.escapeHtml(greeting.title)}</h1>
          <p class="greeting-sub">${u.escapeHtml(greeting.sub)}</p>
        </div>
        <div class="header-actions">
          <div class="ring-widget" title="今日完成进度 ${doneCount}/${totalCount}">
            <svg viewBox="0 0 48 48">
              <circle class="ring-track" cx="24" cy="24" r="${radius}"></circle>
              <circle class="ring-progress" cx="24" cy="24" r="${radius}" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"></circle>
            </svg>
            <span class="ring-label tnum">${totalCount === 0 ? '0' : doneCount + '/' + totalCount}</span>
          </div>
          <button class="icon-pill-btn" title="晚间 30 秒温柔收尾" aria-label="晚间 30 秒温柔收尾" data-action="open-evening">
            ${SoftDay.icon('moon')}
          </button>
          <button class="icon-pill-btn" title="设置与话术模板" aria-label="设置与话术模板" data-action="open-settings">
            ${SoftDay.icon('sliders')}
          </button>
        </div>
      </header>

      <div class="segmented-bar" role="tablist" aria-label="场景筛选">
        <button class="seg-btn ${appState.sceneFilter === 'all' ? 'is-active' : ''}" data-action="set-scene" data-scene="all">全部</button>
        <button class="seg-btn ${appState.sceneFilter === 'work' ? 'is-active' : ''}" data-action="set-scene" data-scene="work">工作 · 客户</button>
        <button class="seg-btn ${appState.sceneFilter === 'life' ? 'is-active' : ''}" data-action="set-scene" data-scene="life">生活 · 自己</button>
      </div>

      ${focusHtml}

      ${
        top3List.length
          ? `<div class="section-head">
               <span class="section-title">⭐ 今日重点（最多 3 件）</span>
               <span class="section-meta tnum">${store.getTodayActiveTop3Count()}/3</span>
             </div>
             <div class="task-stack">${top3List.map((i) => renderTaskRow(i, appState.selectedTaskId)).join('')}</div>`
          : ''
      }

      ${periodSectionsHtml}

      ${
        showEveningHighlight
          ? `<div class="evening-banner">
               <div class="evening-banner-text">
                 <strong>晚间 30 秒温柔收尾 🌙</strong>
                 <span>${unfinishedCount > 0 ? `还有 ${unfinishedCount} 件事未划掉，可以一键顺延到明天安心休息` : '今天很棒，顺手写一句心情留给未来的自己吧'}</span>
               </div>
               <button class="btn btn-soft" data-action="open-evening">开始收尾</button>
             </div>`
          : ''
      }

      <section class="inbox-drawer" aria-label="顺手记着">
        <button class="inbox-drawer-head" data-action="toggle-inbox">
          <span class="inbox-drawer-title">
            <span>📌 顺手记着（还没定时间的杂事）</span>
            <span class="count-pill tnum">${inboxTasks.length}</span>
          </span>
          <span style="display:inline-flex;color:var(--ink-secondary);transform:${appState.inboxExpanded ? 'rotate(180deg)' : 'rotate(0deg)'};transition:transform 0.2s ease;">
            ${SoftDay.icon('chevronDown')}
          </span>
        </button>
        ${
          appState.inboxExpanded
            ? `<div class="inbox-drawer-body">
                 <form class="inbox-quick-row" id="inbox-quick-form">
                   <input class="soft-input" id="inbox-quick-input" type="text" placeholder="想到什么先丢进来，不打扰今天…" />
                   <button class="btn btn-primary" type="submit">记下</button>
                 </form>
                 ${
                   inboxTasks.length
                     ? inboxTasks
                         .map((t) => {
                           const c = u.CATEGORIES[t.category] || u.CATEGORIES.personal;
                           return `
                             <div class="inbox-item">
                               <div style="min-width:0;flex:1;cursor:pointer;" data-action="open-detail" data-task-id="${u.escapeHtml(t.id)}">
                                 <div style="font-size:14px;font-weight:500;">${u.escapeHtml(t.title)}</div>
                                 <span class="cat-badge cat-${u.escapeHtml(c.key)}" style="margin-top:4px;">${u.escapeHtml(c.label)}</span>
                               </div>
                               <div style="display:flex;gap:6px;flex-shrink:0;">
                                 <button class="btn btn-soft" style="height:30px;padding:0 10px;font-size:12px;" data-action="inbox-to-today" data-task-id="${u.escapeHtml(t.id)}">移到今天</button>
                                 <button class="btn btn-ghost" style="height:30px;padding:0 8px;font-size:12px;" data-action="delete-task" data-task-id="${u.escapeHtml(t.id)}">删除</button>
                               </div>
                             </div>
                           `;
                         })
                         .join('')
                     : `<div style="padding:10px 4px;font-size:13px;color:var(--ink-muted);">这里空空的，脑子轻松多啦。</div>`
                 }
               </div>`
            : ''
        }
      </section>
    `;
  }

  SoftDay.uiToday = { renderTodayView, renderTaskRow };
})(window);
