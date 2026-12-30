export const missing='<img width="56" src="/icon.svg" alt=""><h1>404 · Page missing</h1><a href="/">Open StainBloom</a>'
export const styleNames=['Poppy','Daisy','Wild rose']
export const palettes=[
  ['Orchard','#d73b32','#f3a28f','#e9aa38','#204d41','#69895b'],
  ['Dusk','#42498b','#a994cc','#f4bf47','#263f53','#57827e'],
  ['Honey','#e97824','#f6d99a','#712d2e','#4f582a','#a7a765'],
  ['Berry','#a52651','#df6697','#efb679','#342c48','#607357']
]
export const inks=['Large petals','Small petals','Centres','Dark leaves','Light leaves']
export const pdfLabels=[
  'StainBloom',
  'Primary petals   /   Fill with long and short stitches, from the edge towards the centre.',
  'Accent petals   /   Use the same stitch, following the curve of each petal.',
  'Centres   /   Cover with close French knots or small satin stitches.',
  'First leaves   /   Fishbone stitch, alternating sides along the central vein.',
  'Second leaves   /   Fishbone stitch, from tip to stem. Use stem stitch for the vines.',
  'Transfer visible outlines only. Fill gaps under petals. Join multiple sheets at the dotted edges.',
  '5 cm   /   Print at actual size (100%). Measure before stitching.'
]
export const tips={
  resume:'Camera stopped when you left the page. Use the camera button to restart.',
  recover:'Your photo is safe here. The marks could not be read. Mark the stain again.',
  invalid:'Choose a JPEG, PNG or WebP photo that opens on your device.',
  huge:'Use a smaller photo, up to 20 MB and 40 megapixels.',
  failed:'Could not read that photo. Try a different JPEG, PNG or WebP.',
  camera:'Camera unavailable. Allow access on HTTPS or choose a photo instead.',
  scale:'Tap the coin and enter its diameter from 5 to 60 mm.',
  manual:'No clear rim. A guide is ready. Tap to centre it, then adjust its width.',
  found:'Check the ring against the outside rim. Adjust the width if needed.',
  needStain:'Mark the stain first. Tap a spot or paint it with Add.',
  diffuse:'That spreads too far. Try Add to paint the stain by hand.',
  large:'This pattern needs over 16 sheets. Check your coin or mark a smaller stain.',
  storage:'This tab cannot save the draft. Download the pattern before leaving.',
  offline:'Offline setup failed. Keep this tab open to continue.',
  pin:'Tap the centre of the coin in the photo.',
  working:'Opening photo…',
  before:'Show stain',
  after:'Show embroidery',
  example:'Generated example',
  yours:'Your photo',
  step1:'Measure the coin',
  step2:'Mark the stain',
  step3:'Your pattern',
  width:'wide',
  height:'high',
  instruction:'Use arrow keys to move. Hold Shift for larger steps. Press Space to mark. Hold Space and move to paint.',
  change:'Change',
  seed:'Design',
  soon:'Waiting for camera access…',
  photo:'Choose a photo'
}
export const ui=`
<header>
  <div class="brand"><img src="./icon.svg" alt=""><h1>Stain<span>Bloom</span></h1></div>
  <div class="imports">
    <button type="button" id="camera" aria-label="Take a photo" title="Take a photo"><i data-icon="camera"></i></button>
    <button type="button" class="primary" id="open"><i data-icon="photo"></i>Choose photo</button>
    <input hidden type="file" id="file" accept="image/jpeg,image/png,image/webp">
  </div>
</header>
<main>
  <div class="intro"><p>Turn a stain into embroidery.</p><button class="link" id="how">How it works</button></div>
  <p role="alert" id="error" hidden></p>
  <button id="restore" hidden><i data-icon="undo"></i>Undo replacement</button>
  <div class="studio">
    <section class="viewer" aria-label="Work area">
      <div class="frame">
        <canvas id="view" tabindex="0" role="application" aria-label="Photo and embroidery" aria-describedby="keys"></canvas>
        <span id="kind"></span>
        <button type="button" id="compare"><i data-icon="compare"></i><span></span></button>
        <div class="zoom">
          <button type="button" id="out" aria-label="Zoom out">−</button>
          <button type="button" id="fit" aria-label="Fit photo"><i data-icon="fit"></i></button>
          <button type="button" id="in" aria-label="Zoom in">+</button>
        </div>
      </div>
      <nav aria-label="Pattern steps">
        <button id="goCoin"><i data-icon="coin"></i>Coin</button>
        <button id="goStain"><i data-icon="edit"></i>Stain</button>
        <button id="goDesign"><i data-icon="flower"></i>Pattern</button>
      </nav>
    </section>
    <section class="panel" aria-labelledby="heading">
      <h2 id="heading"></h2>
      <div id="coinPanel" hidden>
        <p>Tap the centre of the coin. The ring should touch its outer edge.</p>
        <label for="diameter">Real diameter in mm</label>
        <input type="number" id="diameter" min="5" max="60" step=".01" inputmode="decimal" placeholder="Enter 5 to 60" required>
        <label for="width">Adjust ring width</label>
        <input id="width" type="range" min="16" step=".25">
        <p id="coinHint" role="status"></p>
        <button class="primary wide" id="next">Mark stain <i data-icon="arrow"></i></button>
      </div>
      <div id="stainPanel" hidden>
        <p>Tap inside the stain. Cover each stray spot with Add, or trim the edge with Erase.</p>
        <div class="seg" aria-label="Marking tool" role="group">
          <button id="select">Find edge</button><button id="add">Add</button><button id="erase">Erase</button>
        </div>
        <div id="brushRow"><label for="brush">Brush size</label>
        <input type="range" id="brush" min="1" max="35" value="8"></div>
        <div class="actions">
          <button id="undo"><i data-icon="undo"></i>Undo</button>
          <button id="clear">Clear marks</button>
        </div>
        <button class="primary wide" id="make">See pattern <i data-icon="arrow"></i></button>
      </div>
      <div id="designPanel">
        <p id="dimensions"></p>
        <p id="edge" role="status" hidden>Some stitches may extend outside the photo. The PDF includes the whole pattern.</p>
        <h3>Flower style</h3>
        <div id="styles" role="group" aria-label="Flower style"></div>
        <h3>Thread colours</h3>
        <div id="palettes" role="group" aria-label="Colour sets"></div>
        <details><summary>Mix your own colours</summary><div id="inks"></div></details>
        <button id="shuffle" class="wide"><i data-icon="shuffle"></i>Another one</button>
        <div class="print">
          <select aria-label="Paper size" id="paper"><option>A4</option><option>Letter</option></select>
          <button id="download" class="primary"><i data-icon="download"></i>Save PDF</button>
        </div>
        <p class="fine">Print at 100%. Check the 5 cm line with a ruler. The PDF includes a stitch guide.</p>
      </div>
      <span id="status" class="sr" role="status"></span>
    </section>
  </div>
</main>
<footer>
  <p>Photos stay in this browser, including your last draft. Only app files come from the host.</p>
  <div><button class="link" id="reset">Clear draft &amp; load example</button>
  <a href="https://github.com/Deadlymind/stainbloom">GitHub</a>
  <a href="https://deadlymind.com/en/loadout">More apps</a></div>
</footer>
<dialog id="guide">
  <form method="dialog"><button aria-label="Close" class="close">×</button></form>
  <h2>From spot to stitch</h2>
  <h3>1. Take the photo</h3>
  <p>Lay the cloth flat. Put a round coin right beside the stain and centre the pair in even light. Shoot straight down. For less distortion, step back about 1.6 m and zoom in. Keep the whole coin clear and large.</p>
  <h3>2. Set the scale</h3>
  <p>Tap the coin, check the ring and enter its measured diameter. Tilt correction is approximate. Folds, close-ups and a coin far from the stain can change the size.</p>
  <h3>3. Cover the stain</h3>
  <p>Tap inside the stain, then paint missing areas and erase mistakes. Zoom centres on the last tap. In Pattern, drag to pan.</p>
  <p id="keys">${tips.instruction}</p>
  <h3>4. Sew the pattern</h3>
  <p>Print the PDF at actual size. Tape tiled sheets together at the dotted lines. Check the scale and coverage on your shirt, then trace the visible outlines onto fabric or wash-away stabiliser.</p>
  <p>Use two strands of embroidery floss. Work leaves and stems first. Fill each petal densely, then add the centres.</p>
</dialog>
<dialog id="capture">
  <form method="dialog"><button class="close" aria-label="Close camera">×</button></form>
  <h2>Take a photo</h2>
  <p>Centre the coin next to the stain on flat cloth. Step back and zoom in. Keep the camera parallel to the cloth.</p>
  <p id="wait">${tips.soon}</p>
  <video muted playsinline autoplay></video>
  <button id="snap" class="primary wide" disabled><i data-icon="camera"></i>Take photo</button>
</dialog>`
