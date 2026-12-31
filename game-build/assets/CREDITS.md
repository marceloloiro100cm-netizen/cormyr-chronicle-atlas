# Credits and licences

All third-party files in this folder. Licences were read at the source: the EXIF Copyright/Artist tags inside each Wesnoth image, `copyrights.csv` and the per-campaign `ART_LICENSE.txt` files in the Wesnoth repository, `license.txt` in game-icons, and the `OFL.txt` of each font.

## What this means for the game

- Most art and audio is **GPL-2.0-or-later**; some is **CC BY-SA 4.0**. Both are copyleft.
- A few images combine both kinds. CC BY-SA 4.0 material can be moved to GPLv3, so those images are distributed under **GPL-3.0-or-later**.
- The simplest consistent choice is to release the whole game, code included, under **GPL-3.0-or-later** with public source. Selling it is allowed; closing the source is not.
- Keep this file and `licenses/` with every copy, and show a credits screen in the game (text suggestion below).
- "The Battle for Wesnoth" name and logo are not licensed by this. Do not suggest endorsement.

Suggested in-game credit: *Art, sound and music adapted from The Battle for Wesnoth (wesnoth.org) and its contributors, GPL v2+ / CC BY-SA 4.0. Icons by Lorc, Delapouite, Skoll, sbed, HeavenlyDog and Guard13007 (game-icons.net), CC BY 3.0. Fonts: Cinzel, Cinzel Decorative, Alegreya, Alegreya Sans, SIL OFL 1.1. Full list in assets/CREDITS.md.*

## Changes made (2026-12-29)

- Units: magenta team colour replaced (allies: royal purple, first released in crimson; enemies: purple or green); frames joined into sheets; enlarged 2x with xBRZ; saved as WebP.
- Map markers, props, castles: cropped, enlarged 2x with xBRZ; forts and castles assembled from Wesnoth castle, village and scenery pieces.
- `terrain/batalha-*.webp`: composed from Wesnoth terrain tiles and scenery, colour-graded, enlarged.
- `map/mapa-pergaminho.webp`: place names, town marks and roads erased from the "Descent into Darkness" campaign map.
- `art/cena-*.webp`: scenes for the campaign, recomposed from the listed sources (crop, colour grading, weather, lightning, added drawings). Scripts: `tools/arte/cenas.py` and `tools/arte/camadas.js`. The dragon, the masts, both wells, the eggs, the rope and every handwritten sheet come from `tools/arte/pinturas.py`.
- Portraits and art: cropped and resized. Effects: frames joined into strips.
- Audio: volume adjusted, converted to MP3. Icons: black background removed, colour set to currentColor. Fonts: subset to Latin and converted to WOFF2 (Cinzel Decorative converted only, not subset, because of its reserved font name).

## The Battle for Wesnoth

Source: https://github.com/wesnoth/wesnoth at commit `6616e04fc0f25351c44fe3c43ac23dae18d5d753`. Source paths below are relative to that repository; the unmodified originals there are the source form. Rows marked "project default, no per-file tag" (most of map/, terrain/ and fx/, plus some frames of two units) contain source images that carry no licence tag. The repository README says most art is GPL v2+ and newer contributions are CC BY-SA 4.0; the project copyright page (https://wiki.wesnoth.org/Wesnoth:Copyrights) sets GPL v2 or later as the default when nothing is specified. That page was not reachable from the build environment and is cited from a search summary: check it before a public release.

Names in the form (nick) are the nicknames recorded in the files; "unknown" is what the file itself records.

### units/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| units/abominacao.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), John Mercer(Stern) | `data/core/images/units/undead/`: ghast.png, ghast-attack-1.png, ghast-attack-2.png, … 9 files, last ghast-defend-2.png |
| units/alabardeiro.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-loyalists/`: halberdier.png, halberdier-slash-se-1.png, halberdier-slash-se-2.png, … 9 files, last halberdier-defend-2.png |
| units/arqueiro.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Richard Kettering(Jetrel), Samuel Wilson(megane), unknown | `data/core/images/units/human-loyalists/`: longbowman.png, longbowman-idle-1.png, longbowman-idle-2.png, … 14 files, last longbowman-melee-defend-2.png |
| units/arquidemonio.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Aaron Redfern(A-Red) | `data/core/images/units/drakes/`: armageddon.png, armageddon-melee-1.png, armageddon-melee-2.png, … 13 files, last armageddon-defend-2.png |
| units/arquimago.webp | GPL-2.0-or-later | GNU GPL v2+ | (Zoomo), (doofus-01), Richard Kettering(Jetrel) | `data/core/images/units/human-magi/`: arch-mage.png, arch-mage-standing-1.png, arch-mage-standing-2.png, … 16 files, last arch-mage-defend.png |
| units/batedor.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-loyalists/cavalryman/`: cavalryman.png, cavalryman-bob1.png, cavalryman-bob2.png, … 12 files, last cavalryman-defend2.png |
| units/besteiro.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), Lari Nieminen(zookeeper), Richard Kettering(Jetrel), unknown | `data/core/images/units/human-loyalists/`: sergeant-crossbow.png, sergeant-crossbow-attack1.png, sergeant-crossbow-attack2.png, … 8 files, last sergeant-crossbow-defend.png |
| units/cao-infernal.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/monsters/`: direwolf.png, direwolf-idle-1.png, direwolf-idle-2.png, … 9 files, last direwolf-defend-2.png |
| units/carnical.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/undead/`: ghoul.png, ghoul-idle-1.png, ghoul-idle-2.png, … 12 files, last ghoul-defend-2.png |
| units/cavaleiro-branco.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-loyalists/paladin/`: paladin.png, paladin-breeze-s-1.png, paladin-breeze-s-2.png, … 9 files, last paladin-se-defend2.png |
| units/cavaleiro-morte.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/undead-skeletal/`: deathknight.png, deathknight-melee-attack-1.png, deathknight-melee-attack-2.png, … 11 files, last deathknight-defend-2.png |
| units/cavaleiro-ossos.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/undead-skeletal/`: boneknight.png, boneknight-bob1.png, boneknight-bob2.png, … 15 files, last boneknight-defend2.png |
| units/cavaleiro.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-loyalists/knight/`: knight.png, knight-se-bob1.png, knight-se-bob2.png, … 35 files, last knight-se-die5.png |
| units/chefe-dragao-esqueleto.webp | GPL-2.0-or-later | GNU GPL v2+ | (Zerovirus), (doofus-01) | `data/core/images/units/monsters/skeletal-dragon/`: skeletal-dragon.png, skeletal-dragon-s1.png, skeletal-dragon-s2.png, skeletal-dragon-s3.png, skeletal-dragon-defend1.png, skeletal-dragon-defend2.png |
| units/chefe-lich-chifrudo.webp | GPL-2.0-or-later | GNU GPL v2+ |  dalas (animations) — see The_Rise_Of_Wesnoth/ART_LICENSE.txt, sleepwalker (idle) | `data/campaigns/The_Rise_Of_Wesnoth/images/units/jevyan/`: jevyan.png, jevyan-stand-1.png, jevyan-stand-2.png, … 11 files, last jevyan-defend-2.png |
| units/clerigo.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), Richard Kettering(Jetrel), unknown | `data/core/images/units/human-magi/`: white-mage.png, white-mage-idle-1.png, white-mage-idle-2.png, … 18 files, last white-mage-die-4.png |
| units/comandante-dama.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01) | `data/campaigns/Heir_To_The_Throne/images/units/lisar/`: human-battleprincess.png, human-battleprincess-attack-1.png, human-battleprincess-attack-2.png, … 14 files, last human-battleprincess-defend-2.png |
| units/comandante.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Maximiliano Buis(redeth), Richard Kettering(Jetrel), unknown | `data/core/images/units/human-loyalists/`: marshal.png, marshal-attack-sword1.png, marshal-attack-sword2.png, … 19 files, last marshal-die-10.png |
| units/dama-vampira.webp | GPL-2.0-or-later | GNU GPL v2+ | (blarumyrran), unknown | `data/campaigns/Heir_To_The_Throne/images/units/vampire-lady/`: undead-vampirelady.png, undead-vampirelady-bite-1.png, undead-vampirelady-bite-2.png, … 8 files, last undead-vampirelady-defend.png |
| units/demonio.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Under_the_Burning_Suns/images/units/monsters/`: demon.png, demon-attack-1.png, demon-attack-2.png, demon-attack-3.png, demon-defend.png |
| units/diabrete.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/campaigns/Sceptre_of_Fire/images/units/monsters/`: cave-imp.png, cave-imp-claws1.png, cave-imp-claws2.png, cave-imp-defend1.png, cave-imp-defend2.png |
| units/espadachim.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-loyalists/`: swordsman.png, swordsman-bob-s-1.png, swordsman-bob-s-2.png, … 14 files, last swordsman-defend-2.png |
| units/espectro.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/undead-spirit/`: spectre.png, spectre-se-bob-1.png, spectre-se-bob-2.png, … 18 files, last spectre-se-defend-2.png |
| units/esqueleto-arqueiro.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), David Limbrock(Kwandulin), unknown | `data/core/images/units/undead-skeletal/archer/`: archer.png, archer-bob-1.png, archer-bob-2.png, … 28 files, last archer-die-13.png |
| units/esqueleto.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/undead-skeletal/skeleton/`: skeleton.png, skeleton-se-bob1.png, skeleton-se-bob2.png, … 28 files, last skeleton-dying-7.png |
| units/gargula.webp | GPL-2.0-or-later | GNU GPL v2+ | (Zoomo), (doofus-01), Charles Dang(Vultraz) | `data/core/images/units/undead/`: soulless-drake.png, soulless-drake-attack.png, soulless-drake-defend.png, … 7 files, last soulless-drake-die-4.png |
| units/golem-carne.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Under_the_Burning_Suns/images/units/monsters/`: flesh-golem.png, flesh-golem-attack-1.png, flesh-golem-attack-2.png, flesh-golem-attack-3.png, flesh-golem-defend.png |
| units/guarda-real.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Phil Barber(thespaceinvader) | `data/core/images/units/human-loyalists/`: royalguard.png, royalguard-attack-sword1.png, royalguard-attack-sword2.png, … 8 files, last royalguard-defend-2.png |
| units/infantaria-pesada.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Marcus Rosén(sleepwalker), Vincent Langner(Vyncyn) | `data/core/images/units/human-loyalists/`: shocktrooper.png, shocktrooper-attack-1.png, shocktrooper-attack-2.png, … 9 files, last shocktrooper-defend-2.png |
| units/infernal.webp | GPL-2.0-or-later | GNU GPL v2+ | (Neoriceisgood), (doofus-01), Phil Barber(thespaceinvader) | `data/core/images/units/drakes/`: inferno.png, inferno-melee-1.png, inferno-melee-2.png, … 12 files, last inferno-defend-2.png |
| units/lanceiro.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), Adrian Sheehy(Major), Richard Kettering(Jetrel), unknown | `data/core/images/units/human-loyalists/`: spearman.png, spearman-bob-s-1.png, spearman-bob-s-2.png, … 15 files, last spearman-death4.png |
| units/lich.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Iris Morelle(Iris) | `data/core/images/units/undead-necromancers/`: ancient-lich.png, ancient-lich-magic-1.png, ancient-lich-magic-2.png, … 7 files, last ancient-lich-defend.png |
| units/mago.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Charles Dang(vultraz), Maximiliano Buis(Redeth), Richard Kettering(Jetrel) | `data/core/images/units/human-magi/`: red-mage.png, red-mage-attack-magic-1.png, red-mage-attack-magic-2.png, red-mage-attack-staff-1.png, red-mage-attack-staff-2.png, red-mage-defend.png |
| units/milicia.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), J.W. Bjerk(Eleazar), Richard Kettering(Jetrel) | `data/core/images/units/human-peasants/`: peasant.png, peasant-attack1.png, peasant-attack2.png, … 17 files, last peasant-die10.png |
| units/morcego-infernal.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/bats/`: bloodbat-se-1.png, bloodbat-se-2.png, bloodbat-se-3.png, bloodbat-se-4.png, bloodbat-se-5.png |
| units/necromante.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/undead-necromancers/`: necromancer.png, necromancer-magic-1.png, necromancer-magic-2.png, … 7 files, last necromancer-defend.png |
| units/ogro.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Erkki Lonkainen(Eternal), Richard Kettering(Jetrel) | `data/core/images/units/ogres/`: ogre.png, ogre-attack1.png, ogre-attack2.png, … 7 files, last ogre-defend.png |
| units/paladino.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-loyalists/grand-knight/`: grand-knight.png, grand-knight-se-bob1.png, grand-knight-se-bob2.png, … 17 files, last grand-knight-se-defend2.png |
| units/sumo-sacerdote.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Lari Nieminen(zookeeper), Richard Kettering(Jetrel), unknown | `data/core/images/units/human-magi/`: white-cleric.png, white-cleric-magic-1.png, white-cleric-magic-2.png, … 9 files, last white-cleric-defend.png |
| units/troll.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/trolls/`: warrior.png, warrior-attack-1.png, warrior-attack-2.png, warrior-attack-3.png, warrior-attack-4.png, warrior-defend.png |

