export const landingThemeKey = "fitvision.landing.theme";

export const landingThemeBoot = `(()=>{try{const s=localStorage.getItem("${landingThemeKey}");if(s==="day"||s==="night")document.currentScript.parentElement.dataset.fvTheme=s}catch{}})()`;

