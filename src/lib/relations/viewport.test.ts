import {describe,expect,it} from 'vitest';
import {BASE_DIPLOMATIC_VIEW,zoomDiplomaticView,panDiplomaticView,
  fitDiplomaticView,viewportScale} from './viewport';
describe('Teia: navegação do mapa diplomático',()=>{
  it('aplica limites 45%–260% sem deslocar o ponto ancorado no cursor',()=>{
    const one=BASE_DIPLOMATIC_VIEW;
    const zoom=zoomDiplomaticView(one,2,.25,.75);
    expect(zoom.x+.25*zoom.width).toBeCloseTo(one.x+.25*one.width);
    expect(zoom.y+.75*zoom.height).toBeCloseTo(one.y+.75*one.height);
    expect(viewportScale(zoom)).toBe(200);
    expect(viewportScale(zoomDiplomaticView(one,100))).toBe(260);
    expect(viewportScale(zoomDiplomaticView(one,.001))).toBe(45);
  });
  it('limita a câmera ao deslocar e reenquadra nós de ambos os lados',()=>{
    expect(panDiplomaticView(BASE_DIPLOMATIC_VIEW,1e8,-1e8).x).toBeLessThanOrEqual(650);
    const framed=fitDiplomaticView([{x:450,y:264},{x:180,y:80},{x:740,y:410}]);
    expect(framed.x).toBeLessThan(180);
    expect(framed.x+framed.width).toBeGreaterThan(740);
    expect(framed.y).toBeLessThan(80);
    expect(framed.y+framed.height).toBeGreaterThan(410);
    expect(fitDiplomaticView([])).toEqual(BASE_DIPLOMATIC_VIEW);
  });
});
