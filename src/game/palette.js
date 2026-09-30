/* ================================================================
   [PALETTE] — the colours the world is painted in, and the seasons.

   Moved out of render.js 2026-09-26, unchanged, so the living tree
   (ui/tree-canvas.js) is painted from the SAME table as the trees on the
   Grounds. A second copy of these hex values would drift the first time
   autumn was retuned — and a tree in a panel that is a different green
   from the trees outside the window is the kind of thing only looking
   catches. npm test holds that both import this file.

   Pure: no canvas, no DOM, no state.
   ================================================================ */
export const PAL={
  grassA:'#7da45c',grassB:'#749955',path:'#d9b98a',pathEdge:'#c2a069',
  sand:'#e3cfa1',water:'#3f6f8e',waterLite:'#4d82a3',waterDark:'#35617d',
  ice:'#cfe0e6',iceB:'#bcd4dc',iceCrack:'rgba(255,255,255,.4)',
  trunk:'#6b4a2f',canopy:'#4f7a42',canopyD:'#43683a',
  flower:'#e07a7a',flower2:'#e0c04a',
  floor:'#b8a184',floorD:'#ab947a',carpet:'#c8862e',carpetD:'#b3771f',
  wall:'#5e5044',wallTop:'#4a3f36',shelf:'#7c5033',shelfD:'#63402a',
  rug:'#e8dcb8',rugD:'#e0d2a8',pillar:'#cbb79a', // the Library floor — parchment, not a carpet
};
/* seasonal grass/canopy/flower palette — pure atmosphere, read once per
   frame (not per tile) since it only depends on the real calendar date */
export function seasonPalette(season){
  switch(season){
    case 'winter': return { grassA:'#8b9b95',grassB:'#7e8e88',canopy:'#7c8c87',canopyD:'#697873',flower:'#dbe4e2',flower2:'#dbe4e2',snow:true };
    case 'autumn': return { grassA:'#a68a4c',grassB:'#977c40',canopy:'#b5722e',canopyD:'#9c5f24',flower:PAL.flower,flower2:PAL.flower2,snow:false };
    case 'spring': return { grassA:'#8fc26b',grassB:'#7fb35c',canopy:'#5c8a4a',canopyD:'#4d763d',flower:'#f2a6c8',flower2:'#f2e06a',snow:false };
    default:       return { grassA:PAL.grassA,grassB:PAL.grassB,canopy:PAL.canopy,canopyD:PAL.canopyD,flower:PAL.flower,flower2:PAL.flower2,snow:false };
  }
}
