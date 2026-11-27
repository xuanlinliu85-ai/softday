(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  function formatICSDateTime(dateStr, timeStr) {
    const cleanDate = dateStr.replace(/-/g, '');
    if (!timeStr) return cleanDate;
    const parts = timeStr.split(':');
    return cleanDate + 'T' + parts[0] + parts[1] + '00';
  }

  function escapeICS(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
  }

  function buildEventLines(task, dateStr, summaryTitle) {
    const lines = [];
    const uid = (task.id || 'evt') + '-' + dateStr + '@softday.local';
    const hasTime = Boolean(task.time);
    const dtStamp = formatICSDateTime(SoftDay.utils.todayStr(), '09:00') + 'Z';

    lines.push('BEGIN:VEVENT');
    lines.push('UID:' + uid);
    lines.push('DTSTAMP:' + dtStamp);
    if (hasTime) {
      const startParts = task.time.split(':').map(Number);
      const endTotalMin = startParts[0] * 60 + startParts[1] + 30;
      const endTime =
        SoftDay.utils.pad2(Math.min(23, Math.floor(endTotalMin / 60))) +
        ':' +
        SoftDay.utils.pad2(endTotalMin % 60);
      lines.push('DTSTART;TZID=Asia/Shanghai:' + formatICSDateTime(dateStr, task.time));
      lines.push('DTEND;TZID=Asia/Shanghai:' + formatICSDateTime(dateStr, endTime));
    } else {
      lines.push('DTSTART;VALUE=DATE:' + dateStr.replace(/-/g, ''));
      lines.push('DTEND;VALUE=DATE:' + SoftDay.utils.addDays(dateStr, 1).replace(/-/g, ''));
    }

    lines.push('SUMMARY:' + escapeICS(summaryTitle || task.title));

    const descParts = [];
    if (task.tip) descParts.push('别忘了：' + task.tip);
    if (task.script) descParts.push('话术草稿：\n' + task.script);
    if (descParts.length) {
      lines.push('DESCRIPTION:' + escapeICS(descParts.join('\n\n')));
    }

    if (task.recurrence && task.recurrence !== 'none' && !task.isMaturity) {
      const freqMap = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' };
      if (freqMap[task.recurrence]) {
        lines.push('RRULE:FREQ=' + freqMap[task.recurrence]);
      }
    }

    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-PT15M');
    lines.push('ACTION:DISPLAY');
    lines.push('DESCRIPTION:' + escapeICS(summaryTitle || task.title));
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
    return lines;
  }

  function buildICSContent(tasks) {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SoftDay//CN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Soft Day 日程',
      'X-WR-TIMEZONE:Asia/Shanghai'
    ];

    tasks.forEach((task) => {
      if (task.status === 'inbox') return;
      if (task.isMaturity && task.maturityDate) {
        const offsets = task.alertOffsets && task.alertOffsets.length ? task.alertOffsets : [0];
        offsets.forEach((offset) => {
          const d = SoftDay.utils.addDays(task.maturityDate, -offset);
          const prefix = offset === 0 ? '【今日到期】' : '【距到期 ' + offset + ' 天】';
          lines.push(...buildEventLines(task, d, prefix + task.title));
        });
      } else if (task.date) {
        lines.push(...buildEventLines(task, task.date, task.title));
      }
    });

    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  function downloadICS(tasks, filename) {
    const content = buildICSContent(Array.isArray(tasks) ? tasks : [tasks]);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'SoftDay日程.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  SoftDay.ics = { buildICSContent, downloadICS };
})(window);
