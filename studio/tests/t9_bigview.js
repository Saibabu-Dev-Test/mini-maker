(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const o={};const vp=document.getElementById('vp');
o.before=vp.clientWidth+'x'+vp.clientHeight;
document.getElementById('bmax').click(); await sleep(400);
o.max=vp.clientWidth+'x'+vp.clientHeight+' win '+innerWidth+'x'+innerHeight;
o.hidden=['top','shelf','rpanel','tl','views','rail'].map(id=>id+':'+getComputedStyle(document.getElementById(id)).display).join(',');
o.exitBtn=getComputedStyle(document.getElementById('bvpx')).display;
ST.toast('Big view'); await sleep(200);
window.__shot=1; return o;})()