### portraits/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| portraits/conselheiro-sabio.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/Eastern_Invasion/images/portraits/`: dacyn.webp |
| portraits/general-arquimago.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-arch.webp |
| portraits/general-cavaleiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Jason Lutes | `data/core/images/portraits/humans/`: grand-knight.webp |
| portraits/general-marechal.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: marshal.webp |
| portraits/general-princesa.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/campaigns/Heir_To_The_Throne/images/portraits/`: lisar.webp |
| portraits/general-sacerdotisa.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-light+female.webp |
| portraits/general-veterano.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/campaigns/The_South_Guard/images/portraits/`: sir-gerrick.webp |
| portraits/rei.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/Eastern_Invasion/images/portraits/`: konrad_II.webp |
| portraits/u-alabardeiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: halberdier.webp |
| portraits/u-arqueiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: master-bowman.webp |
| portraits/u-arquidemonio.webp | GPL-2.0-or-later | GNU GPL v2+ | Christian Sirviö(Girgistian), Phil Barber(thespaceinvader) | `data/core/images/portraits/drakes/`: flameheart.webp |
| portraits/u-arquimago.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-arch.webp |
| portraits/u-batedor.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: cavalryman.webp |
| portraits/u-besteiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: sergeant.webp |
| portraits/u-cao-infernal.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/wolves/`: wolf-dark.webp |
| portraits/u-carnical.webp | GPL-2.0-or-later | GNU GPL v2+ | Chris Wilson(Valkier) | `data/core/images/portraits/undead/`: ghoul.webp |
| portraits/u-cavaleiro-branco.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: paladin.webp |
| portraits/u-cavaleiro-morte.webp | GPL-2.0-or-later | GNU GPL v2+ | Christian Sirviö(Girgistian), Phil Barber(thespaceinvader) | `data/core/images/portraits/undead/`: death-knight.webp |
| portraits/u-cavaleiro-ossos.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/undead/`: skeletal_rider.webp |
| portraits/u-cavaleiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: knight.webp |
| portraits/u-chefe-lich-chifrudo.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/portraits/`: jevyan.webp |
| portraits/u-clerigo.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-white.webp |
| portraits/u-dama-vampira.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/campaigns/The_Rise_Of_Wesnoth/images/portraits/`: vampire_lady.webp |
| portraits/u-diabrete.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/campaigns/Sceptre_of_Fire/images/portraits/monsters/`: cave-imp.webp |
| portraits/u-espadachim.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: swordsman.webp |
| portraits/u-espectro.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/undead/`: spectre.webp |
| portraits/u-esqueleto-arqueiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Chris Wilson(Valkier) | `data/core/images/portraits/undead/`: archer.webp |
| portraits/u-esqueleto.webp | GPL-2.0-or-later | GNU GPL v2+ | Chris Wilson(Valkier) | `data/core/images/portraits/undead/`: skeleton.webp |
| portraits/u-golem-carne.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/campaigns/Under_the_Burning_Suns/images/portraits/monsters/`: flesh_golem.webp |
| portraits/u-guarda-real.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: royal-guard.webp |
| portraits/u-infantaria-pesada.webp | GPL-2.0-or-later | GNU GPL v2+ | Alexander van Gessel(AI/AI0867), Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: heavy-infantry.webp |
| portraits/u-infernal.webp | GPL-2.0-or-later | GNU GPL v2+ | Christian Sirviö(Girgistian), Phil Barber(thespaceinvader) | `data/core/images/portraits/drakes/`: inferno.webp |
| portraits/u-lanceiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: spearman-2.webp |
| portraits/u-lich.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/undead/`: ancient-lich.webp |
| portraits/u-mago.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-red.webp |
| portraits/u-milicia.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: peasant.webp |
| portraits/u-morcego-infernal.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | unknown | `data/core/images/portraits/monsters/`: bat-red.webp |
| portraits/u-necromante.webp | GPL-2.0-or-later | GNU GPL v2+ | EEL(EELuminatus), Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: necromancer.webp |
| portraits/u-ogro.webp | GPL-2.0-or-later | GNU GPL v2+ | Justin Nichols(JustinOperable) | `data/core/images/portraits/monsters/`: ogre.webp |
| portraits/u-paladino.webp | GPL-2.0-or-later | GNU GPL v2+ | Jason Lutes | `data/core/images/portraits/humans/`: grand-knight-2.webp |
| portraits/u-sumo-sacerdote.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-light.webp |
| portraits/u-troll.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/trolls/`: troll-warrior.webp |
| portraits/vila-necromante.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: necromancer+female.webp |
| portraits/vila-rainha.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/Heir_To_The_Throne/images/portraits/`: asheviere.webp |
| portraits/vilao-chifrudo.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/portraits/`: jevyan.webp |
| portraits/vilao-demonio.webp | GPL-2.0-or-later | GNU GPL v2+ | Christian Sirviö(Girgistian), Phil Barber(thespaceinvader) | `data/core/images/portraits/drakes/`: inferno.webp |
| portraits/vilao-lich.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/Eastern_Invasion/images/portraits/`: mal-ravanal.webp |

### map/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| map/acampamento.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: camp2.png |
| map/altar-maligno.webp | GPL-2.0-or-later | GNU GPL v2+ | (blarumyrran) | `data/core/images/items/`: altar-evil.png |
| map/bau-aberto.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: chest-open.png |
| map/bau.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: chest.png |
| map/cabana.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: log-cabin.png |
| map/castelo-ruina.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/`: cobbles-keep.png, ruin-concave-bl.png, ruin-concave-br.png, … 19 files, last ruinkeep1-castle-convex-tr.png; `data/core/images/terrain/flat/`: dirt-dark.png; `data/core/images/scenery/`: rubble.png, village-human-burned3.png |
| map/cidade-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: human-city4.png |
| map/cidade-ruina.webp | GPL-2.0-or-later | GNU GPL v2+ | (blarumyrran), (doofus-01) | `data/core/images/terrain/village/`: human-city-ruin2.png |
| map/cidade.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: human-city.png |
| map/covil-de-ossos.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: burial.png |
| map/covil-orc.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: orc3.png |
| map/estandarte-inimigo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: orcish-flag.png |
| map/farol-torre.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: lighthouse.png |
| map/fortaleza-demoniaca.webp | GPL-2.0-or-later | GNU GPL v2+, GNU GPL v2+ (project default, no per-file tag) | (blarumyrran), unknown (Wesnoth contributors) | `data/core/images/terrain/castle/orcish/`: fort-concave-bl.png, fort-concave-br.png, fort-concave-l.png, … 18 files, last keep-fort-convex-tr.png; `data/core/images/terrain/cave/`: floor2.png; `data/core/images/terrain/unwalkable/`: lava.png; `data/core/images/scenery/`: mausoleum01.png; `data/core/images/items/`: bonestack.png, burial.png, altar-evil.png |
| map/forte-1.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/encampment/`: tall-keep-convex-bl.png, tall-keep-convex-br.png, tall-keep-convex-l.png, tall-keep-convex-r.png, tall-keep-convex-tl.png, tall-keep-convex-tr.png; `data/core/images/terrain/flat/`: dirt-dark.png; `data/core/images/terrain/village/`: camp2.png |
| map/forte-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/encampment/`: regular-concave-bl.png, regular-concave-br.png, regular-concave-l.png, … 18 files, last tall-keep-castle-convex-tr.png; `data/core/images/terrain/flat/`: dirt-dark.png; `data/core/images/terrain/village/`: camp2.png, log-cabin2.png, camp3.png, log-cabin.png; `data/core/images/scenery/`: tent-fancy-red.png |
| map/forte-3.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/`: castle-concave-bl.png, castle-concave-br.png, castle-concave-l.png, … 19 files, last keep-castle-convex-tr.png; `data/core/images/terrain/village/`: human-city2.png, human-city4.png, human-city.png, human2.png |
| map/fortim-demoniaco.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/orcish/`: keep-convex-bl.png, keep-convex-br.png, keep-convex-l.png, keep-convex-r.png, keep-convex-tl.png, keep-convex-tr.png; `data/core/images/terrain/cave/`: floor.png; `data/core/images/scenery/`: fire1.png |
| map/fortim-ruina.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/`: cobbles-keep.png, ruinkeep1-convex-bl.png, ruinkeep1-convex-br.png, … 7 files, last ruinkeep1-convex-tr.png |
| map/fortim.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/castle/`: cobbles-keep.png, keep-convex-bl.png, keep-convex-br.png, … 7 files, last keep-convex-tr.png |
| map/igreja-aldeia.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: elven2.png |
| map/mausoleu-maldito.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: mausoleum01.png |
| map/mina.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: mine-abandoned.png |
| map/moinho-abandonado.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: windmill-derelict.png |
| map/moinho.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: windmill-01.png |
| map/monolito.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: monolith2.png |
| map/oficina.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: dwarven2.png |
| map/ouro-pilha.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: gold-coins-large.png |
| map/placa.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: signpost.png |
| map/ruinas.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: castle-ruins.png |
| map/templo-rachado.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: temple-cracked2.png |
| map/templo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: temple1.png |
| map/tenda-de-guerra.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: tent-fancy-red.png |
| map/tenda-mercado.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: tent-shop-weapons.png |
| map/torre-redonda.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: human-city3.png |
| map/vila-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: human4.png |
| map/vila-queimada-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: village-human-burned2.png |
| map/vila-queimada.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: village-human-burned1.png |
| map/vila.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/village/`: human2.png |

### terrain/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| terrain/altar.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: altar.png |
| terrain/arvore-grande.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: great-tree.png |
| terrain/arvore-morta.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: great-tree-dead.png |
| terrain/barril.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: barrel.png |
| terrain/batalha-campo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/grass/`: leaf-litter.png, leaf-litter2.png, leaf-litter3.png, leaf-litter4.png, leaf-litter5.png, leaf-litter6.png; `data/core/images/terrain/flat/`: dirt.png, dirt2.png, dirt3.png, … 7 files, last dirt7.png; `data/core/images/terrain/forest/`: mixed-fall.png, pine.png, mixed-fall2.png; `data/core/images/scenery/`: rock1.png; `data/core/images/terrain/embellishments/`: stones-small.png |
| terrain/batalha-fortaleza.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/cave/`: flagstones-dark.png, flagstones-dark2.png, flagstones-dark3.png, … 9 files, last floor6.png; `data/core/images/items/`: brazier-lit1.png, box.png, barrel.png; `data/core/images/scenery/`: rubble.png, castle-ruins2.png |
| terrain/batalha-neve.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/frozen/`: snow.png, snow2.png, snow3.png; `data/core/images/terrain/flat/`: dirt-dark.png, dirt-dark2.png, dirt-dark3.png, … 7 files, last dirt-dark7.png; `data/core/images/terrain/forest/`: snow-forest.png, snow-forest2.png; `data/core/images/scenery/`: rock2.png |
| terrain/batalha-terra-maldita.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/cave/`: floor.png, floor2.png, floor3.png, floor4.png, floor5.png, floor6.png; `data/core/images/terrain/flat/`: dirt-dark.png, dirt-dark2.png, dirt-dark3.png, … 7 files, last dirt-dark7.png; `data/core/images/terrain/forest/`: great-tree-dead.png, deciduous-winter.png; `data/core/images/scenery/`: rock1.png, rock4.png, rubble.png; `data/core/images/items/`: burial.png, bones.png |
| terrain/braseiro.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: brazier-lit1.png |
| terrain/cairn.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: rock-cairn2.png |
| terrain/caixao.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: coffin-open.png |
| terrain/caixote.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: box.png |
| terrain/carvalho-morto.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: great-oak-tree-dead.png |
| terrain/circulo-magico.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: circle-magic-glow.png |
| terrain/entulho.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: rubble.png |
| terrain/estatua-dragao.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: dragonstatue.png |
| terrain/floresta-neve.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: snow-forest.png |
| terrain/floresta-outono.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: mixed-fall.png |
| terrain/floresta-pinheiro.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: pine.png |
| terrain/floresta-seca.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: deciduous-winter.png |
| terrain/floresta-verao.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: mixed-summer.png |
| terrain/fogueira.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: fire1.png |
| terrain/monolito.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: monolith4.png |
| terrain/ossos.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: bones.png |
| terrain/palha.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: straw-bale1.png |
| terrain/pedra-1.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: rock1.png |
| terrain/pedra-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: rock2.png |
| terrain/pedra-3.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: rock4.png |
| terrain/pilha-ossos.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/items/`: bonestack.png |
| terrain/ruina-muro.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: castle-ruins2.png |
| terrain/runa-brilhante.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: rune4-glow.png |

