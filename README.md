<h1 align="center">Herbarium in Motion</h1>

<p align="center">Open a flower one layer at a time. Compare the tightly packed dahlia with the folds of a poppy and the open face of cosmos.</p>

<p align="center"><a href="https://djordje3002.github.io/HerbariumInMotion/"><strong>Visit the collection ↗</strong></a> &nbsp; · &nbsp; Three.js · GLSL · Procedural geometry</p>

[![Petal layout in the three models. Dahlia has 105 petals in seven rows, poppy has two pairs and cosmos has eight rays.](docs/petal-layout.svg)](https://djordje3002.github.io/HerbariumInMotion/)

## Compare three silhouettes

Bring the **Bloom** slider halfway down and drag the dahlia to see how the rows overlap. Switch to the poppy and replay the opening. Its four broad petals form two overlapping pairs. The dahlia model uses 105 petals across seven rows.

## Three studies

| Flower | What to look for |
| --- | --- |
| Dahlia · *Dahlia pinnata* | Look between the tips of the outer row to see where the next row begins. |
| Poppy · *Papaver rhoeas* | Turn the flower sideways to catch the folds and the dark centre. |
| Cosmos · *Cosmos bipinnatus* | Compare the spacing of the petals with the tight spiral of the dahlia. |

## Controls

- **Drag** to turn the flower. Use **Collection** or **← / →** to change specimens.
- Drag **Bloom** for precise control. Press **↑ / ↓** to adjust the opening in ten-point steps.
- Press **R** or choose **Replay bloom** to start again. Use **Pause motion** to hold the view.
- Open **Field notes** for the selected plant’s description and family.

## How the petals open

[The scene code](garden.js) builds each flower from geometry. Each vertex carries a position, texture coordinates and a profile that describes its place on the petal. The vertex shader uses bloom progress to unfold the rows at different times. The fragment shader shades the folds, veins and tips.

The collection thumbnails come from the same models. An orthographic camera renders each flower to the canvas, which becomes the preview for that entry. With reduced motion enabled, the page opens on a fully formed flower and switches studies directly.

## Run locally

Serve the repository root with Python 3, then open [localhost](http://localhost:8000/) in a WebGL 2 browser.

~~~sh
python3 -m http.server 8000
~~~

The page loads [its controls](index.html), [styles](style.css), Three.js and Manrope locally. See [third-party notices](THIRD-PARTY.txt) for bundled licenses.

[Visit the collection ↗](https://djordje3002.github.io/HerbariumInMotion/) · [More interactive projects](https://github.com/Djordje3002#03--creative-development--3d)
