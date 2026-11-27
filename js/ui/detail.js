(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  function buildDetailMarkup(task, isModal) {
    const u = SoftDay.utils;
    const cat = u.CATEGORIES[task.category] || u.CATEGORIES.personal;
    const today = u.todayStr();
    const isDone = task.isMaturity
      ? Array.isArray(task.completedDates) && task.completedDates.includes(today)
      : task.status === 'done';

    const maturityBlock = task.isMaturity && task.maturityDate
      ? `<div class="field-group" style="padding:12px;border-radius:16px;background:var(--color-remind-soft);">
           <div style="font-size:12.5px;font-weight:600;color:var(--color-remind);margin-bottom:4px;">
             📅 到期日倒计时：${u.formatDateCN(task.maturityDate)}（距今 ${u.diffDays(today, task.maturityDate)} 天）
           </div>
           <div class="milestone-pills">
             ${(task.alertOffsets || [0])
               .slice()
               .sort((a, b) => b - a)
               .map((off) => {
                 const d = u.addDays(task.maturityDate, -off);
                 return `<span class="milestone-pill tnum">${off === 0 ? '当天' : `提前${off}天`} · ${u.formatDateCN(d)}</span>`;
               })
               .join('')}
           </div>
         </div>`
      : '';

    return `
      <div class="sheet-header">
        <span class="cat-badge cat-${u.escapeHtml(cat.key)}">${u.escapeHtml(cat.label)}</span>
        <div style="display:flex;gap:6px;">
          <button class="icon-pill-btn" style="width:32px;height:32px;" title="导出到苹果日历" data-action="export-task-ics" data-task-id="${u.escapeHtml(task.id)}">${SoftDay.icon('calendar')}</button>
          ${
            isModal
              ? `<button class="icon-pill-btn" style="width:32px;height:32px;" aria-label="关闭" data-action="close-detail">${SoftDay.icon('x')}</button>`
              : ''
          }
        </div>
      </div>

      <div class="field-group">
        <span class="field-label">事项标题</span>
        <input id="detail-title" class="soft-input" style="font-weight:600;" type="text" value="${u.escapeHtml(task.title)}" />
      </div>

      <div class="field-group">
        <span class="field-label">分类</span>
        <div class="chip-group">
          ${Object.values(u.CATEGORIES)
            .map(
              (c) => `<button type="button" class="choice-chip ${task.category === c.key ? 'is-active' : ''}" data-detail-cat="${c.key}">${c.label}</button>`
            )
            .join('')}
        </div>
      </div>

      ${maturityBlock}

      <div class="form-grid-2 field-group">
        <div>
          <span class="field-label">${task.isMaturity ? '到期日期' : '日程日期'}</span>
          <input id="detail-date" class="soft-input" type="date" value="${u.escapeHtml((task.isMaturity ? task.maturityDate : task.date) || '')}" />
        </div>
        <div>
          <span class="field-label">时间</span>
          <input id="detail-time" class="soft-input" type="time" value="${u.escapeHtml(task.time || '')}" />
        </div>
      </div>

      <div class="field-group">
        <span class="field-label">💡「别忘了」小纸条</span>
        <input id="detail-tip" class="soft-input" type="text" placeholder="记录对方偏好、携带资料或小细节…" value="${u.escapeHtml(task.tip || '')}" />
      </div>

      <div class="field-group">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span class="field-label" style="margin:0;">💬 话术草稿</span>
          ${
            task.script
              ? `<button type="button" class="btn btn-soft" style="height:26px;padding:0 10px;font-size:11.5px;" data-action="copy-script" data-task-id="${u.escapeHtml(task.id)}">${SoftDay.icon('copy')} 复制</button>`
              : ''
          }
        </div>
        <textarea id="detail-script" class="soft-input" rows="4" placeholder="需要提醒客户时可在这里提前备好微信话术…">${u.escapeHtml(task.script || '')}</textarea>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
        <button type="button" class="btn btn-warm" id="detail-save-btn">保存修改</button>
        ${
          task.script
            ? `<button type="button" class="btn btn-primary" data-action="copy-and-done" data-task-id="${u.escapeHtml(task.id)}" data-date="${u.escapeHtml(today)}">复制话术并完成</button>`
            : `<button type="button" class="btn btn-soft" data-action="toggle-complete" data-task-id="${u.escapeHtml(task.id)}" data-date="${u.escapeHtml(today)}">${isDone ? '标为未完成' : '标记完成'}</button>`
        }
        <button type="button" class="btn btn-soft" data-action="postpone" data-task-id="${u.escapeHtml(task.id)}">推迟明天</button>
        <button type="button" class="btn btn-soft" id="detail-to-note-btn">写复盘到随笔</button>
        <button type="button" class="btn btn-danger-soft" data-action="delete-task" data-task-id="${u.escapeHtml(task.id)}">删除</button>
      </div>
    `;
  }

  function bindDetailEvents(root, task) {
    const store = SoftDay.store;
    const u = SoftDay.utils;

    root.querySelectorAll('[data-detail-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.updateTask(task.id, { category: btn.getAttribute('data-detail-cat') });
        SoftDay.toast('已切换分类');
      });
    });

    const saveBtn = root.querySelector('#detail-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const title = (root.querySelector('#detail-title').value || '').trim();
        const dateVal = root.querySelector('#detail-date').value;
        const timeVal = root.querySelector('#detail-time').value;
        const tipVal = root.querySelector('#detail-tip').value;
        const scriptVal = root.querySelector('#detail-script').value;
        if (!title) {
          SoftDay.toast('标题不能为空');
          return;
        }
        const patch = {
          title,
          time: timeVal,
          tip: tipVal.trim(),
          script: scriptVal.trim()
        };
        if (task.isMaturity) {
          patch.maturityDate = dateVal || task.maturityDate;
          patch.date = patch.maturityDate;
        } else if (dateVal) {
          patch.date = dateVal;
          patch.status = 'active';
        }
        store.updateTask(task.id, patch);
        SoftDay.toast('已保存更新 ✨');
      });
    }

    const toNoteBtn = root.querySelector('#detail-to-note-btn');
    if (toNoteBtn) {
      toNoteBtn.addEventListener('click', () => {
        store.addNote({
          date: u.todayStr(),
          mood: 'fulfilled',
          text: `【跟进复盘】${task.title}${task.tip ? '\n小记：' + task.tip : ''}`,
          tags: ['日程复盘']
        });
        SoftDay.toast('已生成一条复盘到「随笔」🌸');
      });
    }
  }

  function renderInspector(container, selectedTaskId) {
    const state = SoftDay.store.getState();
    const task = selectedTaskId && state.tasks.find((t) => t.id === selectedTaskId);
    if (!task) {
      container.innerHTML = `
        <div class="inspector-empty">
          <strong>细节面板</strong>
          <p>点击任意一条日程或客户提醒，可以在这里直接查看和编辑话术草稿、小纸条，或一键导出到苹果日历。</p>
        </div>
      `;
      return;
    }
    container.innerHTML = buildDetailMarkup(task, false);
    bindDetailEvents(container, task);
  }

  function openDetailModal(taskId) {
    const task = SoftDay.store.getState().tasks.find((t) => t.id === taskId);
    if (!task) return;
    const backdrop = document.getElementById('detail-modal');
    backdrop.innerHTML = `
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="日程详情">
        <div class="sheet-grabber"></div>
        ${buildDetailMarkup(task, true)}
      </div>
    `;
    bindDetailEvents(backdrop, task);
    backdrop.classList.add('is-open');
  }

  function closeDetailModal() {
    const backdrop = document.getElementById('detail-modal');
    if (backdrop) backdrop.classList.remove('is-open');
  }

  SoftDay.uiDetail = { renderInspector, openDetailModal, closeDetailModal };
})(window);
