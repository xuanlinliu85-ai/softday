(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});
  const STORAGE_KEY = 'softday_state_v1';

  /**
   * 数据持久化层（第一步采用本地 localStorage）。
   * 第二步接入国内云端版时，可在此统一替换为云端 REST API + 离线缓存同步适配器，
   * 前端界面与 Store 调用方式无需改动。
   */
  const StorageRepo = {
    load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        return parsed;
      } catch (err) {
        console.warn('读取本地数据失败:', err);
        return null;
      }
    },

    save(state) {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (err) {
        console.warn('写入本地存储失败（可能照片体积偏大）:', err);
        return false;
      }
    },

    exportJSON(state) {
      const payload = {
        app: 'Soft Day',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: state
      };
      return JSON.stringify(payload, null, 2);
    },

    validateImport(jsonStr) {
      const parsed = JSON.parse(jsonStr);
      const data = parsed && parsed.data ? parsed.data : parsed;
      if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.notes)) {
        throw new Error('备份文件格式不正确');
      }
      return data;
    }
  };

  SoftDay.StorageRepo = StorageRepo;
})(window);