### fx/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| fx/aura-luz.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/`: illuminates-aura.png |
| fx/aura-sombria.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/`: darkens-aura.png |
| fx/bola-de-fogo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: fireball-n.png |
| fx/cura.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/elven/`: druid-healing1.png, druid-healing2.png, druid-healing3.png, … 8 files, last druid-healing8.png |
| fx/explosao-fogo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: fireball-impact-1.png, fireball-impact-2.png, fireball-impact-3.png, … 16 files, last fireball-impact-16.png |
| fx/flecha-fogo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: missile-fire-n.png |
| fx/flecha-osso.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: bone-n.png |
| fx/flecha.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: missile-n.png |
| fx/fogueira-loop.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: fire1.png, fire2.png, fire3.png, … 8 files, last fire8.png |
| fx/gelo-impacto.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/elven/`: ice-halo1.png, ice-halo2.png, ice-halo3.png, … 9 files, last ice-halo9.png |
| fx/halo-sagrado.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/holy/`: halo1.png, halo2.png, halo3.png, halo4.png, halo5.png, halo6.png |
| fx/labareda.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/`: flame-burst-1.png, flame-burst-2.png, flame-burst-3.png, … 8 files, last flame-burst-8.png |
| fx/lanca.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: spear-n.png |
| fx/luz-sagrada.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/holy/`: light-beam-1.png, light-beam-2.png, light-beam-3.png, … 7 files, last light-beam-7.png |
| fx/magia-negra.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/undead/`: black-magic-1.png, black-magic-2.png, black-magic-3.png, black-magic-4.png, black-magic-5.png |
| fx/magia-sombria.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/undead/`: dark-magic-1.png, dark-magic-2.png, dark-magic-3.png, dark-magic-4.png, dark-magic-5.png, dark-magic-6.png |
| fx/missil-arcano-impacto.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: whitemissile-impact-1.png, whitemissile-impact-2.png, whitemissile-impact-3.png, … 8 files, last whitemissile-impact-8.png |
| fx/missil-arcano.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: whitemissile-n.png |
| fx/missil-gelo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: icemissile-n-2.png |
| fx/missil-sombrio.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: darkmissile-n.png |
| fx/pedra.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: stone-large.png |
| fx/raio-1.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/`: lightning-bolt-1-1.png, lightning-bolt-1-2.png, lightning-bolt-1-3.png, lightning-bolt-1-4.png |
| fx/raio-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/`: lightning-bolt-2-1.png, lightning-bolt-2-2.png, lightning-bolt-2-3.png, lightning-bolt-2-4.png |
| fx/teleporte.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/halo/`: teleport-1.png, teleport-2.png, teleport-3.png, … 9 files, last teleport-9.png |

### art/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| art/cavaleiro-moinho.webp | GPL-2.0-or-later | GNU GPL v2+ | (Stefan) | `data/campaigns/Two_Brothers/images/story/`: Two_Brothers_M1P2.webp |
| art/guerreiro-solitario.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_04.webp |
| art/mesa-madeira.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | unknown | `data/core/images/maps/`: background.webp |
| art/muralha-inverno.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (scavenger) | `data/campaigns/The_South_Guard/images/story/`: winter.webp |
| art/queda-da-cidade.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_story_02-The_Fall.jpg |
| art/retirada.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_story_03-A_Harrowing_Escape.webp |
| art/titulo-estandartes.webp | GPL-2.0-or-later | GNU GPL v2+ | (Stefan) | `data/campaigns/Two_Brothers/images/story/`: Two_Brothers_M2P1.webp |
| art/vilao-horda.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_03.webp |
| art/cena-caderno.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (mathbrush) | `data/core/images/story/`: drake.webp (table, quill, ink and horn only; the sheet, its drawing and its handwriting were made in this project by `tools/arte/pinturas.py`, with the font La Belle Aurore by Kimberly Geswein, SIL OFL 1.1) |
| art/cena-campo.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/story/`: landscape-battlefield.webp |
| art/cena-cisterna.webp | GPL-2.0-or-later | GNU GPL v2+ | (blarumyrran) | `data/campaigns/Descent_Into_Darkness/images/story/`: end.webp |
| art/cena-cobrador.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty); bera(Bora Orcal) | `data/core/images/story/`: landscape-plain.webp + `data/core/images/portraits/goblins/`: rouser.webp; relit, recoloured and repainted as one picture by `tools/arte/pinturas.py` |
| art/cena-colheita.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_01.webp |
| art/cena-comboio.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_02.webp |
| art/cena-copo.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (mathbrush) | `data/core/images/story/`: drake.webp (table, quill, ink only; the sheet, its drawing and its handwriting were made in this project by `tools/arte/pinturas.py`, with the font Cedarville Cursive by Kimberly Geswein, SIL OFL 1.1) |
| art/cena-copo-chuva.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (mathbrush) | `data/core/images/story/`: drake.webp (table, quill, ink only; the sheet, its drawing and its handwriting were made in this project by `tools/arte/pinturas.py`, with the font Cedarville Cursive by Kimberly Geswein, SIL OFL 1.1) |
| art/cena-copo-raspada.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (mathbrush) | `data/core/images/story/`: drake.webp (table, quill, ink only; the sheet, its drawing and its handwriting were made in this project by `tools/arte/pinturas.py`, with the font Cedarville Cursive by Kimberly Geswein, SIL OFL 1.1) |
| art/cena-fortaleza.webp | GPL-2.0-or-later | GNU GPL v2+ | (blarumyrran) | `data/campaigns/Liberty/images/story/`: Halstead.webp |
| art/cena-grifo.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob); Kathrin Polikeit(Kitty) | `data/core/images/story/`: landscape-mountains-04.webp + `data/core/images/portraits/monsters/`: gryphon.webp; relit, recoloured and repainted as one picture by `tools/arte/pinturas.py` |
| art/cena-interior.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_story_06-Temple_in_the_Deep.webp |
| art/cena-lanterna.webp | GPL-2.0-or-later | GNU GPL v2+ | (blarumyrran) | `data/campaigns/Descent_Into_Darkness/images/story/`: travel.webp |
| art/cena-linha.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (mathbrush) | `data/core/images/story/`: drake.webp (table, quill, ink only; the sheet, its drawing and its handwriting were made in this project by `tools/arte/pinturas.py`, with the font Cedarville Cursive by Kimberly Geswein, SIL OFL 1.1) |
| art/cena-noite.webp | CC0-1.0 | CC0 | (Simon Berger);(dalas) | `data/campaigns/The_South_Guard/images/story/`: winter4.webp |
| art/cena-pasto.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/story/`: landscape-mountains-04.webp |
| art/cena-persuasao.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_07.webp |
| art/cena-piada.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty); bera(Bora Orcal) | `data/core/images/story/`: landscape-plain.webp + `data/core/images/portraits/goblins/`: rouser-2.webp; relit, recoloured and repainted as one picture by `tools/arte/pinturas.py` |
| art/cena-picos.webp | CC0-1.0 | CC0 | Krivec Ales;(dalas) | `data/campaigns/The_Deceivers_Gambit/images/story/`: mountains-wp.png |
| art/cena-portao.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_story_02-The_Fall.jpg |
| art/cena-rei.webp | GPL-3.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/story/`: landscape-mountains-05.webp + `assets/portraits/vilao-senhor-orc.webp` (see its row); relit, recoloured and repainted as one picture by `tools/arte/pinturas.py` |
| art/cena-ruina.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_story_04b-The_Midlands.webp |
| art/cena-sapador.webp | GPL-2.0-or-later | GNU GPL v2+ | (Stefan) | `data/campaigns/Two_Brothers/images/story/`: Two_Brothers_M4P1_the_end.webp |
| art/cena-vayle.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_09.webp |

