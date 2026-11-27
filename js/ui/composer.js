(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  let draft = null;

  function resetDraft(preset) {
    const u = SoftDay.utils;
    draft = {
      rawText: '',
      title: '',
      category: (preset && preset.category) || 'client_remind',
      date: (preset && preset.date) || u.todayStr(),
      time: '',
      status: 'active',
      isTop3: false,
      isMaturity: false,
      maturityDate: (preset && preset.date) || u.addDays(u.todayStr(), 3),
      alertOffsets: [3, 0],
      recurrence: 'none',
      tip: '',
      script: '',
      nlpTokens: []
    };
  }

  function openComposer(preset) {
    resetDraft(preset);
    const backdrop = document.getElementById('composer-modal');
    renderComposer(backdrop);
    backdrop.classList.add('is-open');
    setTimeout(() => {
      const input = document.getElementById('composer-smart-input');
      if (input) input.focus();
    }, 60);
  }

  function closeComposer() {
    const backdrop = document.getElementById('composer-modal');
    backdrop.classList.remove('is-open');
  }

  function applySmartParse(text) {
    const u = SoftDay.utils;
    draft.rawText = text;
    if (!text.trim()) {
      draft.title = '';
      draft.nlpTokens = [];
      return;
    }
    const parsed = SoftDay.nlp.parseQuickInput(text, u.todayStr());
    draft.title = parsed.title;
    draft.nlpTokens = parsed.tokens;
    if (parsed.category) draft.category = parsed.category;
    if (parsed.date) {
      draft.date = parsed.date;
      draft.status = 'active';
    }
    if (parsed.time) draft.time = parsed.time;
    if (parsed.recurrence && parsed.recurrence !== 'none') draft.recurrence = parsed.recurrence;
    if (parsed.isMaturity) {
      draft.isMaturity = true;
      draft.maturityDate = parsed.maturityDate || parsed.date || u.addDays(u.todayStr(), 3);
      draft.alertOffsets = parsed.alertOffsets;
      draft.status = 'active';
    }
  }

  function renderComposerBody(backdrop) {
    const u = SoftDay.utils;
    const state = SoftDay.store.getState();
    const today = u.todayStr();
    const tomorrow = u.addDays(today, 1);

    const previewDates = draft.isMaturity && draft.maturityDate
      ? draft.alertOffsets
          .slice()
          .sort((a, b) => b - a)
          .map((off) => {
            const d = u.addDays(draft.maturityDate, -off);
            return (off === 0 ? '当天' : `提前${off}天`) + ` ${u.formatDateCN(d)}`;
          })
      : [];

    return `
        <div class="field-group">
          <span class="field-label">场景分类</span>
          <div class="chip-group">
            ${Object.values(u.CATEGORIES)
              .map(
                (c) => `
              <button type="button" class="choice-chip ${draft.category === c.key ? 'is-active' : ''}" data-comp-cat="${c.key}">${c.label}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">排期方式</span>
          <div class="chip-group">
            <button type="button" class="choice-chip ${draft.status === 'active' && !draft.isMaturity && draft.date === today ? 'is-active' : ''}" data-comp-preset="today">今天</button>
            <button type="button" class="choice-chip ${draft.status === 'active' && !draft.isMaturity && draft.date === tomorrow ? 'is-active' : ''}" data-comp-preset="tomorrow">明天</button>
            <button type="button" class="choice-chip" data-comp-preset="1hour">1小时后</button>
            <button type="button" class="choice-chip ${draft.isMaturity ? 'is-active' : ''}" data-comp-preset="maturity">📅 设到期日倒计时</button>
            <button type="button" class="choice-chip ${draft.status === 'inbox' ? 'is-active' : ''}" data-comp-preset="inbox">先放顺手记着</button>
          </div>
        </div>

        <div id="composer-schedule-fields">
          ${
            draft.isMaturity
              ? `<div class="field-group" style="padding:12px;border-radius:16px;background:var(--color-remind-soft);">
                   <div class="form-grid-2">
                     <div>
                       <span class="field-label">产品 / 事项到期日</span>
                       <input id="comp-maturity-date" class="soft-input" type="date" value="${u.escapeHtml(draft.maturityDate || today)}" />
                     </div>
                     <div>
                       <span class="field-label">提醒时间</span>
                       <input id="comp-time" class="soft-input" type="time" value="${u.escapeHtml(draft.time || '10:00')}" />
                     </div>
                   </div>
                   <div style="margin-top:10px;">
                     <span class="field-label">自动铺进日历的提醒节点</span>
                     <div class="chip-group">
                       ${[7, 3, 1, 0]
                         .map(
                           (off) => `
                         <button type="button" class="choice-chip ${draft.alertOffsets.includes(off) ? 'is-active' : ''}" data-comp-offset="${off}">
                           ${off === 0 ? '到期当天' : `提前 ${off} 天`}
                         </button>`
                         )
                         .join('')}
                     </div>
                     <div style="margin-top:8px;font-size:12px;color:var(--ink-secondary);">
                       将自动排入日历：${previewDates.join(' · ') || '请选择至少一个节点'}
                     </div>
                   </div>
                 </div>`
              : draft.status !== 'inbox'
                ? `<div class="form-grid-2 field-group">
                     <div>
                       <span class="field-label">日期</span>
                       <input id="comp-date" class="soft-input" type="date" value="${u.escapeHtml(draft.date || today)}" />
                     </div>
                     <div>
                       <span class="field-label">时间（可选）</span>
                       <input id="comp-time" class="soft-input" type="time" value="${u.escapeHtml(draft.time)}" />
                     </div>
                   </div>
                   <div class="field-group">
                     <span class="field-label">周期循环</span>
                     <div class="chip-group">
                       ${[
                         { k: 'none', l: '不重复' },
                         { k: 'daily', l: '每天' },
                         { k: 'weekly', l: '每周' },
                         { k: 'monthly', l: '每月' },
                         { k: 'yearly', l: '每年' }
                       ]
                         .map(
                           (r) => `<button type="button" class="choice-chip ${draft.recurrence === r.k ? 'is-active' : ''}" data-comp-rec="${r.k}">${r.l}</button>`
                         )
                         .join('')}
                     </div>
                   </div>`
                : ''
          }
        </div>

        ${
          draft.category === 'client_remind'
            ? `<div class="field-group" style="padding:12px;border-radius:16px;background:var(--bg-surface-subtle);border:1px solid var(--border-hairline);">
                 <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                   <span class="field-label" style="margin:0;">💬 备忘话术草稿（到点一键复制发微信）</span>
                   <button type="button" class="btn btn-ghost" style="height:24px;padding:0 8px;font-size:11.5px;" data-action="open-settings">管理模板库</button>
                 </div>
                 <div class="chip-group" style="margin-bottom:8px;">
                   ${state.templates
                     .map(
                       (tpl) => `
                     <button type="button" class="choice-chip" data-comp-tpl="${u.escapeHtml(tpl.id)}">${u.escapeHtml(tpl.name)}</button>`
                     )
                     .join('')}
                 </div>
                 <textarea id="comp-script" class="soft-input" rows="3" placeholder="点上方模板一键填入，或自己写几句备忘话术…">${u.escapeHtml(draft.script)}</textarea>
               </div>`
            : ''
        }

        <div class="field-group">
          <span class="field-label">💡 赴约 / 办事「别忘了」小纸条（可选）</span>
          <input id="comp-tip" class="soft-input" type="text" placeholder="例如：王姐喝热美式、带新版产品折页、提前拿号…" value="${u.escapeHtml(draft.tip)}" />
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px;">
          <button type="button" class="choice-chip ${draft.isTop3 ? 'is-active' : ''}" id="comp-top3-toggle">⭐ 标为今日重点</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-soft" data-action="close-composer">取消</button>
            <button type="button" class="btn btn-warm" id="comp-save-btn">存入 Soft Day</button>
          </div>
        </div>
    `;
  }

  function renderComposer(backdrop) {
    const u = SoftDay.utils;

    backdrop.innerHTML = `
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="快速记一笔">
        <div class="sheet-grabber"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">快速记一笔</h2>
          <button class="icon-pill-btn" style="width:32px;height:32px;" aria-label="关闭" data-action="close-composer">${SoftDay.icon('x')}</button>
        </div>

        <div class="field-group">
          <input
            id="composer-smart-input"
            class="soft-input"
            style="font-size:15.5px;padding:12px 14px;"
            type="text"
            placeholder="直接说或打字，如：明天下午3点提醒王姐大额存单到期提前3天"
            value="${u.escapeHtml(draft.rawText)}"
          />
          <div id="composer-nlp-pills" class="nlp-pills-bar">
            ${draft.nlpTokens.map((t) => `<span class="nlp-pill">✨ ${u.escapeHtml(t)}</span>`).join('')}
          </div>
        </div>

        <div id="composer-dynamic-body">
          ${renderComposerBody(backdrop)}
        </div>
      </div>
    `;

    bindSmartInputEvents(backdrop);
    bindComposerBodyEvents(backdrop);
  }

  function refreshComposerBody(backdrop) {
    const bodyEl = backdrop.querySelector('#composer-dynamic-body');
    if (!bodyEl) return;
    bodyEl.innerHTML = renderComposerBody(backdrop);
    bindComposerBodyEvents(backdrop);
  }

  function bindSmartInputEvents(backdrop) {
    const u = SoftDay.utils;
    const smartInput = backdrop.querySelector('#composer-smart-input');
    if (smartInput) {
      smartInput.addEventListener('input', (e) => {
        applySmartParse(e.target.value);
        const pillsBox = backdrop.querySelector('#composer-nlp-pills');
        if (pillsBox) {
          pillsBox.innerHTML = draft.nlpTokens
            .map((t) => `<span class="nlp-pill">✨ ${u.escapeHtml(t)}</span>`)
            .join('');
        }
        // 实时同步下方排期与话术区，失焦不再跳转布局
        refreshComposerBody(backdrop);
      });
    }
  }

  function bindComposerBodyEvents(backdrop) {
    const u = SoftDay.utils;
    const store = SoftDay.store;
    const smartInput = backdrop.querySelector('#composer-smart-input');

    backdrop.querySelectorAll('[data-comp-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.category = btn.getAttribute('data-comp-cat');
        refreshComposerBody(backdrop);
      });
    });

    backdrop.querySelectorAll('[data-comp-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-comp-preset');
        const today = u.todayStr();
        if (p === 'today') {
          draft.status = 'active';
          draft.isMaturity = false;
          draft.date = today;
        } else if (p === 'tomorrow') {
          draft.status = 'active';
          draft.isMaturity = false;
          draft.date = u.addDays(today, 1);
        } else if (p === '1hour') {
          const target = new Date(Date.now() + 3600000);
          draft.status = 'active';
          draft.isMaturity = false;
          draft.date = u.formatDate(target);
          draft.time = u.pad2(target.getHours()) + ':' + u.pad2(target.getMinutes());
        } else if (p === 'maturity') {
          draft.status = 'active';
          draft.isMaturity = !draft.isMaturity;
          if (draft.isMaturity && !draft.maturityDate) {
            draft.maturityDate = u.addDays(today, 3);
          }
        } else if (p === 'inbox') {
          draft.status = 'inbox';
          draft.isMaturity = false;
        }
        refreshComposerBody(backdrop);
      });
    });

    backdrop.querySelectorAll('[data-comp-offset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const off = Number(btn.getAttribute('data-comp-offset'));
        if (draft.alertOffsets.includes(off)) {
          if (draft.alertOffsets.length > 1) {
            draft.alertOffsets = draft.alertOffsets.filter((x) => x !== off);
          }
        } else {
          draft.alertOffsets.push(off);
        }
        refreshComposerBody(backdrop);
      });
    });

    backdrop.querySelectorAll('[data-comp-rec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.recurrence = btn.getAttribute('data-comp-rec');
        refreshComposerBody(backdrop);
      });
    });

    backdrop.querySelectorAll('[data-comp-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-comp-tpl');
        const tpl = store.getState().templates.find((t) => t.id === id);
        if (tpl) {
          draft.script = tpl.content;
          const ta = backdrop.querySelector('#comp-script');
          if (ta) ta.value = tpl.content;
          SoftDay.toast('已套用话术模板「' + tpl.name + '」');
        }
      });
    });

    const dateInput = backdrop.querySelector('#comp-date');
    if (dateInput) dateInput.addEventListener('change', (e) => (draft.date = e.target.value));

    const matInput = backdrop.querySelector('#comp-maturity-date');
    if (matInput) {
      matInput.addEventListener('change', (e) => {
        draft.maturityDate = e.target.value;
        draft.date = e.target.value;
        refreshComposerBody(backdrop);
      });
    }

    const timeInput = backdrop.querySelector('#comp-time');
    if (timeInput) timeInput.addEventListener('change', (e) => (draft.time = e.target.value));

    const tipInput = backdrop.querySelector('#comp-tip');
    if (tipInput) tipInput.addEventListener('input', (e) => (draft.tip = e.target.value));

    const scriptInput = backdrop.querySelector('#comp-script');
    if (scriptInput) scriptInput.addEventListener('input', (e) => (draft.script = e.target.value));

    const top3Btn = backdrop.querySelector('#comp-top3-toggle');
    if (top3Btn) {
      top3Btn.addEventListener('click', () => {
        if (!draft.isTop3 && store.getTodayActiveTop3Count() >= 3 && draft.date === u.todayStr()) {
          SoftDay.toast('今日重点已有 3 件啦，先不加星也能稳稳做好 ✨');
          return;
        }
        draft.isTop3 = !draft.isTop3;
        top3Btn.classList.toggle('is-active', draft.isTop3);
      });
    }

    const saveBtn = backdrop.querySelector('#comp-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        if (smartInput && smartInput.value !== draft.rawText) {
          applySmartParse(smartInput.value);
        }
        const finalTitle = (draft.title || draft.rawText || '').trim();
        if (!finalTitle) {
          SoftDay.toast('写一句话或起个标题再存吧～');
          return;
        }
        store.addTask({
          title: finalTitle,
          category: draft.category,
          date: draft.isMaturity ? draft.maturityDate : draft.date,
          time: draft.time,
          status: draft.status,
          isTop3: draft.isTop3,
          isMaturity: draft.isMaturity,
          maturityDate: draft.maturityDate,
          alertOffsets: draft.alertOffsets,
          recurrence: draft.isMaturity ? 'none' : draft.recurrence,
          tip: draft.tip,
          script: draft.script
        });
        closeComposer();
        SoftDay.toast(draft.status === 'inbox' ? '已收进「顺手记着」📌' : '已安排进你的 Soft Day ✨');
      });
    }
  }

  SoftDay.uiComposer = { openComposer, closeComposer };
})(window);
