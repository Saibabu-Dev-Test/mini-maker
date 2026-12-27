# Render stories/film/film.html frames -> out/film_part1.mp4 (1280x720, 24 fps). python3 stories/film/record.py [scenes=0,1]
import sys,os,json,subprocess,time,base64
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));PORT='8779';FPS=24
idx=[int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '0,1').split(',')]
out=os.path.join(ROOT,'out');os.makedirs(out,exist_ok=True)
srv=subprocess.Popen([sys.executable,os.path.join(ROOT,'studio/tests/srv.py'),PORT],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console',lambda m: m.type=='error' and errs.append(m.text));pg.on('pageerror',lambda e: errs.append(str(e)))
    PAGE=os.environ.get('FILM_PAGE','film.html');NAME=os.environ.get('FILM_OUT','film_part1');pg.goto(f'http://127.0.0.1:{PORT}/stories/film/'+PAGE);plan=json.load(open(os.path.join(ROOT,'stories/film/plan.json')))
    pg.wait_for_function('window.FILM&&FILM.ready()',timeout=60000);pg.evaluate('document.fonts.ready')
    dur=pg.evaluate('([p,i])=>FILM.build(p,i).dur',[plan,idx]);n=int(dur*FPS);print('dur',dur,'frames',n,flush=True)
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','22','-preset','veryfast',os.path.join(out,NAME+'.mp4')],stdin=subprocess.PIPE)
    for i in range(n):
      d=pg.evaluate('t=>{FILM.frame(t);return document.getElementById("c").toDataURL("image/jpeg",.9)}',i/FPS)
      jb=base64.b64decode(d.split(',',1)[1]);ff.stdin.write(jb)
      if i in (int(n*.2),int(n*.45),int(n*.8)): open(os.path.join(out,f'{NAME}_f{i}.jpg'),'wb').write(jb)
    ff.stdin.close();ff.wait();b.close()
finally: srv.terminate()
print('errors',errs)