### audio/

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| audio/voz-nova-lei.mp3 | Apache-2.0 (modelo) | Voz sintética feita para este jogo | Kokoro-82M v1.0 (hexgrad), voz `pm_alex`, via sherpa-onnx | Frase gerada, mais lenta e grave, com eco leve |
| audio/arco.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: bow.ogg |
| audio/bau.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Egoboo | `data/core/sounds/`: open-chest.wav |
| audio/besta.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: crossbow.ogg |
| audio/cavalo-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: horse-hit-1.ogg |
| audio/cavalo-galope.mp3 | GPL-2.0-or-later | GNU GPL v2+ | unknown | `data/core/sounds/`: horse-canter.wav |
| audio/clique.mp3 | CC-BY-SA-4.0 | CC BY-SA 4.0 | Argentum Age | `sounds/`: button.wav |
| audio/cura.mp3 | GPL-2.0-or-later | GNU GPL v2+ | unknown | `data/core/sounds/`: heal.wav |
| audio/derrota.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Timothy Pinkham(TimothyP) | `data/core/music/`: defeat.ogg |
| audio/drake-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: drake-hit-1.ogg |
| audio/drake-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: drake-die.ogg |
| audio/erro-golpe.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: miss-1.ogg |
| audio/espada-1.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: sword-1.ogg |
| audio/esqueleto-golpe.mp3 | GPL-2.0-or-later | GNU GPL v2+ | (chessmaty) | `data/core/sounds/`: skeleton-hit-1.ogg |
| audio/esqueleto-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | (chessmaty) | `data/core/sounds/`: skeleton-die-1.ogg |
| audio/explosao.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: explosion.ogg |
| audio/fanfarra.mp3 | GPL-2.0-or-later | GNU GPL v2+ | J.W. Bjerk(Eleazar) | `data/core/sounds/`: fanfare-short.wav |
| audio/fogo.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: flame-big.ogg |
| audio/garras.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: claws.ogg |
| audio/humano-dor-1.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: human-hit-1.ogg |
| audio/humano-dor-2.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: human-hit-3.ogg |
| audio/humano-morte-1.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: human-die-1.ogg |
| audio/humano-morte-2.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: human-die-2.ogg |
| audio/lamento-espectro.mp3 | GPL-2.0-or-later | GNU GPL v2+ | J.W. Bjerk(Eleazar) | `data/core/sounds/`: wail-sml.wav |
| audio/lanca.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: spear.ogg |
| audio/lobo-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: wolf-hit-1.ogg |
| audio/maca.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Leonardo Magno Sampaio(leorock116) | `data/core/sounds/`: mace.ogg |
| audio/machado.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: axe.ogg |
| audio/magia-negra.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: magic-dark-big.ogg |
| audio/magia-sagrada.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Richard Kettering(Jetrel) | `data/core/sounds/`: magic-holy-1.ogg |
| audio/missil-magico.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: magic-missile-1.ogg |
| audio/mordida.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: bite.ogg |
| audio/musica-batalha.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Doug Kaufman(dkaufman) | `data/core/music/`: battle-epic.ogg |
| audio/musica-mapa.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Aleksi Aubry-Carlson(Aleksi) | `data/core/music/`: main_menu.ogg |
| audio/ogro-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Corey Woodworth(woodwizzle) | `data/core/sounds/`: ogre-hit-1.ogg |
| audio/ogro-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Corey Woodworth(woodwizzle) | `data/core/sounds/`: ogre-die-1.ogg |
| audio/ouro.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: gold.ogg |
| audio/raio.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: lightning.ogg |
| audio/selecionar.mp3 | CC-BY-SA-4.0 | CC BY-SA 4.0 | Argentum Age | `sounds/`: select.wav |
| audio/tambores-guerra.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/ambient/`: wardrums.ogg |
| audio/trompa-batalha.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/horn-signals/`: horn-1.ogg |
| audio/trompa-vitoria.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/horn-signals/`: horn-5.ogg |
| audio/turno-sino.mp3 | CC-BY-SA-4.0 | CC BY-SA 4.0 | Argentum Age | `sounds/`: bell.wav |
| audio/vitoria.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Timothy Pinkham(TimothyP) | `data/core/music/`: victory.ogg |

## game-icons.net

Source: https://github.com/game-icons/icons. Licence: CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/). `icons/sprite.svg` contains all of them.

- **Icons made by delapouite**: ouro (`delapouite/two-coins.svg`), comida (`delapouite/bread.svg`), madeira (`delapouite/wood-pile.svg`), recrutas (`delapouite/three-friends.svg`), sorte (`delapouite/shamrock.svg`), nivel (`delapouite/upgrade.svg`), experiencia (`delapouite/star-medal.svg`), retirada (`delapouite/exit-door.svg`), carga (`delapouite/cavalry.svg`), cura (`delapouite/healing.svg`), quartel (`delapouite/barracks-tent.svg`), acampamento (`delapouite/camping-tent.svg`), igreja (`delapouite/church.svg`), estabulo (`delapouite/stable.svg`), biblioteca (`delapouite/bookshelf.svg`), portao (`delapouite/medieval-gate.svg`), fazenda (`delapouite/farmer.svg`), vila (`delapouite/village.svg`), ruinas (`delapouite/castle-ruins.svg`), torre-maligna (`delapouite/evil-tower.svg`), cemiterio (`delapouite/graveyard.svg`), cavaleiro (`delapouite/black-knight-helm.svg`), estandarte (`delapouite/knight-banner.svg`), objetivo (`delapouite/flag-objective.svg`), arqueiros (`delapouite/bow-arrow.svg`), mascara-demonio (`delapouite/devil-mask.svg`), escrever (`delapouite/scroll-quill.svg`), conselho (`delapouite/discussion.svg`), diplomacia (`delapouite/shaking-hands.svg`), logistica (`delapouite/old-wagon.svg`), grimorio (`delapouite/spell-book.svg`), marcador (`delapouite/position-marker.svg`), calendario (`delapouite/calendar.svg`), salvar (`delapouite/save.svg`), carregar (`delapouite/load.svg`), som-ligado (`delapouite/sound-on.svg`), som-desligado (`delapouite/sound-off.svg`), avancar (`delapouite/fast-forward-button.svg`), proximo (`delapouite/next-button.svg`), confirmar (`delapouite/check-mark.svg`), informacao (`delapouite/info.svg`)
- **Icons made by lorc**: suprimentos (`lorc/wheat.svg`), materiais (`lorc/stone-block.svg`), ferro (`lorc/metal-bar.svg`), energia (`lorc/crystal-growth.svg`), fe (`lorc/holy-symbol.svg`), moral (`lorc/rally-the-troops.svg`), prestigio (`lorc/laurel-crown.svg`), influencia (`lorc/wax-seal.svg`), ataque (`lorc/broadsword.svg`), defesa (`lorc/checked-shield.svg`), dano (`lorc/sword-wound.svg`), velocidade (`lorc/wingfoot.svg`), iniciativa (`lorc/sprint.svg`), alcance (`lorc/high-shot.svg`), municao (`lorc/arrow-cluster.svg`), magia (`lorc/magic-swirl.svg`), mana (`lorc/potion-ball.svg`), combate (`lorc/crossed-swords.svg`), esperar (`lorc/hourglass.svg`), defender (`lorc/surrounded-shield.svg`), automatico (`lorc/gears.svg`), contra-ataque (`lorc/shield-reflect.svg`), flanquear (`lorc/target-arrows.svg`), escudo-quebrado (`lorc/broken-shield.svg`), sangramento (`lorc/bleeding-wound.svg`), veneno (`lorc/poison-bottle.svg`), atordoado (`lorc/lightning-tree.svg`), medo (`lorc/dread-skull.svg`), voar (`lorc/angel-wings.svg`), bola-de-fogo (`lorc/fireball.svg`), anel-de-fogo (`lorc/fire-ring.svg`), raio (`lorc/lightning-arc.svg`), tempestade (`lorc/lightning-storm.svg`), gelo (`lorc/ice-bolt.svg`), meteoro (`lorc/burning-meteor.svg`), bencao (`lorc/prayer.svg`), luz-sagrada (`lorc/sunbeams.svg`), escudo-magico (`lorc/magic-shield.svg`), ressurreicao (`lorc/ankh.svg`), calice (`lorc/holy-grail.svg`), portal (`lorc/magic-portal.svg`), pocao (`lorc/drink-me.svg`), castelo (`lorc/castle.svg`), torre (`lorc/stone-tower.svg`), campo-de-tiro (`lorc/archery-target.svg`), forja (`lorc/anvil.svg`), oficina (`lorc/hammer-nails.svg`), torre-de-mago (`lorc/white-tower.svg`), mercado (`lorc/trade.svg`), hospital (`lorc/hospital-cross.svg`), mina (`lorc/mining.svg`), exercito (`lorc/swords-emblem.svg`), general (`lorc/visored-helm.svg`), bandeira (`lorc/flying-flag.svg`), infantaria (`lorc/spears.svg`), cavalaria (`lorc/horse-head.svg`), magos (`lorc/wizard-staff.svg`), demonio (`lorc/daemon-skull.svg`), chefe (`lorc/horned-skull.svg`), decreto (`lorc/tied-scroll.svg`), pergaminho (`lorc/scroll-unfurled.svg`), justica (`lorc/scales.svg`), coroa (`lorc/crown.svg`), trofeu (`lorc/trophy.svg`), medalha (`lorc/medal.svg`), joia (`lorc/cut-diamond.svg`), artefato (`lorc/gem-pendant.svg`), armadura (`lorc/breastplate.svg`), bota (`lorc/walking-boot.svg`), mapa (`lorc/treasure-map.svg`), bussola (`lorc/compass.svg`), engrenagem (`lorc/cog.svg`), livro (`lorc/open-book.svg`), espiar (`lorc/spyglass.svg`)
- **Icons made by skoll**: vida (`skoll/hearts.svg`), erguer-mortos (`skoll/raise-skeleton.svg`)
- **Icons made by heavenly-dog**: muralha (`heavenly-dog/defensive-wall.svg`), cerco (`heavenly-dog/catapult.svg`)
- **Icons made by sbed**: caveira (`sbed/death-skull.svg`), cancelar (`sbed/cancel.svg`), ajuda (`sbed/help.svg`)
- **Icons made by guard13007**: jogar (`guard13007/play-button.svg`)

## Fonts (SIL Open Font License 1.1)

- `cinzel-var.woff2`: Copyright 2020 The Cinzel Project Authors (https://github.com/NDISCOVER/Cinzel)
- `cinzel-decorative-bold.woff2`: Copyright (c) 2012 Natanael Gama, with Reserved Font Name "Cinzel"
- `alegreya-var.woff2`, `alegreya-italic-var.woff2`: Copyright 2011 The Alegreya Project Authors (https://github.com/huertatipografica/Alegreya)
- `alegreya-sans-regular.woff2`, `alegreya-sans-bold.woff2`: Copyright 2013 The Alegreya Sans Project Authors (https://github.com/huertatipografica/Alegreya-Sans)

Source: https://github.com/google/fonts, folder `ofl/`. Licence texts in `licenses/`.

## Stonelands additions

Same source and commit as above (The Battle for Wesnoth). Changes made (2026-12-29):

- New unit sheets: team colour replaced by royal purple (allies), rust (orcs, goblins, trolls, ogre), black and gold (Zhentarim) or midnight blue (Midnight Men); robes of the Zhentarim darkened, Midnight Men cooled, dragon recoloured from orange to red, wyvern from brown to green; frames joined into sheets, enlarged with xBRZ (2x, dragon 3x).
- `units/dragao-vermelho.webp`: the bite and fire-breath animations were composed from the dragon frames and the Wesnoth fire-breath projectile.
- The 18 allied sheets listed above were regenerated in royal purple with the same frames, sources and licences.
- `terrain/batalha-{ravinas,deserto,ruinas,covil}.webp`: composed from Wesnoth terrain tiles and scenery, recoloured, lit and enlarged. Props: cropped, some recoloured, enlarged 2x or 3x.
- Audio: volume adjusted, converted to MP3. `dragao-rugido`, `dragao-fogo`, `dragao-dor` and `trovao` were made by slowing and mixing the sources listed; `vento-deserto` is a 24 s loop cut from its source; `musica-deserto` had its quiet ending trimmed.

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| audio/anao-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: dwarf-hit-1.ogg |
| audio/anao-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: dwarf-die-1.ogg |
| audio/asas.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper), Richard Kettering(Jetrel) | `data/core/sounds/`: bat-flapping.wav |
| audio/dragao-cauda.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: tail.ogg |
| audio/dragao-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: drake-hit-2.ogg |
| audio/dragao-fogo.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: flame-big.ogg, explosion.ogg |
| audio/dragao-rugido.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper), Scott Klempner | `data/core/sounds/`: drake-die.ogg, yeti-die.ogg, rumble.ogg |
| audio/goblin-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: goblin-hit-1.ogg |
| audio/goblin-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: goblin-die-1.ogg |
| audio/grifo-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: gryphon-hit-1.ogg |
| audio/grifo-grito.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: gryphon-shriek-1.ogg |
| audio/grifo-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: gryphon-die-1.ogg |
| audio/musica-deserto.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Joseph G. Toscano(Zhaytee) | `data/core/music/`: revelation.ogg |
| audio/orc-dor-2.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: orc-hit-2.ogg |
| audio/orc-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: orc-hit-1.ogg |
| audio/orc-morte-2.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: orc-die-2.ogg |
| audio/orc-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: orc-die-1.ogg |
| audio/pedra-arremesso.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Richard Kettering(Jetrel) | `data/core/sounds/`: cave-in.ogg |
| audio/rajada-vento.mp3 | CC-BY-SA-4.0 | CC BY-SA 4.0 | Lukasz Wawrowski(inferno8) | `data/campaigns/Winds_of_Fate/sounds/`: gust.wav |
| audio/troll-dor.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: troll-hit-1.ogg |
| audio/troll-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: troll-die-1.ogg |
| audio/trovao.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper), Scott Klempner | `data/core/sounds/`: lightning.ogg, rumble.ogg |
| audio/vento-deserto.mp3 | CC-BY-SA-4.0 | CC BY-SA 4.0 | Alexandr Zhelanov | `data/campaigns/Winds_of_Fate/music/`: scary_ambient_wind.ogg |
| audio/worg-morte.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: wolf-die-1.ogg |
| audio/worg-rosnado-2.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: wolf-growl-3.ogg |
| audio/worg-rosnado.mp3 | GPL-2.0-or-later | GNU GPL v2+ | Lari Nieminen(zookeeper) | `data/core/sounds/`: wolf-growl-1.ogg |
| fx/sopro-dragao.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/projectiles/`: fire-breath-n-1.png, fire-breath-n-2.png, fire-breath-n-3.png, fire-breath-n-4.png, fire-breath-n-5.png |
| portraits/general-capitao-deserto.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/campaigns/Under_the_Burning_Suns/images/portraits/`: commander.webp |
| portraits/general-espadachim-deserto.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/Under_the_Burning_Suns/images/portraits/`: garak.webp |
| portraits/general-falcoeira.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/dunefolk/`: falconer.webp |
| portraits/general-maga-chamas.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/Under_the_Burning_Suns/images/portraits/`: elyssa.webp |
| portraits/u-anao.webp | GPL-2.0-or-later | GNU GPL v2+ | Phil Barber(thespaceinvader) | `data/core/images/portraits/dwarves/`: fighter.webp |
| portraits/u-comandante-dama.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/campaigns/Heir_To_The_Throne/images/portraits/`: lisar.webp |
| portraits/u-comandante.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: marshal.webp |
| portraits/u-dragao-vermelho.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/monsters/`: fire-dragon.webp |
| portraits/u-dune-batedor.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/dunefolk/`: rover.webp |
| portraits/u-dune-capitao.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/campaigns/Under_the_Burning_Suns/images/portraits/`: commander.webp |
| portraits/u-dune-catafracta.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: lancer.webp |
| portraits/u-goblin-worg.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/goblins/`: direwolver.webp |
| portraits/u-goblin.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty), bera(Bora Orcal) | `data/core/images/portraits/goblins/`: spearman.webp |
| portraits/u-grifo.webp | GPL-2.0-or-later | GNU GPL v2+ | Phil Barber(thespaceinvader) | `data/core/images/portraits/dwarves/`: gryphon-rider.webp |
| portraits/u-meia-noite-cavaleiro.webp | GPL-2.0-or-later | GNU GPL v2+ | (dalas), unknown | `data/campaigns/Eastern_Invasion/images/portraits/`: pyre-wight.webp |
| portraits/u-meia-noite.webp | GPL-2.0-or-later | GNU GPL v2+ | Chris Wilson(Valkier) | `data/core/images/portraits/undead/`: draug.webp |
| portraits/u-ogro-ancestral.webp | GPL-2.0-or-later | GNU GPL v2+ | Justin Nichols(JustinOperable) | `data/core/images/portraits/monsters/`: ogre.webp |
| portraits/u-orc-arqueiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/orcs/`: archer.webp |
| portraits/u-orc-assassino.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/orcs/`: assassin.webp |
| portraits/u-orc-guerreiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/orcs/`: grunt-2.webp |
| portraits/u-orc-senhor.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/orcs/`: sovereign.webp |
| portraits/u-orc-veterano.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/orcs/`: warrior.webp |
| portraits/u-troll-guerreiro.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/trolls/`: troll-hero-alt.webp |
| portraits/u-troll-rochas.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/trolls/`: troll-rocklobber.webp |
| portraits/u-wyvern.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/monsters/`: wyvern.webp |
| portraits/u-zhent-assassino.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: assassin.webp |
| portraits/u-zhent-capanga.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: outlaw.webp |
| portraits/u-zhent-mago.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/campaigns/Descent_Into_Darkness/images/portraits/`: darken_volk.webp |
| portraits/u-zhent-soldado.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: iron-mauler.webp |
| portraits/vilao-dragao.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/monsters/`: fire-dragon.webp |
| portraits/vilao-senhor-orc.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/orcs/`: sovereign.webp |
| portraits/vilao-zhentarim.webp | GPL-2.0-or-later | GNU GPL v2+ | (scavenger) | `data/campaigns/The_South_Guard/images/portraits/`: mal-mbrin.webp |
| terrain/arbusto-seco-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/`: deciduous-winter-sparse.png |
| terrain/arbusto-seco.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/embellishments/plants/`: desert-plant2.png |
| terrain/arvore-cranio-dragao.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/World_Conquest/images/scenery/`: wct-oak-dead.png |
| terrain/batalha-covil.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/cave/`: floor.png, floor2.png, floor3.png, … 12 files, last earthy-floor6.png; `data/core/images/terrain/unwalkable/`: lava.png, lava2.png, lava3.png; `data/core/images/scenery/`: rock1.png, rock2.png, rock4.png, rock-cairn.png, monolith3.png; `data/core/images/terrain/desert_mountains/`: peak3.png, peak5.png, peak_large1.png, peak_large2.png; `data/core/images/items/`: bones.png, gold-coins-large.png, gold-coins-medium.png, chest-open.png; `data/core/images/terrain/embellishments/plants/`: desert-bones2.png; `data/campaigns/World_Conquest/images/scenery/`: wct-oak-dead.png |
| terrain/batalha-deserto.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/sand/`: desert.png, desert2.png, desert3.png, … 16 files, last beach8.png; `data/core/images/terrain/hills/`: desert.png, desert2.png, desert3.png; `data/core/images/terrain/desert_mountains/`: peak3.png, peak4.png, peak5.png, peak_large1.png, peak_large2.png, peak_range1_1.png; `data/core/images/terrain/embellishments/plants/`: desert-plant-small3.png, desert-plant-small.png, desert-plant.png, … 11 files, last desert-bones-small2.png; `data/core/images/terrain/forest/tropical/`: palm-desert-sparse.png; `data/core/images/terrain/forest/`: deciduous-winter-sparse.png; `data/campaigns/World_Conquest/images/scenery/`: wct-oak-dead.png |
| terrain/batalha-ravinas.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/flat/`: dirt.png, dirt2.png, dirt3.png, … 14 files, last desert-road7.png; `data/core/images/terrain/cave/`: earthy-floor.png, earthy-floor2.png, earthy-floor3.png, earthy-floor4.png, earthy-floor5.png, earthy-floor6.png; `data/core/images/terrain/desert_mountains/`: peak3.png, peak4.png, peak5.png, peak_large1.png, peak_large2.png, peak_range1_2.png; `data/core/images/scenery/`: rock1.png, rock2.png, rock4.png, … 8 files, last monolith4.png; `data/campaigns/World_Conquest/images/scenery/`: wct-dolmen.png; `data/core/images/terrain/forest/`: deciduous-winter-sparse.png, deciduous-winter-sparse2.png; `data/core/images/terrain/embellishments/plants/`: desert-plant4.png, desert-plant5.png, desert-plant7.png, desert-plant2.png; `data/core/images/terrain/walls/stone/ruins/`: rubble.png, rubble3.png |
| terrain/batalha-ruinas.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/interior/`: stone-ancient.png, stone-ancient2.png, stone-ancient3.png, stone-ancient4.png, stone-ancient5.png, stone-ancient6.png; `data/core/images/terrain/cave/`: floor.png, floor2.png, floor3.png, floor4.png, floor5.png, floor6.png; `data/core/images/terrain/walls/stone/ruins/`: wall-stone-convex-tl.png, wall-stone-convex-tr.png, wall-stone2-convex-tl.png, … 16 files, last rubble4.png; `data/campaigns/World_Conquest/images/scenery/`: wct-crystal.png, wct-crystal3.png; `data/core/images/scenery/`: monolith2.png, monolith4.png, summoning-circle1.png, … 8 files, last summoning-circle6.png; `data/core/images/items/`: dragonstatue.png |
| terrain/cacto-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/embellishments/plants/`: desert-plant2.png |
| terrain/cacto.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/embellishments/plants/`: desert-bones2.png |
| terrain/coluna-quebrada-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/walls/stone/ruins/`: wall-stone-convex-tr.png |
| terrain/coluna-quebrada.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/walls/stone/ruins/`: wall-stone-convex-tl.png |
| terrain/cranio-chifres.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/embellishments/plants/`: desert-bones.png |
| terrain/cristal-azul.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/World_Conquest/images/scenery/`: wct-crystal3.png |
| terrain/dolmen.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/World_Conquest/images/scenery/`: wct-dolmen.png |
| terrain/mesa-arenito.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/desert_mountains/`: peak_large2.png |
| terrain/monolito-inclinado.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/scenery/`: monolith2.png |
| terrain/muro-ruina.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/walls/stone/ruins/`: wall-stone-corner-tr.png |
| terrain/obelisco.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/World_Conquest/images/scenery/`: wct-obelisk.png |
| terrain/ossada.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/embellishments/plants/`: desert-bones2.png; `data/campaigns/World_Conquest/images/scenery/`: wct-oak-dead.png |
| terrain/palmeira.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/forest/tropical/`: palm-desert-sparse.png |
| terrain/rochedo-2.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/desert_mountains/`: peak_large1.png |
| terrain/rochedo-vulcanico.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/desert_mountains/`: peak5.png |
| terrain/rochedo.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/terrain/desert_mountains/`: peak4.png |
| units/anao.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Marcus Rosén(sleepwalker) | `data/core/images/units/dwarves/`: steelclad.png, steelclad-se-bob1.png, steelclad-se-bob2.png, … 35 files, last steelclad-se-defend2.png |
| units/dragao-vermelho.webp | GPL-2.0-or-later | GNU GPL v2+, GNU GPL v2+ (project default, no per-file tag) | (doofus-01), Erkki Lonkainen(Eternal), unknown (Wesnoth contributors) | `data/core/images/units/monsters/`: fire-dragon.png, fire-dragon-defend1.png, fire-dragon-defend2.png, fire-dragon-resting1.png, fire-dragon-resting3.png, fire-dragon-resting5.png; `data/core/images/projectiles/`: fire-breath-n-1.png, fire-breath-n-2.png, fire-breath-n-3.png, fire-breath-n-4.png, fire-breath-n-5.png |
| units/dune-batedor.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/dunefolk/rover/`: rover.png, rover-bob1.png, rover-bob2.png, … 19 files, last rover-defend2.png |
| units/dune-capitao.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/dunefolk/soldier/`: captain.png, captain-leading1.png, captain-leading2.png, captain-defend1.png, captain-defend2.png |
| units/dune-catafracta.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/dunefolk/rider/`: cataphract.png, cataphract-lance-defend1.png, cataphract-lance.png, cataphract-bow.png, cataphract-defend1.png, cataphract-defend2.png |
| units/goblin-worg.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Richard Kettering(Jetrel) | `data/core/images/units/goblins/`: direwolver.png, direwolver-idle-1.png, direwolver-idle-2.png, … 9 files, last direwolver-defend-2.png |
| units/goblin.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), Ben Wenzel(artisticdude), Erkki Lonkainen(Eternal), Richard Kettering(Jetrel), unknown | `data/core/images/units/goblins/`: spearman.png, spearman-idle-1.png, spearman-idle-2.png, … 19 files, last spearman-die-4.png |
| units/grifo.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/dwarves/`: gryphon-master-flying-1.png, gryphon-master-flying-2.png, gryphon-master-flying-3.png, … 8 files, last gryphon-master-flying-8.png |
| units/meia-noite-cavaleiro.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/undead-skeletal/`: rider.png, rider-bob1.png, rider-bob2.png, … 18 files, last rider-defend2.png |
| units/meia-noite.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (EELuminatus), (Picka79), (doofus-01) | `data/core/images/units/undead-skeletal/revenant/`: revenant.png, revenant-se-bob1.png, revenant-se-bob2.png, … 28 files, last revenant-dying-7.png |
| units/ogro-ancestral.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Eastern_Invasion/images/units/ogres/`: ancient-ogre.png, ancient-ogre-attack1.png, ancient-ogre-attack2.png, ancient-ogre-attack3.png, ancient-ogre-defense1.png, ancient-ogre-defense2.png |
| units/orc-arqueiro.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), David Limbrock(Kwandulin), unknown | `data/core/images/units/orcs/`: archer.png, archer-bob-1.png, archer-bob-2.png, … 20 files, last archer-defend-2.png |
| units/orc-assassino.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/orcs/`: nightblade.png, nightblade-attack-se-1.png, nightblade-attack-se-2.png, … 24 files, last nightblade-defend-se-1-5.png |
| units/orc-guerreiro.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), EEL(EELuminatus), Richard Kettering(Jetrel), unknown | `data/core/images/units/orcs/`: grunt.png, grunt-breeze-1.png, grunt-breeze-2.png, … 21 files, last grunt-die-8.png |
| units/orc-senhor.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/orcs/`: sovereign.png, sovereign-attack-1.png, sovereign-attack-2.png, … 13 files, last sovereign-defend-2.png |
| units/orc-veterano.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/orcs/`: warrior.png, warrior-breeze-1.png, warrior-breeze-2.png, … 15 files, last warrior-defend-2.png |
| units/troll-guerreiro.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/trolls/`: great-troll.png, great-troll-attack-1.png, great-troll-attack-2.png, … 8 files, last great-troll-defend2.png |
| units/troll-rochas.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/trolls/`: lobber.png, lobber-attack-ranged1.png, lobber-attack-ranged2.png, lobber-attack-melee.png, lobber-defend.png, lobber-defend2.png |
| units/wyvern.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/monsters/wyvern/`: wild-wyvern-fly-shadow.png, wild-wyvern-fly1.png, wild-wyvern-fly2.png, … 20 files, last wild-wyvern-fly-defend2.png |
| units/zhent-assassino.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-outlaws/`: assassin.png, assassin-melee-1-1.png, assassin-melee-1-2.png, … 9 files, last assassin-defend-2.png |
| units/zhent-capanga.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/human-outlaws/`: fugitive.png, fugitive-melee-1.png, fugitive-melee-2.png, … 7 files, last fugitive-defend.png |
| units/zhent-mago.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/undead-necromancers/`: dark-sorcerer.png, dark-sorcerer-magic-1.png, dark-sorcerer-magic-2.png, … 7 files, last dark-sorcerer-defend.png |
| units/zhent-soldado.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (Zoomo), (doofus-01), Marcus Rosén(sleepwalker), Vincent Langner(Vyncyn) | `data/core/images/units/human-loyalists/`: heavyinfantry.png, heavyinfantry-attack-1.png, heavyinfantry-attack-2.png, … 18 files, last heavyinfantry-defend-2.png |

