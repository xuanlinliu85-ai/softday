(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  const CN_WEEKDAY_MAP = {
    一: 1,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    日: 0,
    天: 0
  };

  /**
   * 纯本地中文自然语言排期解析器（零外网请求，支持离线与国内直连毫秒级响应）。
   */
  function parseQuickInput(rawText, baseDateStr) {
    const utils = SoftDay.utils;
    const baseDate = baseDateStr || utils.todayStr();
    const text = (rawText || '').trim();
    const result = {
      rawText: text,
      title: text,
      date: null,
      time: '',
      category: null,
      isMaturity: false,
      maturityDate: null,
      alertOffsets: [3, 0],
      recurrence: 'none',
      tokens: []
    };

    if (!text) return result;

    let working = text;

    // 1. 识别相对小时："半小时后"、"2小时后"
    const now = new Date();
    const halfHourMatch = working.match(/半小时后/);
    if (halfHourMatch) {
      const target = new Date(now.getTime() + 30 * 60000);
      result.date = utils.formatDate(target);
      result.time = utils.pad2(target.getHours()) + ':' + utils.pad2(target.getMinutes());
      result.tokens.push(result.date === baseDate ? '今天 ' + result.time : utils.formatDateCN(result.date) + ' ' + result.time);
      working = working.replace(halfHourMatch[0], ' ');
    } else {
      const hourLaterMatch = working.match(/(\d+)\s*个?小时后/);
      if (hourLaterMatch) {
        const hrs = Math.min(24, Number(hourLaterMatch[1]) || 1);
        const target = new Date(now.getTime() + hrs * 3600000);
        result.date = utils.formatDate(target);
        result.time = utils.pad2(target.getHours()) + ':' + utils.pad2(target.getMinutes());
        result.tokens.push(utils.formatDateFriendly(result.date) + ' ' + result.time);
        working = working.replace(hourLaterMatch[0], ' ');
      }
    }

    // 2. 识别循环规则
    if (/每天|每日/.test(working)) {
      result.recurrence = 'daily';
      result.tokens.push('每天重复');
      working = working.replace(/每天|每日/g, ' ');
    } else if (/每周([一二三四五六日天])?/.test(working)) {
      const m = working.match(/每周([一二三四五六日天])?/);
      result.recurrence = 'weekly';
      if (m[1] && CN_WEEKDAY_MAP[m[1]] !== undefined && !result.date) {
        result.date = nextWeekdayDate(baseDate, CN_WEEKDAY_MAP[m[1]], false);
      }
      result.tokens.push('每周重复');
      working = working.replace(m[0], ' ');
    } else if (/每月(\d{1,2}[日号])?/.test(working)) {
      const m = working.match(/每月(\d{1,2})?[日号]?/);
      result.recurrence = 'monthly';
      if (m[1]) {
        const dayNum = Math.min(28, Math.max(1, Number(m[1])));
        const base = utils.parseDate(baseDate);
        const candidate = new Date(base.getFullYear(), base.getMonth(), dayNum);
        if (utils.formatDate(candidate) < baseDate) {
          candidate.setMonth(candidate.getMonth() + 1);
        }
        result.date = utils.formatDate(candidate);
      }
      result.tokens.push('每月重复');
      working = working.replace(m[0], ' ');
    } else if (/每年/.test(working)) {
      result.recurrence = 'yearly';
      result.tokens.push('每年重复');
      working = working.replace(/每年/g, ' ');
    }

    // 3. 识别日期（今天/明天/后天/大后天/周X/M月D日/M-D）
    if (!result.date) {
      const relMap = [
        { re: /大后天/, offset: 3, label: '大后天' },
        { re: /后天/, offset: 2, label: '后天' },
        { re: /明天|明早|明晚/, offset: 1, label: '明天' },
        { re: /今天|今晚|今早/, offset: 0, label: '今天' }
      ];
      for (const item of relMap) {
        const m = working.match(item.re);
        if (m) {
          result.date = utils.addDays(baseDate, item.offset);
          result.tokens.push(item.label + ' ' + utils.formatDateCN(result.date));
          if (/早/.test(m[0]) && !result.time) result.time = '09:00';
          if (/晚/.test(m[0]) && !result.time) result.time = '19:30';
          working = working.replace(m[0], ' ');
          break;
        }
      }
    }

    if (!result.date) {
      const wkMatch = working.match(/(下|这|本)?周([一二三四五六日天])/);
      if (wkMatch) {
        const isNextWeek = wkMatch[1] === '下';
        const wd = CN_WEEKDAY_MAP[wkMatch[2]];
        result.date = nextWeekdayDate(baseDate, wd, isNextWeek);
        result.tokens.push(utils.formatDateFriendly(result.date));
        working = working.replace(wkMatch[0], ' ');
      }
    }

    if (!result.date) {
      const mdMatch = working.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);
      const slashMatch = !mdMatch && working.match(/\b(\d{1,2})[./-](\d{1,2})\b/);
      const matched = mdMatch || slashMatch;
      if (matched) {
        const month = Number(matched[1]);
        const day = Number(matched[2]);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const base = utils.parseDate(baseDate);
          let candidate = new Date(base.getFullYear(), month - 1, day);
          if (utils.diffDays(baseDate, utils.formatDate(candidate)) < -30) {
            candidate = new Date(base.getFullYear() + 1, month - 1, day);
          }
          result.date = utils.formatDate(candidate);
          result.tokens.push(utils.formatDateCN(result.date));
          working = working.replace(matched[0], ' ');
        }
      }
    }

    // 4. 识别具体时间
    if (!result.time) {
      const cnTime = working.match(/(早上|早晨|上午|中午|下午|傍晚|晚上)?\s*(\d{1,2})\s*点\s*(半|(\d{1,2})\s*分?)?/);
      const colonTime = !cnTime && working.match(/\b(\d{1,2}):(\d{2})\b/);
      if (cnTime) {
        const period = cnTime[1] || '';
        let hour = Number(cnTime[2]);
        let minute = 0;
        if (cnTime[3] === '半') minute = 30;
        else if (cnTime[4]) minute = Number(cnTime[4]);

        if ((period === '下午' || period === '傍晚' || period === '晚上') && hour < 12) {
          hour += 12;
        } else if (period === '中午' && hour < 11) {
          hour += 12;
        }
        if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
          result.time = utils.pad2(hour) + ':' + utils.pad2(minute);
          result.tokens.push(result.time);
          working = working.replace(cnTime[0], ' ');
        }
      } else if (colonTime) {
        const hour = Number(colonTime[1]);
        const minute = Number(colonTime[2]);
        if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
          result.time = utils.pad2(hour) + ':' + utils.pad2(minute);
          result.tokens.push(result.time);
          working = working.replace(colonTime[0], ' ');
        }
      }
    }

    // 5. 识别“到期”与“提前 N 天提醒”
    if (/到期/.test(text)) {
      result.isMaturity = true;
      result.maturityDate = result.date || utils.addDays(baseDate, 7);
      if (!result.date) {
        result.date = result.maturityDate;
      }
      const preMatches = [...working.matchAll(/提前\s*(\d{1,2})\s*天/g)];
      if (preMatches.length > 0) {
        const offsets = Array.from(new Set(preMatches.map((m) => Number(m[1])).filter((n) => n >= 0 && n <= 60)));
        if (!offsets.includes(0)) offsets.push(0);
        offsets.sort((a, b) => b - a);
        result.alertOffsets = offsets;
        preMatches.forEach((m) => {
          working = working.replace(m[0], ' ');
        });
      } else {
        result.alertOffsets = [3, 0];
      }
      result.tokens.push('到期倒计时 ' + utils.formatDateCN(result.maturityDate));
      working = working.replace(/提醒我?/g, ' ');
    }

    // 6. 自动推断分类
    if (/提醒.*客户|到期|存单|理财|基金|保险|国债|回访|发微信|问候|生日|话术/.test(text) || /提醒(?!我)/.test(text)) {
      result.category = 'client_remind';
      result.tokens.push('提醒客户');
    } else if (/见客户|拜访|面谈|喝咖啡|茶室|网点|签约|汇报|开会|晨会/.test(text)) {
      result.category = 'client_meet';
      result.tokens.push('见客户');
    } else if (/吃饭|火锅|日料|约会|闺蜜|聚餐|下午茶|电影|美甲|逛街|晚饭|午饭/.test(text)) {
      result.category = 'life';
      result.tokens.push('吃饭约会');
    } else if (/买|交房租|体检|洗车|取快递|运动|瑜伽|还款/.test(text)) {
      result.category = 'personal';
      result.tokens.push('日常个人');
    }

    // 清理多余空格与引导词
    const cleaned = working
      .replace(/^[\s，,。：:]+|[\s，,。：:]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    result.title = cleaned || text;
    if (!result.date && (result.time || result.recurrence !== 'none')) {
      result.date = baseDate;
    }

    return result;
  }

  function nextWeekdayDate(baseDateStr, targetDay, forceNextWeek) {
    const utils = SoftDay.utils;
    const base = utils.parseDate(baseDateStr);
    const currentDay = base.getDay();
    let diff = (targetDay - currentDay + 7) % 7;
    if (forceNextWeek) {
      const daysUntilNextMon = ((1 - currentDay + 7) % 7) || 7;
      const targetOffsetFromMon = (targetDay + 6) % 7;
      diff = daysUntilNextMon + targetOffsetFromMon;
    }
    return utils.addDays(baseDateStr, diff);
  }

  SoftDay.nlp = { parseQuickInput };
})(window);
