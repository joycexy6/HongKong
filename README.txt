V2.6: restored V2.4 engine; campus ground plane and side scenery rebuilt. Upload all files to repository root.
V2.7: Harbour: Central / Tsim Sha Tsui / Stanley. Night: Mong Kok / Lan Kwai Fong / Temple Street. Each rotates every 320 distance units. Campus and gameplay unchanged. Upload all files to repository root.


Character update (v2.8): Replaced the procedural in-game runner drawings and runner previews with transparent front-facing sprites for Jay, Miko, Bao Bao, and Zippy from the supplied character reference sheet. Existing caught-result artwork and character skills are unchanged.


Character correction (v2.8.1): Restored the original character selection/menu artwork paths (assets/jay.webp, miko.webp, baobao.webp, zippy.webp). Gameplay runner now uses dedicated rear-view sprites runner_back_*.png so the player is seen from behind while running forward. The menu previews remain unchanged.


Character animation update (v2.8.2): Increased the professor's on-screen height and added a four-frame 10-fps rear-view running cycle for Jay and the professor. The other player characters retain their existing rear-view sprites with a faster running bounce pending dedicated frame art.


Character animation update (v2.8.3): Added dedicated 10-frame, 10-fps running cycles for Miko, Bao Bao, and Zippy. Jay keeps his existing four-frame run cycle, and the professor keeps his existing four-frame run cycle; both are advanced at 10 fps. The professor now remains visible and running throughout active gameplay. Character selection artwork and Choose Your Runner screen are unchanged. All gameplay sprite frames have transparent backgrounds so the existing game environments remain visible behind the characters.

Character animation correction (v2.8.4): Normalized every gameplay running frame to a consistent full-body transparent 220x340 canvas with a shared baseline, preventing characters from appearing cropped, changing size, or flickering between frames. Bao Bao now uses a true straight rear-view 10-frame running cycle. The professor now has a complete-head, 10-frame rear-view running cycle and is hidden during normal running; he appears only briefly after the player takes a hit. The player's hit-invulnerability blink was removed so the runner remains continuously visible. Jay's four existing poses are distributed across a one-second 10-fps loop. The Choose Your Runner screen and its artwork remain unchanged.

Gameplay action update (v2.8.5): The Professor appears and runs during the opening intro/countdown for approximately 3.15 seconds, then disappears until the player is hit. The player hit reaction still brings the Professor back temporarily. Removed isolated stray pixels/components from all running frames to prevent detached fragments appearing beside characters. Added dedicated full-body slide-down poses and airborne jump poses for Jay, Miko, Bao Bao, and Zippy. Sliding now uses a low horizontal slide pose with ground streaks instead of a 360-degree spin; jumping uses a distinct airborne pose that follows the jump arc rather than continuing the running cycle. Professor is excluded from player slide/jump actions. Choose Your Runner and character-selection artwork remain unchanged.


Gameplay correction (v2.8.6): The Professor is removed from the Don't Run intro screen and enters only after the intro has finished, during the opening countdown and for the first few seconds of gameplay; he reappears briefly after a collision. The intro splash art now shows only the four playable runners. All player and Professor gameplay sprites have been scaled down. Bao Bao's and other running cycles have been cleaned of detached alpha components. Slide-down poses are replaced with flatter, wider low-profile sprites and drawn within a height that clears the low roll barrier. Jump remains a distinct airborne pose. Choose Your Runner artwork and layout are unchanged.


Gameplay correction (v2.8.7): Replaced the Don't Run intro splash with the exact user-supplied “Don't Run! Waterfront Chibi Chase” artwork; Professor remains absent from that splash. Removed detached alpha specks/components from all 44 running-animation frames and cleared RGB data under fully transparent pixels to prevent fringe artifacts. Extended the “Hehe! I caught you!” caught-result scene from 1.35 seconds to 2.35 seconds (one additional second). Choose Your Runner artwork and layout are unchanged.


Gameplay running-animation update (v2.8.8): Replaced the in-game running cycles with the exact eight poses per character from the supplied five-row sprite sheet: Jay (row 1), Miko (row 2), Bao Bao (row 3), Zippy (row 4), and the Professor (row 5). Each pose is isolated to the character silhouette, tightly cropped to its own visible bounds, and exported with transparency; the decorative wave/background and neighbouring poses are excluded. Player run cycles and Professor chase cycle now use the eight extracted frames at 10 fps. Choose your runner, its portraits, and character-selection artwork are unchanged. Jump and slide artwork are unchanged.
