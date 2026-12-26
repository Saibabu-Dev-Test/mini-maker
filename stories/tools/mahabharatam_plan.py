# Mini Maker · Mahabharatam (~10 min) as a Director plan (MMDIR.validate format, same as MM123.episodes.mahabharata()).
#   python3 stories/tools/mahabharatam_plan.py   -> stories/mahabharatam.plan.json
# Each scene also carries "title_en" / "title_te" and "narr_en" / "narr_te" (chapter card + narration caption used by
# stories/tools/make_story.py; the app ignores unknown keys). Dialogue ("say") is Telugu: the app shows it as the subtitle bubble.
import json, os
CAST = ["Krishna", "Arjuna", "Bhima", "Yudhishthira", "Draupadi", "Kunti", "Duryodhana", "Shakuni", "Karna", "Bhishma", "Drona"]
DUSH = {"name": "Dushasana", "type": "man", "villain": 1, "look": {
    "type": "man", "skin": "#b98256", "hair": "short", "hairCol": "#1b1b1b", "top": "tshirt", "bottom": "dhoti", "shoes": "sandals",
    "topCol": "#b98256", "botCol": "#263238", "shapePreset": "muscular", "shape": {}, "outfit": "", "beard": False, "mustache": True,
    "glasses": False, "bindi": False, "cap": False, "watch": False, "bag": False,
    "epic": {"bare": 1, "crown": "band", "jewel": 1, "sash": "#b71c1c", "weapon": "gada"}}}

def S(who, say="", action=None, expr="Normal", shot=None, cam="static", vfx=None, impact=None):
    d = {"who": who, "expression": expr, "camera": cam}
    if say: d["say"] = say
    if action: d["action"] = action
    d["shot"] = shot or ("mid" if say else "full")
    if vfx: d["vfx"] = vfx
    if impact: d["impact"] = impact
    return d

