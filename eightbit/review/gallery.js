import {ready,snapshot} from './snapshot.js';
import {World} from '../world.js';

await ready();
for(const image of document.querySelectorAll('img[data-scene]')){
  const canvas=image.dataset.postcard
    ?World.prototype.postcard.call({progress:{pet:'sprout'}},image.dataset.postcard)
    :snapshot(image.dataset.scene,image.dataset.point).canvas;
  image.src=canvas.toDataURL();
  image.closest('a').href=image.src;
  image.closest('a').download=`missoula-${image.dataset.postcard||image.dataset.scene}.png`;
}
document.getElementById('status').textContent='These are static images rendered from this revision. Select any scene image to save it.';
