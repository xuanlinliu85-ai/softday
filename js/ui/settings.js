(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  function openSettings() {
    const backdrop = document.getElementById('settings-modal');
    renderSettings(backdrop);
    backdrop.classList.add('is-open');
  }

  function closeSettings() {
    const backdrop = document.getElementById('settings-modal');
    if (backdrop) backdrop.classList.remove('is-open');
  }

  function renderSettings(backdrop) {
    const u = SoftDay.utils;
    const state = SoftDay.store.getState();
    const s = state.settings || {};

    backdrop.innerHTML = `
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="设置与常用话术模板库">
        <div class="sheet-grabber"></div>
        <div class="sheet-header">
          <h2 class="sheet-title">偏好设置与常用话术库</h2>
          <button class="icon-pill-btn" style="width:32px;height:32px;" aria-label="关闭" data-action="close-settings">${SoftDay.icon('x')}</button>
        </div>

        <div class="field-group">
          <span class="field-label">你的昵称（显示在首页问候语前）</span>
          <div style="display:flex;gap:8px;">
            <input id="set-nickname" class="soft-input" type="text" placeholder="例如：小满、Luna、或留空" value="${u.escapeHtml(s.nickname || '')}" />
            <button type="button" class="btn btn-soft" id="set-save-nick">保存</button>
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">外观质感</span>
          <div class="chip-group">
            ${[
              { k: 'auto', l: '跟随系统' },
              { k: 'light', l: '浅色奶油' },
              { k: 'dark', l: '深色炭灰' }
            ]
              .map(
                (t) => `<button type="button" class="choice-chip ${(s.theme || 'auto') === t.k ? 'is-active' : ''}" data-set-theme="${t.k}">${t.l}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="field-group" style="padding:14px;border-radius:18px;background:var(--bg-surface-subtle);border:1px solid var(--border-hairline);">
          <span class="field-label">💬 常用话术模板库（记「提醒客户」时一键套用）</span>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
            ${state.templates
              .map(
                (tpl) => `
              <div style="padding:10px 12px;border-radius:12px;background:var(--bg-surface);border:1px solid var(--border-hairline);">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
                  <strong style="font-size:13px;">${u.escapeHtml(tpl.name)}</strong>
                  <button type="button" class="btn btn-ghost" style="height:24px;padding:0 8px;font-size:11.5px;color:var(--color-danger);" data-del-tpl="${u.escapeHtml(tpl.id)}">删除</button>
                </div>
                <div style="font-size:12.5px;color:var(--ink-secondary);line-height:1.5;">${u.escapeHtml(tpl.content)}</div>
              </div>`
              )
              .join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <input id="new-tpl-name" class="soft-input" type="text" placeholder="新模板名称（如：季末回访关怀）" />
            <textarea id="new-tpl-content" class="soft-input" rows="2" placeholder="输入常用微信话术内容…"></textarea>
            <button type="button" class="btn btn-warm" id="add-tpl-btn" style="align-self:flex-end;">+ 添加到模板库</button>
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">苹果日历联动与本地数据备份</span>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-soft" data-action="export-all-ics">${SoftDay.icon('calendar')} 导出全部到苹果日历 (.ics)</button>
            <button type="button" class="btn btn-soft" id="export-json-btn">${SoftDay.icon('download')} 导出 JSON 备份</button>
            <label class="btn btn-soft" style="cursor:pointer;">
              ${SoftDay.icon('upload')} 导入备份
              <input type="file" id="import-json-input" accept="application/json,.json" style="display:none;" />
            </label>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
            <button type="button" class="btn btn-soft" id="clear-demo-btn">清空当前日程与随笔（保留话术模板）</button>
            <button type="button" class="btn btn-ghost" id="reset-demo-btn">恢复示例体验数据</button>
          </div>
        </div>

        <div style="padding:12px;border-radius:14px;background:var(--color-life-soft);font-size:12.5px;color:var(--ink-secondary);line-height:1.55;">
          <strong style="color:var(--ink-primary);display:block;margin-bottom:3px;">🇨🇳 中国内地原生可用说明</strong>
          当前 Soft Day 第一步采用 100% 本地零外网依赖架构（无需 VPN，直连与离线均可流畅使用），支持在 iPhone Safari 点击「分享 → 添加到主屏幕」作为原生风格 App 使用。第二步上线即可无缝开启国内云端同步与 iPhone 锁屏推送。
        </div>
      </div>
    `;

    bindSettingsEvents(backdrop);
  }

  function bindSettingsEvents(backdrop) {
    const store = SoftDay.store;

    const saveNickBtn = backdrop.querySelector('#set-save-nick');
    if (saveNickBtn) {
      saveNickBtn.addEventListener('click', () => {
        const val = (backdrop.querySelector('#set-nickname').value || '').trim();
        store.updateSettings({ nickname: val });
        SoftDay.toast('已更新称呼 ✨');
      });
    }

    backdrop.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.updateSettings({ theme: btn.getAttribute('data-set-theme') });
        renderSettings(backdrop);
      });
    });

    backdrop.querySelectorAll('[data-del-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.deleteTemplate(btn.getAttribute('data-del-tpl'));
        renderSettings(backdrop);
        SoftDay.toast('已移除该话术模板');
      });
    });

    const addTplBtn = backdrop.querySelector('#add-tpl-btn');
    if (addTplBtn) {
      addTplBtn.addEventListener('click', () => {
        const name = (backdrop.querySelector('#new-tpl-name').value || '').trim();
        const content = (backdrop.querySelector('#new-tpl-content').value || '').trim();
        if (!name || !content) {
          SoftDay.toast('请填写模板名称和话术内容');
          return;
        }
        store.addTemplate(name, content);
        renderSettings(backdrop);
        SoftDay.toast('新话术已加入模板库 💬');
      });
    }

    const exportJsonBtn = backdrop.querySelector('#export-json-btn');
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        const json = SoftDay.StorageRepo.exportJSON(store.getState());
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SoftDay-备份-${SoftDay.utils.todayStr()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        SoftDay.toast('备份已下载 📦');
      });
    }

    const importInput = backdrop.querySelector('#import-json-input');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = SoftDay.StorageRepo.validateImport(reader.result);
            store.replaceState(data);
            renderSettings(backdrop);
            SoftDay.toast('备份数据已恢复 ✨');
          } catch (err) {
            SoftDay.toast('备份文件无法识别，请确认格式');
          }
        };
        reader.readAsText(file);
      });
    }

    const clearDemoBtn = backdrop.querySelector('#clear-demo-btn');
    if (clearDemoBtn) {
      clearDemoBtn.addEventListener('click', () => {
        store.clearAllUserDataKeepTemplates();
        SoftDay.toast('已清空体验示例，现在完全属于你啦 🌿');
        closeSettings();
      });
    }

    const resetDemoBtn = backdrop.querySelector('#reset-demo-btn');
    if (resetDemoBtn) {
      resetDemoBtn.addEventListener('click', () => {
        store.resetDemoData();
        SoftDay.toast('已恢复体验示例数据');
        renderSettings(backdrop);
      });
    }
  }

  SoftDay.uiSettings = { openSettings, closeSettings };
})(window);
