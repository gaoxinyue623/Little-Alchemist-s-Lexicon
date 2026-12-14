#!/usr/bin/env python3
"""
生成《小法师炼词记》高拟真小女孩（星露）神经网络离线语音包原始音频
使用 Microsoft Neural Cartoon/Child Voices:
- 中文：zh-CN-XiaoyiNeural (pitch=+6Hz, rate=-2%，灵动甜美绘本小女孩音色)
- 英文：en-US-AnaNeural (rate=-6%，纯正可爱英语小女孩音色)
输出至 /tmp/fla_raw_voices/*.mp3，随后由本地 ffmpeg 进行静音裁剪与响度母带压缩。
"""
import asyncio
import os
import edge_tts

OUT_DIR = "/tmp/fla_raw_voices"

VOICE_LINES = [
    # 1. 战斗答对活力夸奖（6条自然口语化变体，带真实语气词）
    ("praise_1", "zh", "哇，答对啦！你真厉害呀！"),
    ("praise_2", "zh", "嘻嘻，太棒啦，一击命中！"),
    ("praise_3", "zh", "好聪明呀，真言一下就亮起来啦！"),
    ("praise_4", "zh", "好耶！魔杖都在为你闪闪发光呢！"),
    ("praise_5", "zh", "真准呀，迷雾一下子就散开啦！"),
    ("praise_6", "zh", "哇哦，这一题解得太漂亮啦！"),

    # 2. 连击与奥义大招号令
    ("combo_ring", "zh", "星露听我号令，点亮法阵！"),
    ("combo_owl", "zh", "哇，五连击啦！小猫头鹰都飞来帮忙咯！"),
    ("ultimate_ready", "zh", "星辉攒满啦，快释放奥义大招吧！"),
    ("ultimate_cast", "zh", "嘿呀！双倍星辉，破除迷雾！"),

    # 3. 答错与超时温柔鼓励
    ("gentle_wrong_1", "zh", "没关系呀，看一眼解析，下次一定行！"),
    ("gentle_wrong_2", "zh", "哎呀，差一点点呢，深呼吸再试一次吧！"),
    ("gentle_timeout", "zh", "慢慢想也没关系哦，下一题我们继续加油！"),
    ("shield_saved", "zh", "呼，还好有护盾挡住迷雾，稳住稳住！"),

    # 4. 秘境随机奇遇事件
    ("ev_mist", "zh", "起雾啦，等一秒钟雾散开再看选项哦！"),
    ("ev_blessing", "zh", "星辉保护你，第一次答错不会扣心心哦！"),
    ("ev_weakness", "zh", "悄悄告诉你，连续答对三题就能打碎怪兽护盾啦！"),
    ("ev_lantern", "zh", "呀，遇到迷路的小灯笼精啦，帮它答一题就送水晶哦！"),

    # 5. 大世界引导、营地树屋互动与委托庆祝
    ("guide_welcome", "zh", "点一点发光的路标，我陪你一起进去探险呀！"),
    ("commission_done", "zh", "太好啦，今天的星辉委托完成咯，你真棒！"),
    ("camp_cheer_1", "zh", "今天见到你真开心呀，小魔杖一直在为你加油呢！"),
    ("camp_cheer_2", "zh", "慢慢来也会闪闪发光，今天也要开心冒险哦！"),
    ("camp_cheer_3", "zh", "每答对一道题，树屋的小灯就会更暖一分哟！"),
    ("camp_owl_advice", "zh", "去错题手札看看吧，把迷路的小精灵送回家！"),

    # 6. 结算小剧场分星级语音
    ("settle_3star", "zh", "哇，三星通关！迷雾全被你一扫而空啦！"),
    ("settle_2star", "zh", "好稳呀！迷雾退了一大步，下次一定能拿满三星！"),
    ("settle_1star", "zh", "闯关成功啦！每前进一小步都是大大的进步哦！"),
    ("settle_fail", "zh", "每一次尝试魔杖都会更亮一点，翻翻手札我们下次再来！"),

    # 7. 星盘配对、树屋炼金与五大思维试炼引导
    ("match_clear", "zh", "星座连亮啦，满天小星星都在为你鼓掌呢！"),
    ("alchemy_guide", "zh", "试试看，把亮晶晶的魔药瓶拖进坩埚里吧！"),
    ("alchemy_boom", "zh", "嘭！彩虹炼金大成功，太神奇啦！"),
    ("mind_sudoku", "zh", "每行每列数字不重复，静下心来一定能推出来哦！"),
    ("mind_schulte", "zh", "按从小到大的顺序，一颗颗点亮数字星星吧！"),
    ("mind_memory", "zh", "快看快看，先记住亮起来的星石位置哦！"),
    ("mind_magic", "zh", "让每行每列加起来都相等，星盘就会亮起来啦！"),
    ("mind_cipher", "zh", "仔细看看图案和数字的规律，找出藏起来的密码吧！"),
]


async def synth_one(sem, clip_id, lang, text):
    async with sem:
        out_path = os.path.join(OUT_DIR, f"{clip_id}.mp3")
        if lang == "en":
            comm = edge_tts.Communicate(text, voice="en-US-AnaNeural", rate="-6%", pitch="+2Hz")
        else:
            comm = edge_tts.Communicate(text, voice="zh-CN-XiaoyiNeural", rate="-2%", pitch="+6Hz")
        await comm.save(out_path)
        print(f"[RAW OK] {clip_id}: {os.path.getsize(out_path)} bytes")


async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    sem = asyncio.Semaphore(6)
    await asyncio.gather(*(synth_one(sem, cid, lang, txt) for cid, lang, txt in VOICE_LINES))
    print(f"All {len(VOICE_LINES)} raw neural little-girl voice clips generated in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
