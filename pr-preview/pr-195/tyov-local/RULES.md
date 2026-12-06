# The rules the app follows

These are the game's rules as the app runs them, written in my own words. The book is the real authority: open the Rules menu under the page viewer to read the book's own pages.

Each rule has a number. The same number shows up in `app/engine.js` where the rule lives and in `tests/engine.test.js` where it's checked, so you can follow any rule from here to its code and its test.

## Moving

**R1. Rolling.** Roll a d10 and a d6 and subtract the d6. Move that many prompts, forward if it's positive and back if it's negative. A zero keeps you on the same prompt. You can't go below prompt 1, and you can't go past the last prompt (80, or 135 when playing on).

**R2. Entries and spent prompts.** Each prompt has entries a, b, c and so on. Every time you land on a prompt you get its next unused entry. Once a prompt has none left it's spent, and landing on it moves you forward to the next prompt that isn't. If every prompt from there to the end is spent, the game is over.

## Experiences and Memories

**R3. Room in your mind.** You start with five Memory slots, and each Memory holds up to three Experiences.

**R4. Every prompt makes an Experience.** Answering a prompt makes one Experience, a single sentence in your vampire's voice. The only exception is a prompt that says otherwise, and you mark that yourself.

**R5. Where it goes.** An Experience goes into a Memory that has room, or into an empty slot as a new Memory. If every slot is full, you have to forget a whole Memory or move one into the Diary before you can record.

**R6. Record before you roll.** You can't roll again until the current prompt is recorded.

## The Diary

**R7. Keeping a Diary.** Instead of forgetting a Memory you can write it into a Diary. You start one the first time you need it, and you describe it. The Diary is also a Resource. It holds four Memories, and you only ever have one at a time.

**R8. Living in the Diary.** A Memory in the Diary can't gain any more Experiences. Losing the Diary, whether a prompt says so or you lose it as a Resource, loses every Memory in it.

## Skills, Resources and the end

**R9. No Skill to check.** If a prompt says to check a Skill and you have no unchecked Skills, you lose a Resource instead. Things have gone very badly.

**R10. No Resource to lose.** If a prompt says to lose a Resource and you have none, you check a Skill instead. Things have gone very badly. A prompt that says to lose any or all of some kind of Resource only takes what you have, so having none of them is fine.

**R11. The end.** The game ends when a prompt says it does, when every prompt is spent, or when you have to check or lose a Skill or Resource and can't do it any way at all. You still write the last entry, which tells how your vampire ends.

**R12. Memory slots.** Some prompts take a slot away, add one, or mark one. Losing a slot forgets whatever Memory was in it, and you always keep at least one slot.

**R13. Time passes.** Every four or so prompts the app asks whether a mortal has died of old age. Answering "not yet" asks again a couple of prompts later.

## Extras from the book

**R14. Alternate endings.** On a prompt that ends the game, you can play one of the alternate endings instead.

**R15. Shuffle.** With shuffle on, the first time you land on a prompt that has other versions (alternatives or additional prompts), one version is picked at random. That prompt keeps that version for the rest of the game.

**R16. Making a vampire.** You make your vampire in six steps before play starts:

1. Who they were, with a first Experience in Memory 1.
2. At least three mortals.
3. Three Skills and three Resources.
4. Three more Experiences, one each in Memories 2, 3 and 4.
5. The Immortal who made you, a Mark, and the Experience of how it happened, in Memory 5.
6. How you want to play.

You can't go on until each step is done. You start at prompt 1, or at an alternate start played in place of 1a.

## Keywords and tags

**R17. Game words.** The book writes its game words with a capital letter: Skill, Resource, Character, Mark, Memory, Experience, Diary and Prompt. Every entry is tagged with the game words it uses, plus Character when it says mortal or immortal, and Game ends when it ends the game. A tag also says what the entry does with that word, like Skill · check or Resource · lose, gain. The Prompts button shows every entry and lets you pick tags to see only the ones that have all of them.

## What the app reads from the prompts

Prompts are plain sentences, so the app works out what each one asks for (check a Skill, lose a Resource, create a mortal, and so on) by reading its wording. That reading is a convenience and not a rule. It can miss an unusual phrasing, so "Something else?" lets you add any action by hand. Some prompts only ask for something in certain cases, so every action also has a "doesn't apply" button.
