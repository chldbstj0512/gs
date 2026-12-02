export const SPLASH_KEY = "gs-splash-seen";

/** 첫 페인트 전에 실행: 보여 줄 때만 <html data-splash> 표시 (홈이 먼저 깜빡이지 않게) */
export const SPLASH_BOOT = `try{var p=location.pathname.replace(/\\/$/,"");if((p===""||p==="/noel-2026")&&sessionStorage.getItem("${SPLASH_KEY}")!=="1"){document.documentElement.dataset.splash="1"}}catch(e){}`;
