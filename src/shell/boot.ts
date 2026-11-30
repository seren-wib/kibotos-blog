/**
 * Inline script placed in `<head>` before first paint (SDD 4.10.5, 5.6.4, FR-144, FR-207 ~ FR-211).
 * Shows the boot screen once per session unless reduced motion is enabled or sessionStorage is unavailable.
 */
export function bootInitScript(): string {
  return (
    "(function(){try{" +
    "if(sessionStorage.getItem('boot-seen'))return;" +
    "if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;" +
    "sessionStorage.setItem('boot-seen','1');" +
    "var d=document.documentElement.dataset;d.boot='';" +
    "var done=function(){delete d.boot;clearTimeout(t);removeEventListener('pointerdown',done);};" +
    "var t=setTimeout(done,1500);" +
    "addEventListener('pointerdown',done,{once:true});" +
    "}catch(e){}})();"
  );
}
