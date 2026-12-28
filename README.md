# Fernwood Quest

**[Play in your browser](https://fernwoodquest.pages.dev/)** · Web and Android · English and বাংলা

[![Pip and friends race through the forest after a golden star coin](Media/fernwood-quest.png)](https://fernwoodquest.pages.dev/)

Leap across floating islands with Pip the fox, collect star coins and find the treasure chest at the end of each trail. The journey starts in Sunlit Grove and ends at Sky Palace.

## How to play

| Action | Phone or tablet | Keyboard |
| --- | --- | --- |
| Move | Hold the left or right arrow | A / D or ← / → |
| Jump | Tap the orange arrow | Space, W or ↑ |
| Double jump | Tap again in the air | Press jump again in the air |
| Pause | Tap the pause button | P or Escape |
| Open the shop | Tap Shop | S during play |

Reach a flag to set a checkpoint for the current run. Finish a trail for one star, collect 60% of its coins for two stars, or collect 90% for three.

## Across the forest

- Explore 20 levels across seven landscapes. Bounce off red mushrooms and cross cracked platforms before they fall.
- Unlock seven more characters in the shop with coins earned in the game.
- Collect a daily gift. A seven-day streak earns a total of 200 coins.
- Use the magnet and double-coin pickups for ten seconds each. A shield protects you from one hit or fall.
- Adjust music, sound effects, animation and touch button size in Settings.

Coins, unlocked characters and progress are stored locally. The browser and Android app keep separate saves.

## Run the web game locally

The browser and Android versions use the same game files in `Android/app/src/main/assets`. From the repository root, start a local web server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory Android/app/src/main/assets
```

Open [the local game](http://127.0.0.1:8000/) in a browser. Press Ctrl+C in the terminal to stop the server.

## Build for Android

Open the `Android` directory in Android Studio. Install SDK 36, use JDK 17, let Gradle sync, then select a device running Android 8 or later and press **Run**. The app uses Android System WebView to load the bundled game offline.

## Run the game checks

With Node.js 22 or later installed, run this command from the repository root.

```sh
node Checks/game.mjs
```

The checks simulate all 20 levels and cover checkpoints, rewards, power-ups, purchases and saved progress.

## Credits

Developed by **Mobasshara Mostafiz**.

Font licenses are included for [Nunito](Android/app/src/main/assets/art/Nunito-LICENSE.txt) and [Noto](Android/app/src/main/assets/art/Noto-LICENSE.txt). The Android project includes the [Gradle license](Android/GRADLE-LICENSE.txt).
