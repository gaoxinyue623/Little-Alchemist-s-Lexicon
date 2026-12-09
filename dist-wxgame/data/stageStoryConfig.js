/**
 * 六大秘境章节化叙事统一配置 (stageStoryConfig.js)
 * - 以「语灵溪谷」为样板，其余 5 大秘境采用完全一致的结构：
 *   1~2 发现异常 -> 3~4 线索与小怪 -> 5 中章Boss(非纯恶) -> 6~8 深入破解 -> 9 Boss前史伏笔 -> 10 终极Boss+净化
 * - 所有文案集中配置、零硬编码；不改变题型、分龄、星级、体力、护眼规则
 */
(function () {
  const REALM_NARRATIVES = {
    english: {
      realmId: 'word_stream_valley',
      regionId: 'english',
      realmName: '语灵溪谷',
      chapterTitle: '灯火溪畔 · 异域真言试炼',
      stageTint: null,
      levels: [
        { level: 1, name: '灯灭溪口', storyNode: '发现异常', monster: '迷雾灯笼精', monsterLine: '灯……灭了，词也躲起来了。', settleLine: '小法师点亮第一盏灯！', unlock: '迷雾灯笼精·初见' },
        { level: 2, name: '石桥回音', storyNode: '发现异常', monster: '迷雾灯笼精', monsterLine: '听，桥在念错词。', settleLine: '桥面亮起一行真言！', unlock: '真言碎片·一' },
        { level: 3, name: '萤火词滩', storyNode: '遇到线索', monster: '萤火小灵', monsterLine: '帮我拼回这句话，我就照亮路。', settleLine: '萤火聚成一条亮晶晶的小路！', unlock: '营地日记：溪谷有萤火' },
        { level: 4, name: '雾灯迷渡', storyNode: '遇到线索', monster: '迷雾幻灵', monsterLine: '左边是真，右边也是真？你猜。', settleLine: '雾散后，渡口出现了中章守卫的影子！', unlock: '雾灯线索' },
        { level: 5, name: '吞词雾灯兽', storyNode: '中章Boss', monster: '吞词雾灯兽', monsterLine: '我不是要吞词，是词卡在我喉咙里。', settleLine: '雾灯兽吐出第一枚虹晶，露出了温柔的眼神！', unlock: '吞词雾灯兽·半封印' },
        { level: 6, name: '断桥短语', storyNode: '深入破解', monster: '迷雾灯笼精', monsterLine: '短语连起来，桥就回来。', settleLine: '断桥在真言的光里重新连好了！', unlock: '真言碎片·二' },
        { level: 7, name: '虹晶矿洞', storyNode: '深入破解', monster: '虹晶回音', monsterLine: '灯王曾经守护溪谷，不是破坏者。', settleLine: '矿洞石壁亮起了灯王从前的温柔旧影！', unlock: '图鉴：灯王旧忆' },
        { level: 8, name: '倒影语法', storyNode: '深入破解', monster: '迷雾幻灵', monsterLine: '倒影说反话，别被它骗。', settleLine: '溪水倒影归位，语序清澈如镜！', unlock: '真言碎片·三' },
        { level: 9, name: '灯王前夜', storyNode: 'Boss前史伏笔', monster: '溪谷虹晶灯王', monsterLine: '别怕我，怕的是我身上的雾。', settleLine: '小法师与猫头鹰夜谈，读懂了灯王的往事。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '虹晶灯王', storyNode: '终极Boss+净化', monster: '溪谷虹晶灯王', monsterLine: '雾在我眼前，我看不清真言。', settleLine: '灯王变小归位，虹晶重新照亮语灵溪谷！', unlock: '溪谷虹晶灯王·净化后' }
      ],
      stage8Foreshadow: '悄悄告诉你：溪谷虹晶灯王封印前曾守护溪谷灯火，是伪咒缠住了它。',
      stage7ConstellationStory: {
        junior: '词羽座展开第二对金羽毛，矿洞壁上的灯王旧影亮起来啦！',
        senior: '词羽座后章星轨点亮，虹晶矿洞映出灯王昔日守望溪谷的温柔旧忆。'
      },
      microSurprise: {
        9: { triggerAt: 3, type: 'mist_gust', text: '灯王前夜起雾！看清真言即可吹散' }
      },
      midBoss: {
        level: 5,
        name: '吞词雾灯兽',
        phases: [
          { phase: 1, name: '破盾', line: '我不是要吞词，是伪咒堵住了护盾！', juniorLine: '雾卡住了！', helperRole: 'owl', helperLine: '先帮它打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把卡住的词补全，我就能喘口气！', juniorLine: '补全词语！', helperRole: 'mage', helperLine: '雾灯兽，听我吟唱！' },
          { phase: 3, name: '合击', line: '再加把劲，把伪咒全震出来吧！', juniorLine: '打碎迷雾！', helperRole: 'owl_spark', helperLine: '星辉大招蓄满，一口气净化！' }
        ]
      },
      boss: {
        level: 10,
        name: '溪谷虹晶灯王',
        phases: [
          { phase: 1, name: '破盾', line: '雾在我眼前，我看不清真言。', juniorLine: '雾挡住了！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把真言补全，我就能想起自己是谁。', juniorLine: '补全真言！', helperRole: 'mage', helperLine: '灯王，听我吟唱！' },
          { phase: 3, name: '合击', line: '最后一击，别打碎虹晶，打碎雾。', juniorLine: '打碎雾！', helperRole: 'owl_spark', helperLine: '猫头鹰扑翼撒星辉，合击净化！' }
        ],
        codex: {
          first: '溪谷尽头的巨大虹晶灯，灯芯被厚厚的迷雾缠住。',
          halfSealed: '它曾守护溪谷灯火，伪咒把错词塞进灯芯，它才变得焦躁。',
          purified: '灯王变小归位，留下一句：真言不怕雾，怕的是不敢再念。'
        }
      }
    },

    math: {
      realmId: 'floating_number_isle',
      regionId: 'math',
      realmName: '数理浮岛',
      chapterTitle: '云海悬岛 · 算术几何秘阵',
      stageTint: null,
      levels: [
        { level: 1, name: '断算浮桥', storyNode: '发现异常', monster: '错算星尘', monsterLine: '桥少了一截，算式也少了一步。', settleLine: '小法师补上第一道算式，浮桥亮起！', unlock: '错算星尘·初见' },
        { level: 2, name: '云海刻度', storyNode: '线索', monster: '云海刻度灵', monsterLine: '看刻度，别被云遮住。', settleLine: '云海刻度清晰起来，找到了第一条线索！', unlock: '刻度线索 · 图鉴初见' },
        { level: 3, name: '几何风车', storyNode: '线索', monster: '风车小灵', monsterLine: '角度不对，风就转不动。', settleLine: '风车缓缓转动，露出中章守卫的影子！', unlock: '风车线索' },
        { level: 4, name: '迷雾数列', storyNode: '线索', monster: '迷雾数列兽', monsterLine: '下一个数，藏在雾后面。', settleLine: '数列归位，云路亮起！', unlock: '真言碎片·一' },
        { level: 5, name: '错算星环兽', storyNode: '中章Boss', monster: '错算星环兽', monsterLine: '我不是算错，是雾把符号吹乱了。', settleLine: '星环兽吐出半枚星环，松了一口气！', unlock: '错算星环兽·半封印' },
        { level: 6, name: '星环算式', storyNode: '收集真言', monster: '星环回音', monsterLine: '把符号放回原位。', settleLine: '星环算式复原，云海泛起清光！', unlock: '真言碎片·二' },
        { level: 7, name: '悬岛方程', storyNode: '收集真言', monster: '方程小灵', monsterLine: '等号两边要一样重。', settleLine: '悬岛稳稳停在云海中央！', unlock: '图鉴：星环旧忆' },
        { level: 8, name: '云桥应用题', storyNode: '收集真言', monster: '云桥守卫', monsterLine: '先读题，再搭桥。', settleLine: '云桥顺利接通，直指星环之巅！', unlock: '真言碎片·三' },
        { level: 9, name: '星环前夜', storyNode: 'Boss前史', monster: '星环虹晶王', monsterLine: '别怕星环，怕的是环里的雾。', settleLine: '小法师夜谈，读懂了星环虹晶王的心事。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '星环虹晶王', storyNode: '终极Boss', monster: '星环虹晶王', monsterLine: '雾遮住星轨，我看不清算式。', settleLine: '星环归位，浮岛星轨恢复运转！', unlock: '星环虹晶王·净化后' }
      ],
      stage8Foreshadow: '猫头鹰小声说：星环虹晶王封印前是浮空岛最准时的星轨信使。',
      stage7ConstellationStory: {
        junior: '星规座转起青色星环，悬岛稳稳地飘在云海上啦！',
        senior: '星规座后章校准完成，悬岛方程稳定，古老星轨再度贯通。'
      },
      microSurprise: {
        9: { triggerAt: 3, type: 'shield_flash', text: '星环前夜闪烁！连击提前预热破盾' }
      },
      midBoss: {
        level: 5,
        name: '错算星环兽',
        phases: [
          { phase: 1, name: '破盾', line: '我不是算错，是雾把符号吹乱了。', juniorLine: '符号乱啦！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把吹乱的算式补全，星环就能松开！', juniorLine: '补全算式！', helperRole: 'mage', helperLine: '星环兽，看我的算符真言！' },
          { phase: 3, name: '合击', line: '最后一轮合击，把半枚星环震出来吧！', juniorLine: '全力合击！', helperRole: 'owl_spark', helperLine: '大招蓄满，一口气稳住星阵！' }
        ]
      },
      boss: {
        level: 10,
        name: '星环虹晶王',
        phases: [
          { phase: 1, name: '破盾', line: '雾遮住星轨，我看不清算式。', juniorLine: '雾遮星轨！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把符号补全，星环就能转。', juniorLine: '补全符号！', helperRole: 'mage', helperLine: '虹晶王，听我校准星轨！' },
          { phase: 3, name: '合击', line: '最后一击，打碎雾，别打碎星环。', juniorLine: '打碎雾！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，星轨恢复！' }
        ],
        codex: {
          first: '盘旋在云海顶端的虹晶飞龙，双翼缠满打乱刻度的薄雾。',
          halfSealed: '它原本负责传递浮空岛星盘密信，被迷雾遮蔽航线才失去平衡。',
          purified: '虹晶王重新展翼送信，留下一句：规律藏在细心里，不藏在匆忙里。'
        }
      }
    },

    general: {
      realmId: 'cloud_bamboo_grove',
      regionId: 'general',
      realmName: '云梦竹林',
      chapterTitle: '水墨翠岭 · 诗词文史成语卷',
      stageTint: null,
      levels: [
        { level: 1, name: '墨竹失声', storyNode: '发现异常', monster: '墨雾小书蠹', monsterLine: '诗……被雾吃掉了。', settleLine: '第一片竹叶重新亮起！', unlock: '墨雾小书蠹·初见' },
        { level: 2, name: '落叶成语', storyNode: '线索', monster: '落叶精灵', monsterLine: '成语少一字，风就吹不动。', settleLine: '成语补全，翠竹随风轻响！', unlock: '真言碎片·一' },
        { level: 3, name: '竹桥诗句', storyNode: '线索', monster: '竹桥回音', monsterLine: '上句在桥头，下句在桥尾。', settleLine: '诗句接上，竹桥复原啦！', unlock: '竹桥线索' },
        { level: 4, name: '古碑迷雾', storyNode: '线索', monster: '古碑雾灵', monsterLine: '碑文是真的，雾是假的。', settleLine: '古碑显字，露出墨竹线索！', unlock: '墨竹线索' },
        { level: 5, name: '墨雾书蠹王', storyNode: '中章Boss', monster: '墨雾书蠹王', monsterLine: '我啃书，是因为书页里全是雾。', settleLine: '书蠹王吐出半页诗，安心退回竹林！', unlock: '墨雾书蠹王·半封印' },
        { level: 6, name: '诗篓补句', storyNode: '收集真言', monster: '诗篓小灵', monsterLine: '把句子按顺序放回来。', settleLine: '诗篓发出暖金微光！', unlock: '真言碎片·二' },
        { level: 7, name: '竹林史话', storyNode: '收集真言', monster: '史话竹灵', monsterLine: '历史不是雾，是人写的灯。', settleLine: '竹林深处的史册一页页亮起！', unlock: '图鉴：竹林旧忆' },
        { level: 8, name: '成语石阵', storyNode: '收集真言', monster: '石阵守卫', monsterLine: '成语有来处，别乱拼。', settleLine: '石阵归位，墨香四溢！', unlock: '真言碎片·三' },
        { level: 9, name: '古林前夜', storyNode: 'Boss前史', monster: '青苔古林巨王', monsterLine: '我守林太久，雾把我当成了树。', settleLine: '小法师与猫头鹰夜谈，解锁了古林前史。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '青苔古林巨王', storyNode: '终极Boss', monster: '青苔古林巨王', monsterLine: '雾缠住我的年轮，我读不清诗。', settleLine: '古林复苏，竹叶落成书页！', unlock: '青苔古林巨王·净化后' }
      ],
      stage8Foreshadow: '猫头鹰轻声说：青苔古林巨王守林太久，雾把它当成了树。',
      stage7ConstellationStory: {
        junior: '竹笛座吹出甜甜的旋律，翠竹叶子都为你拍手啦！',
        senior: '竹笛座后章六星齐明，云梦竹林的石碑在清风中重现清晰墨痕。'
      },
      microSurprise: {
        7: { triggerAt: 3, type: 'gold_ring', text: '竹林史话亮起！历史是人写的灯' },
        9: { triggerAt: 2, type: 'wax_stamp', text: '古林朱砂快印！文史直觉点亮' }
      },
      midBoss: {
        level: 5,
        name: '墨雾书蠹王',
        phases: [
          { phase: 1, name: '破盾', line: '我啃书，是因为书页里全是雾。', juniorLine: '书里有雾！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把被雾遮住的诗句补全吧！', juniorLine: '补全诗句！', helperRole: 'mage', helperLine: '书蠹王，听我吟诗！' },
          { phase: 3, name: '合击', line: '最后三重合击，把书页里的雾清干净！', juniorLine: '全力合击！', helperRole: 'owl_spark', helperLine: '星辉大招蓄满，墨香绽放！' }
        ]
      },
      boss: {
        level: 10,
        name: '青苔古林巨王',
        phases: [
          { phase: 1, name: '破盾', line: '雾缠住我的年轮，我读不清诗。', juniorLine: '雾缠年轮！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把诗句补全，我就想起春天。', juniorLine: '补全诗句！', helperRole: 'mage', helperLine: '巨王，听我补全古卷！' },
          { phase: 3, name: '合击', line: '最后一击，打碎雾，别伤竹林。', juniorLine: '打碎雾！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，古林复苏！' }
        ],
        codex: {
          first: '静立竹林深处的青苔石像，厚重护盾上刻满残缺古卷。',
          halfSealed: '它守林太久，雾把它当成了树，它怕诗碑失传才用雾护住古卷。',
          purified: '古林复苏，竹叶落成书页，留下一句：好诗只要有人念，就永远不会消失。'
        }
      }
    },

    life: {
      realmId: 'warm_life_town',
      regionId: 'life',
      realmName: '生活百科镇',
      chapterTitle: '暖阳集市 · 安全健康与生活妙招',
      stageTint: 'rgba(255, 198, 120, 0.14)',
      levels: [
        { level: 1, name: '集市迷雾', storyNode: '发现异常', monster: '迷雾小贩', monsterLine: '谣言比雾散得还快。', settleLine: '第一盏集市灯重新亮起！', unlock: '迷雾小贩·初见' },
        { level: 2, name: '红绿灯谣', storyNode: '线索', monster: '信号灯精灵', monsterLine: '红灯停，雾里也别闯。', settleLine: '交通知识卡收入行囊！', unlock: '真言碎片·一' },
        { level: 3, name: '急救小摊', storyNode: '线索', monster: '急救小灵', monsterLine: '先判断，再帮忙。', settleLine: '急救卡入册，集市摊主笑着道谢！', unlock: '急救卡入册' },
        { level: 4, name: '垃圾分类雾', storyNode: '线索', monster: '分类雾灵', monsterLine: '丢错桶，雾就多一团。', settleLine: '分类正确，收获暖阳线索！', unlock: '暖阳线索' },
        { level: 5, name: '谣言烟火精', storyNode: '中章Boss', monster: '谣言烟火精', monsterLine: '我不是火，是大家传错的烟。', settleLine: '烟火精变小安静下来，露出了真容！', unlock: '谣言烟火精·半封印' },
        { level: 6, name: '营养餐盘', storyNode: '收集真言', monster: '餐盘小灵', monsterLine: '荤素搭配，雾就少。', settleLine: '营养餐盘发出暖暖金光！', unlock: '真言碎片·二' },
        { level: 7, name: '消防小巷', storyNode: '收集真言', monster: '消防雾灵', monsterLine: '先逃生，再报警。', settleLine: '小巷亮起一排平安安全灯！', unlock: '图鉴：集市旧忆' },
        { level: 8, name: '真相告示牌', storyNode: '收集真言', monster: '告示牌灵', monsterLine: '先查证，再转发。', settleLine: '真相告示牌清清楚楚显出大字！', unlock: '真言碎片·三' },
        { level: 9, name: '炎王前夜', storyNode: 'Boss前史', monster: '暖阳智者炎王', monsterLine: '我烧谣言，不烧好奇心。', settleLine: '猫头鹰轻声提醒：别信吓人的话。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '暖阳智者炎王', storyNode: '终极Boss', monster: '暖阳智者炎王', monsterLine: '雾里全是谣言，先辨真假。', settleLine: '集市恢复暖阳，街道温暖又安心！', unlock: '暖阳智者炎王·净化后' }
      ],
      stage8Foreshadow: '猫头鹰眨眨眼：暖阳智者炎王烧的是谣言，从不烧大家的好奇心。',
      stage7ConstellationStory: {
        junior: '暖灯座把集市照得暖洋洋的，小巷安全灯全亮啦！',
        senior: '暖灯座后章星芒洒满暖阳集市，安全与健康口诀传遍每一条街巷。'
      },
      microSurprise: {
        9: { triggerAt: 3, type: 'mist_gust', text: '谣言薄雾来袭！答对即可一扫而空' }
      },
      midBoss: {
        level: 5,
        name: '谣言烟火精',
        phases: [
          { phase: 1, name: '破盾', line: '我不是火，是大家传错的烟。', juniorLine: '辨清谣言！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把正确的安全口诀补全，烟就会散！', juniorLine: '补全口诀！', helperRole: 'mage', helperLine: '烟火精，听我念生活真言！' },
          { phase: 3, name: '合击', line: '最后综合考验，把错传的烟全吹散！', juniorLine: '吹散烟雾！', helperRole: 'owl_spark', helperLine: '大招蓄满，集市亮起来啦！' }
        ]
      },
      boss: {
        level: 10,
        name: '暖阳智者炎王',
        phases: [
          { phase: 1, name: '破盾', line: '雾里全是谣言，先辨真假。', juniorLine: '先辨真假！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把安全知识补全，火就暖而不烫。', juniorLine: '补全知识！', helperRole: 'mage', helperLine: '炎王，让我帮你安抚炉火！' },
          { phase: 3, name: '合击', line: '最后一击，打碎谣言，不伤人。', juniorLine: '打碎谣言！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，集市恢复暖阳！' }
        ],
        codex: {
          first: '在暖阳集市口蹦跳的暖橙火苗精，周身飘着传错谣言凝成的薄雾。',
          halfSealed: '它原本住在面包坊砖炉里，只烧谣言不烧好奇心，却被浓雾裹住。',
          purified: '集市恢复暖阳，它留下一句：记住安全小口诀，每天都能平安回家。'
        }
      }
    },

    science: {
      realmId: 'star_sea_bay',
      regionId: 'science',
      realmName: '星海博物湾',
      chapterTitle: '奇观海岸 · 天文地理与自然科学',
      stageTint: 'rgba(56, 132, 196, 0.15)',
      levels: [
        { level: 1, name: '潮汐失序', storyNode: '发现异常', monster: '潮汐小灵', monsterLine: '月亮没变，是雾在推海。', settleLine: '海浪恢复温柔节律，潮汐归位！', unlock: '潮汐小灵·初见' },
        { level: 2, name: '星座暗语', storyNode: '线索', monster: '星座回音', monsterLine: '连对星，雾就退。', settleLine: '海面上空亮起清晰的星座连线！', unlock: '真言碎片·一' },
        { level: 3, name: '岩石年轮', storyNode: '线索', monster: '岩石小灵', monsterLine: '地层会记事，雾会撒谎。', settleLine: '地层卡入册，海岸故事浮现！', unlock: '地层卡 · 图鉴旧忆' },
        { level: 4, name: '深海微光', storyNode: '线索', monster: '微光鱼', monsterLine: '下面有雾鲸的影子。', settleLine: '收获潮汐线索，中章雾鲸现身！', unlock: '潮汐线索' },
        { level: 5, name: '迷雾潮汐鲸', storyNode: '中章Boss', monster: '迷雾潮汐鲸', monsterLine: '我吞雾，是想让海干净。', settleLine: '雾鲸吐出半枚星贝，游向星海深处！', unlock: '迷雾潮汐鲸·半封印' },
        { level: 6, name: '行星轨道', storyNode: '收集真言', monster: '轨道小灵', monsterLine: '行星不抢道，雾才不撞。', settleLine: '行星轨道归位，星图亮起！', unlock: '真言碎片·二' },
        { level: 7, name: '人体小宇宙', storyNode: '收集真言', monster: '心跳小灵', monsterLine: '身体也有节律，别熬夜。', settleLine: '健康节律卡入册，海风清凉！', unlock: '图鉴：星海旧忆' },
        { level: 8, name: '物理浪花', storyNode: '收集真言', monster: '浪花守卫', monsterLine: '力有方向，雾也有。', settleLine: '浪花归位，最后的航标点亮！', unlock: '真言碎片·三' },
        { level: 9, name: '星鲸前夜', storyNode: 'Boss前史', monster: '深海星鲸古王', monsterLine: '我沉得久，雾把我当成了岛。', settleLine: '小法师夜谈，读懂了星鲸古王的守望。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '深海星鲸古王', storyNode: '终极Boss', monster: '深海星鲸古王', monsterLine: '雾压在我背上，我游不动。', settleLine: '星鲸归位，海岸星光恢复！', unlock: '深海星鲸古王·净化后' }
      ],
      stage8Foreshadow: '猫头鹰望向夜空：深海星鲸古王沉得太久，雾把它当成了小岛。',
      stage7ConstellationStory: {
        junior: '星鲸座跃过银河浪花，把满天小星星都送给你啦！',
        senior: '星鲸座后章星图彻底复原，观星灯塔再度为远航的船只指引方向。'
      },
      microSurprise: {
        7: { triggerAt: 2, type: 'gold_ring', text: '心跳节律共鸣！释放青金波纹' },
        9: { triggerAt: 3, type: 'shield_flash', text: '星鲸前夜极光闪烁！科学直觉全开' }
      },
      midBoss: {
        level: 5,
        name: '迷雾潮汐鲸',
        phases: [
          { phase: 1, name: '破盾', line: '我吞雾，是想让海干净。', juniorLine: '海雾好重！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把科考真言补全，帮我吐出浓雾！', juniorLine: '补全真言！', helperRole: 'mage', helperLine: '潮汐鲸，听我念星海真言！' },
          { phase: 3, name: '合击', line: '最后合击，还大海一片清澈！', juniorLine: '清澈大海！', helperRole: 'owl_spark', helperLine: '星辉大招蓄满，海面亮起来啦！' }
        ]
      },
      boss: {
        level: 10,
        name: '深海星鲸古王',
        phases: [
          { phase: 1, name: '破盾', line: '雾压在我背上，我游不动。', juniorLine: '雾压背上！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把星海知识补全，我就想起航线。', juniorLine: '补全星海！', helperRole: 'mage', helperLine: '星鲸古王，听我唤醒航线！' },
          { phase: 3, name: '合击', line: '最后一击，打碎雾，别惊动海。', juniorLine: '打碎雾！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，海岸星光恢复！' }
        ],
        codex: {
          first: '遨游在云海与深海间的巨鲸，背上星座被厚重海雾压住。',
          halfSealed: '它沉得太久，雾把它当成了岛，筑起潮汐护盾只是怕星图散落。',
          purified: '星鲸归位海岸星光恢复，留下一句：好奇心是指南针，会带你看见更大的世界。'
        }
      }
    },

    logic: {
      realmId: 'clockwork_logic_citadel',
      regionId: 'logic',
      realmName: '奇巧机关城',
      chapterTitle: '云端齿轮 · 逻辑密码与算法推演',
      stageTint: 'rgba(218, 166, 76, 0.12)',
      levels: [
        { level: 1, name: '停摆钟塔', storyNode: '发现异常', monster: '发条小偶', monsterLine: '嘀嗒……少了一环推理，指针就停了。', settleLine: '第一枚黄铜齿轮重新转动！', unlock: '发条小偶·初见' },
        { level: 2, name: '齿轮契合', storyNode: '线索', monster: '啮合精灵', monsterLine: '因果要咬合，就像大小齿轮。', settleLine: '因果链条扣合，云桥发条蓄能！', unlock: '真言碎片·一' },
        { level: 3, name: '洛书铜盘', storyNode: '线索', monster: '铜盘星灵', monsterLine: '横竖和相等，机关门才会开。', settleLine: '洛书铜盘绽放金光，秘门缓启！', unlock: '洛书线索' },
        { level: 4, name: '真假守门人', storyNode: '线索', monster: '命题幻灵', monsterLine: '一句真一句假，别被绕晕啦。', settleLine: '看破真假悖论，天机殿轮廓浮现！', unlock: '命题线索' },
        { level: 5, name: '卡壳天机偶', storyNode: '中章Boss', monster: '卡壳天机偶', monsterLine: '我不是拦路，是错乱指令卡住了发条。', settleLine: '天机偶吐出错乱芯片，清脆敬礼让路！', unlock: '卡壳天机偶·半封印' },
        { level: 6, name: '密电残卷', storyNode: '收集真言', monster: '密电小灵', monsterLine: '每个符号都按规律藏好了真意。', settleLine: '密电破译成功，传讯灯塔亮起！', unlock: '真言碎片·二' },
        { level: 7, name: '符文密码锁', storyNode: '收集真言', monster: '星锁守卫', monsterLine: '看懂周期与对称，锁芯自会弹开。', settleLine: '千年星锁应声开启，露出主脑旧忆！', unlock: '图鉴：机关旧忆' },
        { level: 8, name: '指令炼金术', storyNode: '收集真言', monster: '流程小灵', monsterLine: '先判断再执行，步骤一步不乱。', settleLine: '算法轨道畅通无阻，直抵核心钟楼！', unlock: '真言碎片·三' },
        { level: 9, name: '主脑前夜', storyNode: 'Boss前史', monster: '奇巧星核主脑', monsterLine: '我算了千万遍，只怕算漏了守护大家的方法。', settleLine: '小法师读懂了星核主脑精密背后的温柔。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '奇巧星核主脑', storyNode: '终极Boss', monster: '奇巧星核主脑', monsterLine: '迷雾干扰了逻辑回路，帮我重新校准！', settleLine: '万千黄铜齿轮齐鸣，机关城重焕璀璨星辉！', unlock: '奇巧发条傀儡·净化后' }
      ],
      stage8Foreshadow: '猫头鹰轻声说：奇巧星核主脑日夜演算，只是想为云海旅人守住最准时的灯塔。',
      stage7ConstellationStory: {
        junior: '天机座转起亮晶晶的金齿轮，云端钟塔叮当唱起歌啦！',
        senior: '天机座后章精密啮合，机关城古老的逻辑星轨再度精准运转。'
      },
      microSurprise: {
        9: { triggerAt: 3, type: 'shield_flash', text: '发条共鸣闪烁！严密推理预热破盾' }
      },
      midBoss: {
        level: 5,
        name: '卡壳天机偶',
        phases: [
          { phase: 1, name: '破盾', line: '错乱指令卡住了发条，先破开外层护甲！', juniorLine: '发条卡住啦！', helperRole: 'owl', helperLine: '先帮它打碎错乱护盾！' },
          { phase: 2, name: '封印', line: '把缺失的密码指令补全，齿轮就能归位！', juniorLine: '补全密码！', helperRole: 'mage', helperLine: '天机偶，听我校准指令！' },
          { phase: 3, name: '合击', line: '最后一轮推演，让核心重新转起来吧！', juniorLine: '重启核心！', helperRole: 'owl_spark', helperLine: '星辉大招蓄满，清脆解锁！' }
        ]
      },
      boss: {
        level: 10,
        name: '奇巧星核主脑',
        phases: [
          { phase: 1, name: '破盾', line: '迷雾干扰了逻辑回路，先辨清真假命题！', juniorLine: '辨清真假！', helperRole: 'owl', helperLine: '先打碎迷雾回路！' },
          { phase: 2, name: '封印', line: '补全核心算法参数，星核就能恢复稳定！', juniorLine: '补全规律！', helperRole: 'mage', helperLine: '主脑，听我推演真言！' },
          { phase: 3, name: '合击', line: '最后一击，清除伪代码，唤醒万千齿轮！', juniorLine: '唤醒齿轮！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，机关城复苏！' }
        ],
        codex: {
          first: '悬浮在云端钟楼中央的黄铜发条傀儡，胸口琥珀星核被乱码薄雾缠绕。',
          halfSealed: '它原本是机关城的报时与导航管家，因试图计算迷雾来源而陷入死循环。',
          purified: '发条傀儡轻快运转，留下一句：再复杂的谜题，拆成小步就能一步步解开。'
        }
      }
    },

    art: {
      realmId: 'symphony_art_gallery',
      regionId: 'art',
      realmName: '幻彩音画廊',
      chapterTitle: '虹桥画境 · 音乐美学与非遗人文',
      stageTint: 'rgba(214, 118, 178, 0.12)',
      levels: [
        { level: 1, name: '褪色画轴', storyNode: '发现异常', monster: '调色小灵', monsterLine: '雾把颜色吸走了，连彩虹都灰蒙蒙的。', settleLine: '三原色重新亮起，第一幅画卷复苏！', unlock: '调色小灵·初见' },
        { level: 2, name: '琴瑟和鸣', storyNode: '线索', monster: '弦音小灵', monsterLine: '找到合拍的知音，琴弦才会发光。', settleLine: '琴瑟共鸣，虹桥流淌出清脆乐音！', unlock: '真言碎片·一' },
        { level: 3, name: '霓裳织锦', storyNode: '线索', monster: '织锦仙灵', monsterLine: '一针一线有先后，一音一拍有章法。', settleLine: '云锦织就，化作通往内廊的彩霞小径！', unlock: '织锦线索' },
        { level: 4, name: '幻音迷廊', storyNode: '线索', monster: '走音雾灵', monsterLine: '哪个是真名作，哪个是伪传说？', settleLine: '走音消散，琉璃大厅映出守卫身影！', unlock: '幻音线索' },
        { level: 5, name: '断弦琉璃兽', storyNode: '中章Boss', monster: '断弦琉璃兽', monsterLine: '我不是吵闹，是浓雾缠紧了我的琴弦。', settleLine: '琉璃兽轻拨清音，送出半枚虹彩音符！', unlock: '断弦琉璃兽·半封印' },
        { level: 6, name: '非遗匠心', storyNode: '收集真言', monster: '青花瓷灵', monsterLine: '千年手艺藏在细节里，帮我补全它。', settleLine: '青花流光溢彩，非遗长廊灯火通明！', unlock: '真言碎片·二' },
        { level: 7, name: '色彩韵律阵', storyNode: '收集真言', monster: '花窗精灵', monsterLine: '冷暖与节拍交替，找出下一格花色吧。', settleLine: '琉璃花窗透出七彩晨光！', unlock: '图鉴：画廊旧忆' },
        { level: 8, name: '交响乐章', storyNode: '收集真言', monster: '和弦回音', monsterLine: '记住星音闪烁的位置，合奏华彩乐段。', settleLine: '交响轰鸣，天籁圣殿大门洞开！', unlock: '真言碎片·三' },
        { level: 9, name: '仙灵前夜', storyNode: 'Boss前史', monster: '天籁虹彩仙王', monsterLine: '我把名画名曲藏进雾里，只是怕没人再欣赏。', settleLine: '小法师与猫头鹰聆听夜曲，读懂仙王的珍视。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '天籁虹彩仙王', storyNode: '终极Boss', monster: '天籁虹彩仙王', monsterLine: '雾锁住了画框与乐谱，用真知唤醒它们吧！', settleLine: '万千色彩与乐音齐绽，音画廊重现梦幻华彩！', unlock: '幻彩音律灵·净化后' }
      ],
      stage8Foreshadow: '猫头鹰轻声说：天籁虹彩仙王守护着人间所有美好的旋律与色彩。',
      stage7ConstellationStory: {
        junior: '竖琴座弹出七彩泡泡，整座画廊都开满会唱歌的花啦！',
        senior: '竖琴座后章华彩奏响，中西艺术与千年非遗在星空下交相辉映。'
      },
      microSurprise: {
        7: { triggerAt: 2, type: 'gold_ring', text: '天籁和弦共鸣！绽放虹彩星环' }
      },
      midBoss: {
        level: 5,
        name: '断弦琉璃兽',
        phases: [
          { phase: 1, name: '破盾', line: '浓雾缠紧了我的琴弦，先帮我拨开迷雾！', juniorLine: '琴弦缠住啦！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把遗落的乐理与美学真言补全吧！', juniorLine: '补全音符！', helperRole: 'mage', helperLine: '琉璃兽，听我吟唱华章！' },
          { phase: 3, name: '合击', line: '最后合奏一曲，震散所有走音浓雾！', juniorLine: '合奏破雾！', helperRole: 'owl_spark', helperLine: '星辉大招蓄满，清音绽放！' }
        ]
      },
      boss: {
        level: 10,
        name: '天籁虹彩仙王',
        phases: [
          { phase: 1, name: '破盾', line: '雾锁住了画框与乐谱，先辨清艺术真伪！', juniorLine: '辨清真伪！', helperRole: 'owl', helperLine: '先打碎尘雾护盾！' },
          { phase: 2, name: '封印', line: '补全传世名作与非遗真言，唤醒色彩！', juniorLine: '唤醒色彩！', helperRole: 'mage', helperLine: '仙王，看我点亮丹青！' },
          { phase: 3, name: '合击', line: '终章合奏，打碎迷雾，让美永驻人间！', juniorLine: '点亮画廊！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，万彩齐放！' }
        ],
        codex: {
          first: '轻舞在虹桥画卷之上的琉璃仙灵，琴弦双翼被灰白迷雾掩去了光泽。',
          halfSealed: '它由历代画师与乐师的灵感凝聚而成，因害怕美好被遗忘才筑起雾障。',
          purified: '仙灵展翼洒下七彩音符，留下一句：懂得欣赏美的心，走到哪里都有光。'
        }
      }
    },

    all: {
      realmId: 'omni_star_altar',
      regionId: 'all',
      realmName: '万象星坛',
      chapterTitle: '五界交汇 · 全科贤者圣殿',
      stageTint: 'rgba(72, 48, 120, 0.10)',
      levels: [
        { level: 1, name: '五界失联', storyNode: '发现异常', monster: '混雾小灵', monsterLine: '五条路都还在，只是看不见。', settleLine: '第一座星坛在雾中亮起！', unlock: '混雾小灵·初见' },
        { level: 2, name: '真言回廊', storyNode: '线索', monster: '回廊回音', monsterLine: '五科真言，各留一句。', settleLine: '真言回廊显出清晰金字！', unlock: '真言碎片·一' },
        { level: 3, name: '词与数', storyNode: '线索', monster: '双生小灵', monsterLine: '词有形，数有轨。', settleLine: '词与数共鸣，五界星路连起一段！', unlock: '图鉴：词数旧忆' },
        { level: 4, name: '史与海', storyNode: '线索', monster: '海史雾灵', monsterLine: '历史沉在海底，星光照得到。', settleLine: '获得五界线索，中章守卫现身！', unlock: '五界线索' },
        { level: 5, name: '混雾五界灵', storyNode: '中章Boss', monster: '混雾五界灵', monsterLine: '我把五界混在一起，是想藏起害怕。', settleLine: '五界灵吐出半枚星核，变得轻盈起来！', unlock: '混雾五界灵·半封印' },
        { level: 6, name: '生活星桥', storyNode: '收集真言', monster: '星桥小灵', monsterLine: '安全知识也是魔法。', settleLine: '生活星桥稳稳接通圣殿！', unlock: '真言碎片·二' },
        { level: 7, name: '万象题阵', storyNode: '收集真言', monster: '题阵守卫', monsterLine: '先看清题，再选路。', settleLine: '万象题阵归位，穹顶星光灿烂！', unlock: '图鉴：星坛旧忆' },
        { level: 8, name: '贤者试炼印', storyNode: '收集真言', monster: '试炼印灵', monsterLine: '不是全对才叫贤者，是敢复习。', settleLine: '贤者试炼印温暖点亮！', unlock: '真言碎片·三' },
        { level: 9, name: '神王前夜', storyNode: 'Boss前史', monster: '万象星海神王', monsterLine: '我收拢五界，是怕它们再散。', settleLine: '猫头鹰夜谈，小法师明白了神王的心愿。', unlock: 'Boss前史已解锁' },
        { level: 10, name: '万象星海神王', storyNode: '终极Boss', monster: '万象星海神王', monsterLine: '五界雾混在一起，先辨真假。', settleLine: '五界星轨合一，万象神王归位！', unlock: '万象星海神王·净化后' }
      ],
      stage8Foreshadow: '猫头鹰轻声说：万象星海神王收拢五界，只是怕它们再散开。',
      stage7ConstellationStory: {
        junior: '天穹座亮起五色星冠，你是五界最闪亮的小法师啦！',
        senior: '万象天穹座后章星辉归位，五界知识在此刻真正融会贯通。'
      },
      microSurprise: {
        9: { triggerAt: 3, type: 'gold_ring', text: '神王前夜星轨亮起！终章就在眼前' }
      },
      midBoss: {
        level: 5,
        name: '混雾五界灵',
        phases: [
          { phase: 1, name: '破盾', line: '我把五界混在一起，是想藏起害怕。', juniorLine: '别害怕！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把五界残卷补全，帮我理清星路！', juniorLine: '补全真言！', helperRole: 'mage', helperLine: '五界灵，听我全科吟唱！' },
          { phase: 3, name: '合击', line: '半程终极合击，吐出半枚星核吧！', juniorLine: '全力合击！', helperRole: 'owl_spark', helperLine: '星辉大招蓄满，星核现身！' }
        ]
      },
      boss: {
        level: 10,
        name: '万象星海神王',
        phases: [
          { phase: 1, name: '破盾', line: '五界雾混在一起，先辨真假。', juniorLine: '先辨真假！', helperRole: 'owl', helperLine: '先打碎迷雾护盾！' },
          { phase: 2, name: '封印', line: '把五科真言补全，星坛就能转。', juniorLine: '补全真言！', helperRole: 'mage', helperLine: '神王，听我五科吟唱！' },
          { phase: 3, name: '合击', line: '最后一击，打碎混雾，不伤五界。', juniorLine: '打碎混雾！', helperRole: 'owl_spark', helperLine: '猫头鹰撒下星辉，五界星轨合一！' }
        ],
        codex: {
          first: '伫立于万象星坛顶端的星海神王，周身环绕五界交错的混雾。',
          halfSealed: '它收拢五界是怕它们再散，由五界星盘的守护心愿凝成。',
          purified: '五界星轨合一神王归位，留下一句：不是全对才叫贤者，是敢继续学。'
        }
      }
    }
  };

  // 怪兽图鉴三页模板映射（对应 storage.MONSTER_BESTIARY 的 8 种怪兽 ID）
  const MONSTER_CODEX_MAP = {
    lantern: REALM_NARRATIVES.english.boss.codex,
    crystal_drake: REALM_NARRATIVES.math.boss.codex,
    golem: REALM_NARRATIVES.general.boss.codex,
    flame_imp: REALM_NARRATIVES.life.boss.codex,
    star_whale: REALM_NARRATIVES.science.boss.codex,
    clockwork_gear: REALM_NARRATIVES.logic.boss.codex,
    prism_muse: REALM_NARRATIVES.art.boss.codex,
    mist_wisp: {
      first: '漂浮在迷雾渡口与书页间的紫青小雾团，藏着真真假假的纸船。',
      halfSealed: '它诞生于翻书时的微风，因把传闻折成纸船放进水里才变成谜题。',
      purified: '纸船一张张叠回原样，它留下一句：多停半秒核对一下，伪咒就骗不到你。'
    }
  };

  function getRegionStory(regionId) {
    return REALM_NARRATIVES[regionId] || REALM_NARRATIVES.all;
  }

  function getStageNarrative(regionId, stageIndex) {
    const r = getRegionStory(regionId);
    const num = Math.max(1, Math.floor(Number(stageIndex) || 1));
    if (num <= 10) {
      return (r.levels && r.levels[num - 1]) || null;
    }
    // 无尽云途 (第 11 关及以后) 动态叙事支持，让每一次攀登都有鲜活回响
    const stageCamp = typeof globalThis !== 'undefined' && globalThis.FLA_MODULES && globalThis.FLA_MODULES.stageCampaign;
    const st = stageCamp ? stageCamp.getStageConfig(regionId, num) : null;
    const stName = (st && st.name) || `云途第${num}阶`;
    const monName = (st && st.bossName) || '星渊守卫';
    const isBoss = Boolean(st && st.isBoss);
    return {
      level: num,
      name: stName,
      storyNode: isBoss ? '无尽星渊领主' : '无尽云途远征',
      monster: monName,
      monsterLine: isBoss
        ? `能闯到云海第 ${num} 重天，让我检验你的真正实力吧！`
        : `第 ${num} 阶的云雾更深了，用真言点亮前方的星标吧！`,
      settleLine: isBoss
        ? `成功突破第 ${num} 关领主试炼，上方云海展开了全新的星路！`
        : `点亮第 ${num} 座云途星标，山径继续向苍穹深处延伸！`,
      unlock: isBoss ? `星渊第${num}阶领主印记` : `无尽云途·第${num}阶`
    };
  }

  function getStageOpenLine(regionId, stageIndex) {
    const lv = getStageNarrative(regionId, stageIndex);
    return (lv && lv.monsterLine) || '来破除我的迷雾秘卷吧！';
  }

  function getBossPhaseNarrative(regionId, stageIndex, phaseNum, ageTier) {
    const r = getRegionStory(regionId);
    const num = Math.max(1, Math.floor(Number(stageIndex) || 1));
    const group = num % 10 === 5 ? r.midBoss : r.boss;
    const ph = group && Array.isArray(group.phases) ? group.phases.find((p) => p.phase === phaseNum) : null;
    if (!ph) return null;
    return {
      phase: ph.phase,
      name: ph.name,
      line: ageTier === 'junior' && ph.juniorLine ? ph.juniorLine : ph.line,
      fullLine: ph.line,
      juniorLine: ph.juniorLine || ph.line,
      helperRole: ph.helperRole || 'owl',
      helperLine: ph.helperLine || ''
    };
  }

  function getMonsterCodexPages(monsterId) {
    const c = MONSTER_CODEX_MAP[monsterId] || REALM_NARRATIVES.all.boss.codex;
    return [
      { key: 'first', label: '第一页 · 初见', text: c.first },
      { key: 'halfSealed', label: '第二页 · 半封印', text: c.halfSealed },
      { key: 'purified', label: '第三页 · 净化后', text: c.purified }
    ];
  }

  function getMicroSurprise(regionId, stageIndex) {
    const r = getRegionStory(regionId);
    return (r.microSurprise && r.microSurprise[stageIndex]) || null;
  }

  function getChapterClearLine(regionId, stageIndex) {
    const lv = getStageNarrative(regionId, stageIndex);
    return (lv && lv.settleLine) || '';
  }

  function getStage7ConstellationStory(regionId, ageTier) {
    const r = getRegionStory(regionId);
    const st = r.stage7ConstellationStory;
    if (!st) return '';
    return ageTier === 'junior' ? st.junior : st.senior;
  }

  const exported = {
    REALM_NARRATIVES,
    STAGE_STORIES: REALM_NARRATIVES,
    MONSTER_CODEX_MAP,
    getRegionStory,
    getStageNarrative,
    getStageOpenLine,
    getBossPhaseNarrative,
    getMonsterCodexPages,
    getMicroSurprise,
    getChapterClearLine,
    getStage7ConstellationStory
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.stageStoryConfig = exported;
  }
})();
