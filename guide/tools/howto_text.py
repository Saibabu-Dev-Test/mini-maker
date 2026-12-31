# Mini Maker · "How this film was made" guide: every caption (English, owner rule) and, where symbols would be read badly,
# the words the Piper voice says instead (SAY). Shared by record_howto.py (app recordings) and make_howto.py (cards, clips).
import os, subprocess, sys, wave
VDIR = os.environ.get("MM_HOWTO_VOICE", "/workspace/work/howto_rec/voice")
T = {
 # 1 intro (over the finished film)
 "i1": "This is Driver and Billionaire: three car scenes with Telugu voices, music and subtitles.",
 "i2": "It was made in Mini Maker. Here's how: tools, timeline, keys, then 2D, 3D and Art Rig.",
 # 2 tools (app)
 "t1": "Everything is made inside the app. On the right rail, tap Story, then 🎬 Make Film.",
 "t2": "Story: pick ✍ My own story, and write or paste the story.",
 "t3": "# Title starts a scene. @car:Name = a moving car, Name drives. @car-stop = the car stops.",
 "t4": "Name: line = dialogue. No name = narrator. (sad) or (బాధ) = sad face, (happy) or (సంతోషం) = smile.",
 "t5": "Language: Telugu. Each speaker gets an Art Rig character and an offline Piper voice.",
 "t6": "Background music and subtitles stay ticked. Lip sync is automatic.",
 # 2 tools (code card)
 "c1": "makefilm.js reads the story, times the shots, draws the frames, music and MP4.",
 "c2": "tts.js runs the voices offline. artrig2.js and cast.js are the characters.",
 # 3 timeline (app)
 "l1": "Tap 🎬 Make film. Every line is spoken first, so the app knows exactly how long each voice is.",
 "l2": "Film ready: 113 seconds, 20 voice lines, music and subtitles.",
 "l3": "The timeline is built from the voices: each shot lasts its voice line plus a short pause.",
 "l4": "The mouth follows the voice's loudness, and only moves inside that character's own line.",
 "l5": "Drag the bar to jump to any scene. The time shows where you are.",
 "l6": "To change the timing, edit the story text and make the film again: the timeline is rebuilt from it.",
 # 3 timeline (code card)
 "c3": "In code: a shot = its voice plus 0.9 seconds, at least 2.4 seconds.",
 # 4 keys (code card)
 "c5": "Make Film keys each shot in code: an action, a face and a camera move.",
 "c6": "The car is keyed by the clock. At @car-stop the clock stops, so the car stands still.",
 # 4 keys (app)
 "k3": "In the main editor you key by hand. Add a Blank Scene and a character, then tap its bar on the timeline.",
 "k4": "Move the playhead and tap ◆ Key. A diamond marks each key on the bar.",
 "k5": "In Edit, 🦴 Body pose keys the head, body, arms and legs at the playhead.",
 "k6": "Tap a diamond: its time, every value and its ease. Drag it to move the key in time.",
 # 5 2D (app)
 "d1": "The 2D way: open Story and write the scene in plain words, in English, Telugu, Tenglish or Hindi.",
 "d2": "Tap 🎬 Build Animation: people, places, moves and voices are made for you.",
 "d3": "Press ▶ Play. Every character, voice and move is a bar on the timeline.",
 "d4": "In Edit, tap a bar to pick it. Split, duplicate, or zoom the timeline with − and +.",
 # 6 3D (app)
 "e1": "The 3D way: start a Blank Scene, open Scene and tap 3D. The stage becomes a 3D world.",
 "e2": "Add, People: pick two characters. Each gets a bar on the timeline.",
 "e3": "Tap a name on the timeline, then Change look and actions. In Face pick a side, so the two face each other.",
 "e4": "Action: tap Hi. Shot: Mid shot or Full shot sets how close the camera is.",
 "e5": "In Scene, Camera turns the 3D view: three-quarter, front, high or low.",
 "e6": "Tap Done, then ▶ Play on the timeline to watch the 3D scene.",
 "e7": "For more control, 3D Scene Script: one action per line, then ▶. The X takes you back.",
 # 7 Art Rig (app)
 "a1": "The Art Rig way: in Add, tap + Art Rig 2. Thirty-three drawn characters with real joints.",
 "a2": "Everyday: pick Meera. Walk, Smile, Talk and Blink are one-tap actions.",
 "a3": "In Make Film, any speaker can be an Art Rig character. Here: Meera, with a sad line and a happy line.",
 "a4": "Make film: English voices this time, same story rules.",
 "a5": "(sad) gives raised inner brows and a frown; (happy) gives a smile. The mouth still follows her voice.",
 # 7 Art Rig 3D (clip card)
 "r1": "Art Rig 3D does the same in 3D: the Mahabharatam film, part 1, with voices, music and lip sync.",
 # 8 export (app)
 "x1": "Export: tap ⬇ Export MP4 and keep the app open. Every frame is drawn and encoded on the phone.",
 "x2": "Saved: MiniMaker-Film-my-story-en.mp4, ready to share.",
 # 8 tips (card)
 "p1": "Tips: short lines, one feeling each, and Wi-Fi the first time for voice downloads.",
 "p2": "That's how the film was made. Now make yours!",
}
SAY = {
 "t1": "Everything is made inside the app. On the right rail, tap Story, then Make Film.",
 "t2": "Story: pick My own story, and write or paste the story.",
 "t3": "A hash and a title starts a scene. At car, colon, name: a moving car with that driver. At car stop, it stops.",
 "t4": "A name, a colon and a line is dialogue. No name is the narrator. Sad or happy in brackets sets the face.",
 "t5": "Language: Telugu. Each speaker gets an Art Rig character and an offline Piper voice.",
 "c1": "Make film dot j s reads the story, times the shots, and draws the frames, the music and the M P 4.",
 "c2": "T T S dot j s runs the voices offline. Art rig 2 and cast dot j s are the characters.",
 "l1": "Tap Make film. Every line is spoken first, so the app knows exactly how long each voice is.",
 "l2": "Film ready: one hundred and thirteen seconds, twenty voice lines, music and subtitles.",
 "c3": "In code, a shot is its voice plus nine tenths of a second, and at least two point four seconds.",
 "c6": "The car is keyed by the clock. At car stop, the clock stops, so the car stands still.",
 "k4": "Move the playhead and tap Key. A diamond marks each key on the bar.",
 "k5": "In Edit, Body pose keys the head, body, arms and legs at the playhead.",
 "d2": "Tap Build Animation: people, places, moves and voices are made for you.",
 "d3": "Press Play. Every character, voice and move is a bar on the timeline.",
 "d4": "In Edit, tap a bar to pick it. Split, duplicate, or zoom the timeline with minus and plus.",
 "e5": "In Scene, Camera turns the 3D view: three quarter, front, high or low.",
 "e6": "Tap Done, then Play on the timeline to watch the 3D scene.",
 "e7": "For more control, use 3D Scene Script: one action per line, then Play. The X takes you back.",
 "a1": "The Art Rig way: in Add, tap Art Rig 2. Thirty three drawn characters with real joints.",
 "a5": "Sad gives raised inner brows and a frown. Happy gives a smile. The mouth still follows her voice.",
 "x1": "Export: tap Export M P 4, and keep the app open. Every frame is drawn and encoded on the phone.",
 "x2": "Saved as an M P 4 file, ready to share.",
 "p1": "Tips: short lines, one feeling each, and Wi-Fi the first time, for the voice downloads.",
 "p2": "That's how the film was made. Now make yours!",
}
def voice_file(k): return os.path.join(VDIR, k + ".wav")
def make_voices(model):
    os.makedirs(VDIR, exist_ok=True); D = {}
    for k, txt in T.items():
        f = voice_file(k); say = SAY.get(k, txt)
        stamp = f + ".txt"
        if not os.path.exists(f) or not os.path.exists(stamp) or open(stamp).read() != say + "|0.9":
            subprocess.run([sys.executable, "-m", "piper", "-m", model, "-f", f, "--sentence-silence", "0.2", "--length-scale", "0.9"],
                           input=say.encode(), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            open(stamp, "w").write(say + "|0.9")
        with wave.open(f) as w: D[k] = w.getnframes() / w.getframerate()
    return D
if __name__ == "__main__":
    D = make_voices(sys.argv[1] if len(sys.argv) > 1 else "/workspace/work/voice/en_US-lessac-medium.onnx")
    print("voice total %.1f s over %d lines" % (sum(D.values()), len(D)))