- `portraits/u-{lanceiro,arqueiro,cavaleiro,guarda-real,grifo}.webp`: tecido vermelho recolorido para púrpura neste projeto (mesma licença do original).

- `units/dragao-azul.webp`, `portraits/u-dragao-azul.webp`, `portraits/vilao-dragao-azul.webp`: recoloração do dragão vermelho feita neste projeto (mesma licença do original).

### portraits/, faces cut out for the round medals

Cropped from the portraits above by `tools/arte/rostos.py`, over a plain purple gradient made in this project. Same licence as each original.

| File | Licence for this file | Source licences | Authors | Source |
|---|---|---|---|---|
| portraits/rosto-marechal.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | crop of `portraits/general-marechal.webp`: `data/core/images/portraits/humans/`: marshal.webp |
| portraits/rosto-espadachim-deserto.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | crop of `portraits/general-espadachim-deserto.webp`: `data/campaigns/Under_the_Burning_Suns/images/portraits/`: garak.webp |
| portraits/rosto-arquimago.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | crop of `portraits/general-arquimago.webp`: `data/core/images/portraits/humans/`: mage-arch.webp |
| portraits/rosto-capitao-deserto.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | crop of `portraits/general-capitao-deserto.webp`: `data/campaigns/Under_the_Burning_Suns/images/portraits/`: commander.webp |
| portraits/rosto-rei-goblin.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | crop of `portraits/vilao-senhor-orc.webp`: `data/core/images/portraits/orcs/`: sovereign.webp |
| portraits/rosto-debor.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/dunefolk/`: falconer.webp |
| portraits/rosto-erina.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-arch+female.webp |
| portraits/rosto-garrick.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: thug.webp |
| portraits/rosto-harun.webp | GPL-2.0-or-later | GNU GPL v2+ | Marcus Rosén(sleepwalker) | `data/core/images/portraits/dunefolk/`: herbalist.webp |
| portraits/rosto-hild.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage+female.webp |
| portraits/rosto-holt.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: footpad+female.webp |
| portraits/rosto-margareth.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-silver+female.webp |
| portraits/rosto-regard.webp | GPL-2.0-or-later | GNU GPL v2+ | Phil Barber(thespaceinvader) | `data/core/images/portraits/dwarves/`: lord.webp |
| portraits/rosto-tobin.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: footpad.webp |
| portraits/rosto-yurislav.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: ranger.webp |
| portraits/rosto-zaynab.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/humans/`: mage-red+female.webp |
| portraits/rosto-vayle.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | Emilien Rotival(LordBob) | `data/campaigns/The_Rise_Of_Wesnoth/images/story/`: trow_intro_09.webp |

