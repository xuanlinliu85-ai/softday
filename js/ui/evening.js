(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  let step = 1;
  let eveningMood = 'chill';
  let eveningNoteText = '';

  function openEvening() {
    step = 1;
    eveningMood = 'chill';
    eveningNoteText = '';
    const backdrop = document.getElementById('evening-modal');
    renderEvening(backdrop);
    backdrop.classList.add('is-open');
  }

  function closeEvening() {
    const backdrop = document.getElementById('evening-modal');
    if (backdrop) backdrop.classList.remove('is-open');
  }

  function renderEvening(backdrop) {
    const u = SoftDay.utils;
    const store = SoftDay.store;
    const today = u.todayStr();
    const todayList = store.computeScheduledInstancesForDate(today, 'all');
    const unfinished = todayList.filter((i) => !i.isDone);

    let bodyHtml = '';
    if (step === 1) {
      bodyHtml = `
        <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 12px;">
          第 1 步 / 共 3 步 · 先把今天已经做完、但忘了划掉的事项勾一下：
        </p>
        <div class="task-stack" style="max-height:42dvh;overflow-y:auto;">
          ${
            todayList.length
              ? todayList
                  .map(
                    ({ task, isDone }) => `
                  <div class="task-card ${isDone ? 'is-done' : ''}" data-evening-toggle="${u.escapeHtml(task.id)}">
                    <span class="check-circle ${isDone ? 'is-checked' : ''}">${SoftDay.icon('check')}</span>
                    <div class="task-card-body">
                      <div class="task-card-title">${u.escapeHtml(task.title)}</div>
                      ${task.time ? `<div class="task-card-meta tnum">${u.escapeHtml(task.time)}</div>` : ''}
                    </div>
                  </div>`
                  )
                  .join('')
              : `<div class="empty-state">今天没有待划掉的日程，直接进入下一步吧～</div>`
          }
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;">
          <button type="button" class="btn btn-warm" id="ev-next-1">下一步 ${SoftDay.icon('arrowRight')}</button>
        </div>
      `;
    } else if (step === 2) {
      bodyHtml = `
        <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 12px;">
          第 2 步 / 共 3 步 · 没做完的事不用自责，轻轻放到明天就好：
        </p>
        ${
          unfinished.length
            ? `<div style="padding:14px;border-radius:16px;background:var(--bg-surface-subtle);margin-bottom:14px;">
                 <div style="font-size:14px;font-weight:600;margin-bottom:8px;">今日还有 ${unfinished.length} 件事未完成</div>
                 <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--ink-secondary);">
                   ${unfinished.map((i) => `<li style="margin-bottom:4px;">${u.escapeHtml(i.task.title)}</li>`).join('')}
                 </ul>
                 <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
                   <button type="button" class="btn btn-warm" id="ev-roll-tomorrow">✨ 全部温柔顺延到明天</button>
                   <button type="button" class="btn btn-soft" id="ev-roll-inbox">收进「顺手记着」</button>
                 </div>
               </div>`
            : `<div class="empty-state" style="margin-bottom:14px;">今天所有安排都已经清空啦，给自己点个赞 ✨</div>`
        }
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-soft" id="ev-prev-2">上一步</button>
          <button type="button" class="btn btn-primary" id="ev-next-2">下一步 ${SoftDay.icon('arrowRight')}</button>
        </div>
      `;
    } else {
      bodyHtml = `
        <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 10px;">
          第 3 步 / 共 3 步 · 用一句话告别今天（会自动存入「随笔」，不想写也可以直接结束）：
        </p>
        <div class="mood-row">
          ${u.MOODS.map(
            (m) => `
            <button type="button" class="mood-pill ${eveningMood === m.key ? 'is-active' : ''}" data-ev-mood="${m.key}">
              <span class="mood-dot" style="background:${m.color};"></span>
              <span>${m.label}</span>
            </button>`
          ).join('')}
        </div>
        <textarea id="ev-note-input" class="soft-input" rows="3" placeholder="例如：今天把王姐的理财续做稳稳聊定了，晚上的火锅也超开心～">${u.escapeHtml(eveningNoteText)}</textarea>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:16px;">
          <button type="button" class="btn btn-soft" id="ev-prev-3">上一步</button>
          <button type="button" class="btn btn-warm" id="ev-finish-btn">完成今日收尾 🌙</button>
        </div>
      `;
    }

    backdrop.innerHTML = `
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="晚间 30 秒温柔收尾">
        <div class="sheet-grabber"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">晚间 30 秒温柔收尾 🌙</h2>
          <button class="icon-pill-btn" style="width:32px;height:32px;" aria-label="关闭" data-action="close-evening">${SoftDay.icon('x')}</button>
        </div>
        ${bodyHtml}
      </div>
    `;

    bindEveningEvents(backdrop);
  }

  function bindEveningEvents(backdrop) {
    const store = SoftDay.store;
    const u = SoftDay.utils;
    const today = u.todayStr();

    backdrop.querySelectorAll('[data-evening-toggle]').forEach((card) => {
      card.addEventListener('click', () => {
        store.toggleComplete(card.getAttribute('data-evening-toggle'), today);
        renderEvening(backdrop);
      });
    });

    const next1 = backdrop.querySelector('#ev-next-1');
    if (next1) next1.addEventListener('click', () => { step = 2; renderEvening(backdrop); });

    const prev2 = backdrop.querySelector('#ev-prev-2');
    if (prev2) prev2.addEventListener('click', () => { step = 1; renderEvening(backdrop); });

    const next2 = backdrop.querySelector('#ev-next-2');
    if (next2) next2.addEventListener('click', () => { step = 3; renderEvening(backdrop); });

    const prev3 = backdrop.querySelector('#ev-prev-3');
    if (prev3) prev3.addEventListener('click', () => { step = 2; renderEvening(backdrop); });

    const rollTom = backdrop.querySelector('#ev-roll-tomorrow');
    if (rollTom) {
      rollTom.addEventListener('click', () => {
        const n = store.rollOverTodayUnfinished('tomorrow');
        SoftDay.toast(n > 0 ? `已将 ${n} 件事温柔顺延到明天` : '没有需要顺延的事项啦');
        step = 3;
        renderEvening(backdrop);
      });
    }

    const rollInbox = backdrop.querySelector('#ev-roll-inbox');
    if (rollInbox) {
      rollInbox.addEventListener('click', () => {
        const n = store.rollOverTodayUnfinished('inbox');
        SoftDay.toast(n > 0 ? `已将 ${n} 件事收进「顺手记着」` : '没有需要移动的事项啦');
        step = 3;
        renderEvening(backdrop);
      });
    }

    backdrop.querySelectorAll('[data-ev-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ta = backdrop.querySelector('#ev-note-input');
        if (ta) eveningNoteText = ta.value;
        eveningMood = btn.getAttribute('data-ev-mood');
        renderEvening(backdrop);
      });
    });

    const finishBtn = backdrop.querySelector('#ev-finish-btn');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        const ta = backdrop.querySelector('#ev-note-input');
        const txt = ta ? ta.value.trim() : '';
        if (txt) {
          store.addNote({
            date: today,
            mood: eveningMood,
            text: txt,
            tags: ['晚间收尾']
          });
        }
        closeEvening();
        SoftDay.toast(txt ? '今日收尾完成，随笔已存好 🌙' : '晚安，好好休息 ✨');
      });
    }
  }

  SoftDay.uiEvening = { openEvening, closeEvening };
})(window);
