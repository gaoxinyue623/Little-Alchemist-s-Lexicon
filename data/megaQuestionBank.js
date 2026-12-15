/**
 * 海量四档年级知识图谱与程序化多元出题引擎 (megaQuestionBank.js)
 * - 语灵溪谷 (english)：四档年级词库/短语/情景句型图谱，动态衍生四选一、真伪辨识、情景填空、星盘配对与拼词炼金
 * - 数理浮岛 (math)   ：四档年级无限动态算术应用题、找规律数列、几何周长面积、百分数折扣、勾股与方程
 * - 云梦竹林 (general)：四档年级古诗飞花令/成语典故/文史发明/地理天文/自然科普图谱，动态衍生五类题型
 * 严格遵循零系统 Emoji 规范。
 */
(function () {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ==================== 一、英语分龄知识图谱 (90+ 核心词条与句型) ====================
  // [word, zh, category, sentenceWithBlank, sentenceZh]
  const EN_ATLAS = {
    junior: [
      ['sun', '太阳', '自然', 'The [ ___ ] is bright and warm.', '太阳明亮又温暖。'],
      ['moon', '月亮', '自然', 'We can see the [ ___ ] at night.', '晚上我们能看见月亮。'],
      ['star', '星星', '自然', 'Look at the little [ ___ ] in the sky.', '看天上的小星星。'],
      ['rain', '雨', '天气', 'Take an umbrella in the [ ___ ].', '下雨时记得带伞。'],
      ['snow', '雪', '天气', 'White [ ___ ] falls in winter.', '冬天会下白色的雪。'],
      ['wind', '风', '天气', 'The [ ___ ] blows the green leaves.', '风吹动了绿叶。'],
      ['tree', '大树', '植物', 'A little bird sits in the [ ___ ].', '一只小鸟停在大树上。'],
      ['flower', '花朵', '植物', 'This red [ ___ ] smells nice.', '这朵红花闻起来真香。'],
      ['river', '河流', '自然', 'Fish swim happily in the [ ___ ].', '鱼儿在河流里快乐游动。'],
      ['cloud', '云朵', '自然', 'A white [ ___ ] floats in the sky.', '一朵白云飘在天空中。'],
      ['book', '书本', '文具', 'Open your [ ___ ] and read aloud.', '打开你的书本大声朗读。'],
      ['pencil', '铅笔', '文具', 'I draw a cat with my [ ___ ].', '我用铅笔画了一只猫。'],
      ['ruler', '尺子', '文具', 'Use a [ ___ ] to draw a straight line.', '用尺子画一条直线。'],
      ['bag', '书包', '文具', 'Put the notebook into your [ ___ ].', '把笔记本放进书包里。'],
      ['desk', '书桌', '教室', 'The lamp is on the wooden [ ___ ].', '台灯在木书桌上。'],
      ['milk', '牛奶', '食物', 'I drink warm [ ___ ] every morning.', '我每天早上喝温牛奶。'],
      ['bread', '面包', '食物', 'She eats [ ___ ] and eggs for breakfast.', '她早餐吃面包和鸡蛋。'],
      ['cake', '蛋糕', '食物', 'Happy birthday! Here is a sweet [ ___ ].', '生日快乐！这是一个甜蛋糕。'],
      ['pear', '梨子', '水果', 'This yellow [ ___ ] is juicy.', '这个黄梨汁水很足。'],
      ['peach', '桃子', '水果', 'The pink [ ___ ] tastes very sweet.', '粉红的桃子尝起来很甜。'],
      ['duck', '鸭子', '动物', 'The yellow [ ___ ] swims in the pond.', '小黄鸭在池塘里游泳。'],
      ['panda', '熊猫', '动物', 'The cute [ ___ ] loves eating bamboo.', '可爱的熊猫喜欢吃竹子。'],
      ['tiger', '老虎', '动物', 'The [ ___ ] has orange and black stripes.', '老虎有橙黑相间的条纹。'],
      ['rabbit', '兔子', '动物', 'A white [ ___ ] has two long ears.', '小白兔有两只长耳朵。'],
      ['horse', '马', '动物', 'The brown [ ___ ] runs very fast.', '棕色的马跑得飞快。'],
      ['happy', '开心的', '情绪', 'We feel [ ___ ] when we play together.', '大家一起玩时我们很开心。'],
      ['warm', '温暖的；热心的', '品质与感受', 'My hero has a kind and [ ___ ] heart.', '我的榜样有一颗善良又热心的心。'],
      ['cold', '寒冷的', '感受', 'Wear a coat on a [ ___ ] winter day.', '寒冷的冬日要穿上外套。'],
      ['fast', '快地；快速的', '特征', 'Horses can run very [ ___ ] on the grass.', '马儿能在草地上跑得飞快。'],
      ['jump', '跳跃', '动作', 'Little frogs can [ ___ ] very high.', '小青蛙能跳得很高。'],
      // === 沪教牛津版（深圳用）二年级上册 Unit 1: Five senses ===
      ['eye', '眼睛', '五官感官', 'Close your left [ ___ ] and guess what it is.', '闭上你的左眼睛猜猜这是什么。'],
      ['ear', '耳朵', '五官感官', 'Touch your left [ ___ ] gently with your hand.', '用手轻轻摸一摸你的左耳朵。'],
      ['nose', '鼻子', '五官感官', 'I smell the sweet flower with my [ ___ ].', '我用鼻子闻香甜的花朵。'],
      ['mouth', '嘴巴', '五官感官', 'Open your [ ___ ] and taste the sweet cake.', '张开嘴巴尝一尝香甜的蛋糕。'],
      ['hand', '手', '五官感官', 'Raise your right [ ___ ] to answer the question.', '举起你的右手回答问题。'],
      ['see', '看见', '五官感官', 'What can you [ ___ ] with your bright eyes?', '用你明亮的眼睛能看见什么？'],
      ['hear', '听见', '五官感官', 'Listen! Can you [ ___ ] a little bird singing?', '听！你能听见小鸟在唱歌吗？'],
      ['smell', '闻；嗅', '五官感官', 'Come and [ ___ ] the yummy mooncake.', '来闻一闻这块香喷喷的月饼。'],
      ['taste', '品尝', '五官感官', 'Let us [ ___ ] the warm rice congee.', '让我们品尝一下温热的米粥。'],
      ['feel', '感受；摸', '五官感官', 'Touch the toy bear. How does it [ ___ ]?', '摸一摸玩具熊，它摸起来感觉怎么样？'],
      ['soft', '软的', '触觉特征', 'The little toy bear is warm and [ ___ ].', '这只小玩具熊又暖和又柔软。'],
      ['hard', '硬的', '触觉特征', 'Touch the desk. The wood feels [ ___ ].', '摸一摸书桌，木头摸起来是硬的。'],
      ['thick', '厚的；粗的', '触觉特征', 'This big storybook is very [ ___ ].', '这本大故事书非常厚。'],
      ['thin', '薄的；细的', '触觉特征', 'This piece of red paper is very [ ___ ].', '这张红彩纸非常薄。'],
      // === 沪教牛津版（深圳用）二年级上册 Unit 2: My family ===
      ['family', '家庭', '家庭亲人', 'I love my happy [ ___ ] very much.', '我非常爱我幸福的家庭。'],
      ['father', '爸爸', '家庭亲人', 'My [ ___ ] reads stories to me at bedtime.', '我爸爸在睡前给我读故事。'],
      ['mother', '妈妈', '家庭亲人', 'My [ ___ ] is kind and cooks yummy food.', '我妈妈很温柔，会做好吃的食物。'],
      ['brother', '兄弟', '家庭亲人', 'My little [ ___ ] likes playing with a robot.', '我的小弟弟喜欢玩机器人。'],
      ['sister', '姐妹', '家庭亲人', 'My [ ___ ] shares her jigsaw puzzle with me.', '我的姐姐和我一起玩拼图。'],
      ['uncle', '叔叔；舅舅', '家庭亲人', 'My [ ___ ] takes us to the park on Sunday.', '我叔叔星期天带我们去公园。'],
      ['aunt', '阿姨；姑姑', '家庭亲人', 'My [ ___ ] bought sweet fruit at the shop.', '我阿姨在商店买了甜水果。'],
      ['cousin', '堂表兄妹', '家庭亲人', 'My [ ___ ] and I fly a kite together.', '我和表妹一起放风筝。'],
      ['old', '年长的', '人物特征', 'Grandpa is [ ___ ], and we care for him.', '爷爷年纪大了，我们都很关心照顾他。'],
      ['young', '年轻的', '人物特征', 'Miss Li is a [ ___ ] and helpful teacher.', '李老师是一位年轻又乐于助人的老师。'],
      ['cute', '可爱的', '人物特征', 'Look at the baby chick! It is so [ ___ ].', '看那只小雏鸡！它真可爱。'],
      ['kind', '善良的；友善的', '人物品质', 'Our nurse is very [ ___ ] to everyone.', '我们的护士对每个人都很友善。'],
      ['nice', '美好的', '日常形容', 'Have a [ ___ ] day at school, my friend!', '祝你在学校度过美好的一天，朋友！'],
      ['love', '爱；喜爱', '家庭情感', 'I [ ___ ] my father and my mother.', '我爱我的爸爸和妈妈。'],
      // === 沪教牛津版（深圳用）二年级上册 Unit 3: Favourite toys ===
      ['toy', '玩具', '心爱玩具', 'What is your favourite [ ___ ] in the box?', '盒子里你最喜欢的玩具是什么？'],
      ['doll', '玩具娃娃', '心爱玩具', 'Lily has a cute [ ___ ] with a pink dress.', '莉莉有一个穿粉裙子的玩具娃娃。'],
      ['ball', '球', '心爱玩具', 'Kick the [ ___ ] to your friend on the grass.', '在草地上把球踢给你的朋友。'],
      ['robot', '机器人', '心爱玩具', 'This cool [ ___ ] can walk and talk!', '这个酷酷的机器人会走路还会说话！'],
      ['kite', '风筝', '心爱玩具', 'We fly a colourful [ ___ ] in the park.', '我们在公园里放五彩的风筝。'],
      ['toy car', '玩具汽车', '心爱玩具', 'Tom pushes his fast red [ ___ ] on the floor.', '汤姆在地板上推着他红色的玩具汽车。'],
      ['toy plane', '玩具飞机', '心爱玩具', 'His blue [ ___ ] has two big wings.', '他的蓝色玩具飞机有两只大翅膀。'],
      ['toy bear', '玩具熊', '心爱玩具', 'I hug my soft brown [ ___ ] before sleep.', '睡觉前我抱着柔软的棕色玩具熊。'],
      ['jigsaw puzzle', '拼图', '心爱玩具', 'Let us do this animal [ ___ ] together!', '让我们一起来拼这幅动物拼图吧！'],
      ['favourite', '最喜欢的', '心爱玩具', 'A kite is my [ ___ ] birthday gift.', '风筝是我最喜欢的生日礼物。'],
      // === 沪教牛津版（深圳用）二年级上册 Unit 4: Around my home ===
      ['home', '家', '社区场所', 'There is a green park near my [ ___ ].', '我家附近有一座绿树成荫的公园。'],
      ['park', '公园', '社区场所', 'Children run and play kites in the [ ___ ].', '孩子们在公园里奔跑放风筝。'],
      ['zoo', '动物园', '社区场所', 'We can see pandas and tigers at the [ ___ ].', '我们在动物园能看见熊猫和老虎。'],
      ['cinema', '电影院', '社区场所', 'My family watches a fun film at the [ ___ ].', '我们一家在电影院看有趣的电影。'],
      ['pet shop', '宠物店', '社区场所', 'You can see cute puppies in the [ ___ ].', '在宠物店里你能看到可爱的小狗。'],
      ['fruit shop', '水果店', '社区场所', 'Mom buys pears and peaches at the [ ___ ].', '妈妈在水果店买梨子和桃子。'],
      ['toy shop', '玩具店', '社区场所', 'There are many robots in that [ ___ ].', '那家玩具店里有许多机器人。'],
      ['shopping centre', '购物中心', '社区场所', 'We go to the big [ ___ ] on Saturday.', '星期六我们去大型购物中心。'],
      ['near', '在……附近', '方位与购物', 'The fruit shop is [ ___ ] our school.', '水果店就在我们学校附近。'],
      ['want', '想要', '方位与购物', 'I [ ___ ] to buy a lantern for my sister.', '我想要给妹妹买一盏灯笼。'],
      ['buy', '买', '方位与购物', 'Where can we [ ___ ] fresh bread and milk?', '我们在哪里可以买到新鲜面包和牛奶？'],
      // === 沪教牛津版（深圳用）二年级上册 Unit 5: Farms ===
      ['farm', '农场', '农场动物', 'Uncle Wang has cows and sheep on his [ ___ ].', '王叔叔的农场里有奶牛和绵羊。'],
      ['cow', '奶牛', '农场动物', 'A black and white [ ___ ] gives us fresh milk.', '黑白花纹的奶牛为我们提供新鲜牛奶。'],
      ['sheep', '绵羊', '农场动物', 'The white [ ___ ] eats green grass on the hill.', '白色的绵羊在山坡上吃青草。'],
      ['pig', '猪', '农场动物', 'A fat pink [ ___ ] sleeps on the farm.', '一只胖乎乎的粉红小猪在农场睡觉。'],
      ['chick', '小鸡', '农场动物', 'The yellow baby [ ___ ] says peep, peep!', '黄色的小鸡发出叽叽的叫声！'],
      ['chicken', '鸡；鸡肉', '农场动物', 'We have rice and [ ___ ] for lunch today.', '今天午餐我们吃米饭和鸡肉。'],
      ['big', '大的', '大小特征', 'An elephant is [ ___ ], and a mouse is small.', '大象很大，而小老鼠很小。'],
      ['small', '小的', '大小特征', 'A little chick is very [ ___ ] and cute.', '小雏鸡又小又可爱。'],
      ['animal', '动物', '农场动物', 'What is your favourite [ ___ ] on the farm?', '农场上你最喜欢的动物是什么？'],
      // === 沪教牛津版（深圳用）二年级上册 Unit 6: Mid-Autumn Festival ===
      ['Mid-Autumn Festival', '中秋节', '中秋佳节', 'Families get together at the [ ___ ].', '中秋节全家人团聚在一起。'],
      ['mooncake', '月饼', '中秋佳节', 'This round [ ___ ] tastes sweet and yummy.', '这块圆圆的月饼尝起来香甜可口。'],
      ['lantern', '灯笼', '中秋佳节', 'I hold a glowing red [ ___ ] in the evening.', '傍晚我提着一盏红彤彤的灯笼。'],
      ['riddle', '谜语', '中秋佳节', 'Read the [ ___ ] on the lantern and guess!', '读一读灯笼上的谜语猜一猜！'],
      ['bright', '明亮的', '中秋佳节', 'The full moon is round and [ ___ ] tonight.', '今晚的满月又圆又明亮。'],
      ['celebrate', '庆祝', '中秋佳节', 'How do people [ ___ ] this happy festival?', '人们怎样庆祝这个快乐的节日？'],
      ['eat mooncakes', '吃月饼', '中秋佳节', 'We [ ___ ] and drink tea with grandpa.', '我们和爷爷一起吃月饼喝茶。'],
      ['look at the moon', '赏月', '中秋佳节', 'At night we go outside and [ ___ ].', '夜晚我们走到院子里赏月。'],
      ['play with lanterns', '玩灯笼', '中秋佳节', 'Children love to [ ___ ] in the park.', '孩子们喜欢在公园里提着玩灯笼。'],
      ['solve riddles', '猜谜语', '中秋佳节', 'It is fun to [ ___ ] with my cousin!', '和表兄妹一起猜谜语真有趣！'],
      // === 沪教牛津版（深圳用）二年级下册 Unit 1: Fun about food ===
      ['food', '食物', '中华美食', 'What healthy [ ___ ] do you like for lunch?', '午餐你喜欢吃什么健康的食物？'],
      ['rice', '米饭', '中华美食', 'I eat a bowl of white [ ___ ] and fish.', '我吃一碗白米饭配鱼肉。'],
      ['fish ball', '鱼丸', '中华美食', 'There is a bouncy [ ___ ] in my soup.', '我的汤里有一颗弹牙的鱼丸。'],
      ['congee', '粥', '中华美食', 'Grandma cooks warm [ ___ ] in the morning.', '奶奶早上煮了暖胃的粥。'],
      ['baozi', '包子', '中华美食', 'I eat a hot [ ___ ] and drink milk.', '我吃一个热腾腾的包子并喝牛奶。'],
      ['dim sum', '点心', '中华美食', 'Cantonese [ ___ ] is famous and delicious.', '广式点心远近闻名又好吃。'],
      ['eat', '吃', '中华美食', 'Wash your hands before you [ ___ ] food.', '吃东西之前要先洗手。'],
      ['yummy', '好吃的', '中华美食', 'Mmm! Mom makes [ ___ ] cakes for us.', '哇！妈妈为我们做了好吃的蛋糕。'],
      // === 沪教牛津版（深圳用）二年级下册 Unit 2: Keep clean ===
      ['clean', '干净的', '讲卫生', 'Keep your desk and hands neat and [ ___ ].', '保持你的书桌和双手整洁干净。'],
      ['dirty', '脏的', '讲卫生', 'My hands are [ ___ ] after playing with mud.', '玩过泥巴后我的手脏了。'],
      ['wash', '洗', '讲卫生', 'Please [ ___ ] the apples with clean water.', '请用清水把苹果洗干净。'],
      ['wash my hands', '洗手', '讲卫生', 'I [ ___ ] with soap before every meal.', '每顿饭前我都用肥皂洗手。'],
      ['brush my teeth', '刷牙', '讲卫生', 'I [ ___ ] every morning and at bedtime.', '我每天早上和睡前都会刷牙。'],
      ['wash my face', '洗脸', '讲卫生', 'I get up at seven and [ ___ ].', '我七点起床然后洗脸。'],
      ['hands', '双手（复数）', '讲卫生', 'Clap your two [ ___ ] to the happy music!', '随着欢快的音乐拍拍你的双手！'],
      ['teeth', '牙齿（复数）', '讲卫生', 'Brushing keeps our white [ ___ ] strong.', '勤刷牙让我们洁白的牙齿更坚固。'],
      ['face', '脸', '讲卫生', 'She has a big smile on her [ ___ ].', '她的脸上带着灿烂的笑容。'],
      ['soap', '肥皂', '讲卫生', 'Use [ ___ ] and water to clean dirty hands.', '用肥皂和清水洗净脏手。'],
      ['water', '水', '讲卫生', 'Drink plenty of clean [ ___ ] every day.', '每天要喝充足的干净饮用水。'],
      ['every day', '每天', '讲卫生', 'We read English and exercise [ ___ ].', '我们每天读英语并锻炼身体。'],
      ['bedtime', '睡觉时间', '讲卫生', 'It is nine o clock. It is [ ___ ] now!', '九点钟啦，现在到了睡觉时间！'],
      // === 沪教牛津版（深圳用）二年级下册 Unit 3: School clubs ===
      ['club', '社团', '校园社团', 'Which school [ ___ ] do you want to join?', '你想加入哪一个学校社团？'],
      ['school clubs', '学校社团', '校园社团', 'We have many fun [ ___ ] on Friday.', '星期五我们有许多有趣的学校社团。'],
      ['paper-cutting', '剪纸艺术', '校园社团', 'Chinese red [ ___ ] looks very pretty.', '中国红纸剪纸艺术看起来真精美。'],
      ['do paper-cutting', '做剪纸', '校园社团', 'In the craft club, we learn to [ ___ ].', '在手工社团里，我们学习做剪纸。'],
      ['lion dance', '舞狮', '校园社团', 'The traditional [ ___ ] drums beat loudly!', '传统舞狮的鼓声敲得震天响！'],
      ['do the lion dance', '表演舞狮', '校园社团', 'Strong boys practise how to [ ___ ].', '强壮的男孩们练习如何表演舞狮。'],
      ['shuttlecock', '毽子', '校园社团', 'This colourful feather [ ___ ] flies up!', '这只五彩羽毛毽子飞起来啦！'],
      ['kick a shuttlecock', '踢毽子', '校园社团', 'Can you [ ___ ] ten times with one foot?', '你能单脚连续踢毽子十下吗？'],
      ['join', '加入', '校园社团', 'Come and [ ___ ] our happy music club!', '快来加入我们快乐的音乐社团吧！'],
      ['member', '成员', '校园社团', 'Every [ ___ ] in our team helps each other.', '我们队里的每位成员都互相帮助。'],
      ['have a try', '试一试', '校园社团', 'Do not be shy. Come and [ ___ ]!', '别害羞，快来试一试吧！'],
      ['crafts', '手工', '校园社团', 'We make paper masks and fun [ ___ ].', '我们制作纸面具和有趣的手工。'],
      ['mask', '面具', '校园社团', 'He wears a funny lion [ ___ ] in the show.', '他在演出中戴着一个有趣的狮子面具。'],
      // === 沪教牛津版（深圳用）二年级下册 Unit 4: People and animals ===
      ['people', '人；人们', '人与动物', 'Many [ ___ ] walk and jog in the park.', '许多人在公园里散步和慢跑。'],
      ['different', '不同的', '人与动物', 'People and birds move in [ ___ ] ways.', '人类和鸟儿运动的方式是不同的。'],
      ['bird', '鸟', '人与动物', 'A little [ ___ ] flies high with two wings.', '一只小鸟展开双翅高高飞翔。'],
      ['wing', '翅膀', '人与动物', 'Look! The white bird flaps each [ ___ ].', '看！白鸟扇动着每一只翅膀。'],
      ['leg', '腿', '人与动物', 'Stand on one [ ___ ] and keep your balance.', '单腿站立并保持身体平衡。'],
      ['fly', '飞', '人与动物', 'Birds have wings so they can [ ___ ] in the sky.', '鸟儿长着翅膀所以能在天空飞翔。'],
      ['run', '跑', '人与动物', 'Rabbits and horses can [ ___ ] very quickly.', '兔子和马儿能跑得非常快。'],
      ['walk', '走；步行', '人与动物', 'I [ ___ ] to school with my sister.', '我和姐姐一起步行去上学。'],
      ['climb', '爬；攀爬', '人与动物', 'Little monkeys can [ ___ ] tall trees.', '小猴子会爬高高的大树。'],
      ['strong', '强壮的', '人与动物', 'Elephants have [ ___ ] legs and long noses.', '大象有强壮的双腿和长鼻子。'],
      // === 沪教牛津版（深圳用）二年级下册 Unit 5: Who is your hero ===
      ['hero', '英雄', '身边榜样', 'Who is the [ ___ ] in your heart?', '你心目中的英雄是谁？'],
      ['helpful', '乐于助人的', '身边榜样', 'Sam cleans the blackboard. He is [ ___ ].', '山姆帮忙擦黑板，他真乐于助人。'],
      ['worried', '担心的', '身边榜样', 'Do not be [ ___ ]; I can help you find it.', '别担心，我可以帮你找到它。'],
      ['teacher', '老师', '身边榜样', 'Our English [ ___ ] tells fun stories.', '我们的英语老师会讲有趣的故事。'],
      ['nurse', '护士', '身边榜样', 'The kind [ ___ ] takes care of sick children.', '善良的护士细心照料生病的孩子。'],
      ['friend', '朋友', '身边榜样', 'A good [ ___ ] shares joy and helps you.', '好朋友会分享快乐并帮助你。'],
      ['give a hand', '帮忙', '身边榜样', 'When friends need help, let us [ ___ ]!', '当朋友需要帮助时，让我们搭把手帮忙！'],
      ['care', '关心；照顾', '身边榜样', 'Parents love and [ ___ ] about us every day.', '父母每天都爱护和关心着我们。'],
      // === 沪教牛津版（深圳用）二年级下册 Unit 6: Be honest ===
      ['honest', '诚实的', '诚实守信', 'Everyone trusts an [ ___ ] child.', '大家都信任诚实的孩子。'],
      ['truth', '真相', '诚实守信', 'Brave children never hide the [ ___ ].', '勇敢的孩子从不隐瞒真相。'],
      ['tell the truth', '说实话', '诚实守信', 'We should always be honest and [ ___ ].', '我们应当永远诚实并说实话。'],
      ['lie', '谎言', '诚实守信', 'Never tell a [ ___ ] to fool the farmers.', '绝不要说谎言去欺骗农夫。'],
      ['true', '真的', '诚实守信', 'Is this story [ ___ ] or just a dream?', '这个故事是真的还是一场梦？'],
      ['sorry', '对不起', '诚实守信', 'Say [ ___ ] bravely when you make a mistake.', '犯了错要勇敢地说声对不起。'],
      ['farmer', '农民', '诚实守信', 'The hard-working [ ___ ] grows rice on the farm.', '勤劳的农民在农场上种水稻。'],
      ['wolf', '狼', '诚实守信', 'A grey [ ___ ] ran out from the dark woods!', '一只灰狼从幽暗的树林里窜了出来！'],
      ['boy', '男孩', '诚实守信', 'The shepherd [ ___ ] learned to be honest.', '放羊的小男孩学会了诚实守信。'],
      ['sleep', '睡觉', '诚实守信', 'Go to [ ___ ] early so you wake up fresh.', '早点睡觉，醒来才会精神饱满。'],
      ['fall asleep', '入睡', '诚实守信', 'Listen to soft music and [ ___ ] peacefully.', '听着轻柔的音乐安稳入睡。']
    ],
    middle: [
      ['library', '图书馆', '场所', 'Keep quiet when reading in the [ ___ ].', '在图书馆阅读时要保持安静。'],
      ['bridge', '桥梁', '建筑', 'Walk across the stone [ ___ ] over the creek.', '走过小溪上的石桥。'],
      ['forest', '森林', '自然', 'Many wild animals live in the [ ___ ].', '许多野生动物生活在森林里。'],
      ['season', '季节', '时间', 'Autumn is my favorite [ ___ ] of the year.', '秋天是一年中我最喜欢的季节。'],
      ['weather', '天气', '自然', 'Check the [ ___ ] before going on a picnic.', '去野餐前先看看天气。'],
      ['notebook', '笔记本', '学习', 'Write down new words in your [ ___ ].', '把新单词记在笔记本里。'],
      ['kitchen', '厨房', '居家', 'Mom is baking apple pie in the [ ___ ].', '妈妈正在厨房烤苹果派。'],
      ['garden', '花园', '居家', 'Butterflies dance in the sunlit [ ___ ].', '蝴蝶在阳光花园里起舞。'],
      ['brave', '勇敢的', '品质', 'The [ ___ ] apprentice faced the mist boss.', '勇敢的学徒直面迷雾守护者。'],
      ['clever', '聪明的', '品质', 'That was a very [ ___ ] way to solve it.', '那是一个非常聪明的解法。'],
      ['careful', '细心的', '品质', 'Be [ ___ ] when pouring the glowing potion.', '倾倒发光魔药时要细心。'],
      ['polite', '有礼貌的', '品质', 'Saying please and thank you is [ ___ ].', '说请和谢谢是有礼貌的表现。'],
      ['share', '分享', '动作', 'True friends always [ ___ ] their joy.', '真正的朋友总会分享快乐。'],
      ['healthy', '健康的', '生活', 'Fresh fruit and exercise keep us [ ___ ].', '新鲜水果和运动让我们保持健康。'],
      ['quiet', '安静的', '状态', 'The bamboo grove is peaceful and [ ___ ].', '翠竹林静谧又安宁。'],
      ['bright', '明亮的', '状态', 'A [ ___ ] star guided them home.', '一颗明亮的星星指引他们回家。'],
      ['music', '音乐', '艺术', 'We sing happy songs in [ ___ ] class.', '我们在音乐课上唱快乐的歌。'],
      ['dinner', '晚餐', '生活', 'My family eats [ ___ ] together at six.', '我们一家六点一起吃晚餐。']
    ],
    upper: [
      ['museum', '博物馆', '场所', 'We saw dinosaur fossils at the [ ___ ].', '我们在博物馆看到了恐龙化石。'],
      ['island', '岛屿', '地理', 'The floating [ ___ ] shines in the clouds.', '浮空岛屿在云海间闪耀。'],
      ['mountain', '高山', '地理', 'We climbed to the top of the [ ___ ].', '我们爬上了高山之巅。'],
      ['lantern', '灯笼', '物品', 'The mage carries a glowing [ ___ ] at night.', '小法师夜晚提着发光的灯笼。'],
      ['compass', '指南针', '工具', 'A [ ___ ] always points to the north.', '指南针总是指向北方。'],
      ['science', '科学', '学科', 'We did a fun experiment in [ ___ ] class.', '我们在科学课上做了有趣的实验。'],
      ['history', '历史', '学科', 'She loves reading stories about ancient [ ___ ].', '她喜欢读关于古代历史的故事。'],
      ['planet', '行星', '宇宙', 'Earth is a blue [ ___ ] in the solar system.', '地球是太阳系里一颗蓝色的行星。'],
      ['festival', '节日', '文化', 'The Lantern [ ___ ] is full of colorful lights.', '元宵节到处都是五彩花灯。'],
      ['journey', '旅程', '探索', 'Our magical [ ___ ] begins in the valley.', '我们的奇幻旅程从溪谷启程。'],
      ['discover', '发现', '动作', 'Explorers hope to [ ___ ] hidden runes.', '探险者希望能发现隐藏符文。'],
      ['practice', '练习', '动作', 'Daily [ ___ ] helps you speak clearly.', '每日练习能帮你表达更流利。'],
      ['protect', '保护', '动作', 'We must [ ___ ] the clean rivers and forests.', '我们必须保护清澈的河流与森林。'],
      ['secret', '秘密', '探索', 'The old scroll holds a [ ___ ] formula.', '古卷里藏着一道秘密配方。'],
      ['curious', '好奇的', '品质', 'Stay [ ___ ] about how the universe works.', '对宇宙如何运转保持好奇心。'],
      ['patient', '耐心的', '品质', 'A good alchemist must be calm and [ ___ ].', '优秀的炼金师必须冷静且有耐心。'],
      ['explore', '探索', '动词', 'Young mages [ ___ ] uncharted sky islands.', '年轻法师探索未知的浮空岛屿。'],
      ['future', '未来', '时间', 'What do you want to be in the [ ___ ]?', '你在未来想成为什么样的人？']
    ],
    senior: [
      ['ancient', '古老的', '历史', 'Archaeologists studied the [ ___ ] temple.', '考古学家研究了这座古老的神殿。'],
      ['creative', '有创造力的', '品质', 'She came up with a [ ___ ] solution.', '她想出了一个富有创造力的方案。'],
      ['courage', '勇气', '品质', 'It takes [ ___ ] to try something new.', '尝试新事物需要勇气。'],
      ['wisdom', '智慧', '抽象', 'Books pass down human [ ___ ] across ages.', '书籍跨越时代传承着人类智慧。'],
      ['gravity', '重力', '科学', 'Newton discovered the law of [ ___ ].', '牛顿发现了万有引力定律。'],
      ['oxygen', '氧气', '科学', 'Green plants release [ ___ ] into the air.', '绿色植物向空气中释放氧气。'],
      ['galaxy', '星系', '宇宙', 'The Milky Way is a vast spiral [ ___ ].', '银河系是一个庞大的旋涡星系。'],
      ['eclipse', '日食/月食', '天文', 'We watched a rare solar [ ___ ] safely.', '我们安全地观赏了罕见的日食。'],
      ['horizon', '地平线', '自然', 'Golden light spread across the [ ___ ].', '金色光芒洒满地平线。'],
      ['harmony', '和谐', '人文', 'People and nature should live in [ ___ ].', '人与自然应当和谐共生。'],
      ['inspire', '启发/激励', '动词', 'Great poems [ ___ ] readers for centuries.', '伟大的诗篇数百年来不断启发读者。'],
      ['observe', '观察', '动词', 'Scientists carefully [ ___ ] every detail.', '科学家仔细观察每一个细节。'],
      ['achieve', '实现/达成', '动词', 'Hard work helps you [ ___ ] your goals.', '勤奋努力能帮你实现目标。'],
      ['compare', '比较', '动词', 'Let us [ ___ ] the two different methods.', '让我们比较这两种不同的方法。'],
      ['explain', '解释', '动词', 'Can you [ ___ ] why ice floats on water?', '你能解释为什么冰会浮在水面上吗？'],
      ['predict', '预测', '动词', 'Weather satellites help [ ___ ] storms.', '气象卫星有助于预测风暴。'],
      ['improve', '提升/改进', '动词', 'Reviewing mistakes will [ ___ ] your score.', '复习错题会提升你的成绩。'],
      ['precious', '珍贵的', '形容词', 'Time is the most [ ___ ] treasure we have.', '时间是我们拥有最珍贵的宝藏。'],
      ['accurate', '准确的', '形容词', 'Please make sure your calculation is [ ___ ].', '请确保你的计算是准确的。'],
      ['flexible', '灵活的', '形容词', 'Bamboo is strong yet [ ___ ] in the wind.', '竹子在风中既坚韧又灵活。'],
      ['grateful', '感激的', '形容词', 'We are [ ___ ] for our teachers and friends.', '我们感激师长与朋友的陪伴。'],
      ['tradition', '传统', '文化', 'Eating zongzi is a Dragon Boat [ ___ ].', '吃粽子是端午节的传统习俗。'],
      ['challenge', '挑战', '成长', 'Every difficult puzzle is a fun [ ___ ].', '每道难题都是一次有趣的挑战。'],
      ['strategy', '策略', '思维', 'A smart [ ___ ] makes the boss battle easier.', '巧妙的策略让守关之战更轻松。'],
      ['treasure', '宝藏', '奇幻', 'Knowledge is a [ ___ ] no one can steal.', '知识是无人能偷走的宝藏。'],
      ['solution', '解决方案', '逻辑', 'There is more than one [ ___ ] to the problem.', '这道问题不止一种解决方案。'],
      ['balance', '平衡', '科学', 'Ecosystems depend on a delicate [ ___ ].', '生态系统依赖微妙的平衡。']
    ]
  };

  // ==================== 二、云梦竹林分龄图谱 (古诗 / 成语 / 博物百科) ====================
  // 古诗：[上句, 下句, 诗名, 作者, 飞花缺字下句, 缺字, 干扰字列表]
  const POETRY_ATLAS = {
    junior: [
      ['床前明月光', '疑是地上霜', '《静夜思》', '李白', '疑是地上[ ___ ]', '霜', ['雪', '雾', '云']],
      ['白日依山尽', '黄河入海流', '《登鹳雀楼》', '王之涣', '黄河入[ ___ ]流', '海', ['江', '山', '天']],
      ['春眠不觉晓', '处处闻啼鸟', '《春晓》', '孟浩然', '处处闻[ ___ ]鸟', '啼', ['飞', '鸣', '歌']],
      ['鹅鹅鹅', '曲项向天歌', '《咏鹅》', '骆宾王', '白毛浮[ ___ ]水', '绿', ['清', '蓝', '碧']],
      ['锄禾日当午', '汗滴禾下土', '《悯农》', '李绅', '谁知盘中[ ___ ]', '餐', ['米', '饭', '谷']],
      ['离离原上草', '一岁一枯荣', '《赋得古原草送别》', '白居易', '野火烧不[ ___ ]', '尽', ['完', '灭', '休']],
      ['危楼高百尺', '手可摘星辰', '《夜宿山寺》', '李白', '手可摘[ ___ ]辰', '星', ['月', '日', '云']],
      ['小荷才露尖尖角', '早有蜻蜓立上头', '《小池》', '杨万里', '早有[ ___ ]立上头', '蜻蜓', ['蝴蝶', '蜜蜂', '燕子']],
      ['草长莺飞二月天', '拂堤杨柳醉春烟', '《村居》', '高鼎', '忙趁东风放[ ___ ]', '纸鸢', ['风铃', '花灯', '竹笛']],
      ['举头望明月', '低头思故乡', '《静夜思》', '李白', '低头思[ ___ ]', '故乡', ['朋友', '山川', '江南']]
    ],
    middle: [
      ['竹外桃花三两枝', '春江水暖鸭先知', '《惠崇春江晚景》', '苏轼', '春江水暖[ ___ ]先知', '鸭', ['鹅', '鱼', '燕']],
      ['飞流直下三千尺', '疑是银河落九天', '《望庐山瀑布》', '李白', '疑是[ ___ ]落九天', '银河', ['白练', '彩霞', '星河']],
      ['碧玉妆成一树高', '万条垂下绿丝绦', '《咏柳》', '贺知章', '二月春风似[ ___ ]', '剪刀', ['画笔', '明镜', '丝带']],
      ['两个黄鹂鸣翠柳', '一行白鹭上青天', '《绝句》', '杜甫', '窗含西岭千秋[ ___ ]', '雪', ['月', '风', '霜']],
      ['独在异乡为异客', '每逢佳节倍思亲', '《九月九日忆山东兄弟》', '王维', '每逢佳节倍思[ ___ ]', '亲', ['家', '乡', '友']],
      ['停车坐爱枫林晚', '霜叶红于二月花', '《山行》', '杜牧', '霜叶红于[ ___ ]花', '二月', ['三月', '春日', '百花']],
      ['两岸猿声啼不住', '轻舟已过万重山', '《早发白帝城》', '李白', '轻舟已过[ ___ ]山', '万重', ['千里', '百丈', '五岳']],
      ['不识庐山真面目', '只缘身在此山中', '《题西林壁》', '苏轼', '横看成岭侧成[ ___ ]', '峰', ['崖', '谷', '林']]
    ],
    upper: [
      ['春风又绿江南岸', '明月何时照我还', '《泊船瓜洲》', '王安石', '春风又[ ___ ]江南岸', '绿', ['暖', '吹', '满']],
      ['接天莲叶无穷碧', '映日荷花别样红', '《晓出净慈寺送林子方》', '杨万里', '映日[ ___ ]别样红', '荷花', ['桃花', '杏花', '梅花']],
      ['海内存知己', '天涯若比邻', '《送杜少府之任蜀州》', '王勃', '天涯若[ ___ ]邻', '比', ['近', '相', '共']],
      ['山重水复疑无路', '柳暗花明又一村', '《游山西村》', '陆游', '柳暗花明又一[ ___ ]', '村', ['春', '城', '峰']],
      ['粉骨碎身浑不怕', '要留清白在人间', '《石灰吟》', '于谦', '要留[ ___ ]在人间', '清白', ['浩气', '芳名', '丹心']],
      ['千磨万击还坚劲', '任尔东西南北风', '《竹石》', '郑板桥', '任尔东西[ ___ ]风', '南北', ['春夏', '寒暑', '山水']],
      ['洛阳亲友如相问', '一片冰心在玉壶', '《芙蓉楼送辛渐》', '王昌龄', '一片[ ___ ]在玉壶', '冰心', ['明月', '清泉', '丹心']],
      ['落红不是无情物', '化作春泥更护花', '《己亥杂诗》', '龚自珍', '化作[ ___ ]更护花', '春泥', ['青泥', '沃土', '清露']]
    ],
    senior: [
      ['大漠孤烟直', '长河落日圆', '《使至塞上》', '王维', '长河落日[ ___ ]', '圆', ['红', '残', '沉']],
      ['会当凌绝顶', '一览众山小', '《望岳》', '杜甫', '一览众山[ ___ ]', '小', ['低', '远', '平']],
      ['长风破浪会有时', '直挂云帆济沧海', '《行路难》', '李白', '直挂[ ___ ]济沧海', '云帆', ['白帆', '孤舟', '归帆']],
      ['采菊东篱下', '悠然见南山', '《饮酒》', '陶渊明', '悠然见[ ___ ]山', '南', ['东', '青', '远']],
      ['先天下之忧而忧', '后天下之乐而乐', '《岳阳楼记》', '范仲淹', '后天下之[ ___ ]而乐', '乐', ['喜', '安', '福']],
      ['沉舟侧畔千帆过', '病树前头万木春', '《酬乐天扬州初逢席上见赠》', '刘禹锡', '病树前头万木[ ___ ]', '春', ['新', '青', '荣']],
      ['但愿人长久', '千里共婵娟', '《水调歌头》', '苏轼', '千里共[ ___ ]', '婵娟', ['明月', '星河', '清辉']],
      ['潮平两岸阔', '风正一帆悬', '《次北固山下》', '王湾', '风正一[ ___ ]悬', '帆', ['舟', '月', '旗']]
    ]
  };

  // 成语与百科事实：[主题, 正确描述, 类别, 错项描述(用于真伪辨识与干扰项)]
  const FACT_ATLAS = {
    junior: [
      ['大熊猫', '我国特有的珍稀动物，最爱吃竹子', '自然动物', '生活在南极冰原，靠捕食海豹为生'],
      ['指南针', '可以辨别南北方向的中国古代发明', '古代智慧', '用来测量体温和天气湿度的玻璃管'],
      ['中秋节', '农历八月十五赏月吃月饼的传统节日', '中华民俗', '农历正月初五赛龙舟吃粽子的节日'],
      ['蜜蜂', '勤劳采蜜并帮助花朵传粉的昆虫', '自然动物', '只会生活在深海里的发光鱼类'],
      ['彩虹', '雨后阳光穿过水滴折射形成的七彩光带', '自然现象', '夜晚星星掉进云层里画出的彩色桥梁'],
      ['变色龙', '能随环境改变体表颜色保护自己的爬行动物', '自然动物', '长着透明翅膀能在水中呼吸的鸟类'],
      ['春节', '贴春联、守岁、拜年的农历新年', '中华民俗', '每年秋天登高插茱萸的节日'],
      ['向日葵', '花盘生长期间会朝向阳光转动的植物', '植物百科', '只能生长在完全黑暗洞穴里的菌类'],
      ['啄木鸟', '用尖嘴啄开树皮捉害虫的“森林医生”', '自然动物', '不会飞翔、生活在沙漠中的大型走禽'],
      ['水蒸气', '水受热蒸发后变成的无色透明气体', '科学常识', '水结冰后变成的白色坚硬石头']
    ],
    middle: [
      ['造纸术', '东汉蔡伦改进工艺，让书籍得以广泛传播', '四大发明', '明朝郑和发明，用于远洋航海定位'],
      ['太阳系八大行星', '水星、金星、地球、火星、木星、土星、天王星、海王星', '天文探索', '包含月球、冥王星和北极星在内的恒星群'],
      ['鲸鱼', '用肺呼吸、胎生哺乳的海洋哺乳动物', '海洋生物', '用鳃呼吸、产卵繁殖的最大鱼类'],
      ['长城', '古代中国为抵御北方游牧侵扰修建的伟大防御工程', '历史遗迹', '唐代为水上漕运开凿的南北大运河'],
      ['声音传播', '依靠空气、水或固体等介质振动传播，真空不能传声', '声学常识', '在完全真空的外太空中传播速度比光还快'],
      ['岁寒三友', '松、竹、梅三种经冬不凋或凌寒绽放的植物', '传统文化', '桃、李、杏三种春季盛开的果树'],
      ['蚕的蜕变', '家蚕一生经历卵、幼虫、蛹、成虫四个完全变态发育阶段', '生命观察', '蚕宝宝长大后会直接变成蜘蛛织网捕虫'],
      ['北极星指北', '北极星位于地球地轴北极延长线附近，夜晚可帮旅人辨别正北方向', '天文常识', '北极星每天中午出现在正南方天空最亮的位置']
    ],
    upper: [
      ['光合作用', '绿色植物利用阳光将二氧化碳和水转化为养分并释放氧气', '生命科学', '动物在夜晚吸收氧气制造阳光的过程'],
      ['地震预警', '利用电磁波比地震波传播更快的原理争取避险时间', '科学防灾', '通过观察云朵形状提前一个月精准预报地震'],
      ['四大名著', '《西游记》《三国演义》《水浒传》《红楼梦》', '文学常识', '《史记》《资治通鉴》《聊斋志异》《诗经》'],
      ['青藏高原', '平均海拔超过4000米、被称为“世界屋脊”的高原', '中国地理', '我国地势最低平、河网最密集的冲积平原'],
      ['活字印刷术', '北宋毕昇发明泥活字，大幅提升典籍印制效率', '科技史话', '秦朝李斯发明，用于在青铜器上铭刻小篆'],
      ['水的反常膨胀', '水在4摄氏度密度最大，结冰体积变大故冰浮于水面', '物理科学', '水结冰后密度剧增，因此冰块总会沉入湖底'],
      ['丝绸之路', '汉代张骞出使西域开辟的连接亚欧的陆上商贸文化通道', '历史交通', '宋代仅限于江南运河内部的水上粮食通道'],
      ['都江堰', '战国时期李冰父子修建的无坝引水大型古代水利工程', '工程奇迹', '清代修建的跨海石拱桥工程']
    ],
    senior: [
      ['《史记》', '西汉司马迁所著我国第一部纪传体通史', '史学经典', '北宋司马光主持编纂的编年体通史'],
      ['光速', '真空中每秒约30万千米，是目前已知宇宙信息传播极速', '物理常数', '与声音在空气中的传播速度大致相等'],
      ['大气主要成分', '氮气约占78%、氧气约占21%及少量稀有气体', '化学常识', '氧气约占78%、二氧化碳约占21%'],
      ['三苏', '北宋文豪苏洵、苏轼、苏辙父子三人，皆列唐宋八大家', '文学史', '唐代边塞诗人高适、岑参、王昌龄合称'],
      ['臭氧层', '位于平流层中，能吸收大部分太阳紫外线保护地球生命', '地球科学', '位于地壳深处，专门负责引发火山喷发的岩浆层'],
      ['惯性定律', '牛顿第一定律：物体不受外力作用时保持静止或匀速直线运动', '经典力学', '物体运动速度越快，受到的重力就自动越小'],
      ['《资治通鉴》', '北宋司马光主持编纂的我国第一部编年体通史巨著', '史学经典', '东汉班固撰写的断代体诗歌总集'],
      ['杠杆平衡原理', '动力乘以动力臂等于阻力乘以阻力臂，省力杠杆必然费距离', '经典力学', '使用任何杠杆都能既省一半的力又省一半的距离']
    ]
  };

  // 成语四字拼装：[成语, 释义]
  const IDIOM_ATLAS = {
    junior: [
      ['井底之蛙', '小青蛙坐在井底只看到井口那么大的一小块天'],
      ['拔苗助长', '心急把禾苗往上拔高，结果禾苗反而枯萎了'],
      ['五颜六色', '形容许多种鲜艳好看的颜色聚在一起'],
      ['春暖花开', '春天天变暖和了，美丽的鲜花纷纷盛开'],
      ['一心一意', '做事情专心认真，不想别的事情'],
      ['百花齐放', '各种各样的鲜花一起热闹地盛开']
    ],
    middle: [
      ['守株待兔', '比喻不主动努力却妄想坐享侥幸'],
      ['亡羊补牢', '出了差错及时补救还不算晚'],
      ['掩耳盗铃', '比喻自己欺骗自己，明明掩盖不住却偏要设法掩盖'],
      ['画蛇添足', '比喻多此一举，反而弄巧成拙'],
      ['画龙点睛', '比喻写文章或说话在关键处加上精辟一笔使内容生动'],
      ['刻舟求剑', '比喻拘泥不知变通、不懂得根据变化看问题']
    ],
    upper: [
      ['自相矛盾', '比喻言语或行为前后抵触不一致'],
      ['水滴石穿', '只要坚持不懈，微小的力量也能成就大事'],
      ['破釜沉舟', '比喻下定决心不留退路，誓要取得胜利'],
      ['卧薪尝胆', '形容人刻苦自励、发愤图强'],
      ['负荆请罪', '表示主动向对方诚恳认错赔礼'],
      ['高山流水', '比喻知己难遇或乐曲高妙']
    ],
    senior: [
      ['曲高和寡', '原指知音难觅，后多比喻言论或作品过于高深难懂'],
      ['一鼓作气', '趁着士气正盛一举完成任务（出自《曹刿论战》）'],
      ['运筹帷幄', '指在军帐中谋划策略，形容善于筹划指挥'],
      ['扑朔迷离', '原出自《木兰诗》，后形容事物错综复杂难以辨明'],
      ['世外桃源', '源自陶渊明《桃花源记》，比喻安宁美好的理想境界'],
      ['韦编三绝', '孔子勤读《周易》多次翻断皮绳，形容读书刻苦勤奋']
    ]
  };

  // ==================== 三、按学科与题型动态生成大题池 ====================

  function resolveAtlasTier(atlas, ageTier) {
    if (atlas[ageTier]) return atlas[ageTier];
    if (ageTier === 'upper') {
      const mid = atlas.middle || [];
      const sen = atlas.senior || [];
      return mid.slice(Math.floor(mid.length / 2)).concat(sen.slice(0, Math.ceil(sen.length / 2)));
    }
    return atlas.junior || [];
  }

  function buildEnglishPool(ageTier) {
    const list = resolveAtlasTier(EN_ATLAS, ageTier);
    const phraseEntries = list.filter((e) => /[\s-]/.test(e[0]));
    const wordEntries = list.filter((e) => !/[\s-]/.test(e[0]));
    const phraseTokenPool = Array.from(
      new Set(
        phraseEntries
          .reduce((acc, e) => acc.concat(String(e[0]).split(/\s+/)), [])
          .filter((t) => /^[a-z]{2,8}$/.test(t))
      )
    );
    const choice = [];
    const judge = [];
    const cloze = [];
    const match = [];
    const spell = [];

    list.forEach((entry, idx) => {
      const [word, zh, cat, sent, sentZh] = entry;
      const isPhrase = /[\s-]/.test(word);
      const label = isPhrase ? '短语' : '单词';
      const peerGroup = isPhrase && phraseEntries.length >= 4 ? phraseEntries : !isPhrase && wordEntries.length >= 4 ? wordEntries : list;
      let candidates = peerGroup.filter((e) => e[0] !== word && e[1] !== zh);
      if (candidates.length < 3) {
        candidates = list.filter((e) => e[0] !== word && e[1] !== zh);
      }
      const sameCat = shuffle(candidates.filter((e) => e[2] === cat));
      const diffCat = shuffle(candidates.filter((e) => e[2] !== cat));
      const others = sameCat.concat(diffCat).slice(0, 3);

      // 1. 四选一（奇偶交替：英译中 / 中译英，丰富变化！）
      if (idx % 2 === 0) {
        choice.push({
          id: `mg_en_${ageTier}_c_${idx}`,
          subject: 'english',
          ageTier,
          qType: 'choice',
          prompt: `${label} "${word}" 的中文意思是？`,
          subPrompt: `${cat}词汇 · 语灵图谱`,
          options: [zh, others[0][1], others[1][1], others[2][1]],
          answerText: zh,
          explain: `${word} 意为“${zh}”。例句：${sent.replace(/\[\s*___\s*\]/g, word)}（${sentZh}）`
        });
      } else {
        choice.push({
          id: `mg_en_${ageTier}_c_${idx}`,
          subject: 'english',
          ageTier,
          qType: 'choice',
          prompt: `中文“${zh}”对应的英语${label}是哪一个？`,
          subPrompt: `${cat}词汇 · 逆向记忆`,
          options: [word, others[0][0], others[1][0], others[2][0]],
          answerText: word,
          explain: `“${zh}”对应英语 ${word}。例句：${sent.replace(/\[\s*___\s*\]/g, word)}`
        });
      }

      // 2. 情景秘卷填空 (cloze)
      cloze.push({
        id: `mg_en_${ageTier}_cl_${idx}`,
        subject: 'english',
        ageTier,
        qType: 'cloze',
        prompt: `补全英文句子：${sent}`,
        subPrompt: `句意：${sentZh}`,
        options: [word, others[0][0], others[1][0], others[2][0]],
        answerText: word,
        explain: `空位填 ${word}（${zh}）：${sent.replace(/\[\s*___\s*\]/g, word)}`
      });

      // 3. 闪电真伪辨识 (judge)
      const isTrue = Math.random() < 0.5;
      const shownZh = isTrue ? zh : others[0][1];
      judge.push({
        id: `mg_en_${ageTier}_jd_${idx}`,
        subject: 'english',
        ageTier,
        qType: 'judge',
        prompt: `【词义辨伪】${label} "${word}" 的意思是“${shownZh}”。`,
        subPrompt: `${cat}速判 · 真言或伪咒`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: isTrue
          ? `完全正确！${word} 的意思正是“${zh}”。`
          : `这是一道伪咒！${word} 的正确意思是“${zh}”，不是“${shownZh}”。`
      });

      // 4. 星盘配对 (match)
      match.push({
        id: `mg_en_${ageTier}_m_${idx}`,
        subject: 'english',
        ageTier,
        left: word,
        right: zh,
        note: `${word} = ${zh}`
      });

      // 5a. 单词拼词炼金 (spell：3~7 字母纯小写单词，7 字母配 1 个干扰瓶确保最多 8 瓶 2 行不越界)
      if (/^[a-z]{3,7}$/.test(word)) {
        const letters = word.split('');
        const maxDist = letters.length >= 7 ? 1 : 2;
        const alphabet = 'aeiourstlnmpbcdfghkwy';
        const distractors = [];
        for (let k = 0; k < alphabet.length && distractors.length < maxDist; k++) {
          const ch = alphabet[(idx * 3 + k) % alphabet.length];
          if (letters.indexOf(ch) === -1 && distractors.indexOf(ch) === -1) {
            distractors.push(ch);
          }
        }
        spell.push({
          id: `mg_en_${ageTier}_s_${idx}`,
          subject: 'english',
          ageTier,
          title: `【单词炼金】拼出“${zh}”的英文单词`,
          hint: `${cat}主题 · 首字母 ${letters[0]}，共 ${letters.length} 个字母`,
          tokens: letters,
          distractors,
          displayJoiner: '',
          explain: `${word} 意为“${zh}”。${sentZh}`
        });
      } else if (/^[a-z]+(?:-[a-z]+)?(?:\s+[a-z]+(?:-[a-z]+)?){1,3}$/.test(word)) {
        // 5b. 多词短语拼装炼金 (spell：2~4 个词块组成课标高频短语，如 wash my hands / look at the moon)
        const parts = word.split(/\s+/);
        if (parts.every((p) => p.length <= 12)) {
          const wordDists = shuffle(phraseTokenPool.filter((t) => parts.indexOf(t) === -1)).slice(0, 2);
          spell.push({
            id: `mg_en_${ageTier}_sp_${idx}`,
            subject: 'english',
            ageTier,
            title: `【短语炼金】组出“${zh}”的英文短语`,
            hint: `${cat}短语 · 共 ${parts.length} 个英文词块`,
            tokens: parts,
            distractors: wordDists.length ? wordDists : ['park', 'toy'],
            displayJoiner: ' ',
            explain: `固定短语 ${word} 意为“${zh}”。${sentZh}`
          });
        }
      }
    });

    return { choice, judge, cloze, match, spell };
  }

  function buildGeneralPool(ageTier) {
    const poems = resolveAtlasTier(POETRY_ATLAS, ageTier);
    const facts = resolveAtlasTier(FACT_ATLAS, ageTier);
    const idioms = resolveAtlasTier(IDIOM_ATLAS, ageTier);

    const choice = [];
    const judge = [];
    const cloze = [];
    const match = [];
    const spell = [];

    // 古诗衍生题
    poems.forEach((p, idx) => {
      const [up, down, title, author, clozeDown, blank, distChars] = p;
      const otherPoems = shuffle(poems.filter((_, j) => j !== idx)).slice(0, 3);

      choice.push({
        id: `mg_ge_${ageTier}_pc_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'choice',
        prompt: `【古诗接龙】“${up}”的下一句是？`,
        subPrompt: `${author} ${title}`,
        options: [down, otherPoems[0][1], otherPoems[1][1], otherPoems[2][1]],
        answerText: down,
        explain: `出自${author}${title}：“${up}，${down}。”`
      });

      cloze.push({
        id: `mg_ge_${ageTier}_pcl_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'cloze',
        prompt: `【飞花令填空】${up}，${clozeDown}。`,
        subPrompt: `${author} ${title}`,
        options: [blank, distChars[0], distChars[1], distChars[2]],
        answerText: blank,
        explain: `完整诗句为“${up}，${down}。”（${author}${title}）`
      });

      const isTrue = Math.random() < 0.5;
      const shownAuthor = isTrue ? author : (otherPoems.find((o) => o[3] !== author) || otherPoems[0])[3];
      judge.push({
        id: `mg_ge_${ageTier}_pjd_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'judge',
        prompt: `【诗家辨真】名句“${up}，${down}”的作者是${shownAuthor}。`,
        subPrompt: `诗作：${title}`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: isTrue
          ? `判断正确！${title}正是${author}的传世名篇。`
          : `这是一道伪咒！${title}的作者是${author}，不是${shownAuthor}。`
      });

      match.push({
        id: `mg_ge_${ageTier}_pm_${idx}`,
        subject: 'general',
        ageTier,
        left: up,
        right: down,
        note: `${author} ${title}`
      });

      // 5字古诗句炼金排序
      if (down.length === 5) {
        const chars = down.split('');
        spell.push({
          id: `mg_ge_${ageTier}_ps_${idx}`,
          subject: 'general',
          ageTier,
          title: `【古诗炼字】拼出“${up}”的下一句`,
          hint: `出自${author}${title}`,
          tokens: chars,
          distractors: distChars.slice(0, 2),
          displayJoiner: '',
          explain: `${up}，${down}。（${author}${title}）`
        });
      }
    });

    // 百科事实衍生题（仅保留人文历史民俗归入云梦竹林 general，自然科学类移归星海博物湾 science，彻底消除文史秘境刷出生物物理串题）
    const isScienceCat = (c) => /自然|科学|植物|天文|海洋|声学|生命|物理|化学|地理|地球|力学/.test(c);
    const realmFacts = facts.filter((f) => !isScienceCat(f[2]));
    realmFacts.forEach((f, idx) => {
      const [topic, rightDesc, cat, wrongDesc] = f;
      const others = shuffle(realmFacts.filter((_, j) => j !== idx)).slice(0, 3);
      const altW1 = others[0] ? others[0][3] : '缺乏史料依据的后世误传';
      const altW2 = others[1] ? others[1][3] : '张冠李戴的朝代混淆说法';

      choice.push({
        id: `mg_ge_${ageTier}_fc_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'choice',
        prompt: `【${cat}】关于“${topic}”，下面哪一项描述是正确的？`,
        subPrompt: '中华文史探索',
        options: [rightDesc, wrongDesc, altW1, altW2],
        answerText: rightDesc,
        explain: `文史正解——${topic}：${rightDesc}。`
      });

      const isTrue = Math.random() < 0.5;
      judge.push({
        id: `mg_ge_${ageTier}_fjd_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'judge',
        prompt: `【文史辨伪】${topic}：${isTrue ? rightDesc : wrongDesc}。`,
        subPrompt: `${cat}真伪判定`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: `${topic}的正确历史文化事实是：${rightDesc}。`
      });

      match.push({
        id: `mg_ge_${ageTier}_fm_${idx}`,
        subject: 'general',
        ageTier,
        left: topic,
        right: rightDesc.slice(0, 14),
        note: rightDesc
      });
    });

    // 成语衍生题
    idioms.forEach((im, idx) => {
      const [idiom, meaning] = im;
      const chars = idiom.split('');
      const hideIdx = idx % 4;
      const missing = chars[hideIdx];
      const masked = chars.map((c, i) => (i === hideIdx ? '[ ___ ]' : c)).join('');
      const distPool = shuffle(['山', '水', '风', '月', '天', '心', '手', '花', '石', '木'].filter((c) => chars.indexOf(c) === -1));

      cloze.push({
        id: `mg_ge_${ageTier}_icl_${idx}`,
        subject: 'general',
        ageTier,
        qType: 'cloze',
        prompt: `【成语补全】${masked}（意为：${meaning}）`,
        subPrompt: '成语秘卷填空',
        options: [missing, distPool[0], distPool[1], distPool[2]],
        answerText: missing,
        explain: `完整成语为“${idiom}”：${meaning}。`
      });

      spell.push({
        id: `mg_ge_${ageTier}_is_${idx}`,
        subject: 'general',
        ageTier,
        title: `【成语炼金】根据释义拼出四字成语`,
        hint: meaning,
        tokens: chars,
        distractors: distPool.slice(0, 2),
        displayJoiner: '',
        explain: `成语“${idiom}”：${meaning}。`
      });
    });

    return { choice, judge, cloze, match, spell };
  }

  // ==================== 四、数理浮岛无限程序化动态出题器 ====================

  function makeDistinctNumOptions(ans, spread = 5) {
    const used = new Set([ans]);
    const opts = [String(ans)];
    let guard = 0;
    while (opts.length < 4 && guard < 40) {
      guard++;
      const delta = pick([-spread, -3, -2, -1, 1, 2, 3, spread, spread + 2]);
      const cand = ans + delta;
      if (cand >= 0 && !used.has(cand)) {
        used.add(cand);
        opts.push(String(cand));
      }
    }
    return opts;
  }

  function generateDynamicMathChoice(ageTier, count = 8) {
    const out = [];
    const stamp = Date.now();
    for (let i = 0; i < count; i++) {
      const kind = i % 4;
      let prompt = '';
      let subPrompt = '数理应用';
      let ans = 0;
      let unit = '';
      let explain = '';

      if (ageTier === 'junior') {
        if (kind === 0) {
          const a = randInt(8, 25);
          const b = randInt(5, 19);
          ans = a + b;
          prompt = `【生活应用】小法师先采了 ${a} 颗星露果，又采了 ${b} 颗，一共采了多少颗？`;
          subPrompt = '加法应用题';
          unit = ' 颗';
          explain = `${a} + ${b} = ${ans} 颗。`;
        } else if (kind === 1) {
          const total = randInt(22, 48);
          const spent = randInt(7, 18);
          ans = total - spent;
          prompt = `【魔药商店】手上有 ${total} 枚魔力水晶，买药瓶花掉 ${spent} 枚，还剩几枚？`;
          subPrompt = '减法应用题';
          unit = ' 枚';
          explain = `${total} - ${spent} = ${ans} 枚。`;
        } else if (kind === 2) {
          const orig = randInt(12, 24);
          const off = randInt(4, 9);
          const on = randInt(3, 10);
          ans = orig - off + on;
          prompt = `【云端飞舟】飞舟上原有 ${orig} 位小学徒，到站下去了 ${off} 人，又上来了 ${on} 人，现在有几人？`;
          subPrompt = '加减两步应用';
          unit = ' 人';
          explain = `先减后加：${orig} - ${off} + ${on} = ${ans} 人。`;
        } else {
          const front = randInt(3, 8);
          const back = randInt(2, 7);
          ans = front + back + 1;
          prompt = `【排队思维】学徒们排成一列，星露前面有 ${front} 人，后面有 ${back} 人，这队共有几人？`;
          subPrompt = '排队问题';
          unit = ' 人';
          explain = `别忘了加上星露自己：${front} + 1 + ${back} = ${ans} 人。`;
        }
      } else if (ageTier === 'middle') {
        if (kind === 0) {
          const l = randInt(6, 15);
          const w = randInt(3, l - 1);
          ans = (l + w) * 2;
          prompt = `【几何周长】一块长方形符文田长 ${l} 米、宽 ${w} 米，它的周长是多少米？`;
          subPrompt = '长方形周长';
          unit = ' 米';
          explain = `周长 = (${l} + ${w}) × 2 = ${ans} 米。`;
        } else if (kind === 1) {
          const l = randInt(5, 14);
          const w = randInt(4, 11);
          ans = l * w;
          prompt = `【几何面积】一面长 ${l} 分米、宽 ${w} 分米的魔法镜，面积是多少平方分米？`;
          subPrompt = '长方形面积';
          unit = ' 平方分米';
          explain = `面积 = 长 × 宽 = ${l} × ${w} = ${ans} 平方分米。`;
        } else if (kind === 2) {
          const seg = randInt(4, 9);
          const gap = pick([4, 5, 6, 8]);
          const dist = seg * gap;
          ans = seg + 1;
          prompt = `【植树问题】在长 ${dist} 米的林荫道一旁每隔 ${gap} 米栽一棵树（两端都栽），需几棵树？`;
          subPrompt = '间隔与棵数';
          unit = ' 棵';
          explain = `间隔数 ${dist} ÷ ${gap} = ${seg}，两端都栽加 1 得 ${ans} 棵。`;
        } else {
          const speed = randInt(5, 12) * 5;
          const hours = randInt(2, 5);
          ans = speed * hours;
          prompt = `【行程问题】魔法扫帚每小时飞行 ${speed} 千米，连续飞行 ${hours} 小时共飞多少千米？`;
          subPrompt = '路程 = 速度 × 时间';
          unit = ' 千米';
          explain = `${speed} × ${hours} = ${ans} 千米。`;
        }
      } else if (ageTier === 'upper') {
        if (kind === 0) {
          const evenBase = randInt(3, 9) * 2;
          const h = randInt(4, 12);
          ans = (evenBase * h) / 2;
          prompt = `【三角形面积】一面三角形符文旗底边长 ${evenBase} 厘米、高 ${h} 厘米，面积是多少平方厘米？`;
          subPrompt = '底 × 高 ÷ 2';
          unit = ' 平方厘米';
          explain = `三角形面积 = ${evenBase} × ${h} ÷ 2 = ${ans} 平方厘米。`;
        } else if (kind === 1) {
          const top = randInt(4, 9);
          const bottom = top + randInt(2, 6) * 2;
          const h = randInt(2, 6) * 2;
          ans = ((top + bottom) * h) / 2;
          prompt = `【梯形面积】梯形药田上底 ${top} 米、下底 ${bottom} 米、高 ${h} 米，面积是多少平方米？`;
          subPrompt = '(上底 + 下底) × 高 ÷ 2';
          unit = ' 平方米';
          explain = `(${top} + ${bottom}) × ${h} ÷ 2 = ${ans} 平方米。`;
        } else if (kind === 2) {
          const disc = pick([
            { label: '八折（80%）', rate: 8 },
            { label: '九折（90%）', rate: 9 },
            { label: '七折（70%）', rate: 7 }
          ]);
          const baseTen = randInt(4, 15) * 10;
          ans = (baseTen * disc.rate) / 10;
          prompt = `【折扣百分数】法杖原价 ${baseTen} 枚金币，集市庆典打${disc.label}出售，现价多少枚金币？`;
          subPrompt = '百分数与折扣应用';
          unit = ' 枚';
          explain = `${baseTen} × ${disc.rate * 10}% = ${ans} 枚金币。`;
        } else {
          const v1 = randInt(4, 8) * 5;
          const v2 = randInt(5, 9) * 5;
          const hours = randInt(2, 5);
          const dist = (v1 + v2) * hours;
          ans = hours;
          prompt = `【相遇问题】两位信使相距 ${dist} 千米同时相向出发，速度分别为 ${v1} 和 ${v2} 千米/时，几小时相遇？`;
          subPrompt = '总路程 ÷ 速度和';
          unit = ' 小时';
          explain = `${dist} ÷ (${v1} + ${v2}) = ${hours} 小时。`;
        }
      } else {
        if (kind === 0) {
          const rabbits = randInt(3, 9);
          const chickens = randInt(4, 11);
          const heads = rabbits + chickens;
          const feet = rabbits * 4 + chickens * 2;
          ans = rabbits;
          prompt = `【方程建模】笼中共有鸡和兔 ${heads} 只，数脚共 ${feet} 只，请问兔子有几只？`;
          subPrompt = '二元关系与方程组';
          unit = ' 只';
          explain = `(${feet} - ${heads} × 2) ÷ 2 = ${rabbits} 只兔子。`;
        } else if (kind === 1) {
          const scale = randInt(1, 5);
          const legA = 3 * scale;
          const legB = 4 * scale;
          ans = 5 * scale;
          prompt = `【勾股定理】直角三角形星盘的两条直角边分别为 ${legA} 厘米和 ${legB} 厘米，斜边长多少厘米？`;
          subPrompt = 'a² + b² = c²';
          unit = ' 厘米';
          explain = `由勾股定理 √(${legA}² + ${legB}²) = ${ans} 厘米。`;
        } else if (kind === 2) {
          const a = randInt(2, 6);
          const x = randInt(3, 12);
          const b = randInt(4, 18);
          const rhs = a * x + b;
          ans = x;
          prompt = `【一元一次方程】若 ${a}x + ${b} = ${rhs}，则未知数 x 的值是多少？`;
          subPrompt = '代数方程';
          unit = '';
          explain = `${a}x = ${rhs - b}，两边同除以 ${a} 得 x = ${x}。`;
        } else {
          const angleA = randInt(35, 85);
          const angleB = randInt(30, 75);
          ans = 180 - angleA - angleB;
          prompt = `【几何角度】一个三角形的两个内角分别是 ${angleA}° 和 ${angleB}°，第三个内角是多少度？`;
          subPrompt = '三角形内角和 180°';
          unit = '°';
          explain = `180° - ${angleA}° - ${angleB}° = ${ans}°。`;
        }
      }

      const rawOpts = makeDistinctNumOptions(ans, ageTier === 'junior' ? 3 : 6);
      out.push({
        id: `dyn_mg_mc_${ageTier}_${stamp}_${i}_${randInt(10, 99)}`,
        subject: 'math',
        ageTier,
        qType: 'choice',
        prompt,
        subPrompt,
        options: rawOpts.map((v) => `${v}${unit}`),
        answerText: `${ans}${unit}`,
        explain
      });
    }
    return out;
  }

  function generateDynamicMathMatch(ageTier, count = 10) {
    const out = [];
    const usedRight = new Set();
    const usedLeft = new Set();
    const stamp = Date.now();
    let guard = 0;
    while (out.length < count && guard < 80) {
      guard++;
      let left = '';
      let right = '';
      if (ageTier === 'junior') {
        const a = randInt(4, 18);
        const b = randInt(3, 15);
        if (Math.random() < 0.5) {
          left = `${a} + ${b}`;
          right = String(a + b);
        } else {
          const big = Math.max(a, b) + 6;
          const small = Math.min(a, b);
          left = `${big} - ${small}`;
          right = String(big - small);
        }
      } else if (ageTier === 'middle') {
        const a = randInt(3, 12);
        const b = randInt(3, 9);
        left = `${a} × ${b}`;
        right = String(a * b);
      } else if (ageTier === 'upper') {
        const k = randInt(2, 16);
        if (Math.random() < 0.5) {
          left = `0.5 × ${k * 2}`;
          right = String(k);
        } else {
          left = `2.5 × ${k * 4}`;
          right = String(k * 10);
        }
      } else {
        const x = randInt(3, 15);
        if (Math.random() < 0.5) {
          left = `${x}²`;
          right = String(x * x);
        } else {
          const k = randInt(2, 5);
          left = `${k}x = ${k * x}`;
          right = `x = ${x}`;
        }
      }
      if (!usedLeft.has(left) && !usedRight.has(right)) {
        usedLeft.add(left);
        usedRight.add(right);
        out.push({
          id: `dyn_mg_mm_${ageTier}_${stamp}_${out.length}`,
          subject: 'math',
          ageTier,
          left,
          right,
          note: `${left} 对应 ${right}`
        });
      }
    }
    return out;
  }

  function generateDynamicMathSpell(ageTier, count = 5) {
    const out = [];
    const stamp = Date.now();
    for (let i = 0; i < count; i++) {
      if (ageTier === 'junior') {
        const a = randInt(4, 12);
        const b = randInt(3, 9);
        const sum = a + b;
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【算式炼金】拼出结果等于 ${sum} 的加法等式`,
          hint: `把 ${a} 和 ${b} 用加号组合起来`,
          tokens: [String(a), '+', String(b), '=', String(sum)],
          altTokens: [[String(b), '+', String(a), '=', String(sum)]],
          distractors: ['-', String(sum + 2)],
          displayJoiner: ' ',
          explain: `${a} + ${b} = ${sum}。`
        });
      } else if (ageTier === 'middle') {
        const a = randInt(3, 9);
        const b = randInt(4, 9);
        const prod = a * b;
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【算式炼金】拼出结果等于 ${prod} 的乘法等式`,
          hint: `回忆乘法口诀：${a} × ${b}`,
          tokens: [String(a), '×', String(b), '=', String(prod)],
          altTokens: [[String(b), '×', String(a), '=', String(prod)]],
          distractors: ['+', String(prod - a)],
          displayJoiner: ' ',
          explain: `${a} × ${b} = ${prod}。`
        });
      } else if (ageTier === 'upper') {
        const x = randInt(3, 11);
        const b = randInt(2, 9);
        const rhs = 2 * x + b;
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【方程炼金】当 x = ${x} 时，拼出成立的简易方程等式`,
          hint: `2x 等于 ${2 * x}，再加上 ${b} 等于 ${rhs}`,
          tokens: ['2x', '+', String(b), '=', String(rhs)],
          altTokens: [[String(b), '+', '2x', '=', String(rhs)]],
          distractors: ['-', String(rhs + 2)],
          displayJoiner: ' ',
          explain: `当 x = ${x} 时，2x + ${b} = ${2 * x} + ${b} = ${rhs}。`
        });
      } else {
        const step = randInt(3, 7);
        const a1 = randInt(2, 9);
        const seq = [a1, a1 + step, a1 + step * 2, a1 + step * 3, a1 + step * 4].map(String);
        out.push({
          id: `dyn_mg_ms_${ageTier}_${stamp}_${i}`,
          subject: 'math',
          ageTier,
          title: `【数列炼金】按从小到大排好公差为 ${step} 的等差数列`,
          hint: `从 ${a1} 开始，每次递增 ${step}`,
          tokens: seq,
          distractors: [String(a1 + step + 1), String(a1 + step * 3 - 1)],
          displayJoiner: ' → ',
          explain: `公差为 ${step} 的等差数列：${seq.join(' → ')}。`
        });
      }
    }
    return out;
  }

  function buildScienceFactPool(ageTier) {
    const facts = resolveAtlasTier(FACT_ATLAS, ageTier).filter((f) =>
      /自然|科学|植物|天文|海洋|声学|生命|物理|化学|地理|地球|力学/.test(f[2])
    );
    const choice = [];
    const judge = [];
    const match = [];
    facts.forEach((f, idx) => {
      const [topic, rightDesc, cat, wrongDesc] = f;
      const others = shuffle(facts.filter((_, j) => j !== idx)).slice(0, 2);
      const w1 = others[0] ? others[0][3] : '违背科学实验结论的臆测';
      const w2 = others[1] ? others[1][3] : '混淆不同自然现象的误传';
      choice.push({
        id: `mg_sc_${ageTier}_fc_${idx}`,
        subject: 'science',
        ageTier,
        qType: 'choice',
        prompt: `【${cat}】关于“${topic}”，下面哪一项科学描述是正确的？`,
        subPrompt: '自然科学探索',
        options: [rightDesc, wrongDesc, w1, w2],
        answerText: rightDesc,
        explain: `科学正解——${topic}：${rightDesc}。`
      });
      const isTrue = Math.random() < 0.5;
      judge.push({
        id: `mg_sc_${ageTier}_fjd_${idx}`,
        subject: 'science',
        ageTier,
        qType: 'judge',
        prompt: `【科学辨伪】${topic}：${isTrue ? rightDesc : wrongDesc}。`,
        subPrompt: `${cat}真伪判定`,
        options: ['真言印 · 正确', '伪咒破 · 错误'],
        answerText: isTrue ? '真言印 · 正确' : '伪咒破 · 错误',
        explain: `${topic}的正确科学事实是：${rightDesc}。`
      });
      match.push({
        id: `mg_sc_${ageTier}_fm_${idx}`,
        subject: 'science',
        ageTier,
        left: topic,
        right: rightDesc.slice(0, 14),
        note: rightDesc
      });
    });
    return { choice, judge, cloze: [], match, spell: [] };
  }

  function getSubjectMegaPool(subject, ageTier) {
    if (subject === 'math') {
      return {
        choice: generateDynamicMathChoice(ageTier, 10),
        judge: [],
        cloze: [],
        match: generateDynamicMathMatch(ageTier, 10),
        spell: generateDynamicMathSpell(ageTier, 6)
      };
    }
    if (subject === 'science') {
      return buildScienceFactPool(ageTier);
    }
    if (subject === 'general') {
      return buildGeneralPool(ageTier);
    }
    return buildEnglishPool(ageTier);
  }

  const exported = {
    getSubjectMegaPool,
    generateDynamicMathChoice,
    generateDynamicMathMatch,
    generateDynamicMathSpell
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.FLA_MODULES = globalThis.FLA_MODULES || {};
    globalThis.FLA_MODULES.megaQuestionBank = exported;
  }
})();