## Arte do dono do projeto (Cormyr)
- `olivier/*` e `casas/phelles-emblema.webp`: pinturas da Rainha Olivier Phelles, fornecidas pelo dono do projeto; direitos reservados.
- `art/cena-vespera.webp`: a mesma pintura do castelo dos Braelbane, escurecida para a noite; direitos reservados.
- `casas/*` (retratos, castelos, bandeiras) e os mapas-base de `map/stonelands*.webp` e `map/cormyr*.webp`: arte da campanha de Cormyr, fornecida pelo dono do projeto. **Não** está sob a licença do Battle for Wesnoth; todos os direitos ficam com quem a forneceu.
- Derivados dessa mesma arte, feitos neste projeto por `tools/arte/mapa-1455.py`, com os mesmos direitos reservados a quem forneceu os originais:
  - `map/stonelands-1455.webp`: o mapa das Stonelands como desenho a tinta, com a ponte de Hawkhar partida e o dragão em azul.
  - `map/covil-vidro.webp`: o covil sem o dragão, com a areia virada em vidro.
  - `map/estandarte-phelles.webp`: o estandarte de Cormyr com o emblema da casa Phelles.
  - `map/estandarte-livre.webp`: o mesmo pano em cor crua, com uma torre desenhada por script, para Tilverton.

