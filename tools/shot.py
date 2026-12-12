import asyncio, sys, json, http.server, threading, functools
from playwright.async_api import async_playwright
ROOT='/home/claude/fallow/dist'; OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/s/fallow'
class Q(http.server.ThreadingHTTPServer):
    def handle_error(self,*a): pass
H=functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT); H.log_message=lambda *a: None
srv=Q(('127.0.0.1',8771),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
THREE=open('/tmp/three/node_modules/three/build/three.min.js').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('console',lambda m: errs.append(m.type+': '+m.text[:300]) if m.type in('error','warning') else None); pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)[:500]))
        await pg.route('**/three.min.js', lambda r: r.fulfill(body=THREE, content_type='application/javascript'))
        await pg.goto('http://127.0.0.1:8771/fallow.html'); await pg.wait_for_timeout(2500); await pg.screenshot(path=OUT+'-0.jpg',type='jpeg',quality=80)
        await pg.click('#enter'); await pg.wait_for_timeout(2500)
        shots=json.loads(sys.argv[2]) if len(sys.argv)>2 else [['camp',3,9,3.14,-0.08]]
        for name,x,z,yaw,pitch,*rest in shots:
            await pg.evaluate("([x,z,yaw,pitch,js])=>{const P=fallow.P;P.x=x;P.z=z;P.y=999;P.yaw=yaw;P.pitch=pitch;P.y=-50; if(js) eval(js);}",[x,z,yaw,pitch,rest[0] if rest else None]); await pg.wait_for_timeout(1800); await pg.screenshot(path=f'{OUT}-{name}.jpg',type='jpeg',quality=78)
        print('viz', await pg.evaluate('JSON.stringify(fallow.viz)')); print('errors', errs[:12]); await b.close()
asyncio.run(main())
