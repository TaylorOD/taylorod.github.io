// Preserve the source colors and every world pixel from the original art.
export const pixelGrid = 1;
// Review pages share this hook with exports. No palette filter changes the artwork.
export function applyPalette(data) { return data; }

export class PixelRenderer {
  constructor(canvas) {
    this.output=canvas;this.screen=canvas.getContext('2d');
    this.surface=document.createElement('canvas');
    this.ctx=this.surface.getContext('2d');
  }
  resize() {
    this.surface.width=Math.ceil(this.output.width/pixelGrid);
    this.surface.height=Math.ceil(this.output.height/pixelGrid);
    this.ctx.setTransform(1/pixelGrid,0,0,1/pixelGrid,0,0);
    this.ctx.imageSmoothingEnabled=false;this.screen.imageSmoothingEnabled=false;
  }
  present() {
    this.screen.drawImage(this.surface,0,0,this.surface.width*pixelGrid,this.surface.height*pixelGrid);
  }
}
