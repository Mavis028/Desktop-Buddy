# Desktop Buddy 🧸

A little character that lives on your Windows desktop. It walks after your mouse, jumps, dances to whatever music is playing, falls asleep when you leave it alone, and you can pick it up and throw it.

One character comes built in (**the girl**). With the **Character Maker** anyone can make their own from AI-generated pictures and share it with friends as a small `.buddy` file.

<p dir="rtl">

## بالعربي

**Desktop Buddy** شخصية صغيرة عايشة على سطح المكتب:
- **بتمشي ورا الماوس**، وبتجري لو الماوس بعيد.
- **بتنط** بدبل كليك، و**بتسلّم عليك** بكليك واحد.
- **تقدر تشيلها بالماوس وترميها**، فتقع وتنطّ على الأرض.
- **بترقص على الموسيقى** اللي شغالة على الجهاز.
- **بتقعد وبعدين بتنام** لو سبت الماوس شوية.
- **كليك يمين عليها** (أو على أيقونتها جنب الساعة) بيفتح القايمة: الشخصية، الحجم، الرقص، تشتغل مع الويندوز، خروج.

### اعمل شخصيتك
كليك يمين ← **الشخصية** ← **➕ اعمل شخصية جديدة**
1. **الأسهل:** انسخ **برومبت الشيت** من أول قايمة البرومبتات، وارفع صورة شخصيتك في Gemini أو ChatGPT كـ reference. هيطلعلك صورة واحدة فيها الـ 12 وضع على **خلفية بيضا**.
2. دوس **اختار صور** واختار الشيت، والبرنامج هيشيل الخلفية ويقسّم الأوضاع **ويوزّعها على الخانات لوحده**. ولو عملت كل وضع في صورة لوحده، اختارهم كلهم مرة واحدة.
3. اسحب كل صورة للخانة بتاعتها. الخانة الوحيدة المطلوبة هي **"واقف"**.
4. اكتب الاسم والكلام اللي بيقوله، ودوس **💾 احفظ**.

**📤 شارك الشخصية دي** بيعمل ملف `.buddy` على سطح المكتب تبعته لصحابك، و**📥 استورد شخصية** بيفتح الملف اللي اتبعتلك.

- **✏️ عدّل الشخصية دي:** بيفتح صانع الشخصيات وفيه صورها واسمها وكلامها، فتغيّر اللي إنت عايزه. الشخصيات الجاهزة بتتحفظ كنسخة جديدة.
- **⚪ رجّع الأبيض:** لو الشخصية لابسة هدوم بيضا والبرنامج شال منها حاجة، دوس الزرار ده تحت الوضع، وهيشيل بس الأبيض اللي **حوالين** الشخصية.
- **حركات كرتون:** ارميها جامد على جنب الشاشة أو فوقها، تتفلطح عليها وتزحلق، وتقوم دايخة والنجوم بتلف حوالين راسها ⭐.
- **طبطب عليها:** حرّك الماوس عليها يمين وشمال، فتفرح وتطلع قلوب.
- **🏃 لعبة المسّاكة:** حرّك الماوس بسرعة جنبها، فتجري وراه وتنط عشان تمسكه.
- **😵‍💫 الهز:** لو شلتها وهزيتها جامد، تدوخ والنجوم تلف حوالين راسها.
- **🔊 أصوات كرتون**، وتقدر تقفلها من القايمة.
- **🌙 بتعرف الوقت:** بتسلّم عليك حسب الوقت، وبتقولك "صباح الخير" لما ترجع بعد غياب، وبالليل بتتاوب وتقولك تروح تنام.
- **⏱️ جلسة تركيز (بومودورو):** من القايمة ← **ابدأ جلسة**. الشخصية بتقعد هادية جنبك وفوقها عدّاد، ولما الوقت يخلص بتقولك تاخد بريك وترقص، وبعدين ترجع تقولك نكمّل.
- **🔔 تذكيرات:** بتفكّرك تشرب مية وتقوم تتحرك.
- **📝 ملاحظة / تذكير:** اكتب ملاحظة وهي تشيلها في لافتة فوق راسها، أو خليها تفكّرك بيها بعد شوية أو في ساعة معيّنة. لما تخلص منها دوس على اللافتة.
- **⚙️ الإعدادات:** اسم الجلسة (شغل، مذاكرة، قراية...)، ومدتها، ومدة البريك، ومواعيد التذكيرات.
- **البنت شخصية خاصة 🔒:** مينفعش تتعدّل أو تتشارك من جوه البرنامج.

</p>

## Download & run (Windows 10/11, 64-bit)

Grab the zip from **Releases**, extract it, open the `Desktop Buddy` folder and run `Desktop Buddy.exe`.
Windows may say "Windows protected your PC" because the app isn't signed: click **More info → Run anyway**.

## Run from source

```bash
npm install
npm start           # runs the app
npm run build:win   # builds dist/Desktop Buddy-win32-x64 (build on Windows so the icon can be set)
```

## How it works

| File | What it does |
| --- | --- |
| `main.js` | Electron main process: a transparent, always-on-top, click-through window over the work area; tray + right-click menu; settings; loading, sharing and importing characters; runs the background-removal model. |
| `index.html` | The character: physics (gravity, jumping, throwing), walking after the mouse, sit/sleep, blinking, speech bubbles, and dancing to the computer's sound (Web Audio, system-audio loopback). Mouse clicks pass through everywhere except over the character (hit-tested against each sprite's alpha). |
| `maker.html` | Character Maker: removes the background (flood fill + U²-Net-p via `onnxruntime-node`, all offline), splits sprite sheets into poses, builds sprites and anchors, saves a character. |
| `assets/chars/*.json` | Built-in character (the girl). A character is one JSON: sprites as PNG data URLs, per-sprite size/anchor, walk cycles and phrases. `.buddy` files use the same format. |
| `vendor/u2netp.onnx` | Small background-removal model (U²-Net, Apache-2.0). |
| `tools/` | One-off Python helpers used to cut out the built-in characters. |

Settings and custom characters are stored in `%APPDATA%\Desktop Buddy`.

## Credits

- [Electron](https://www.electronjs.org/), [ONNX Runtime](https://onnxruntime.ai/)
- [U²-Net](https://github.com/xuebinqin/U-2-Net) background-removal model (Apache-2.0)
- Character art generated with AI image tools.