SC = [
 dict(title_en="1 · Hastinapura: the oath of Bhishma", title_te="1 · హస్తినాపురం: భీష్మ ప్రతిజ్ఞ",
      narr_en="Long ago, in Hastinapura, Prince Devavrata promised never to marry or take the throne. The world called him Bhishma.",
      narr_te="చాలా కాలం క్రితం హస్తినాపురంలో దేవవ్రతుడు పెళ్ళి, సింహాసనం వద్దని ప్రతిజ్ఞ చేశాడు. అందుకే ఆయన భీష్ముడు అయ్యాడు.",
      place="hastinapura", time="day", music="epic", positions={"Bhishma": 0.5}, shots=[
    S("Bhishma", "నేను జీవితాంతం బ్రహ్మచారిగా ఉంటాను. హస్తినాపుర సింహాసనాన్ని కాపాడుతాను.", "Hi", "Normal", "mid", "push_in"),
    S("Bhishma", "ఇది నా ప్రతిజ్ఞ! ఎప్పటికీ మారదు.", None, "Angry", "full", "low_angle", ["aura"]),
    S("Bhishma", action="Nod", expr="Normal", shot="wide", cam="crane_up"),
    S("Bhishma", "కురు వంశం పిల్లలు ధర్మంగా పెరగాలి. అదే నా కోరిక.", "Think", "Normal", "mid", "static")]),
 dict(title_en="2 · Pandavas and Kauravas grow up", title_te="2 · పాండవులు, కౌరవులు పెరిగారు",
      narr_en="Kunti's sons, the five Pandavas, and Duryodhana with his hundred Kaurava brothers grew up together in the palace.",
      narr_te="కుంతి కొడుకులు పంచ పాండవులు, దుర్యోధనుడు, అతని వంద మంది కౌరవ సోదరులు రాజభవనంలో కలిసి పెరిగారు.",
      place="ayodhya", time="day", music="happy", positions={"Kunti": 0.22, "Yudhishthira": 0.4, "Bhima": 0.58, "Arjuna": 0.76}, shots=[
    S("Kunti", "నా బిడ్డలారా, ఎప్పుడూ ధర్మం తప్పకండి.", "Hi", "Happy", "mid", "push_in"),
    S("Yudhishthira", "అమ్మా, మేము ఎప్పుడూ నిజమే చెబుతాము.", "Nod", "Happy", "mid", "static"),
    S("Bhima", "నాకు ఆకలి వేస్తోంది అమ్మా! మళ్ళీ లడ్డూలు కావాలి!", "Laugh", "Laughing", "mid", "static"),
    S("Arjuna", "నేను గొప్ప విలుకాడిని అవుతాను అమ్మా.", "Point", "Happy", "mid", "low_angle"),
    S("Kunti", action="Celebrate", expr="Laughing", shot="wide", cam="pull_out")]),
 dict(title_en="3 · Guru Drona's lesson: the bird's eye", title_te="3 · ద్రోణాచార్యుని పాఠం: పక్షి కన్ను",
      narr_en="Guru Drona taught the princes archery. He asked each one what he could see. Only Arjuna saw just the bird's eye.",
      narr_te="ద్రోణాచార్యుడు రాకుమారులకు విలువిద్య నేర్పాడు. ఏమి కనిపిస్తోందని అడిగాడు. అర్జునుడికి పక్షి కన్ను మాత్రమే కనిపించింది.",
      place="forest", time="day", music="suspense", positions={"Drona": 0.25, "Yudhishthira": 0.45, "Duryodhana": 0.62, "Arjuna": 0.8}, shots=[
    S("Drona", "చెట్టు మీద ఉన్న పక్షిని చూడండి. మీకు ఏమి కనిపిస్తోంది?", "Point", "Normal", "mid", "push_in"),
    S("Yudhishthira", "గురువుగారూ, చెట్టు, ఆకులు, పక్షి అన్నీ కనిపిస్తున్నాయి.", "Think", "Normal", "mid", "static"),
    S("Duryodhana", "నాకు మీరు, చెట్టు, ఆకాశం కనిపిస్తున్నాయి!", "Laugh", "Happy", "mid", "static"),
    S("Arjuna", "గురువుగారూ, నాకు పక్షి కన్ను మాత్రమే కనిపిస్తోంది.", None, "Normal", "close", "push_in"),
    S("Drona", "శభాష్ అర్జునా! బాణం వదులు!", "Clap", "Happy", "mid", "static"),
    S("Arjuna", action="Stretch punch", expr="Angry", shot="full", cam="orbit_right", vfx=["blast"], impact="ZING!")]),
 dict(title_en="4 · Draupadi's swayamvaram", title_te="4 · ద్రౌపది స్వయంవరం",
      narr_en="King Drupada set a great test for his daughter Draupadi: hit the spinning fish's eye by looking at its reflection.",
      narr_te="ద్రుపద మహారాజు కూతురు ద్రౌపది కోసం పెద్ద పరీక్ష పెట్టాడు: నీటిలో ప్రతిబింబం చూసి తిరిగే చేప కన్ను కొట్టాలి.",
      place="ayodhya", time="evening", music="love", positions={"Draupadi": 0.2, "Krishna": 0.4, "Karna": 0.6, "Arjuna": 0.8}, shots=[
    S("Draupadi", "ఈ చేప కన్ను కొట్టిన వీరుడినే నేను పెళ్ళి చేసుకుంటాను.", "Hi", "Shy", "mid", "push_in"),
    S("Karna", "ఈ పరీక్ష నాకు చాలా సులభం!", "Point", "Angry", "mid", "low_angle"),
    S("Krishna", "అర్జునా, ఇప్పుడు నీ వంతు. నీ గురి మీద నమ్మకం ఉంచు.", None, "Happy", "mid", "static"),
    S("Arjuna", action="Stretch punch", expr="Angry", shot="full", cam="orbit_left", vfx=["blast", "impact"], impact="ZING!"),
    S("Draupadi", "అర్జునుడు గెలిచాడు! ఈ పూలమాల నీకే.", "Celebrate", "Happy", "mid", "push_in", ["confetti"]),
    S("Kunti", "మీరు తెచ్చినది ఐదుగురూ పంచుకోండి నాయనా.", "Hi", "Happy", "mid", "static")]),
 dict(title_en="5 · Indraprastha and Duryodhana's jealousy", title_te="5 · ఇంద్రప్రస్థం, దుర్యోధనుని అసూయ",
      narr_en="The Pandavas built the shining city of Indraprastha. Duryodhana slipped in its magic hall, Draupadi laughed, and he burned with anger.",
      narr_te="పాండవులు అద్భుతమైన ఇంద్రప్రస్థాన్ని కట్టారు. మయసభలో దుర్యోధనుడు జారిపడ్డాడు, ద్రౌపది నవ్వింది, అతనికి కోపం రగిలింది.",
      place="hastinapura", time="day", music="comedy", positions={"Yudhishthira": 0.2, "Draupadi": 0.4, "Duryodhana": 0.62, "Shakuni": 0.84}, shots=[
    S("Yudhishthira", "ఇంద్రప్రస్థానికి స్వాగతం సోదరా!", "Hi", "Happy", "mid", "push_in"),
    S("Duryodhana", action="Fall down", expr="Surprised", shot="full", cam="high_angle", vfx=["dizzy"]),
    S("Draupadi", "అయ్యో! నీళ్ళు అనుకోలేదా?", "Laugh", "Laughing", "mid", "static"),
    S("Duryodhana", "నన్ను చూసి నవ్వుతారా? దీనికి బదులు తీర్చుకుంటాను!", "Angry stomp", "Angry", "close", "low_angle"),
    S("Shakuni", "మేనల్లుడా, కోపం వద్దు. పాచికలతో అన్నీ గెలుద్దాం.", "Laugh", "Happy", "mid", "push_in")]),
 dict(title_en="6 · The game of dice", title_te="6 · మాయా జూదం",
      narr_en="Shakuni invited Yudhishthira to a game of dice. With loaded dice he won the kingdom, the brothers, and even Draupadi.",
      narr_te="శకుని యుధిష్ఠిరుడిని జూదానికి పిలిచాడు. మాయ పాచికలతో రాజ్యం, తమ్ముళ్ళు, చివరకు ద్రౌపదిని కూడా గెలిచాడు.",
      place="hastinapura", time="night", music="suspense", positions={"Yudhishthira": 0.2, "Bhima": 0.38, "Shakuni": 0.6, "Duryodhana": 0.8}, shots=[
    S("Shakuni", "రండి ధర్మరాజా, ఒక్క ఆట ఆడదాం.", "Hi", "Happy", "mid", "push_in"),
    S("Yudhishthira", "సరే. నా రాజ్యాన్ని పందెం పెడుతున్నాను.", "Think", "Sad", "mid", "static"),
    S("Shakuni", "పాచికలు చూడండి... నేనే గెలిచాను!", "Laugh", "Laughing", "close", "push_in", ["magic"]),
    S("Bhima", "అన్నయ్యా, ఆపండి! ఇది మోసం!", "Angry stomp", "Angry", "mid", "low_angle"),
    S("Duryodhana", "ఇప్పుడు అన్నీ నావే! ద్రౌపదిని సభకు తీసుకురండి!", "Laugh", "Angry", "mid", "low_angle"),
    S("Yudhishthira", action="Cry", expr="Crying", shot="mid", cam="high_angle")]),
 dict(title_en="7 · Draupadi calls Krishna", title_te="7 · ద్రౌపది కృష్ణుని పిలిచింది",
      narr_en="Dushasana dragged Draupadi into the court and pulled her saree. She prayed to Krishna, and the saree never ended.",
      narr_te="దుశ్శాసనుడు ద్రౌపదిని సభకు లాక్కొచ్చి చీర లాగాడు. ఆమె కృష్ణుని ప్రార్థించింది, చీర అంతులేకుండా పెరుగుతూనే ఉంది.",
      place="hastinapura", time="night", music="sad", positions={"Bhishma": 0.18, "Draupadi": 0.42, "Dushasana": 0.62, "Krishna": 0.84}, shots=[
    S("Draupadi", "పెద్దలారా, ఇది అధర్మం! భీష్మ పితామహా, మీరు మౌనంగా ఉన్నారా?", "Point", "Angry", "mid", "push_in"),
    S("Bhishma", "అమ్మా... ధర్మం చాలా సూక్ష్మమైనది.", "Shake head", "Sad", "mid", "static"),
    S("Dushasana", "ఇప్పుడు ఎవరు కాపాడతారో చూద్దాం!", "Laugh", "Angry", "mid", "low_angle"),
    S("Draupadi", "కృష్ణా! గోవిందా! నన్ను కాపాడు!", "Cry", "Crying", "close", "high_angle"),
    S("Krishna", action="Hover", expr="Happy", shot="wide", cam="crane_up", vfx=["aura", "magic"]),
    S("Draupadi", action="Hover", expr="Normal", shot="full", cam="orbit_left", vfx=["shield", "magic"]),
    S("Dushasana", "ఈ చీర అంతం లేదా?! నేను అలసిపోయాను...", "Fall down", "Scared", "mid", "high_angle", ["dizzy"])]),
 dict(title_en="8 · Twelve years in the forest", title_te="8 · పన్నెండేళ్ళ అరణ్యవాసం",
      narr_en="The Pandavas lost again and went to the forest for twelve years, and one more year in hiding. Krishna visited them.",
      narr_te="పాండవులు మళ్ళీ ఓడిపోయి పన్నెండేళ్ళు అరణ్యవాసం, ఒక ఏడాది అజ్ఞాతవాసం చేశారు. కృష్ణుడు వాళ్ళను చూడటానికి వచ్చాడు.",
      place="ashram", time="evening", music="sad", positions={"Draupadi": 0.2, "Yudhishthira": 0.4, "Bhima": 0.6, "Krishna": 0.82}, shots=[
    S("Yudhishthira", "అడవిలో కూడా ధర్మాన్ని వదలం.", "Sit", "Sad", "mid", "push_in"),
    S("Bhima", "ఒక రోజు దుర్యోధనుడి తొడ విరగ్గొడతాను! ఇది నా ప్రతిజ్ఞ!", "Angry stomp", "Angry", "close", "low_angle"),
    S("Draupadi", "కృష్ణా, మా కష్టాలు ఎప్పుడు తీరుతాయి?", "Think", "Sad", "mid", "static"),
    S("Krishna", "ఓర్పుగా ఉండండి. ధర్మం ఆలస్యం అయినా గెలుస్తుంది.", "Hi", "Happy", "mid", "push_in"),
    S("Krishna", action="Celebrate", expr="Happy", shot="wide", cam="pull_out", vfx=["magic"])]),
 dict(title_en="9 · Krishna's peace mission", title_te="9 · కృష్ణ రాయబారం",
      narr_en="After thirteen years Krishna went to Hastinapura as a messenger of peace and asked for just five villages.",
      narr_te="పదమూడేళ్ళ తర్వాత కృష్ణుడు శాంతి దూతగా హస్తినాపురం వెళ్ళి కేవలం ఐదు ఊళ్ళు మాత్రమే అడిగాడు.",
      place="hastinapura", time="day", music="suspense", positions={"Bhishma": 0.2, "Krishna": 0.45, "Duryodhana": 0.7, "Karna": 0.88}, shots=[
    S("Krishna", "దుర్యోధనా, పాండవులకు ఐదు ఊళ్ళు ఇవ్వు. యుద్ధం వద్దు.", "Hi", "Normal", "mid", "push_in"),
    S("Bhishma", "నాయనా, కృష్ణుడి మాట విను. శాంతే మంచిది.", "Nod", "Sad", "mid", "static"),
    S("Duryodhana", "సూది మొన మోపేంత నేల కూడా ఇవ్వను!", "Angry stomp", "Angry", "close", "low_angle"),
    S("Karna", "మిత్రమా, నేను నీతోనే ఉంటాను.", "Nod", "Normal", "mid", "static"),
    S("Krishna", "అయితే యుద్ధమే! కురుక్షేత్రంలో కలుద్దాం.", None, "Angry", "full", "low_angle", ["aura", "shock"])]),
 dict(title_en="10 · Kurukshetra: Arjuna's doubt", title_te="10 · కురుక్షేత్రం: అర్జునుని సందేహం",
      narr_en="On the field of Kurukshetra, Arjuna saw his grandfather, his guru and his cousins. His bow slipped from his hands.",
      narr_te="కురుక్షేత్రంలో అర్జునుడు తాత, గురువు, బంధువులను చూశాడు. గాండీవం అతని చేతిలోంచి జారిపోయింది.",
      place="kurukshetra", time="day", music="sad", positions={"Krishna": 0.35, "Arjuna": 0.6}, shots=[
    S("Arjuna", "కృష్ణా, అక్కడ భీష్మ తాత, ద్రోణ గురువు ఉన్నారు.", "Point", "Sad", "mid", "push_in"),
    S("Arjuna", "నా వాళ్ళను నేను చంపలేను. నేను యుద్ధం చేయను.", "Sit on floor", "Crying", "mid", "high_angle"),
    S("Krishna", "అర్జునా, ఈ బలహీనత నీకు తగదు. లేచి నిలబడు.", None, "Normal", "mid", "static")]),
 dict(title_en="11 · The Bhagavad Gita", title_te="11 · భగవద్గీత ఉపదేశం",
      narr_en="Krishna taught Arjuna the Gita: do your duty without wanting the fruit. Then he showed his universal form, the Vishwaroopam.",
      narr_te="కృష్ణుడు అర్జునుడికి గీత ఉపదేశించాడు: ఫలితం ఆశించకుండా నీ కర్తవ్యం చెయ్యి. తర్వాత విశ్వరూపం చూపించాడు.",
      place="kurukshetra", time="day", music="epic", positions={"Krishna": 0.38, "Arjuna": 0.62}, shots=[
    S("Krishna", "ఆత్మకు చావు లేదు. దాన్ని ఆయుధం నరకదు, అగ్ని కాల్చదు.", "Hi", "Normal", "mid", "push_in"),
    S("Krishna", "కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన.", None, "Happy", "close", "static"),
    S("Krishna", "నీ పని నువ్వు చెయ్యి, ఫలితం నాకు వదిలెయ్యి.", "Point", "Normal", "mid", "static"),
    S("Krishna", action="Hover", expr="Happy", shot="wide", cam="crane_up", vfx=["aura", "magic", "shock"]),
    S("Arjuna", "ఇది విశ్వరూపం! ప్రభూ, నా సందేహం తీరిపోయింది.", "Kneel", "Surprised", "mid", "low_angle"),
    S("Arjuna", "ధర్మం కోసం నేను యుద్ధం చేస్తాను!", "Stand", "Angry", "full", "low_angle", ["aura"])]),
 dict(title_en="12 · The great war", title_te="12 · మహా యుద్ధం",
      narr_en="For eighteen days the war raged. Bhishma fell on a bed of arrows, Karna fought bravely, and Bhima kept his oath.",
      narr_te="పద్దెనిమిది రోజులు యుద్ధం జరిగింది. భీష్ముడు అంపశయ్య మీద పడ్డాడు, కర్ణుడు వీరంగా పోరాడాడు, భీముడు ప్రతిజ్ఞ నెరవేర్చాడు.",
      place="kurukshetra", time="evening", music="epic", positions={"Bhima": 0.18, "Arjuna": 0.36, "Krishna": 0.5, "Karna": 0.68, "Duryodhana": 0.86}, shots=[
    S("Krishna", "శంఖం ఊదండి! యుద్ధం మొదలైంది!", None, "Angry", "full", "low_angle", ["shock"]),
    S("Arjuna", action="Stretch punch", expr="Angry", shot="full", cam="orbit_right", vfx=["blast", "impact"], impact="ZING!"),
    S("Karna", "అర్జునా, నాతో యుద్ధం చెయ్యి!", "Block", "Angry", "mid", "static", ["shield"]),
    S("Bhima", "దుర్యోధనా, నా ప్రతిజ్ఞ గుర్తుందా?", "Point", "Angry", "mid", "push_in"),
    S("Bhima", action="Super jump", expr="Angry", shot="full", cam="low_angle", vfx=["shock", "crack", "impact"], impact="BOOM!"),
    S("Duryodhana", "కాదు... ఇది జరగదు!", "Fall down", "Scared", "mid", "high_angle", ["dizzy"])]),
 dict(title_en="13 · Dharma wins", title_te="13 · ధర్మమే గెలిచింది",
      narr_en="The war ended. Yudhishthira became king and ruled with dharma. Where Krishna is, there victory and dharma are.",
      narr_te="యుద్ధం ముగిసింది. యుధిష్ఠిరుడు రాజై ధర్మంగా పాలించాడు. కృష్ణుడు ఉన్న చోట విజయం, ధర్మం ఉంటాయి.",
      place="hastinapura", time="day", music="happy", positions={"Kunti": 0.18, "Yudhishthira": 0.36, "Krishna": 0.52, "Draupadi": 0.68, "Arjuna": 0.84}, shots=[
    S("Yudhishthira", "ఈ విజయం మనది కాదు, ధర్మానిది. కృష్ణా, నీకు కృతజ్ఞతలు.", "Hi", "Happy", "mid", "push_in"),
    S("Kunti", "నా బిడ్డలారా, ప్రజలను ప్రేమతో పాలించండి.", "Nod", "Happy", "mid", "static"),
    S("Krishna", "ధర్మాన్ని కాపాడేవాళ్ళను ధర్మమే కాపాడుతుంది.", None, "Happy", "mid", "static"),
    S("Krishna", action="Celebrate", expr="Happy", shot="wide", cam="pull_out", vfx=["confetti"])]),
]

plan = {"title": "మహాభారతం · Mahabharatam", "mode": "3d", "music": "epic", "cast": CAST + [DUSH], "scenes": SC}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "mahabharatam.plan.json")
json.dump(plan, open(out, "w"), ensure_ascii=False, indent=1)
print("scenes", len(SC), "shots", sum(len(s["shots"]) for s in SC), "->", os.path.abspath(out))
