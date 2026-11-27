(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDate(dateStr) {
    if (!dateStr) return null;
    const parts = dateStr.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function todayStr() {
    return formatDate(new Date());
  }

  function addDays(dateStr, offsetDays) {
    const d = parseDate(dateStr);
    if (!d) return '';
    d.setDate(d.getDate() + offsetDays);
    return formatDate(d);
  }

  function diffDays(fromStr, toStr) {
    const a = parseDate(fromStr);
    const b = parseDate(toStr);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function getWeekdayCN(dateStr) {
    const d = parseDate(dateStr);
    return d ? WEEKDAYS[d.getDay()] : '';
  }

  function formatDateCN(dateStr) {
    const d = parseDate(dateStr);
    if (!d) return '';
    return d.getMonth() + 1 + '月' + d.getDate() + '日';
  }

  function formatDateFriendly(dateStr) {
    const today = todayStr();
    const diff = diffDays(today, dateStr);
    if (diff === 0) return '今天';
    if (diff === 1) return '明天';
    if (diff === 2) return '后天';
    if (diff === -1) return '昨天';
    return formatDateCN(dateStr) + ' ' + getWeekdayCN(dateStr);
  }

  function getGreetingByHour(nickname) {
    const hour = new Date().getHours();
    const namePrefix = nickname ? nickname + '，' : '';
    if (hour < 6) {
      return {
        title: namePrefix + '夜深了，早点歇息 ✨',
        sub: '还没做完的事可以先温柔放进明天。'
      };
    }
    if (hour < 11) {
      return {
        title: namePrefix + '早安，先看眼前这一件 ☀️',
        sub: '不用一次把事情全想完，一件一件慢慢来。'
      };
    }
    if (hour < 14) {
      return {
        title: namePrefix + '午安，记得按时吃午饭 🍵',
        sub: '上午辛苦了，挑一件最重要的轻轻松松推进。'
      };
    }
    if (hour < 18) {
      return {
        title: namePrefix + '下午好，先搞定眼前这一件就好 ✨',
        sub: '把节奏放稳，重要的客户与自己的事都有序排好啦。'
      };
    }
    if (hour < 21) {
      return {
        title: namePrefix + '晚上好，下班后留点时间给自己 🌿',
        sub: '可以切到「生活·自己」，把工作先轻轻合上。'
      };
    }
    return {
      title: namePrefix + '夜色温柔，准备今日小收尾吧 🌙',
      sub: '花 30 秒把今天理顺，带着轻松的心情睡觉。'
    };
  }

  function getTimePeriod(timeStr) {
    if (!timeStr) return 'anytime';
    const hour = Number(timeStr.split(':')[0]);
    if (Number.isNaN(hour)) return 'anytime';
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  }

  function formatTimeCountdown(dateStr, timeStr) {
    if (!timeStr) return '今天可做';
    const today = todayStr();
    if (dateStr !== today) return formatDateFriendly(dateStr) + ' ' + timeStr;
    const now = new Date();
    const parts = timeStr.split(':').map(Number);
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parts[0], parts[1], 0);
    const diffMin = Math.round((target.getTime() - now.getTime()) / 60000);
    if (diffMin < -30) return '已过 ' + timeStr;
    if (diffMin <= 0) return '就是现在 · ' + timeStr;
    if (diffMin < 60) return '还有 ' + diffMin + ' 分钟';
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return '还有 ' + h + ' 小时' + (m ? ' ' + m + ' 分' : '');
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function copyToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function compressImageFile(file, maxEdge, quality) {
    const limit = maxEdge || 960;
    const q = quality || 0.78;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片解析失败'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > limit || h > limit) {
            if (w >= h) {
              h = Math.round((h * limit) / w);
              w = limit;
            } else {
              w = Math.round((w * limit) / h);
              h = limit;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', q));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const CATEGORIES = {
    client_meet: { key: 'client_meet', label: '见客户', scene: 'work', dotColor: '#5B84A6' },
    client_remind: { key: 'client_remind', label: '提醒客户', scene: 'work', dotColor: '#C98A55' },
    life: { key: 'life', label: '吃饭约会', scene: 'life', dotColor: '#6D9886' },
    personal: { key: 'personal', label: '日常个人', scene: 'life', dotColor: '#8E8880' }
  };

  const MOODS = [
    { key: 'happy', label: '开心', color: '#C98A55' },
    { key: 'fulfilled', label: '充实', color: '#6D9886' },
    { key: 'tired', label: '小累', color: '#8E8880' },
    { key: 'chill', label: '放空', color: '#5B84A6' },
    { key: 'inspired', label: '灵感', color: '#B38896' }
  ];

  SoftDay.utils = {
    pad2,
    formatDate,
    parseDate,
    todayStr,
    addDays,
    diffDays,
    getWeekdayCN,
    formatDateCN,
    formatDateFriendly,
    getGreetingByHour,
    getTimePeriod,
    formatTimeCountdown,
    uid,
    escapeHtml,
    copyToClipboard,
    compressImageFile,
    CATEGORIES,
    MOODS
  };
})(window);