## Segunda rodada: marca, pinturas em três dimensões, unidades únicas e insígnias

Two kinds of file live here and are never mixed in one picture: (1) **our own drawings**, made by the scripts in this repository without any third-party image; (2) **adaptations of Battle for Wesnoth art**, at the commit cited above.

### Our own drawings (no third-party image)

Released with the game under GPL-3.0-or-later. Author: the project (drawn by code with Claude, for the owner of the Cormyr project). The only outside ingredient is the outline of the letters from Cinzel (SIL OFL 1.1), turned into paths, in the logo, in the word DEFENDE and in the social image.

| File | Made by |
|---|---|
| Antiga marca do dragão (arquivo histórico) | `tools/arte/logo.py`, `tools/arte/logo/*.svg`, `tools/arte/logo-exporta.js`, `tools/arte/oficio.py` |
| insignias/patente-*.svg, insignias/medalha-*.svg | `tools/arte/insignias.py` |
| art/cena-pedra-netherese.webp | `tools/arte/cenas3d/pedra-netherese.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/fragmento.webp | `tools/arte/cenas3d/fragmento.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/fragmento-ceu.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image; the signs on the stone are invented) |
| art/decreto-celeiros.webp | `tools/arte/cenas3d/decreto-celeiros.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/decreto-turno.webp | `tools/arte/cenas3d/decreto-turno.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/decreto-pedagio.webp | `tools/arte/cenas3d/decreto-pedagio.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/decreto-cisternas.webp | `tools/arte/cenas3d/decreto-cisternas.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/decreto-ronda.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image; engraved sky by `tools/arte/gravura.py`) |
| art/decreto-mensageiros.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image; engraved sky by `tools/arte/gravura.py`) |
| art/cena-golem.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image; worn word on the forehead set in Alegreya Sans, SIL OFL 1.1) |
| art/cena-condessa.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-armaduras.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-opiniao.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-colher.webp | `tools/arte/cenas3d/colher.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |
| art/cena-carvalho.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-oleg.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-dragao.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-mastros.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-poco-holt.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image; name carved with the font Cinzel, SIL OFL 1.1) |
| art/cena-poco.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-ovos.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-corda.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| art/cena-tunel.webp | `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| portraits/u-golem-ferro.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image; word engraved with the font Alegreya Sans, SIL OFL 1.1) |
| portraits/u-condessa.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| portraits/u-armaduras.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| portraits/u-opiniao.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| portraits/u-lampiao.webp | `tools/arte/pinturas_eventos.py` and `tools/arte/pinturas.py` (scene modelled and lit in Blender through code, then brush, ink and hatching in numpy; no third-party image) |
| units/opiniao.webp | `tools/arte/cenas3d/figura-opiniao.glsl`, `tools/arte/cena3d.js`, `tools/arte/oficio.py` |

