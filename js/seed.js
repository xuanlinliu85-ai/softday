(function (global) {
  const SoftDay = (global.SoftDay = global.SoftDay || {});

  const DEFAULT_TEMPLATES = [
    {
      id: 'tpl_1',
      name: '理财到期续做提醒',
      content:
        '【称呼】您好呀，温柔提醒您一下，您之前配置的理财产品即将到期啦～如果您近期没有其他用款安排，我这边帮您筛选了两款同风险等级、收益很稳的接续方案，您方便时我发您参考一下？'
    },
    {
      id: 'tpl_2',
      name: '大额存单/定期提前预警',
      content:
        '【称呼】您好！提前跟您说一声，您手上的这笔定期/存单过几天就要到期啦。最近行里新额度比较紧俏，如果您打算继续稳健打理，我可以先帮您留意和预留一下～'
    },
    {
      id: 'tpl_3',
      name: '新发产品温和分享',
      content:
        '【称呼】最近好呀～看到这期新上的一款稳健打理产品风格和您平时的配置挺合拍的，不占用您太多时间，先把产品要素卡片发您看看，有兴趣的话随时微信找我聊。'
    },
    {
      id: 'tpl_4',
      name: '客户生日温暖祝福',
      content:
        '【称呼】生日快乐呀🎂✨ 祝您新的一岁顺心舒展、健康常伴！行里这边我也为您准备了一份小小心意，改天有空路过网点或者我顺路时给您带过去～'
    },
    {
      id: 'tpl_5',
      name: '约见面谈温柔确认',
      content:
        '【称呼】您好呀，跟您确认一下我们约好的时间：今天/明天【时间】，贵宾室这边我都提前安排妥当啦，您路上慢行，到了直接微信告诉我就可以～'
    }
  ];

  function createCleanState() {
    return {
      settings: {
        nickname: '',
        theme: 'auto', // 'auto' | 'light' | 'dark'
        eveningHour: 20,
        cleanedSeedV1: true
      },
      tasks: [],
      templates: DEFAULT_TEMPLATES.map((t) => Object.assign({}, t)),
      notes: []
    };
  }

  function createStarterState() {
    const u = SoftDay.utils;
    const today = u.todayStr();
    const nowHour = new Date().getHours();
    const soonHour = Math.min(22, Math.max(9, nowHour + 1));
    const soonTime = u.pad2(soonHour) + ':30';

    return {
      settings: {
        nickname: '',
        theme: 'auto', // 'auto' | 'light' | 'dark'
        eveningHour: 20,
        cleanedSeedV1: true
      },
      tasks: [
        {
          id: 'seed_t1',
          title: '晨会前快速过一遍今日利率与新发产品清单',
          category: 'client_meet',
          date: today,
          time: '09:15',
          isTop3: false,
          status: 'done',
          completedDates: [today],
          tip: '顺便带好新版季度折页',
          script: '',
          isMaturity: false,
          maturityDate: null,
          alertOffsets: [],
          recurrence: 'none',
          createdAt: Date.now() - 3600000
        },
        {
          id: 'seed_t2',
          title: '提醒王姐：180天稳健季享理财产品到期',
          category: 'client_remind',
          date: today,
          time: soonTime,
          isTop3: true,
          status: 'active',
          completedDates: [],
          tip: '王姐平时习惯下午看微信，语气柔和一点先报收益再给续做方案',
          script:
            '王姐您好呀，这几天天气转凉注意保暖～顺便温柔提醒您一下，您之前配置的那笔稳健季享产品快到期啦，今天资金到账后我这边为您预留了同期限的稳健接续方案，您下午方便时我看情况发您对比一下？',
          isMaturity: true,
          maturityDate: today,
          alertOffsets: [3, 0],
          recurrence: 'none',
          createdAt: Date.now() - 3000000
        },
        {
          id: 'seed_t3',
          title: '和张总约在网点贵宾室聊资产配置复盘',
          category: 'client_meet',
          date: today,
          time: '15:30',
          isTop3: true,
          status: 'active',
          completedDates: [],
          tip: '张总喜欢美式少冰，上次聊到孩子准备明年考研，可以顺口关心一下',
          script: '',
          isMaturity: false,
          maturityDate: null,
          alertOffsets: [],
          recurrence: 'none',
          createdAt: Date.now() - 2500000
        },
        {
          id: 'seed_t4',
          title: '和林女士约吃潮汕牛肉火锅',
          category: 'life',
          date: today,
          time: '19:00',
          isTop3: true,
          status: 'active',
          completedDates: [],
          tip: '18:15 记得手机上先拿号，她不吃香菜',
          script: '',
          isMaturity: false,
          maturityDate: null,
          alertOffsets: [],
          recurrence: 'none',
          createdAt: Date.now() - 2000000
        },
        {
          id: 'seed_t5',
          title: '李阿姨三年期大额存单到期跟进',
          category: 'client_remind',
          date: u.addDays(today, 3),
          time: '10:30',
          isTop3: false,
          status: 'active',
          completedDates: [],
          tip: '提前 3 天先打个招呼了解后续用款计划',
          script:
            '李阿姨您好！提前跟您报个信，您那笔大额存单还有 3 天就到期啦。这笔资金您接下来近期有用款安排吗？如果继续稳健打理的话，我提前帮您留好最新额度～',
          isMaturity: true,
          maturityDate: u.addDays(today, 3),
          alertOffsets: [3, 1, 0],
          recurrence: 'none',
          createdAt: Date.now() - 1800000
        },
        {
          id: 'seed_t6',
          title: '周末预约美甲 & 拿干洗店大衣',
          category: 'personal',
          date: u.addDays(today, 1),
          time: '14:00',
          isTop3: false,
          status: 'active',
          completedDates: [],
          tip: '试一下柔和一点的奶杏裸色',
          script: '',
          isMaturity: false,
          maturityDate: null,
          alertOffsets: [],
          recurrence: 'none',
          createdAt: Date.now() - 1500000
        },
        {
          id: 'seed_inbox1',
          title: '整理下周重点客户生日名单并挑小伴手礼',
          category: 'client_remind',
          date: null,
          time: '',
          isTop3: false,
          status: 'inbox',
          completedDates: [],
          tip: '',
          script: '',
          isMaturity: false,
          maturityDate: null,
          alertOffsets: [],
          recurrence: 'none',
          createdAt: Date.now() - 1200000
        },
        {
          id: 'seed_inbox2',
          title: '买一束洋桔梗放客厅餐桌上',
          category: 'life',
          date: null,
          time: '',
          isTop3: false,
          status: 'inbox',
          completedDates: [],
          tip: '',
          script: '',
          isMaturity: false,
          maturityDate: null,
          alertOffsets: [],
          recurrence: 'none',
          createdAt: Date.now() - 900000
        }
      ],
      templates: DEFAULT_TEMPLATES.map((t) => Object.assign({}, t)),
      notes: [
        {
          id: 'seed_n1',
          date: today,
          mood: 'fulfilled',
          text: '今天把几个老客户的到期节点理清楚之后，心里瞬间踏实了好多。原来让人焦虑的不是事情多，而是事情全挤在脑子里没排好队。',
          tags: ['工作复盘', '小感悟'],
          photos: [],
          createdAt: Date.now() - 5400000
        },
        {
          id: 'seed_n2',
          date: u.addDays(today, -1),
          mood: 'happy',
          text: '下班路过街角买了一杯热桂花拿铁，秋天晚风微凉，喝一口整个人都被治愈了。晚上和闺蜜约好周末去吃那家收藏很久的火锅。',
          tags: ['日常碎片', '好心情'],
          photos: [],
          createdAt: Date.now() - 86400000
        }
      ]
    };
  }

  SoftDay.seed = { createCleanState, createStarterState };
})(window);
