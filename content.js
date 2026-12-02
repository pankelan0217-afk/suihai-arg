/* ============================================================
   随海 / THE SHEPHERD AND THE SEA
   In-world documents, locations, and endings.
   All names, institutions, and records are fictional.
   ============================================================ */

(function () {
  'use strict';

  const p = (text) => ({ type: 'p', text });
  const h3 = (text) => ({ type: 'h3', text });
  const h4 = (text) => ({ type: 'h4', text });
  const quote = (text, cite) => ({ type: 'quote', text, cite });
  const note = (text) => ({ type: 'note', text });
  const list = (items, ordered) => ({ type: 'list', items, ordered: !!ordered });
  const table = (head, rows) => ({ type: 'table', head, rows });
  const transcript = (lines) => ({ type: 'transcript', lines });
  const redact = (text, hidden) => ({ type: 'redact', text, hidden });
  const sig = (text) => ({ type: 'sig', text });
  const html = (markup) => ({ type: 'html', html: markup });

  const DOCS = {
    mother_rules: {
      id: 'mother_rules',
      title: '过海口诀',
      en: 'PASSAGE RULES',
      category: '私人记录',
      type: 'note',
      date: '甲辰年 · 少牢前夜',
      source: '沈素云 口述 / 沈屿 记于作业本背面',
      accession: 'S-07-01',
      pages: '1 页',
      status: '原件缺失',
      stamp: '未编目',
      stampClass: 'blue',
      summary: '母亲给出的三句过海口诀。她说，只能记，不能写。',
      body: [
        p('母亲说，随海那天，如果非要出门，就记住三句话。只能记，不能写。我还是写了。'),
        list([
          '潮水第一次退到底时，把最珍贵的东西放在脚边。不要回头看。',
          '如果有人在背后叫你的名字，应一声。应了声，他就知道你不是海里的东西。',
          '看见第二道月光，就朝岸上跑。跑得越快越好。'
        ], true),
        note('她的手指在第三条上停了很久。指甲缝里有一线洗不掉的盐。'),
        p('我问她：你见过第二道月光吗？'),
        p('她没有回答。菜刀落下的声音，盖过了我的问题。')
      ],
      annotations: [
        '为什么是「方向」？她后来只说，她改了一个方向。',
        '第三条的「岸上」两个字，墨迹比其他的深。'
      ]
    },

    friend_note: {
      id: 'friend_note',
      title: '潮汐笔记（残页）',
      en: 'TIDAL NOTEBOOK / FRAGMENT',
      category: '私人记录',
      type: 'note',
      date: '无日期',
      source: '林晚 / 铁皮盒内',
      accession: 'S-07-02',
      pages: '1 页（残）',
      status: '海水浸泡',
      stamp: '关键物证',
      stampClass: '',
      summary: '从林晚床底铁皮盒中取出的笔记残页。纸面有盐渍，边缘被海水泡皱。',
      body: [
        p('第二道月光出现的时候，我按她说的朝岸上跑。'),
        p('岸不在那里。'),
        p('月光是入口。要朝月光里走。别回头。'),
        p('如果你也看见了，不要相信岸。岸是给羊看的。'),
        note('纸页上有盐渍，边缘被海水泡得发皱。页角夹着一小片被磨圆的蓝玻璃。')
      ],
      annotations: [
        '「按她说的」——她是谁？',
        '朝岸上跑 / 朝月光里走。她只改了方向。'
      ]
    },

    cassette: {
      id: 'cassette',
      title: '磁带 A 面（转写）',
      en: 'CASSETTE / SIDE A',
      category: '私人记录',
      type: 'transcript',
      date: '2024 年 6 月',
      source: '林晚的随身听 / 铁皮盒内',
      accession: 'S-07-03',
      pages: '3 分 17 秒',
      status: '磁带受潮',
      summary: '林晚留给沈屿的录音。磁带盒上用圆珠笔写着：给阿屿。',
      body: [
        transcript([
          { ts: '00:00', text: '[海浪声。很近，像贴着话筒。]', cls: 'stage' },
          { ts: '00:12', text: '阿屿，如果你找到这盘带子，说明你也开始问了。' },
          { ts: '00:27', text: '我妈说，随海是给海神看的。可海神为什么不自己来看？' },
          { ts: '00:41', text: '我跟着少牢的队伍走到水边。有人在我背后叫我的名字。' },
          { ts: '00:55', text: '我没有应。' },
          { ts: '01:03', text: '第二道月光出现的时候，我朝岸上跑了。岸不见了。' },
          { ts: '01:20', text: '我现在在另一边。这里很好。好得有点假。' },
          { ts: '01:38', text: '如果你来，别走岸上。朝光里走。' },
          { ts: '01:49', text: '还有，别叫我的名字。你叫了，我可能就回不去了。' },
          { ts: '02:10', text: '[长时间的浪声。远处有人在笑。]', cls: 'stage' },
          { ts: '03:17', text: '[磁带停止]', cls: 'stage' }
        ])
      ],
      annotations: ['磁带盒内侧有一道指甲划痕：『不是月光』。']
    },

    notice: {
      id: 'notice',
      title: '甲辰年少牢告示',
      en: 'MINOR OFFERING NOTICE',
      category: '村志与仪轨',
      type: 'notice',
      date: '甲辰年 八月 初一',
      source: '潮汐村村民委员会 / 随海事务处',
      accession: 'S-07-04',
      pages: '1 张',
      status: '原件张贴',
      stamp: '潮汐村随海事务处',
      stampClass: '',
      summary: '村口公告栏上的少牢告示。红纸被雨水泡软，右下角有被指甲刮掉的痕迹。',
      body: [
        p('兹定于农历八月十七，潮退之时，于老海岸举行少牢之礼。'),
        list([
          '各家各户，须备「最珍」一件，不得以寻常物充数。',
          '孩童啼哭者，以盐拭口，勿使哭声入海。',
          '礼成之前，不得归家；礼成之后，不得回头。',
          '违者，海取之。'
        ], true),
        p('甲辰年八月初一'),
        sig('潮汐村随海事务处'),
        note('告示右下角有一行被指甲刮掉的小字，只剩「……第二次……」。')
      ],
      annotations: ['最珍。母亲会把什么投进去？', '第二次。第二次什么？']
    },

    tourism: {
      id: 'tourism',
      title: '潮汐村 · 随海民俗节',
      en: 'FOLK FESTIVAL FLYER',
      category: '报刊与调查',
      type: 'flyer',
      date: '2024 年 春',
      source: '七里湾镇文旅服务中心',
      accession: 'S-07-05',
      pages: '1 折页',
      status: '印刷品',
      summary: '一张颜色过于鲜艳的旅游宣传单。背面印着夜间安全须知。',
      body: [
        html(`
          <div class="flyer-kicker"><span>七里湾镇文旅服务中心 · 非遗体验季</span><span>免费预约</span></div>
          <div class="flyer-title">潮汐村<br><span>随海民俗节</span></div>
          <div class="flyer-sub">千年海神文化 · 一场与海有关的沉浸式夜游</div>
          <div class="flyer-grid">
            <div class="flyer-box"><strong>看</strong>古老《归潮》舞。领头人着玄端，击鼓三通，重现海神启示。</div>
            <div class="flyer-box"><strong>听</strong>牧羊者讲述第一代领头人的故事。海风、鼓声、潮声，一个都不少。</div>
            <div class="flyer-box"><strong>做</strong>亲手制作祭品，把心愿放进海里。拍照打卡，赠送海盐香囊。</div>
            <div class="flyer-box"><strong>住</strong>海边民宿「听潮居」。夜间观月，含双早。</div>
          </div>
          <div class="flyer-warning"><strong>夜间安全须知</strong><br>请勿靠近礁石；请勿对海面呼喊姓名；如遇第二道月光，请立即返回民宿，不要停留，不要拍照。</div>
          <div class="flyer-bottom">
            <div>
              <div style="font-family:var(--font-mono);font-size:7px;letter-spacing:.1em;color:#2a6a68">预约电话</div>
              <div style="font-family:var(--font-serif);font-size:20px;color:#124f4e">0577 - 000 0000</div>
              <div style="font-size:10px;color:#47706b">潮汐村·老海岸游客中心</div>
            </div>
            <div class="qr" aria-hidden="true"></div>
          </div>
        `),
        note('宣传单是新的。告示是旧的。同一片海。')
      ],
      annotations: ['如遇第二道月光，请立即返回民宿。他们知道。']
    },

    gazetteer: {
      id: 'gazetteer',
      title: '潮汐村志 · 卷三 · 祀海',
      en: 'VILLAGE GAZETTEER',
      category: '村志与仪轨',
      type: 'book',
      date: '清光绪二十三年重修本',
      source: '潮汐村陈氏祠堂藏',
      accession: 'S-07-06',
      pages: '第 41–43 页',
      status: '虫蛀 / 缺页',
      stamp: '祠藏',
      stampClass: 'blue',
      summary: '村志中关于随海的条目。嘉庆十九年之后，太牢一节被整页撕去。',
      body: [
        h3('祀海'),
        p('潮汐村，居东海之岬，居民以渔为业。村有祀，曰随海，岁再举。春曰少牢，秋曰太牢。'),
        p('少牢用少，太牢用大。所投之物，必为投者所珍。礼毕，海晏。风雨不至，鱼盐丰饶。'),
        quote('海不扬波，羊不越栏。', '《归潮》舞辞'),
        p('按：嘉庆十九年，太牢罢，独存少牢。父老讳言其故。'),
        p('又按：卷轴藏于祠堂，非领头人不得观。观者，代代一人。'),
        note('书页间夹着一根干枯的海草。页边有人用铅笔写了一个「羊」字，又涂掉了。')
      ],
      annotations: ['太牢为什么被删掉了？', '「观者，代代一人。」']
    },

    ritual_manual: {
      id: 'ritual_manual',
      title: '随海仪注 · 少牢',
      en: 'RITUAL MANUAL',
      category: '村志与仪轨',
      type: 'book',
      date: '祠藏抄本 / 年代不详',
      source: '潮汐村陈氏祠堂',
      accession: 'S-07-07',
      pages: '第 7–9 页',
      status: '残缺 / 墨涂',
      stamp: '祠藏',
      stampClass: 'blue',
      summary: '少牢仪式的步骤。第五项被墨涂去，最后一行被剪掉。',
      body: [
        p('一、领头人沐浴更衣，服玄端，执玉圭。'),
        p('二、陈祭于岸，击鼓三通。'),
        p('三、领头人舞《归潮》，口中诵曰：「海不扬波，羊不越栏。」'),
        p('四、村民依次投祭。祭品离手，不可回顾。'),
        p('五、若海面现第二光，领头人闭目，诵'),
        redact('████████████████', '若祭品不足，以人代之。以知海者先。'),
        p('六、礼成。'),
        p('抄本最后一行被人剪掉了。纸茬很新。'),
        note('被墨涂去的那一行，墨迹下面还能摸到笔画的凹痕。')
      ],
      annotations: ['「知海者」先。林晚算知海者吗？', '最后一行被剪掉了。剪的人不想让谁看见？']
    },

    ledger: {
      id: 'ledger',
      title: '随海献祭簿（近二十年）',
      en: 'OFFERING LEDGER',
      category: '村志与仪轨',
      type: 'ledger',
      date: '2004–2024',
      source: '潮汐村陈氏祠堂',
      accession: 'S-07-08',
      pages: '未编页',
      status: '水渍 / 缺页',
      stamp: '祠藏',
      stampClass: '',
      summary: '祠堂供桌下的献祭簿。每一笔「未投」都被人用指甲划了一下。',
      body: [
        table(
          ['年份', '投祭者', '祭品', '仪式', '备注'],
          [
            ['甲辰', '沈屿', '一只贝壳', '少牢', '未投'],
            ['甲辰', '林晚', '录音带', '少牢', '未投'],
            ['癸卯', '沈素云', '结婚戒指', '少牢', '未投'],
            ['壬寅', '陈守潮', '海神卷轴', '太牢', '不投 / 私祭'],
            ['辛丑', '周阿婆', '亡夫骨灰', '少牢', '已投'],
            ['庚子', '陈小满', '一只小熊', '少牢', '已投'],
            ['己亥', '林建国', '渔船执照', '太牢', '已投'],
            ['丁酉', '沈屿', '布老虎', '少牢', '已投']
          ]
        ),
        note('「未投」是什么意思？'),
        p('簿子最后几页被撕掉了。剩下的纸根上，能看见一个「陈」字。')
      ],
      annotations: ['林晚的祭品是一盘录音带。她把自己录进去了。', '沈屿的布老虎。那年他十岁。']
    },

    newspaper: {
      id: 'newspaper',
      title: '十七人夜出未归 七里湾海面只余空船',
      en: 'EAST SEA DAILY / 1958',
      category: '报刊与调查',
      type: 'news',
      date: '1958 年 9 月 14 日',
      source: '《东海日报》第三版',
      accession: 'S-07-09',
      pages: '1 版',
      status: '微缩胶片',
      summary: '1958 年潮汐村十七人集体失踪的旧报纸。唯一生还者当年九岁。',
      body: [
        html(`
          <div class="doc-news-head">
            <div class="paper-name">东海日报</div>
            <div class="paper-meta"><span>1958 年 9 月 14 日 · 星期日</span><span>第三版 · 沿海新闻</span><span>零售价 2 分</span></div>
            <div class="headline">十七人夜出未归<br>七里湾海面只余空船</div>
            <div class="subhead">唯一生还者称看见「第二道月光」 · 调查组认定为群体性癔症</div>
          </div>
          <div class="news-cols">
            <p>本报讯 9 月 12 日夜，七里湾公社潮汐村十七名社员集体驾船出海，至今未归。次晨，搜救人员在村外海面发现空船三艘，船桨整齐，网具未动。</p>
            <p>据参与搜救的渔民回忆，当夜海面异常平静，月光很亮，远处似有第二道月光从水下升起。搜救艇靠近时，海面又恢复如常。</p>
            <p>唯一生还者、时年九岁的陈某某称，当夜曾听见有人在海面叫他的名字。他没有应声，躲在船舱里睡了一夜。次晨醒来，船已搁浅在村口。</p>
            <p>调查组认为，此系群体性癔症，与当地「随海」旧俗有关。有关部门已组织工作组进村，开展科学普及与思想教育。</p>
            <p>又讯：潮汐村已于日前恢复生产，村民情绪稳定。村支书表示，将积极配合调查，破除封建迷信。</p>
            <p>（本报实习记者 陆行舟）</p>
          </div>
        `),
        html(`
          <figure class="doc-figure">
            <svg viewBox="0 0 700 320" role="img" aria-label="1958 年海面空船的黑白照片">
              <defs>
                <linearGradient id="npSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b4a3"/><stop offset="1" stop-color="#4f5450"/></linearGradient>
                <linearGradient id="npSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#59615b"/><stop offset="1" stop-color="#232927"/></linearGradient>
              </defs>
              <rect width="700" height="320" fill="#8f8b7e"/>
              <rect y="0" width="700" height="180" fill="url(#npSky)"/>
              <rect y="180" width="700" height="140" fill="url(#npSea)"/>
              <circle cx="540" cy="76" r="34" fill="#ded8c2" opacity=".55"/>
              <path d="M0 180 Q120 168 240 180 T480 178 T700 182 V320 H0Z" fill="#3d4743" opacity=".7"/>
              <g fill="#1c211f" opacity=".92">
                <path d="M130 235 l38 -16 l10 28 l-44 8z"/><path d="M210 260 l42 -20 l12 24 l-46 12z"/><path d="M330 238 l36 -14 l8 26 l-40 8z"/><path d="M450 272 l46 -22 l12 26 l-50 12z"/>
                <path d="M130 235 l4 12 M168 219 l4 14 M210 260 l4 12 M252 240 l4 12 M330 238 l4 12 M366 224 l4 12 M450 272 l4 12 M496 250 l4 12" stroke="#1c211f" stroke-width="2"/>
              </g>
              <g stroke="#c9c3b0" stroke-width="1" opacity=".3"><path d="M0 210 H700 M0 240 H700 M0 270 H700 M0 300 H700"/></g>
              <text x="20" y="300" fill="#d6d0bd" font-size="11" font-family="monospace" opacity=".7">1958.09.13 / 七里湾</text>
            </svg>
            <figcaption>1958 年 9 月 13 日，七里湾海面。照片中的空船后来不知去向。图 / 东海日报资料室</figcaption>
          </figure>
        `),
        note('九岁的陈某某。陈守潮？')
      ],
      annotations: ['十七个人。十七艘船。海面只找回三艘。', '「第二道月光」第一次出现在官方记录里。']
    },

    survey: {
      id: 'survey',
      title: '东海近岸海洋调查简报（节选）',
      en: 'HYDROGRAPHIC SURVEY / 1997',
      category: '报刊与调查',
      type: 'report',
      date: '1997 年 9 月',
      source: '七里湾海洋环境监测站',
      accession: 'S-07-10',
      pages: '第 12–14 页',
      status: '内部资料 / 缺签名',
      stamp: '内部',
      stampClass: 'blue',
      summary: '1997 年的一次声呐测量，在海床下发现了一个与海岸线平行的弧形反射面。',
      body: [
        h4('调查区域'),
        p('北纬 31°17′，东经 122°04′，潮汐村外海。'),
        h4('异常记录'),
        p('9 月 8 日，回声测深仪记录到海床下约 42 米处存在一连续反射面。'),
        p('反射面呈弧形，半径约 3.2 公里，走向与村庄海岸线平行。'),
        p('9 月 9 日，第二次测量结果相同。反射面内侧存在规则空腔，空腔内为海水。'),
        h4('初步结论'),
        p('疑为古海湾沉积层。建议暂缓公布，以免影响当地民俗旅游开发。'),
        note('手写批注：不是沉积层。像另一片海。'),
        p('签名栏被撕掉了。'),
        quote('海床下面还有海。', '调查员手记，未署名')
      ],
      annotations: ['弧形。半径 3.2 公里。和海岸线平行。', '空腔里面是海水。那空腔外面是什么？']
    },

    radio: {
      id: 'radio',
      title: '海岸电台通话记录',
      en: 'RADIO TRANSCRIPT / 2003',
      category: '报刊与调查',
      type: 'transcript',
      date: '2003 年 11 月 3 日',
      source: '七里湾海事站 / 频道 16',
      accession: 'S-07-11',
      pages: '1 份',
      status: '录音转写',
      summary: '2003 年一次海岸电台通话。录音在 22:47 中断，搜救记录为「无人员踪迹」。',
      body: [
        transcript([
          { ts: '22:41', text: '潮汐村，潮汐村，这里是七里湾海事。请回答。' },
          { ts: '22:42', text: '[海浪声] ……我们在月光里。', cls: 'warn' },
          { ts: '22:43', text: '请报告你的位置。' },
          { ts: '22:44', text: '位置没有用。你们不要上岸。' },
          { ts: '22:45', text: '重复，第二道月光不是月光。' },
          { ts: '22:46', text: '[尖叫] 别叫我的名字——' },
          { ts: '22:47', text: '[静默]', cls: 'stage' },
          { ts: '22:58', text: '搜救艇到达时，海面平静，无人员踪迹。' }
        ]),
        note('同一片海。同一句话。')
      ],
      annotations: ['「不要上岸」——和妈妈的「朝岸上跑」正好相反。']
    },

    medical: {
      id: 'medical',
      title: '门诊病历（复印件）',
      en: 'MEDICAL RECORD',
      category: '私人记录',
      type: 'memo',
      date: '2019 年 6 月 17 日',
      source: '七里湾镇卫生院 / 精神科',
      accession: 'S-07-12',
      pages: '2 页',
      status: '复印件',
      stamp: '精神科',
      stampClass: 'blue',
      summary: '沈素云的门诊病历。她反复梦见孩子向海里走，却又要求医生不要让孩子看月亮。',
      body: [
        h4('基本信息'),
        p('姓名：沈素云　性别：女　年龄：42　职业：渔民'),
        h4('主诉'),
        p('反复梦见孩子向海里走，醒后心悸。'),
        h4('现病史'),
        p('患者称其子多次在夜间独自前往海边，被其找回。患者否认「随海」存在，但又要求医生「不要让孩子看月亮」。'),
        p('患者情绪紧张，言语重复，拒绝详细解释。'),
        h4('诊断'),
        p('焦虑状态；建议转诊。'),
        h4('医嘱'),
        p('家属陪同；避免接触海岸环境；必要时服药。'),
        note('她没有病。她只是知道。'),
        p('病历最后一行被撕掉了，只剩下一个「羊」字。')
      ],
      annotations: ['她要求医生不要让孩子看月亮。', '「羊」字。她写这个字的时候，手在抖吗？']
    },

    child_essay: {
      id: 'child_essay',
      title: '我的家乡',
      en: 'SCHOOL ESSAY',
      category: '私人记录',
      type: 'school',
      date: '2016 年 秋',
      source: '潮汐村小学 / 三年级 沈屿',
      accession: 'S-07-13',
      pages: '1 页',
      status: '作业本',
      summary: '沈屿三年级时的作文。老师在红笔批注里写：中心思想不明确，重写。',
      body: [
        html(`
          <div class="school-head"><span>潮汐村小学 · 三年级</span><span>姓名：沈屿　得分：62</span></div>
          <div class="doc-title" style="font-size:30px;margin-top:14px">我的家乡</div>
        `),
        p('我的家乡有一片海。海很蓝，也很安静。'),
        p('每年，村里的人都会把最好的东西放进海里。妈妈说，这是给海神的礼物。'),
        p('我问妈妈，海神长什么样。妈妈说，海神没有脸。'),
        p('我梦见海神把全村的人都带走了。他们走的时候都在笑。'),
        p('老师说，我的作文跑题了。'),
        html('<div class="teacher">中心思想不明确，重写。<br><span style="font-size:12px">—— 王老师</span></div>')
      ],
      annotations: ['「海神没有脸。」', '「他们走的时候都在笑。」']
    },

    sermon: {
      id: 'sermon',
      title: '领头人布道（录音带 B 面）',
      en: 'SHEPHERD\'S SERMON',
      category: '村志与仪轨',
      type: 'transcript',
      date: '未标注',
      source: '祠堂旧录音机 / 磁带 B 面',
      accession: 'S-07-14',
      pages: '2 分 31 秒',
      status: '磁带受潮',
      stamp: '祠藏',
      stampClass: '',
      summary: '陈守潮的布道录音。在录音结束前，他说了一句不像布道的话。',
      body: [
        transcript([
          { ts: '00:00', text: '随海，源于古老海神的启示。' },
          { ts: '00:18', text: '远古之时，有村民因好奇踏入大海……' },
          { ts: '01:02', text: '巨浪如高墙拔地而起，将人吞噬。海面复归平静。' },
          { ts: '01:40', text: '得卷轴者，便是第一代领头人，我们称其为牧羊者。' },
          { ts: '02:11', text: '[翻页声]', cls: 'stage' },
          { ts: '02:20', text: '[声音忽然压低] 羊只需要两样东西：草料，和栅栏。', cls: 'warn' },
          { ts: '02:26', text: '不要给他们地图。', cls: 'warn' },
          { ts: '02:31', text: '[录音停止]', cls: 'stage' }
        ]),
        note('这不是布道。这是说给他自己听的。')
      ],
      annotations: ['羊只需要草料和栅栏。', '不要给他们地图。可他给了我们一张。']
    },

    manuscript: {
      id: 'manuscript',
      title: '第一代牧羊者手记（残页）',
      en: 'THE FIRST SHEPHERD',
      category: '村志与仪轨',
      type: 'manuscript',
      date: '无年代',
      source: '陈氏祠堂 / 神龛暗格',
      accession: 'S-07-15',
      pages: '1 页（残）',
      status: '纸已脆化',
      stamp: '祠藏',
      stampClass: 'blue',
      summary: '藏在神龛暗格里的手记残页。字迹很旧，纸一碰就掉屑。',
      body: [
        p('余越海而归，见岸上灯火，忽大哭。'),
        p('海非海，岸非岸。余以一卷，易一村之眠。'),
        p('后世勿学我。'),
        sig('—— 渡，绝笔。'),
        note('纸背还有一行小字：「每片海都有一个牧羊者。」')
      ],
      annotations: ['渡。陈渡。', '每片海都有一个牧羊者。那这片海的牧羊者是谁？']
    },

    rubbing: {
      id: 'rubbing',
      title: '海神卷轴拓片',
      en: 'RUBBING OF THE SCROLL',
      category: '村志与仪轨',
      type: 'rubbing',
      date: '年代不详',
      source: '陈氏祠堂 / 神龛下木匣',
      accession: 'S-07-16',
      pages: '1 张',
      status: '原件不存',
      stamp: '祠藏',
      stampClass: '',
      summary: '海神卷轴的拓片。前六行是不可识读的神文，第七行是倒写的汉字。',
      body: [
        html(`
          <div style="font-family:var(--font-mono);font-size:8px;letter-spacing:.12em;color:#7d6a50;text-align:center">海 神 卷 轴 · 拓 片</div>
          <div class="glyph-row"><span>◈</span><span>⌇</span><span>◉</span><span>☵</span><span>△</span><span>⊹</span><span>☰</span></div>
          <div class="glyph-row" style="opacity:.55"><span>☰</span><span>◬</span><span>⌾</span><span>☵</span><span>✕</span><span>◈</span><span>⌇</span></div>
          <div class="glyph-row" style="opacity:.4"><span>⊹</span><span>◉</span><span>☰</span><span>△</span><span>⌇</span><span>☵</span><span>◈</span></div>
          <div class="back-note">回　去</div>
        `),
        p('拓片共七行。前六行为神文，不可识。第七行是倒写的汉字。'),
        p('把纸翻过来，从背面读：「回 去」。'),
        p('拓片右下角有一枚指纹，和一枚被磨掉的印章。印章残文：「陈」。'),
        note('背面有铅笔字：「他叫陈渡。」')
      ],
      annotations: ['第七行不是神文。是倒写的汉字。', '陈渡。第一代牧羊者。']
    },

    tide_table: {
      id: 'tide_table',
      title: '潮汐表（手抄）',
      en: 'TIDE TABLE',
      category: '报刊与调查',
      type: 'table',
      date: '1997–2003',
      source: '旧码头潮位站',
      accession: 'S-07-17',
      pages: '1 张',
      status: '水渍 / 缺角',
      summary: '旧码头墙上的手抄潮汐表。少牢之夜被红笔圈了很多次。',
      body: [
        table(
          ['日期', '涨潮', '退潮', '备注'],
          [
            ['9 月 12 日', '18:40', '23:10', '少牢'],
            ['9 月 13 日', '06:20', '12:05', '第二道月光'],
            ['9 月 14 日', '19:15', '23:40', '—'],
            ['11 月 3 日', '21:50', '02:30', '少牢 / 海面异常'],
            ['11 月 4 日', '08:05', '14:20', '搜救']
          ]
        ),
        note('第二道月光只出现在少牢之夜。月落在海面，第二道光从水下升起。'),
        p('注：见光后，勿走岸。走岸者，回村；走光者，不归。'),
        note('走光者，不归。可林晚回来了。')
      ],
      annotations: ['「走岸者，回村；走光者，不归。」', '林晚回来了。她是从哪一边回来的？']
    },

    field_notes: {
      id: 'field_notes',
      title: '田野调查笔记（未署名）',
      en: 'FIELD NOTES',
      category: '异闻与旁证',
      type: 'memo',
      date: '2024 年 10 月',
      source: '旧码头防水袋',
      accession: 'S-07-18',
      pages: '4 页',
      status: '原件',
      summary: '一位未署名调查员留在旧码头的笔记。里面记录了五尊石像的位置。',
      body: [
        p('村民对「随海」的回答高度一致，像背课文。问到最后，他们会说同一句话：「海不会错。」'),
        p('祠堂里有五尊非本地风格的小石像。材质像海底玄武岩，表面有触须纹。'),
        list([
          '第一尊：灶间碗柜顶。',
          '第二尊：林晚家窗台。',
          '第三尊：公告栏背面。',
          '第四尊：祠堂香灰里。',
          '第五尊：没有固定位置。它只在有人找齐前四尊之后，出现在海岸。'
        ], true),
        p('不要捡第五尊。'),
        note('如果你已经捡了四尊，把它放回去。')
      ],
      annotations: ['五尊石像。第五尊会自己出现。', '「不要捡第五尊。」']
    },

    missing_list: {
      id: 'missing_list',
      title: '潮汐村失踪人口登记（摘录）',
      en: 'MISSING PERSONS',
      category: '异闻与旁证',
      type: 'list',
      date: '1980–2024',
      source: '潮汐村村民委员会',
      accession: 'S-07-19',
      pages: '2 页',
      status: '复印件',
      stamp: '村委会',
      stampClass: 'blue',
      summary: '村委会的失踪人口登记。最后一行是后来加上去的，墨迹和其他行不一样。',
      body: [
        table(
          ['姓名', '日期', '年龄', '备注'],
          [
            ['陈守潮', '1958-09-12', '9', '唯一生还者'],
            ['林建国', '2004-10-02', '38', '出海未归'],
            ['周阿婆', '2011-04-18', '67', '投海 / 未举行随海礼'],
            ['沈素云', '2019-06-17', '42', '就诊后离家三日 / 已归'],
            ['林晚', '2024-06-05', '17', '自行入海 / 未举行随海礼'],
            ['沈屿', '2024-10-04', '17', '—']
          ]
        ),
        note('最后一行是后来加上去的。墨迹还没干。'),
        p('登记表最下方有一行小字：「海取之，不入册。」')
      ],
      annotations: ['沈屿。2024-10-04。那就是今天。', '「海取之，不入册。」那这份册子是谁记的？']
    },

    friend_photo: {
      id: 'friend_photo',
      title: '林晚的最后一张照片',
      en: 'LAST PHOTOGRAPH',
      category: '私人记录',
      type: 'photo',
      date: '2024 年 6 月 4 日',
      source: '林晚奶奶的手机 / 打印件',
      accession: 'S-07-20',
      pages: '1 张',
      status: '打印件',
      summary: '林晚失踪前一晚的照片。奶奶说，那天晚上只有一个月亮。',
      body: [
        html(`
          <figure class="doc-photo">
            <div class="photo-frame">
              <svg viewBox="0 0 640 420" role="img" aria-label="夜晚海边，一个女孩站在水边，天上有两个月亮">
                <defs>
                  <linearGradient id="phSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2026"/><stop offset=".55" stop-color="#17484b"/><stop offset="1" stop-color="#071416"/></linearGradient>
                  <radialGradient id="phMoon"><stop offset="0" stop-color="#f4ecd6"/><stop offset=".55" stop-color="#d9d0b7"/><stop offset="1" stop-color="#b9ae91"/></radialGradient>
                  <filter id="phBlur"><feGaussianBlur stdDeviation="14"/></filter>
                </defs>
                <rect width="640" height="420" fill="url(#phSky)"/>
                <circle cx="448" cy="118" r="38" fill="url(#phMoon)"/><circle cx="448" cy="118" r="48" fill="#f4ecd6" opacity=".18" filter="url(#phBlur)"/>
                <circle cx="448" cy="118" r="34" fill="none" stroke="#e8dfc8" stroke-width="1" opacity=".4"/>
                <circle cx="190" cy="86" r="16" fill="#e8dfc8" opacity=".38"/>
                <path d="M0 300 Q120 282 240 300 T480 296 T640 304 V420 H0Z" fill="#071416"/>
                <path d="M0 320 Q120 306 240 320 T480 316 T640 324" fill="none" stroke="#7da39a" stroke-width="2" opacity=".35"/>
                <path d="M0 344 Q120 330 240 344 T480 340 T640 348" fill="none" stroke="#7da39a" stroke-width="2" opacity=".2"/>
                <path d="M320 300 C315 270 316 245 323 225 C330 245 331 270 326 300Z" fill="#1a2422"/>
                <circle cx="324" cy="210" r="10" fill="#1a2422"/>
                <path d="M324 220 C306 232 300 254 302 276 M324 220 C342 232 348 254 346 276" stroke="#1a2422" stroke-width="6" fill="none" stroke-linecap="round"/>
                <path d="M302 276 L298 300 M346 276 L350 300" stroke="#1a2422" stroke-width="5" stroke-linecap="round"/>
                <circle cx="324" cy="208" r="24" fill="#d9d0b7" opacity=".08" filter="url(#phBlur)"/>
                <g opacity=".22" stroke="#d9d0b7"><path d="M500 30 l20 20 M520 30 l-20 20"/><path d="M80 360 l14 14 M94 360 l-14 14"/></g>
                <text x="22" y="396" fill="#cfc7b4" font-size="11" font-family="monospace" opacity=".6">2024.06.04 / 21:48</text>
              </svg>
            </div>
            <figcaption class="photo-caption">她说，这张照片里有两个月亮。奶奶说，那天晚上只有一个月亮。</figcaption>
          </figure>
        `),
        p('照片是用一台旧手机拍的，像素很低。林晚站在水边，背对着镜头。'),
        p('如果你仔细看，会发现她的脚没有踩在沙子上。')
      ],
      annotations: ['两个月亮。一个是真的，一个是？', '她的脚没有踩在沙子上。']
    }
  };

  const DOC_ORDER = [
    'mother_rules', 'friend_note', 'cassette',
    'notice', 'gazetteer', 'ritual_manual', 'ledger', 'sermon', 'manuscript', 'rubbing',
    'newspaper', 'survey', 'radio', 'tide_table',
    'medical', 'child_essay', 'friend_photo',
    'field_notes', 'missing_list',
    'tourism'
  ];

  const RULES = [
    { no: '01', text: '潮水第一次退到底时，把最珍贵的东西放在脚边。不要回头看。' },
    { no: '02', text: '如果有人在背后叫你的名字，应一声。应了声，他就知道你不是海里的东西。' },
    { no: '03', text: '看见第二道月光，就朝岸上跑。跑得越快越好。' }
  ];

  const LOCATIONS = {
    home: {
      id: 'home',
      index: '01',
      name: '家',
      sub: '灶间 · 你的房间',
      en: 'THE HOUSE',
      art: 'home',
      intro: '油烟、蒸汽、菜刀声。这里一切都和从前一样。母亲背对着门，站在砧板前。她切菜的声音很稳，像在数一种只有她听得见的节拍。',
      caption: '潮汐村 · 望潮路 7 号 / 傍晚',
      spots: [
        {
          id: 'mother',
          label: '母亲',
          kind: 'talk',
          x: 27,
          y: 54,
          desc: '她在切菜。刀没有停。',
          listDesc: '问她关于随海的事'
        },
        {
          id: 'drawer',
          label: '灶台抽屉',
          kind: 'doc',
          doc: 'medical',
          x: 51,
          y: 66,
          desc: '抽屉里有一叠用橡皮筋捆着的纸。',
          listDesc: '翻找母亲的旧病历'
        },
        {
          id: 'books',
          label: '碗柜顶层',
          kind: 'doc',
          doc: 'gazetteer',
          x: 78,
          y: 31,
          desc: '一本被油烟熏黄的书，压在几只缺口的碗下面。',
          listDesc: '取下那本旧村志'
        },
        {
          id: 'desk',
          label: '你的书桌',
          kind: 'doc',
          doc: 'child_essay',
          x: 13,
          y: 77,
          desc: '作业本还摊在桌上。你三年级时的字，歪歪扭扭。',
          listDesc: '翻开旧作业本'
        },
        {
          id: 'match',
          label: '灶台边的火柴',
          kind: 'item',
          flag: 'hasMatch',
          x: 64,
          y: 70,
          desc: '一盒受潮的火柴。你把它放进口袋。',
          listDesc: '拿走一盒受潮的火柴'
        },
        {
          id: 'idol-home',
          label: '碗柜顶上的湿石头',
          kind: 'idol',
          idol: 'home',
          x: 90,
          y: 27,
          hidden: true
        }
      ]
    },

    friend: {
      id: 'friend',
      index: '02',
      name: '林晚家',
      sub: '她的房间',
      en: 'LIN WAN\'S ROOM',
      art: 'friend',
      intro: '她奶奶给你开了门，什么也没问。房间里有一股晒过太阳的咸味。床底有一只铁皮盒，书桌上落了一层薄灰。',
      caption: '潮汐村 · 林宅 / 林晚离开后的第 103 天',
      spots: [
        {
          id: 'tin',
          label: '床底的铁皮盒',
          kind: 'doc',
          doc: 'friend_note',
          x: 33,
          y: 68,
          desc: '铁皮盒的锁扣坏了。里面有一盘磁带、一张泡皱的纸，还有一枚蓝玻璃。',
          listDesc: '拖出床底的铁皮盒'
        },
        {
          id: 'desk',
          label: '书桌',
          kind: 'doc',
          doc: 'cassette',
          x: 67,
          y: 61,
          desc: '一台旧随身听。磁带还在里面。',
          listDesc: '按下随身听的播放键'
        },
        {
          id: 'photo',
          label: '墙上的照片',
          kind: 'doc',
          doc: 'friend_photo',
          x: 82,
          y: 36,
          desc: '一张用图钉钉在墙上的照片。林晚站在水边，背对着镜头。',
          listDesc: '取下墙上的照片'
        },
        {
          id: 'window',
          label: '窗台',
          kind: 'idol',
          idol: 'friend',
          x: 91,
          y: 52,
          hidden: true
        }
      ]
    },

    notice: {
      id: 'notice',
      index: '03',
      name: '村口',
      sub: '公告栏',
      en: 'THE NOTICE BOARD',
      art: 'notice',
      intro: '雨水把告示泡软了。红纸上的字像在渗血。公告栏背后是望潮路，通往镇上的路已经被潮水淹了一半。',
      caption: '潮汐村 · 望潮路口 / 雨',
      spots: [
        {
          id: 'notice',
          label: '随海告示',
          kind: 'doc',
          doc: 'notice',
          x: 41,
          y: 36,
          desc: '一张红纸。落款是「潮汐村随海事务处」。',
          listDesc: '读少牢告示'
        },
        {
          id: 'flyer',
          label: '民俗节宣传单',
          kind: 'doc',
          doc: 'tourism',
          x: 62,
          y: 45,
          desc: '一张颜色很新的宣传单，被雨水打湿了边角。',
          listDesc: '撕下旅游宣传单'
        },
        {
          id: 'missing',
          label: '失踪人口登记',
          kind: 'doc',
          doc: 'missing_list',
          x: 73,
          y: 58,
          desc: '一张盖了村委会公章的登记表。最后一行是手写的。',
          listDesc: '查看失踪人口登记'
        },
        {
          id: 'idol-notice',
          label: '寻人启事背后的墙缝',
          kind: 'idol',
          idol: 'notice',
          x: 18,
          y: 72,
          hidden: true
        }
      ]
    },

    shrine: {
      id: 'shrine',
      index: '04',
      name: '陈氏祠堂',
      sub: '内室',
      en: 'THE ANCESTRAL HALL',
      art: 'shrine',
      intro: '祠堂的门虚掩着。香灰是温的，可今天没有人来上香。神龛下的木匣上有一层新擦过的痕迹。',
      caption: '潮汐村 · 陈氏祠堂 / 无人',
      spots: [
        {
          id: 'altar',
          label: '供桌上的仪注',
          kind: 'doc',
          doc: 'ritual_manual',
          x: 49,
          y: 53,
          desc: '一本摊开的抄本。第五项被墨涂掉了。',
          listDesc: '翻阅随海仪注'
        },
        {
          id: 'ledger',
          label: '献祭簿',
          kind: 'doc',
          doc: 'ledger',
          x: 30,
          y: 65,
          desc: '供桌下压着一本厚簿子，纸页被水汽泡得发胀。',
          listDesc: '翻开献祭簿'
        },
        {
          id: 'box',
          label: '神龛下的木匣',
          kind: 'doc',
          doc: 'rubbing',
          x: 68,
          y: 53,
          desc: '木匣里是一张拓片。背面有铅笔字。',
          listDesc: '打开神龛下的木匣'
        },
        {
          id: 'secret',
          label: '木匣后的暗格',
          kind: 'doc',
          doc: 'manuscript',
          requires: 'hasRubbing',
          x: 57,
          y: 73,
          desc: '木匣背面有一个暗格。你按拓片上的「渡」字推开它。',
          listDesc: '摸索木匣后的暗格'
        },
        {
          id: 'tape',
          label: '旧录音机',
          kind: 'doc',
          doc: 'sermon',
          x: 79,
          y: 66,
          desc: '一台落满香灰的录音机。B 面还停在半路。',
          listDesc: '按下录音机的播放键'
        },
        {
          id: 'idol-shrine',
          label: '香灰里的硬物',
          kind: 'idol',
          idol: 'shrine',
          x: 14,
          y: 42,
          hidden: true
        }
      ]
    },

    dock: {
      id: 'dock',
      index: '05',
      name: '旧码头',
      sub: '潮位站',
      en: 'THE OLD PIER',
      art: 'dock',
      intro: '码头已经废弃了。铁皮屋里有一台还在响的电台，电流声里夹着很远的浪。墙上钉着一张手抄潮汐表。',
      caption: '潮汐村 · 旧码头 / 雾',
      spots: [
        {
          id: 'radio',
          label: '无线电',
          kind: 'doc',
          doc: 'radio',
          x: 31,
          y: 55,
          desc: '电台的指示灯还亮着。频率停在 16 频道。',
          listDesc: '听海岸电台的通话记录'
        },
        {
          id: 'cabinet',
          label: '铁皮柜',
          kind: 'doc',
          doc: 'survey',
          x: 55,
          y: 63,
          desc: '柜门锈死了。你用一块石头砸开了它。',
          listDesc: '撬开锈死的铁皮柜'
        },
        {
          id: 'crate',
          label: '潮湿的木箱',
          kind: 'doc',
          doc: 'newspaper',
          x: 72,
          y: 68,
          desc: '木箱里垫着一张 1958 年的旧报纸。',
          listDesc: '翻看木箱里的旧报纸'
        },
        {
          id: 'tide',
          label: '潮汐表',
          kind: 'doc',
          doc: 'tide_table',
          x: 43,
          y: 35,
          desc: '手抄的潮汐表。少牢之夜被红笔圈了很多次。',
          listDesc: '查看墙上的潮汐表'
        },
        {
          id: 'bag',
          label: '防水袋',
          kind: 'doc',
          doc: 'field_notes',
          x: 83,
          y: 75,
          desc: '一只用胶带缠了三层的防水袋。里面是几页笔记。',
          listDesc: '拆开防水袋'
        }
      ]
    },

    beach: {
      id: 'beach',
      index: '06',
      name: '老海岸',
      sub: '月光下',
      en: 'THE OLD SHORE',
      art: 'beach',
      intro: '海面很平。平得不像海。月光落在水上，像一条没有尽头的路。你看见远处有一个人影，背对着你，站在水边。',
      caption: '潮汐村 · 老海岸 / 少牢前夜',
      spots: [
        {
          id: 'bottle',
          label: '礁石间的玻璃瓶',
          kind: 'doc',
          doc: 'newspaper',
          x: 22,
          y: 74,
          desc: '一只被海草缠住的玻璃瓶。瓶口用蜡封着。',
          listDesc: '捡起礁石间的玻璃瓶'
        },
        {
          id: 'figure',
          label: '远处的身影',
          kind: 'action',
          action: 'figure',
          x: 55,
          y: 47,
          desc: '她背对着你。肩膀一耸一耸，像在哭，又像在笑。',
          listDesc: '凝视远处的身影'
        },
        {
          id: 'waterline',
          label: '水线',
          kind: 'action',
          action: 'waterline',
          x: 74,
          y: 67,
          desc: '潮水退去的地方，沙子里埋着一些东西。',
          listDesc: '沿着水线走'
        },
        {
          id: 'idol-beach',
          label: '水线尽头的石像',
          kind: 'idol',
          idol: 'beach',
          x: 84,
          y: 56,
          hidden: true,
          condition: 'fourIdols'
        }
      ]
    }
  };

  const ENDINGS = {
    shore: {
      id: 'shore',
      no: '01',
      title: '归岸',
      en: 'THE SHORE',
      type: '普通结局',
      quote: '你安全地留在了岸上。第二天，母亲照常切菜。你听见海在很远的地方叫你的名字。你没有应。',
      body: [
        p('你转身朝岸上跑。身后，月光像一扇门缓缓合上。'),
        p('你摔在沙滩上，嘴里全是盐。母亲站在不远处，手里还攥着那张折成四折的纸。她没有问你看见了什么，只把外套披在你肩上。'),
        quote('「回家吧。」她说。'),
        p('第二天，她照常切菜。笃。笃。笃。你没有再问。'),
        p('那张纸被她扔进了灶膛。火很旺。你听见海在很远的地方，叫了你的名字。'),
        p('你没有应。')
      ],
      hint: '在比对中选对那条被改过的口诀，然后听母亲的话。'
    },
    sheep: {
      id: 'sheep',
      no: '02',
      title: '羊',
      en: 'THE SHEEP',
      type: '坏结局',
      quote: '你低下头，把口袋里那枚贝壳放进竹篮。你忽然觉得很困。',
      body: [
        p('你没有走向海。你低下头，把口袋里那枚贝壳放进竹篮。'),
        p('领头人的声音从你头顶飘过去。你忽然觉得很困。'),
        p('第二天，母亲照常切菜。你坐在门口，看见一个孩子抱着小熊哭。你听见自己说：「每年都这样。」'),
        p('你不再记得朋友的名字。'),
        p('海很平静。像一面没有人照过的镜子。')
      ],
      hint: '在少牢之夜留在人群里，或始终不去看那条被改过的口诀。'
    },
    light: {
      id: 'light',
      no: '03',
      title: '留在光里',
      en: 'STAY IN THE LIGHT',
      type: '沉溺结局',
      quote: '你留了下来。这里很好。好得有点假。',
      body: [
        p('你留了下来。林晚把一只手搭在你肩上。她的手掌是温的。'),
        p('这里的人都在笑，笑声像潮水，一波一波。你们一起吃一种很甜的鱼，喝一种没有盐味的水。'),
        p('你渐渐想不起村子的样子。偶尔，你会看见天边有一道更亮的线，像另一片海的岸。'),
        p('林晚说：「别看了。这里很好。」'),
        p('你点点头。你笑了。'),
        p('你听见自己的笑声从很远的地方传来，像一只羊在叫。')
      ],
      hint: '穿过第二道月光后，选择留在那一片“更好的海”。'
    },
    further: {
      id: 'further',
      no: '04',
      title: '更远的海',
      en: 'THE FURTHER SEA',
      type: '真结局',
      quote: '海不是囚笼。「岸」才是。你继续走。没有岸，没有门，没有神。只有水。',
      body: [
        p('你没有停下来。你叫出那个名字：陈渡。'),
        p('海面像一张纸，被人从中间撕开。你看见第二片海的外面，还有第三片、第四片……'),
        p('每一片海边，都站着一个牧羊者，和一个以为自己逃出来了的人。'),
        p('你终于明白：海不是囚笼。「岸」才是。每一次你以为自己上岸，其实只是走进另一层羊圈。'),
        p('你继续走。没有岸，没有门，没有神。只有水。'),
        p('你第一次觉得，水是自由的。'),
        p('远处，有人喊你的名字。你没有回头。')
      ],
      hint: '找到第一代牧羊者的名字，穿过第二片海后，继续走向更远的地方。'
    },
    shepherd: {
      id: 'shepherd',
      no: '05',
      title: '新的牧羊者',
      en: 'THE NEW SHEPHERD',
      type: '共谋结局',
      quote: '你张开嘴，听见自己说：「随海，源于古老海神的启示。」',
      body: [
        p('你从陈守潮手里夺过卷轴。卷轴比看上去重。'),
        p('你展开它，看见上面密密麻麻的名字——每一个都是历代牧羊者，每一个都以为自己是在救人。'),
        p('陈守潮没有反抗。他笑了，露出被烟熏黄的牙。'),
        quote('「你终于懂了。」他说。'),
        p('第二天，你穿上那身古朴的衣服，站在海边。村民们低着头，像一群温顺的羊。'),
        p('你张开嘴，听见自己说：「随海，源于古老海神的启示。」'),
        p('你听见自己的声音，和上一任一模一样。')
      ],
      hint: '在少牢之夜靠近领头人，夺过卷轴；或者在第二片海里叫错名字。'
    },
    burn: {
      id: 'burn',
      no: '06',
      title: '焚卷',
      en: 'BURN THE SCROLL',
      type: '隐藏结局',
      quote: '你烧掉了谎言，也烧掉了他们的生计。海还在。它不需要卷轴。',
      body: [
        p('你把卷轴凑近烛火。火苗舔上边缘，那些名字一个个卷曲、发黑。'),
        p('陈守潮扑过来，被你推开。他没有喊人。他只是跪在地上，看着火，像看着自己的房子烧掉。'),
        p('第二天，海退得很远。渔船搁在泥里，海带烂在滩上。没有人再提随海。也没有人再出海。'),
        p('村子安静得像一张空桌。'),
        p('你离开了潮汐村。走到望潮路尽头时，你回头看了一眼。'),
        p('海还在。它不需要卷轴。它一直在那里。')
      ],
      hint: '带着火柴，在少牢之夜靠近领头人，烧掉那卷东西。'
    },
    name: {
      id: 'name',
      no: '07',
      title: '借你的名字',
      en: 'BORROWED NAME',
      type: '隐藏结局',
      quote: '她朝岸上走去，脚步轻快。你想追，脚却像生了根。',
      body: [
        p('你回头喊：「林晚！」'),
        p('她站住了。她转过身。她的脸在月光里慢慢变成你的脸。'),
        p('她笑了。'),
        quote('「你终于来了。」她说。'),
        p('她朝岸上走去，脚步轻快。你想追，脚却像生了根。'),
        p('第二天，潮汐村的人看见你站在海边，望着远方。没有人知道，你曾经是谁。'),
        p('一个孩子跑过来问你：「你还会回来吗？」'),
        p('你听见自己说：「会的。几个月就回来。」')
      ],
      hint: '穿过第二道月光后，回头叫她的名字。'
    },
    cthulhu: {
      id: 'cthulhu',
      no: '08',
      title: '第五尊像',
      en: 'THE FIFTH IDOL',
      type: '彩蛋结局',
      quote: '你终于把我们都找齐了。',
      body: [
        p('你捡起第五尊石像。它比海水还冷。'),
        p('石像的触须在你掌心里动了一下。海面裂开，不是月光，是一张脸。'),
        p('那张脸没有眼睛，只有很多很多的眼睛。它们同时看向你。'),
        p('你听见一个声音从海底升起来，像很多人在水下唱歌。'),
        quote('「你终于把我们都找齐了。」'),
        p('你被卷进海里。最后看见的，是村口公告栏上那张褪色的告示——'),
        p('落款不是甲辰年，是很多很多年前。')
      ],
      hint: '在村庄的五个地方找到五尊不属于这里的小石像。第五尊只会在你找齐前四尊后出现。'
    }
  };

  const ENDING_ORDER = ['shore', 'sheep', 'light', 'further', 'shepherd', 'burn', 'name', 'cthulhu'];

  window.SUIHAI = {
    docs: DOCS,
    docOrder: DOC_ORDER,
    rules: RULES,
    locations: LOCATIONS,
    endings: ENDINGS,
    endingOrder: ENDING_ORDER,
    categories: ['全部', '村志与仪轨', '报刊与调查', '私人记录', '异闻与旁证']
  };
})();