### Unidades únicas: folhas de quadros adaptadas do Wesnoth

Team colour and materials recoloured, small additions drawn pixel by pixel (ears and load of the mule, ribbon, stars, apron, lantern, washing paddle, light in the visor), frames joined, enlarged 2x with xBRZ. Script: `tools/arte/unidades.py`.

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| units/alquimista.webp | GPL-2.0-or-later | GNU GPL v2+ | (Maksiu), (dalas) | `data/campaigns/Heir_To_The_Throne/images/units/alchemist/`: alchemist.png, alchemist-throw1.png, alchemist-throw2.png, … 7 files, last alchemist-defend2.png |
| units/armadura-animada.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Marcus Rosén(sleepwalker), Vincent Langner(Vyncyn) | `data/core/images/units/human-loyalists/`: siegetrooper.png, siegetrooper-attack-1.png, siegetrooper-attack-2.png, … 9 files, last siegetrooper-defend-2.png |
| units/bilhete.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/dwarves/`: gryphon-rider-flying-1.png, gryphon-rider-flying-2.png, gryphon-rider-flying-3.png, … 8 files, last gryphon-rider-flying-8.png |
| units/cachorro.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/monsters/`: direwolf.png, direwolf-idle-1.png, direwolf-idle-2.png, … 9 files, last direwolf-defend-2.png |
| units/cavaleiro-dourado.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Eastern_Invasion/images/units/terraent/`: terraent.png, terraent1.png, terraent2.png, … 9 files, last terraent-se-defend2.png |
| units/colher.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Erkki Lonkainen(Eternal), Richard Kettering(Jetrel) | `data/core/images/units/ogres/`: ogre.png, ogre-attack1.png, ogre-attack2.png, … 7 files, last ogre-defend.png |
| units/condessa.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/monsters/horse/`: horse.png, horse-attack1.png, horse-attack2.png, … 10 files, last horse-defend-2.png |
| units/credores.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), unknown | `data/core/images/units/orcs/`: warrior.png, warrior-breeze-1.png, warrior-breeze-2.png, … 15 files, last warrior-defend-2.png |
| units/elemental-fogo.webp | GPL-2.0-or-later | GNU GPL v2+ | (Neoriceisgood), (doofus-01) | `data/core/images/units/monsters/fireghost/`: fireghost-s1.png, fireghost-s4.png, fireghost-s7.png, … 20 files, last fireghost-death6.png |
| units/ente.webp | GPL-2.0-or-later | GNU GPL v2+ | (NeoRiceIsGood), (doofus-01), EEL(EELuminatus), Richard Kettering(Jetrel) | `data/core/images/units/woses/`: wose-ancient.png, wose-ancient-attack-1.png, wose-ancient-attack-2.png, … 19 files, last wose-ancient-die-fall-15.png |
| units/genio.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/monsters/jinn/`: jinn.png, jinn-attack-1.png, jinn-attack-2.png, … 12 files, last jinn-defend2.png |
| units/golem-ferro.webp | GPL-2.0-or-later | GNU GPL v2+ | (Eagle_11), (dalas) | `data/campaigns/Heir_To_The_Throne/images/units/mechanical/`: granite-golem.png, granite-golem-attack1.png, granite-golem-attack2.png, … 6 files, last granite-golem-attack5.png |
| units/granadeiro-anao.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (dalas), (doofus-01) | `data/campaigns/The_Hammer_of_Thursagan/images/units/`: grenadier.png, grenadier-blade1.png, grenadier-blade2.png, … 16 files, last grenadier-defend2.png |
| units/lampiao.webp | GPL-2.0-or-later | GNU GPL v2+ | (Zoomo), (doofus-01), Charles Dang(Vultraz) | `data/core/images/units/undead/`: soulless-drake.png, soulless-drake-attack.png, soulless-drake-defend.png, … 7 files, last soulless-drake-die-4.png |
| units/lavadeiras.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Eastern_Invasion/images/units/townsfolk/`: madame.png |
| units/ninguem.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Eastern_Invasion/images/units/terraent/`: terraent.png, terraent1.png, terraent2.png, … 9 files, last terraent-se-defend2.png |
| units/penn.webp | GPL-3.0-or-later | CC BY-SA 4.0, GNU GPL v2+ | (doofus-01), Lari Nieminen(zookeeper), Richard Kettering(Jetrel), unknown | `data/core/images/units/human-loyalists/`: sergeant.png, sergeant-attack-sword-1.png, sergeant-attack-sword-2.png, … 7 files, last sergeant-defend-2.png |
| units/roca.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/monsters/`: roc-soar1.png, roc-soar2.png, roc-soar3.png, … 10 files, last roc-defend2.png |
| units/tum.webp | GPL-2.0-or-later | GNU GPL v2+ | (doofus-01), Phil Barber(thespaceinvader) | `data/core/images/units/trolls/`: troll-hero.png, troll-hero-attack-se-1.png, troll-hero-attack-se-2.png, … 9 files, last troll-hero-defend-2.png |
| units/urso.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/units/monsters/bear/`: bear.png, bear-claws1.png, bear-claws2.png, … 15 files, last bear-defend2.png |

### Unidades únicas: retratos adaptados do Wesnoth

Recoloured, cropped and partly repainted. Script: `tools/arte/retratos.py`.

| File | Licence for this file | Source licences | Authors | Source files |
|---|---|---|---|---|
| portraits/u-bilhete.webp | GPL-2.0-or-later | GNU GPL v2+ | Kathrin Polikeit(Kitty) | `data/core/images/portraits/monsters/`: gryphon.webp |
| portraits/u-cachorro.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/wolves/`: wolf-dark.webp; the worn blue ribbon was painted in this project by `tools/arte/pinturas_eventos.py` |
| portraits/u-lavadeiras.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/campaigns/Eastern_Invasion/images/units/townsfolk/`: madame.png; the battle figure `units/lavadeiras.webp`, enlarged by `tools/arte/pinturas_eventos.py` |
| portraits/u-carvalho.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/portraits/woses/`: ancient-wose.png |
| portraits/u-colher.webp | GPL-2.0-or-later | GNU GPL v2+ | Justin Nichols(JustinOperable) | `data/core/images/portraits/monsters/`: ogre.webp; apron and ladle painted in this project by `tools/arte/pinturas_eventos.py` |
| portraits/u-ninguem.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: cavalier.webp |
| portraits/u-oleg.webp | CC-BY-SA-4.0 | CC BY-SA 4.0 | (doofus-01) | `data/core/images/portraits/monsters/`: bear-alt.webp |
| portraits/u-penn.webp | GPL-2.0-or-later | GNU GPL v2+ | Emilien Rotival(LordBob) | `data/core/images/portraits/humans/`: sergeant.webp |
| portraits/u-tum.webp | GPL-2.0-or-later | GNU GPL v2+ (project default, no per-file tag) | unknown (Wesnoth contributors) | `data/core/images/portraits/trolls/`: troll.png |

### Estandartes de tipo de tropa (arte do dono do projeto)

| File | Licence | Author |
|---|---|---|
| tipos/*.webp (17 banners) | **All rights reserved**, used with the owner's permission. Not covered by the GPL, not to be merged with GPL art in one picture | owner of the Cormyr project, sheet "Tipos de unidades militares"; cut out by `tools/arte/estandartes.py` |

## Selos, assinatura e medalha da segunda versão
`ui/selo-roxo.webp`, `ui/selo-rubro.webp`, `ui/selo-negro.webp`, `ui/selo-ouro.webp`, `ui/medalha.webp` e a assinatura da Rainha (desenhada em `js/ui-papel.js`): arte original deste projeto, feita por código em SVG. O selo leva as armas da casa Phelles, criação do autor da campanha.

## Marca oficial de Guerras Cormyrianas

Os dez SVG numerados de 01 a 10 em `marca/` são os originais do Kit de Marketing — Guerras Cormyrianas. Aplicações conforme o manual do projeto (ver docs/identidade-visual.md). Os ícones derivam de 03, o símbolo de 01 e a capa social de 10. Geração com `node tools/arte/logo-exporta.js`.

## Pinturas e figuras de A Guerra dos Goblins (arte do dono do projeto)

As 93 imagens do pedido em `docs/campanhas/guerra-dos-goblins/ARTE-PEDIDOS.md`: cenas e finais em `helmlands/`, figuras `units/` e retratos `portraits/` dos sete Flagelos, `legionario`, `vinte-e-dois`, `xama-grodd`, `sombra-alada`, `arqueiro-longo`, `guardiao-trama` e `matilha`, os campos `terrain/batalha-floresta`, `batalha-grodd` e `batalha-muralha`, e `casas/darendaal-emblema`. Geradas com Gemini pelo dono do projeto, que as forneceu. Reduzidas, recortadas e retocadas por `tools/arte/figuras.py`. Mesmos termos da arte do dono do projeto: não cobertas pela GPL.
