#!/usr/bin/env python3
"""Builds assets/web/data.js and copies the pictures it needs (Microsoft Fluent Emoji 3D, MIT licence)
into assets/web/img as .webp.  Usage: make_assets.py <fluentui-emoji/assets dir>"""
import json, os, sys
from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'web')
IMG = os.path.join(OUT, 'img')
os.makedirs(IMG, exist_ok=True)
used = {}

def img(name):
    key = name.lower().replace(' ', '_').replace('-', '_')
    used[key] = name
    return key

# ---------------- Arabic letters: letter, its name, its sound, word, picture ----------------
AR = [
 ('ا','أَلِف','أَ','أَرْنَب','Rabbit'), ('ب','باء','بَ','بَطَّة','Duck'),
 ('ت','تاء','تَ','تُفّاحَة','Red apple'), ('ث','ثاء','ثَ','ثَعْلَب','Fox'),
 ('ج','جيم','جَ','جَمَل','Two-hump camel'), ('ح','حاء','حَ','حِصان','Horse'),
 ('خ','خاء','خَ','خَروف','Ewe'), ('د','دال','دَ','دُبّ','Bear'),
 ('ذ','ذال','ذَ','ذُرَة','Ear of corn'), ('ر','راء','رَ','رُزّ','Cooked rice'),
 ('ز','زاي','زَ','زَرافَة','Giraffe'), ('س','سين','سَ','سَمَكَة','Tropical fish'),
 ('ش','شين','شَ','شوكولاتَة','Chocolate bar'), ('ص','صاد','صَ','صوص','Baby chick'),
 ('ض','ضاد','ضَ','ضِفْدَع','Frog'), ('ط','طاء','طَ','طَماطِم','Tomato'),
 ('ظ','ظاء','ظَ','ظَبْي','Deer'), ('ع','عين','عَ','عِنَب','Grapes'),
 ('غ','غين','غَ','غوريلّا','Gorilla'), ('ف','فاء','فَ','فيل','Elephant'),
 ('ق','قاف','قَ','قِطَّة','Cat'), ('ك','كاف','كَ','كَلْب','Dog'),
 ('ل','لام','لَ','لَيْمونَة','Lemon'), ('م','ميم','مَ','مَوْزَة','Banana'),
 ('ن','نون','نَ','نَحْلَة','Honeybee'), ('ه','هاء','هَ','هَمْبُرْغَر','Hamburger'),
 ('و','واو','وَ','وَزَّة','Goose'), ('ي','ياء','يَ','يَمامَة','Dove'),
]
# ---------------- English letters ----------------
EN = [
 ('A','Apple','Red apple'),('B','Banana','Banana'),('C','Cat','Cat'),('D','Dog','Dog'),
 ('E','Elephant','Elephant'),('F','Fish','Tropical fish'),('G','Grapes','Grapes'),('H','Horse','Horse'),
 ('I','Ice cream','Soft ice cream'),('J','Juice','Beverage box'),('K','Kiwi','Kiwi fruit'),('L','Lion','Lion'),
 ('M','Monkey','Monkey'),('N','Nuts','Peanuts'),('O','Orange','Tangerine'),('P','Penguin','Penguin'),
 ('Q','Queen','Crown'),('R','Rabbit','Rabbit'),('S','Strawberry','Strawberry'),('T','Tiger','Tiger'),
 ('U','Unicorn','Unicorn'),('V','Violin','Violin'),('W','Watermelon','Watermelon'),('X','Fox','Fox'),
 ('Y','Yo-yo','Yo-yo'),('Z','Zebra','Zebra'),
]
# ---------------- Numbers: count, Arabic number, Arabic phrase, English phrase, picture ----------------
NUM = [
 (0,'صِفْر','صِفْر... لا يوجَدُ شَيْء!','Zero... nothing!','Basket'),
 (1,'واحِد','تُفّاحَةٌ واحِدَة','One apple','Red apple'),
 (2,'اِثْنان','بَطَّتان اِثْنَتان','Two ducks','Duck'),
 (3,'ثَلاثَة','ثَلاثُ سَمَكات','Three fish','Tropical fish'),
 (4,'أَرْبَعَة','أَرْبَعُ مَوْزات','Four bananas','Banana'),
 (5,'خَمْسَة','خَمْسُ حَبّاتِ فَراوِلَة','Five strawberries','Strawberry'),
 (6,'سِتَّة','سِتَّةُ صيصان','Six chicks','Baby chick'),
 (7,'سَبْعَة','سَبْعُ نَحَلات','Seven bees','Honeybee'),
 (8,'ثَمانِيَة','ثَماني بُرْتُقالات','Eight oranges','Tangerine'),
 (9,'تِسْعَة','تِسْعُ فَراشات','Nine butterflies','Butterfly'),
 (10,'عَشَرَة','عَشْرُ حَبّاتِ كَرَز','Ten cherries','Cherries'),
]
EN_NUM = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten']
# ---------------- Colours: hex, Arabic, English, example pictures ----------------
COLORS = [
 ('#E53935','أَحْمَر','Red',['Red apple','Tomato','Strawberry']),
 ('#1E88E5','أَزْرَق','Blue',['Spouting whale','Blue heart','Butterfly']),
 ('#FDD835','أَصْفَر','Yellow',['Banana','Lemon','Sun']),
 ('#43A047','أَخْضَر','Green',['Green apple','Frog','Cucumber']),
 ('#FB8C00','بُرْتُقالِيّ','Orange',['Tangerine','Carrot','Basketball']),
 ('#8E24AA','بَنَفْسَجِيّ','Purple',['Grapes','Eggplant','Purple heart']),
 ('#EC407A','زَهْرِيّ','Pink',['Flamingo','Peach','Cherry blossom']),
 ('#8D6E63','بُنِّيّ','Brown',['Bear','Chocolate bar','Cookie']),
 ('#212121','أَسْوَد','Black',['Black cat','Black heart','Penguin']),
 ('#FAFAFA','أَبْيَض','White',['Cloud','Glass of milk','Polar bear']),
 ('#9E9E9E','رَمادِيّ','Grey',['Elephant','Koala','Rock']),
]
# ---------------- Word sections: Arabic, English, picture ----------------
SECTIONS = {
 'animals': ('الحيوانات','Animals','Lion',[
   ('قِطَّة','Cat','Cat'),('كَلْب','Dog','Dog'),('أَرْنَب','Rabbit','Rabbit'),('حِصان','Horse','Horse'),
   ('بَقَرَة','Cow','Cow'),('خَروف','Sheep','Ewe'),('ماعِز','Goat','Goat'),('جَمَل','Camel','Two-hump camel'),
   ('دَجاجَة','Hen','Chicken'),('ديك','Rooster','Rooster'),('بَطَّة','Duck','Duck'),('صوص','Chick','Baby chick'),
   ('أَسَد','Lion','Lion'),('نَمِر','Tiger','Tiger'),('فيل','Elephant','Elephant'),('زَرافَة','Giraffe','Giraffe'),
   ('حِمار وَحْشِيّ','Zebra','Zebra'),('قِرْد','Monkey','Monkey'),('دُبّ','Bear','Bear'),('ثَعْلَب','Fox','Fox'),
   ('غَزال','Deer','Deer'),('كَنْغَر','Kangaroo','Kangaroo'),('تِمْساح','Crocodile','Crocodile'),('فَرَس النَّهْر','Hippo','Hippopotamus'),
   ('بومَة','Owl','Owl'),('بَبَّغاء','Parrot','Parrot'),('بِطْريق','Penguin','Penguin'),('ضِفْدَع','Frog','Frog'),
   ('سُلَحْفاة','Turtle','Turtle'),('دولْفين','Dolphin','Dolphin'),('حوت','Whale','Spouting whale'),('أُخْطُبوط','Octopus','Octopus'),
   ('سَلْطَعون','Crab','Crab'),('فَراشَة','Butterfly','Butterfly'),('نَحْلَة','Bee','Honeybee'),('دُعْسوقَة','Ladybug','Lady beetle'),
   ('فَأْر','Mouse','Mouse'),('قُنْفُذ','Hedgehog','Hedgehog'),('حَلَزون','Snail','Snail'),('سَمَكَة','Fish','Tropical fish')]),
 'fruits': ('الفواكه','Fruits','Strawberry',[
   ('تُفّاحَة','Apple','Red apple'),('مَوْزَة','Banana','Banana'),('بُرْتُقالَة','Orange','Tangerine'),('عِنَب','Grapes','Grapes'),
   ('فَراوِلَة','Strawberry','Strawberry'),('بَطّيخ','Watermelon','Watermelon'),('لَيْمونَة','Lemon','Lemon'),('إِجاص','Pear','Pear'),
   ('دُرّاق','Peach','Peach'),('كَرَز','Cherries','Cherries'),('أَناناس','Pineapple','Pineapple'),('مانْجا','Mango','Mango'),
   ('كيوي','Kiwi','Kiwi fruit'),('شَمّام','Melon','Melon'),('جَوْزُ الهِنْد','Coconut','Coconut'),('تُوت','Blueberries','Blueberries'),
   ('تُفّاحَة خَضْراء','Green apple','Green apple'),('زَيْتون','Olive','Olive')]),
 'veg': ('الخضروات','Vegetables','Carrot',[
   ('بَنَدورَة','Tomato','Tomato'),('جَزَرَة','Carrot','Carrot'),('خِيارَة','Cucumber','Cucumber'),('بَطاطا','Potato','Potato'),
   ('باذِنْجان','Eggplant','Eggplant'),('بروكلي','Broccoli','Broccoli'),('بَصَلَة','Onion','Onion'),('ثوم','Garlic','Garlic'),
   ('فُلْفُل','Pepper','Bell pepper'),('فُلْفُل حارّ','Hot pepper','Hot pepper'),('خَسّ','Lettuce','Leafy green'),('ذُرَة','Corn','Ear of corn'),
   ('فُطْر','Mushroom','Mushroom'),('أَفوكادو','Avocado','Avocado')]),
 'food': ('طعامي','My food','Bread',[
   ('خُبْز','Bread','Bread'),('بَيْضَة','Egg','Egg'),('حَليب','Milk','Glass of milk'),('جِبْنَة','Cheese','Cheese wedge'),
   ('رُزّ','Rice','Cooked rice'),('فَلافِل','Falafel','Falafel'),('ساندْويش','Sandwich','Sandwich'),('بيتْزا','Pizza','Pizza'),
   ('كَعْكَة','Cake','Shortcake'),('بَسْكوت','Cookie','Cookie'),('عَسَل','Honey','Honey pot'),('عَصير','Juice','Beverage box'),
   ('شوكولاتَة','Chocolate','Chocolate bar'),('بوظَة','Ice cream','Soft ice cream'),('ماء','Water','Droplet'),('كَعْك','Donut','Doughnut')]),
 'vehicles': ('المركبات','Vehicles','Automobile',[
   ('سَيّارَة','Car','Automobile'),('باص','Bus','Bus'),('تاكْسي','Taxi','Taxi'),('سَيّارَةُ إِسْعاف','Ambulance','Ambulance'),
   ('سَيّارَةُ إِطْفاء','Fire truck','Fire engine'),('سَيّارَةُ شُرْطَة','Police car','Police car'),('قِطار','Train','Locomotive'),('طائِرَة','Airplane','Airplane'),
   ('هِليكوبْتَر','Helicopter','Helicopter'),('سَفينَة','Ship','Ship'),('قارِب','Boat','Sailboat'),('دَرّاجَة','Bicycle','Bicycle'),
   ('دَرّاجَة نارِيَّة','Motorcycle','Motorcycle'),('جَرّار','Tractor','Tractor'),('صاروخ','Rocket','Rocket')]),
 'body': ('جسمي','My body','Raised hand',[
   ('عَيْن','Eye','Eye'),('أُذُن','Ear','Ear'),('أَنْف','Nose','Nose'),('فَم','Mouth','Mouth'),
   ('سِنّ','Tooth','Tooth'),('لِسان','Tongue','Tongue'),('يَد','Hand','Raised hand'),('قَدَم','Foot','Foot'),
   ('رِجْل','Leg','Leg'),('دِماغ','Brain','Brain')]),
}
SHAPES = [('دائِرَة','Circle','circle'),('مُرَبَّع','Square','square'),('مُثَلَّث','Triangle','triangle'),
          ('مُسْتَطيل','Rectangle','rect'),('نَجْمَة','Star','star'),('قَلْب','Heart','heart'),('بَيْضَوِيّ','Oval','oval')]
