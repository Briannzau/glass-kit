// The no-flash boot script. Inline it in <head> before anything paints: it copies the cached
// theme's CSS variables and data attributes onto <html> so the first frame is already themed.
// Tiny and dependency-free on purpose; the ThemeProvider takes over after hydration.
import { themeAttrs, themeToVars, THEME_STORAGE_KEY } from './theme/css'
import { defaultTheme } from './theme/templates'
import type { Theme } from './theme/types'

export function themeBootScript(fallback: Record<string, string>, fallbackAttrs: Record<string, string>, storageKey = THEME_STORAGE_KEY): string {
  return `(function(){try{
var d=document.documentElement,r=matchMedia('(prefers-reduced-motion: reduce)').matches,c=null;
try{c=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||'null')}catch(e){}
var v=(c&&c.vars)||${JSON.stringify(fallback)},a=(c&&c.attrs)||${JSON.stringify(fallbackAttrs)};
for(var k in v)d.style.setProperty(k,v[k]);for(var n in a)d.setAttribute(n,a[n]);
if(r&&!(c&&c.overrideReducedMotion)){d.style.setProperty('--dur','0s');d.setAttribute('data-motion','off')}
d.style.colorScheme=a['data-mode']==='light'?'light':'dark';
}catch(e){}})()`
}

// The script for a theme (default: Aurora dark). Pass the same theme to <html {...glassHtmlAttrs(theme)}>.
export function glassBootScript(theme: Theme = defaultTheme(), storageKey = THEME_STORAGE_KEY): string {
  return themeBootScript(themeToVars(theme), themeAttrs(theme), storageKey)
}

export const glassHtmlAttrs = (theme: Theme = defaultTheme()) => themeAttrs(theme)
