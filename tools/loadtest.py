import os
# Usage: serve this folder (python3 -m http.server 8765) and run python3 tools/loadtest.py. Needs Playwright and Chrome.
import asyncio,json,sys,shutil,tempfile,os
from playwright.async_api import async_playwright
# Loads the game under several saved states and plays a little; fails on any page error.
SEED_KEY="'fells.expedition.'+seed"
SCEN={
 'fresh':None,
 'devview':"localStorage.setItem('fells_dev',JSON.stringify({labels:true,info:true}))",
 'v20save':"localStorage.setItem('fells_dev',JSON.stringify({labels:true,info:true}));localStorage.setItem("+SEED_KEY+",JSON.stringify({logs:[5,3,2],cut:{},day:3,hour:22,warmth:40,shelters:[{u:-8,v:150,g:197,a:0,tier:2,wood:2,prog:1,dur:300,gb:{buf:{},length:2148},gkey:'2/2/1.000'},{u:-20,v:160,g:197,a:1,tier:0,wood:0,prog:.5,dur:150}],fires:[{u:-6,v:153,g:197,t:200}]}))",
 'v13save':"localStorage.setItem("+SEED_KEY+",JSON.stringify({logs:[2,4,6],cut:{},camps:[{u:-8,v:150,g:197,a:0,level:1}],day:2,hour:15}))",
}
async def run(page_url,name,setup,b):
    pg=await b.new_page(viewport={'width':1280,'height':720})
    errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERROR '+str(e)))
    pg.on('console',lambda m:errs.append('console.error '+m.text) if m.type=='error' and 'GL Driver' not in m.text else None)
    await pg.goto(page_url)
    if setup:
        for t in range(120):
            if await pg.evaluate("typeof seed!=='undefined'"):break
            await asyncio.sleep(.5)
        await pg.evaluate(setup);await pg.reload()
    ok=False
    for t in range(240):
        st=await pg.evaluate("[typeof ready!=='undefined'&&ready,document.getElementById('loading')&&document.getElementById('loading').textContent]")
        if st[0]:ok=True;break
        if st[1] and not st[1].endswith('…'):errs.append('LOADING: '+st[1]);break
        await asyncio.sleep(.5)
    if ok:
        await pg.evaluate("active=true;document.body.classList.add('active');keys.add('KeyW');runCommand('/speed 10');DEV.labels=DEV.info=true")
        await asyncio.sleep(6)
        await pg.evaluate("keys.clear();runCommand('/spawn animals 3');runCommand('/spawn birds');runCommand('/spawn fish');runCommand('/weather storm 4');runCommand('/time 21');selectSlot(1);BUILD.on=true")
        await asyncio.sleep(5)
        await pg.evaluate("toggleInventory();invAdd('game_meat',3);drawInventory();toggleInventory();sprinting=true;keys.add('KeyW')")
        await asyncio.sleep(2)
        await pg.evaluate("keys.clear();sprinting=false;selectSlot(0);runCommand('/tp thunder falls');runCommand('/speed 1');DEV.labels=false")
        await asyncio.sleep(4)
        await pg.screenshot(path=os.path.join(tempfile.gettempdir(),f'lt_{page_url.split("/")[-1]}_{name}.png'),timeout=120000)
    await pg.close()
    return ok,errs
async def main():
    async with async_playwright() as p:
        pool=asyncio.Semaphore(int(os.getenv('LOAD_JOBS','1')))
        async def case(url,name,setup):
            async with pool:
                b=await p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
                try:
                    ok,errs=await run(url,name,setup,b)
                finally:
                    await b.close()
                errs=list(dict.fromkeys(errs))
                print(('OK  ' if ok and not errs else 'FAIL'),url.split('/')[-1],name,errs[:5],flush=True)
                return not(ok and not errs)
        # Three runs cover it: a fresh start, the heaviest save (shelters, fire, developer view) and the
        # single-file build. ALL=1 runs every scenario on both files (eight runs).
        cases=[(f,n) for f in ['index.html','The-Fells.html'] for n in SCEN] if os.environ.get('ALL') else [('index.html','fresh'),('index.html','v20save'),('The-Fells.html','fresh')]
        bad=sum(await asyncio.gather(*(case('http://localhost:8765/'+file,name,SCEN[name]) for file,name in cases)))
        print('FAILURES',bad);sys.exit(1 if bad else 0)
asyncio.run(main())