UI = ['Backhand index pointing up','Glowing star','Star','Trophy','Party popper','Sleeping face','Teddy bear',
      'Locked','Gear','Boy','Girl','Musical notes','Television','Artist palette','Game die','Books','Sparkles',
      'Rainbow','Balloon','Crown','Red heart','Clapping hands','Thumbs up','Smiling face with heart-eyes','Bed',
      'Input numbers','Input latin uppercase','Sun with face','Crescent moon','Hourglass done','Abacus',
      'Lollipop','Puzzle piece','Rocket','Waving hand','Owl','Unicorn','Sauropod','Ice']
STICKERS = ['Lion','Unicorn','Panda','Koala','Tiger face','Monkey face','Fox','Rabbit face','Cat face','Dog face',
            'Penguin','Owl','Dolphin','Butterfly','Sauropod','Rainbow','Rocket','Crown','Trophy',
            'Teddy bear','Balloon','Birthday cake','Lollipop','Soft ice cream','Doughnut','Star-struck','Sun with face',
            'Hatching chick','Turtle','Octopus','Whale','Parrot','Peacock','Hedgehog','Giraffe']

data = {
 'ar': [dict(ch=c, name=n, snd=s, w=w, img=img(i)) for c, n, s, w, i in AR],
 'en': [dict(ch=c, w=w, img=img(i)) for c, w, i in EN],
 'num': [dict(n=n, ar=a, arp=p, en=EN_NUM[n], enp=e, img=img(i)) for n, a, p, e, i in NUM],
 'colors': [dict(hex=h, ar=a, en=e, imgs=[img(x) for x in xs]) for h, a, e, xs in COLORS],
 'sections': {k: dict(ar=t, en=te, icon=img(ic), items=[dict(ar=a, en=e, img=img(i)) for a, e, i in items])
              for k, (t, te, ic, items) in SECTIONS.items()},
 'shapes': [dict(ar=a, en=e, k=k) for a, e, k in SHAPES],
 'stickers': [img(s) for s in STICKERS],
}
for u in UI:
    img(u)

missing = []
for key, name in sorted(used.items()):
    folder = os.path.join(SRC, name)
    cands = []
    for sub in ('3D', os.path.join('Default', '3D')):
        d = os.path.join(folder, sub)
        if os.path.isdir(d):
            cands += [os.path.join(d, f) for f in os.listdir(d) if f.endswith('.png')]
    if not cands:
        missing.append(name)
        continue
    out = os.path.join(IMG, key + '.webp')
    if not os.path.exists(out):
        im = Image.open(cands[0]).convert('RGBA')
        im.thumbnail((256, 256), Image.LANCZOS)
        im.save(out, 'WEBP', quality=88, method=6)
if missing:
    print('MISSING:', missing)
    sys.exit(1)
with open(os.path.join(OUT, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('// generated by tools/make_assets.py\nvar DATA = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('images:', len(used))
