(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  let draftMood = 'happy';
  let draftText = '';
  let draftTags = '';
  let draftPhotos = [];

  function renderNotesView(container, appState) {
    const u = SoftDay.utils;
    const store = SoftDay.store;
    const state = store.getState();
    const stats = store.getWeeklySummaryStats();
    const moodFilter = appState.noteMoodFilter || 'all';

    const notes = state.notes.filter((n) => moodFilter === 'all' || n.mood === moodFilter);

    container.innerHTML = `
      <header class="today-header">
        <div class="greeting-wrap">
          <div class="date-kicker">30% 轻量私密手账</div>
          <h1 class="greeting-title">随笔与日常碎片</h1>
        </div>
        <div class="header-actions">
          <button class="icon-pill-btn" title="设置" aria-label="设置" data-action="open-settings">${SoftDay.icon('sliders')}</button>
        </div>
      </header>

      <section class="weekly-summary-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <strong style="font-size:15px;">✨ 周日温柔小结卡</strong>
          <span style="font-size:12px;color:var(--ink-secondary);">近 7 天轨迹</span>
        </div>
        <p style="margin:6px 0 0;font-size:13px;color:var(--ink-secondary);">
          这周你稳稳完成了 ${stats.completedCount} 件事，妥善跟进了 ${stats.clientCount} 位客户，还留下了 ${stats.notesCount} 段生活碎片。你一直把日子打理得很有序。
        </p>
        <div class="weekly-stats-row">
          <div class="weekly-stat-box">
            <span class="weekly-stat-num tnum">${stats.completedCount}</span>
            <span class="weekly-stat-label">完成事项</span>
          </div>
          <div class="weekly-stat-box">
            <span class="weekly-stat-num tnum">${stats.clientCount}</span>
            <span class="weekly-stat-label">跟进客户</span>
          </div>
          <div class="weekly-stat-box">
            <span class="weekly-stat-num tnum">${stats.notesCount}</span>
            <span class="weekly-stat-label">记录随笔</span>
          </div>
        </div>
      </section>

      <section class="note-composer-card">
        <form id="note-inline-form">
          <textarea class="soft-input" id="note-inline-text" rows="3" placeholder="写几句今天的心情、吃到好吃的店、或见完客户的小感悟…">${u.escapeHtml(draftText)}</textarea>
          <div class="mood-row">
            ${u.MOODS.map(
              (m) => `
              <button type="button" class="mood-pill ${draftMood === m.key ? 'is-active' : ''}" data-action="pick-note-mood" data-mood="${m.key}">
                <span class="mood-dot" style="background:${m.color};"></span>
                <span>${m.label}</span>
              </button>`
            ).join('')}
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input class="soft-input" id="note-inline-tags" style="flex:1;min-width:160px;" type="text" placeholder="标签（可选，空格隔开，如：日常 美食）" value="${u.escapeHtml(draftTags)}" />
            <label class="btn btn-soft" style="cursor:pointer;">
              ${SoftDay.icon('image')} 配图
              <input type="file" id="note-photo-input" accept="image/*" multiple style="display:none;" />
            </label>
            <button type="submit" class="btn btn-warm">记下这一刻</button>
          </div>
          ${
            draftPhotos.length
              ? `<div class="note-photos-grid">
                   ${draftPhotos
                     .map(
                       (src, idx) => `
                     <div class="note-photo-thumb">
                       <img src="${src}" alt="随笔配图预览" />
                       <button type="button" class="photo-remove-btn" data-action="remove-draft-photo" data-idx="${idx}">×</button>
                     </div>`
                     )
                     .join('')}
                 </div>`
              : ''
          }
        </form>
      </section>

      <div class="mood-row" style="margin-bottom:14px;">
        <button class="choice-chip ${moodFilter === 'all' ? 'is-active' : ''}" data-action="filter-note-mood" data-mood="all">全部心情</button>
        ${u.MOODS.map(
          (m) => `
          <button class="choice-chip ${moodFilter === m.key ? 'is-active' : ''}" data-action="filter-note-mood" data-mood="${m.key}">${m.label}</button>`
        ).join('')}
      </div>

      <div class="task-stack">
        ${
          notes.length
            ? notes
                .map((n) => {
                  const mood = u.MOODS.find((m) => m.key === n.mood) || u.MOODS[0];
                  return `
                    <article class="note-card">
                      <div class="note-card-head">
                        <span style="display:inline-flex;align-items:center;gap:6px;">
                          <span class="mood-dot" style="background:${mood.color};"></span>
                          <span class="tnum">${u.formatDateCN(n.date)} · ${u.getWeekdayCN(n.date)}</span>
                          <span>· ${mood.label}</span>
                        </span>
                        <button class="btn btn-ghost" style="height:26px;padding:0 8px;font-size:12px;" data-action="delete-note" data-note-id="${u.escapeHtml(n.id)}">删除</button>
                      </div>
                      <p class="note-card-text">${u.escapeHtml(n.text)}</p>
                      ${
                        n.photos && n.photos.length
                          ? `<div class="note-photos-grid">
                               ${n.photos
                                 .map(
                                   (src) => `
                                 <div class="note-photo-thumb" style="width:104px;height:104px;">
                                   <img src="${src}" alt="随笔照片" />
                                 </div>`
                                 )
                                 .join('')}
                             </div>`
                          : ''
                      }
                      ${
                        n.tags && n.tags.length
                          ? `<div class="note-tags">${n.tags.map((t) => `<span class="note-tag">#${u.escapeHtml(t)}</span>`).join('')}</div>`
                          : ''
                      }
                    </article>
                  `;
                })
                .join('')
            : `<div class="empty-state">还没有这一类的随笔，上面随时写两句吧。</div>`
        }
      </div>
    `;

    // 同步保存草稿内容，防止切换心情/配图重绘时清空
    const textInputEl = container.querySelector('#note-inline-text');
    if (textInputEl) {
      textInputEl.addEventListener('input', (e) => {
        draftText = e.target.value;
      });
    }
    const tagsInputEl = container.querySelector('#note-inline-tags');
    if (tagsInputEl) {
      tagsInputEl.addEventListener('input', (e) => {
        draftTags = e.target.value;
      });
    }

    // 绑定随笔提交与图片压缩事件
    const form = container.querySelector('#note-inline-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const textEl = container.querySelector('#note-inline-text');
        const tagsEl = container.querySelector('#note-inline-tags');
        const text = (textEl.value || '').trim();
        if (!text && draftPhotos.length === 0) {
          SoftDay.toast('先写一两句或选张照片吧 ✨');
          return;
        }
        const tags = (tagsEl.value || '')
          .split(/[\s,，#]+/)
          .map((s) => s.trim())
          .filter(Boolean);

        draftText = '';
        draftTags = '';
        const savedPhotos = [...draftPhotos];
        draftPhotos = [];
        store.addNote({
          date: u.todayStr(),
          mood: draftMood,
          text: text || '留一张照片记下这一刻。',
          tags,
          photos: savedPhotos
        });
        SoftDay.toast('已收进随笔小本子 🌸');
      });
    }

    const photoInput = container.querySelector('#note-photo-input');
    if (photoInput) {
      photoInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []).slice(0, 3 - draftPhotos.length);
        for (const file of files) {
          try {
            const compressed = await u.compressImageFile(file, 960, 0.78);
            draftPhotos.push(compressed);
          } catch (err) {
            SoftDay.toast('有张图片没读取成功，换一张试试');
          }
        }
        SoftDay.render();
      });
    }
  }

  function setDraftMood(m) {
    draftMood = m;
  }

  function removeDraftPhoto(idx) {
    draftPhotos.splice(idx, 1);
  }

  SoftDay.uiNotes = { renderNotesView, setDraftMood, removeDraftPhoto };
})(window);
