# Sabır

**Can you last five minutes?** Play it: https://sabir.heylogram.com

![The bridge](og.png)

You walk a stone bridge over an abyss, in first person. Nobody asks you for anything. The bridge gets narrower until it is a thread of light, and all the way it watches you: what you reached for, where you got bored, who you stopped for. On the other side it tells you what it saw and draws your soul.

*Sabır* (said "sah-bur") is Turkish for patience.

## On the way

- Someone has fallen. You can reach out, give money, or keep walking.
- A pattern in the stone, a hidden passage, a fork in the road.
- A bud that opens only if you leave it alone.
- A thread to balance on, and a flame to carry through the wind.

A button offers to let you out at any moment. Its price starts at $500,000 and melts to zero over the five minutes. The price is part of the story: nobody is ever charged.

The game measures, it does not reward or punish. The last scene is the same for everyone.

## Run it

There is nothing to build. Open `index.html` in a browser with WebGL 2, or serve the folder:

```
python -m http.server 8000
```

On localhost, `?start=200` begins at a given second and `?speed=5` runs the clock faster.

## What is inside

| File | What it does |
| --- | --- |
| `index.html` | The walk, the trials, the reading, the soul drawings, English and Turkish texts |
| `sahne.js` | The 3D world: bridge, abyss, rocks, the fallen traveller, the ending |
| `vendor/three.js` | Three.js r185, MIT |

The walk stays in your browser. There is no account, no cookie and no analytics. If WebGL is missing, the game falls back to a 2D drawing.

## License

MIT, see [LICENSE](LICENSE). Three.js has its own [license](vendor/three.LICENSE.txt).
