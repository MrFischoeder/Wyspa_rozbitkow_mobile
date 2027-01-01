"""Robi próbki dżungli w ElevenLabs (text to sound effects). Uruchom: python3 tools/sounds/eleven.py <folder na próbki> [nazwa...]

Klucz jest w ustawieniach środowiska jako sekret sieciowy dla api.elevenlabs.io, więc nie ma go ani tutaj, ani w zmiennych. Poza tym środowiskiem ustaw ELEVENLABS_API_KEY.
Gotowych plików nie robi drugi raz, bo każda próbka zużywa kredyty. Koszty zapisuje w `koszt.json`."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

END = ", close natural field recording, realistic, no music, no voices"
# nazwa: (opis, sekundy, pętla, ile wersji)
prompts = {
    "wiatr": ("Soft steady breeze rustling through dense tropical jungle leaves and palm fronds, calm continuous ambience, no birds, no insects, no animals" + END, 22, True, 3),
    "cykady": ("Tropical cicadas buzzing in jungle trees, soft pulsing shimmer, medium distance, only cicadas, no birds" + END, 16, True, 3),
    "noc": ("Tropical jungle at night, gentle crickets and a few soft tree frogs, calm and relaxing, no birds" + END, 20, True, 2),
    "ptak-spiew": ("Single small tropical songbird singing one short melodic phrase in the jungle, then silence" + END, 4, False, 3),
    "ptak-gwizd": ("Single exotic rainforest bird, clear fluting whistle call, two notes, slight natural forest echo, then silence" + END, 4, False, 3),
    "papugi": ("Two parrots squawking briefly as they fly past through the jungle, then silence" + END, 4, False, 3),
    "tukan": ("Toucan croaking call, a few repeated hollow notes in the distance, rainforest echo, then silence" + END, 5, False, 2),
    "malpy": ("Small jungle monkeys chattering and squeaking playfully in the treetops, short burst, medium distance, then silence" + END, 4, False, 3),
    "wyjec": ("Howler monkey calling far away across the rainforest, deep distant howl with forest echo, then silence" + END, 7, False, 2),
    "zaba": ("Single tropical tree frog croaking a few times near a jungle pond, then silence" + END, 4, False, 2),
    "krzaki": ("Small animal scurrying through dry leaves and bushes for a moment, light rustling, then silence" + END, 3, False, 2),
    "dzieciol": ("Woodpecker drumming on a hollow tree trunk, two short bursts, distant jungle echo, then silence" + END, 4, False, 2),
    "kukabura-smiech": ("Australian laughing kookaburra call, starts with low chuckling and rises into loud rolling koo-koo-koo-kaa-kaa-kaa laughter, then fades, single bird in the forest canopy, then silence" + END, 7, False, 2),
    "kukabura-chichot": ("Laughing kookaburra giving one short low chuckle, oo-oo-oo-ah, a brief quiet kookaburra call, single bird, then silence" + END, 3, False, 2),
    "kukabura-duet": ("Two laughing kookaburras cackling together far away in the forest, overlapping rolling laughter with natural echo, then silence" + END, 6, False, 2),
    "sroka-spiew": ("Australian magpie carolling, rich fluting gargling warble, melodious organ-like tones, single bird, then silence" + END, 5, False, 2),
    "sroka-krotko": ("Australian magpie, one short soft warbling flute-like phrase of three or four gliding notes, single bird, then silence" + END, 3, False, 2),
    "sroka-duet": ("Two Australian magpies carolling in duet, overlapping fluty yodelling warbles in the distance, natural forest echo, then silence" + END, 6, False, 2),
    "kukabura-daleko": ("One laughing kookaburra far away across a quiet eucalyptus forest at dawn, natural rolling laugh softened by distance and forest echo, then silence" + END, 5, False, 2),
    "kukabura-zawolanie": ("Laughing kookaburra giving a few slow separate raspy kooa calls before laughing, single bird, medium distance, then silence" + END, 4, False, 2),
    "sroka-poranek": ("Australian magpie morning song, liquid gurgling flute-like bird warble, quick tumbling low and high whistled notes, wild bird, medium distance, then silence" + END, 4, False, 2),
    "sroka-flet": ("Australian magpie bird, two clear mellow flute-like whistled notes sliding down followed by a short soft gurgle, wild bird, then silence" + END, 3, False, 2),
    "sroka-cicho": ("Australian magpie quiet subsong, soft rambling bird warbling and gentle chirps, wild bird on a branch, then silence" + END, 5, False, 2),
    "delfin-gwizd": ("Wild dolphins calling just above the sea surface, two or three playful high whistles and chirps, open ocean, then silence" + END, 4, False, 3),
    "delfin-swist": ("One single clear bottlenose dolphin whistle, pure clean tone sliding up and then down, soft and gentle, no distortion, then silence" + END, 2, False, 3),
    "delfin-klik": ("Dolphin chattering above water, rapid clicking and squeaky cackling burst, friendly and playful, then silence" + END, 3, False, 3),
    "jedz-jablko": ("A person biting into a crisp juicy apple and chewing it happily with mouth closed, clear crunchy bite then three soft crunches, very close, dry, then silence, no growling, no animals" + END, 2.5, False, 1),
    "jedz-chrupanie": ("A person eating a crunchy snack, small quick light crunching bites and gentle chewing, pleasant and quiet, very close, then silence, no growling, no animals" + END, 2.5, False, 1),
    "jedz-miekkie": ("A person taking a bite of soft juicy fruit and chewing calmly, gentle moist chewing and one small swallow, pleasant, very close, then silence, no slurping, no growling, no animals" + END, 2.5, False, 1),
    "pij-lyki": ("A person drinking water from a bottle, three clear round glug glug gulps with water sloshing in the bottle, very close, then silence" + END, 2.5, False, 1),
    "pij-ahh": ("A person drinking water, two deep gulps and then a short relaxed refreshed ahh sigh, very close, then silence, clean recording, no music", 3, False, 1),
    "pij-kubek": ("Water sipped from a wooden cup, liquid trickling and two soft swallows, clear watery sound, very close, then silence" + END, 2.5, False, 1),
    "pij-gul": ("A thirsty person gulping water, three wet swallowing glug sounds from the throat, liquid only, very close, no knocking, no wood, no clicking" + END, 2.5, False, 2),
    "pij-siorb": ("A person slurping sweet juice from a fresh coconut, one long wet liquid slurp and one soft swallow, very close, no knocking, no wood, no clicking" + END, 2.5, False, 2),
    "pij-plusk": ("Liquid sloshing inside a hollow container while someone drinks, soft watery swishing and two gentle gulps, very close, no knocking, no wood, no clicking" + END, 2.5, False, 2),
    "pij-ulga": ("A person taking two big smooth gulps of water and then a short happy refreshed ahh, very close, no knocking, no clicking, no music", 3, False, 2),
    "delfin-skok": ("Dolphin surfacing: short airy blowhole breath puff, then a leap and a splash back into the sea, then silence" + END, 3, False, 3),
    "kogut": ("A rooster crowing at dawn, one clear full cock-a-doodle-doo, natural farmyard rooster, clean outdoor recording, no other birds, no music, then silence", 4, False, 4),
    "kura-gdak": ("A hen clucking contentedly, a short run of soft cluck cluck sounds while foraging, one hen, close clean recording, no rooster, no music, then silence", 4, False, 3),
    "kura-ko": ("A hen loudly cackling ko-ko-ko-dak after laying an egg, one hen, natural, clean recording, no rooster, no music, then silence", 4, False, 3),
    "gwizd-on-1": ("A man casually whistling a simple cheerful little tune of a few notes, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-on-2": ("A man softly whistling a slow easy melody, low-pitched whistle, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-on-3": ("A man whistling a short jaunty sailor-like tune, bouncy rhythm, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-on-4": ("A man whistling quietly through his teeth, a lazy wandering simple melody, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "mruk-on-1": ("A man humming a simple happy melody with closed mouth, deep warm voice, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "mruk-on-2": ("A man humming slowly and gently to himself, low baritone, calm tune, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "mruk-on-3": ("A man humming a bouncy little tune, mm-hm-hmm, low voice, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-ona-1": ("A woman casually whistling a simple cheerful little tune of a few notes, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-ona-2": ("A woman softly whistling a slow sweet melody, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-ona-3": ("A woman whistling a short playful skipping tune, light and high, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "gwizd-ona-4": ("A woman whistling quietly, a dreamy wandering simple melody, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "mruk-ona-1": ("A woman humming a simple happy melody with closed mouth, soft bright voice, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "mruk-ona-2": ("A woman humming slowly and gently like a lullaby to herself, soft voice, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
    "mruk-ona-3": ("A woman humming a bouncy little tune, light voice, relaxed and absent-minded while working, one person alone, dry close recording, no instruments, no backing music, no other sounds, then silence", 6, False, 1),
}
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
wanted = sys.argv[2:] or list(prompts)
key = os.environ.get("ELEVENLABS_API_KEY")


def make(job):
    name, text, seconds, loop = job
    path = out / f"{name}.mp3"
    if path.exists(): return name, 0
    body = json.dumps({"text": text, "duration_seconds": seconds, "loop": loop, "prompt_influence": .45, "model_id": "eleven_text_to_sound_v2"}).encode()
    ask = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", body, {"content-type": "application/json", **({"xi-api-key": key} if key else {})})
    with urllib.request.urlopen(ask, timeout=120) as reply:
        path.write_bytes(reply.read())
        return name, int(reply.headers.get("character-cost") or 0)


jobs = [(f"{name}-{'abcdef'[k]}", *prompts[name][:3]) for name in wanted for k in range(prompts[name][3])]
with ThreadPoolExecutor(3) as pool: costs = {name: cost for name, cost in pool.map(make, jobs) if cost}
book = out / "koszt.json"
total = {**(json.loads(book.read_text()) if book.exists() else {}), **costs}
book.write_text(json.dumps(total, indent=1) + "\n")
print("teraz", sum(costs.values()), "razem", sum(total.values()), costs)
