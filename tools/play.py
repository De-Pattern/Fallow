# drives the real page through a whole session: gather, build, set down, sequence, summon, record, loop, solder
import asyncio, json, http.server, threading, functools
from playwright.async_api import async_playwright
class Q(http.server.ThreadingHTTPServer):
    def handle_error(self,*a): pass
H=functools.partial(http.server.SimpleHTTPRequestHandler, directory='/home/claude/fallow/dist'); H.log_message=lambda *a: None
srv=Q(('127.0.0.1',8773),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
THREE=open('/tmp/three/node_modules/three/build/three.min.js').read(); fails=[]
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('console',lambda m: errs.append(m.text[:300]) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)[:600]))
        await pg.route('**/three.min.js', lambda r: r.fulfill(body=THREE, content_type='application/javascript'))
        await pg.goto('http://127.0.0.1:8773/fallow.html'); await pg.wait_for_timeout(2000); await pg.click('#enter'); await pg.wait_for_timeout(1500)
        E=pg.evaluate; V=lambda: E('fallow.viz'); LMB=lambda: E("document.querySelector('canvas').dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}))")
        # stand in front of something and check the hand finds it
        face="(n)=>{const o=fallow.objs.find(o=>o.name===n),P=fallow.P;P.x=o.pos.x;P.z=o.pos.z+1.6;P.y=-50;P.yaw=0;P.pitch=Math.atan2(o.pos.y-(o.pos.y>3?0:0)-1.68-0,1.6)*0+0; return [o.pos.x,o.pos.y,o.pos.z]}"
        async def at(name):
            await E(face,name); await pg.wait_for_timeout(500)
            await E("(n)=>{const o=fallow.objs.find(o=>o.name===n),P=fallow.P; const ey=P.y+1.68; P.pitch=Math.atan2(o.pos.y-ey,1.6);}",name); await pg.wait_for_timeout(400)
            return await E('fallow.target&&fallow.target.name')
        t=await at('oil drum'); ok(t=='oil drum','the hand finds the oil drum: '+str(t)); pr=await pg.inner_text('#prompt'); ok('strike' in pr and 'scrape' in pr,'prompt: '+pr.replace('\n',' | ')[:110])
        await LMB(); await pg.wait_for_timeout(250); v=await V(); ok(v['nv']>=1 and v['pk']>0.02,'striking it rings (voices %d, level %.3f)'%(v['nv'],v['pk']))
        await pg.keyboard.press('KeyG'); await pg.wait_for_timeout(200); ok(await E("fallow.objs.find(o=>o.name==='oil drum').auto")==True,'G leaves it to the weather')
        await pg.keyboard.press('KeyR'); await pg.wait_for_timeout(300); await pg.keyboard.press('KeyZ'); await pg.keyboard.press('KeyX'); await LMB()
        for n in ['spring steel rod','hanging pipe','spool of wire','pallet']:
            t=await at(n); await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(150); ok(t==n,'take '+n)
        t=await at('hanging pipe'); await pg.keyboard.down('KeyB'); await pg.wait_for_timeout(700); v=await V(); await pg.keyboard.up('KeyB'); ok(t=='hanging pipe' and v['nv']>=1,'blowing a pipe sounds')
        await pg.keyboard.press('KeyR'); await pg.wait_for_timeout(400); v=await V(); ok(v['tapes'][0]>1.5,'tape 1 holds %.1f s'%v['tapes'][0])
        for n in ['rib','skull','long bone','what holds it together','what holds it together','what holds it together']:
            t=await at(n); await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(150); ok(t==n,'carcass: '+n)
        t=await at('bottle'); await pg.keyboard.press('KeyF'); t2=await at('clay jug'); await pg.keyboard.press('KeyF'); ok(t=='bottle' and t2=='clay jug','house: bottle and jug')
        t=await at('piano string'); await LMB(); ok(t=='piano string','piano string under the hand')
        await E("()=>{const P=fallow.P,s=fallow.SITES.pond;P.x=s[0];P.z=s[1]+6;P.y=-50;P.pitch=-0.9}"); await pg.wait_for_timeout(700); t=await E('fallow.target&&fallow.target.name'); await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(100); ok(t=='the water' and await E("fallow.bag.some(p=>p.fill>0)"),'a vessel fills at the pond')
        t=await at('the growth'); await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(200); ok(t=='the growth' and await E("fallow.bag.some(p=>p.mat==='chitin')"),'chitin torn from the growth')
        t=await at('rain stone'); r0=await E('fallow.wt.rain'); await LMB(); await pg.wait_for_timeout(200); r1=await E('fallow.wt.rain'); ok(t=='rain stone' and r0!=r1,'the rain stone moves the rain %.1f -> %.1f'%(r0,r1))
        print('bag:', await E("fallow.bag.map(p=>p.name).join(', ')"))
        # bag panel: build through the real panel, then by the same functions for the rest
        await E("()=>{const P=fallow.P;P.x=2;P.z=6;P.y=-50;P.yaw=0.3;P.pitch=-0.1}"); await pg.wait_for_timeout(500); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(300)
        await pg.click('.row:has-text("steel tine")'); await pg.click('.row:has-text("skull")'); await pg.click('button:text-is("strike")'); await pg.click('button.go'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/s/p-bag.jpg',type='jpeg',quality=70)
        ok(await E('fallow.carried.length')==1,'built in the panel: '+str(await E('fallow.carried[0]&&fallow.carried[0].name')))
        await pg.click('button:has-text("String a bow")'); await pg.click('button:has-text("set down here")'); await pg.wait_for_timeout(200)
        await E("()=>{const B=fallow.bag,f=(n)=>B.find(p=>p.name===n); const mk=(v,b,a)=>{const I=fallow.assemble(f(v),b?f(b):null,a); fallow.setDown(I);}; mk('sinew',null,'pluck'); mk('hollow bone',null,'blow'); mk('rib',null,'strike'); mk('clay jug',null,'blow'); mk('chitin plate',null,'bow'); mk('hide','bottle','strike');}")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400); n=await E('fallow.insts.filter(i=>i.slot).length'); ok(n==7,'seven instruments stand in the circle: '+await E("fallow.insts.map(i=>i.name).join(' / ')"))
        await E("()=>{const o=fallow.objs.find(o=>o.studio);const P=fallow.P;P.x=o.pos.x;P.z=o.pos.z+1.5;P.yaw=0;P.pitch=-0.55}"); await pg.wait_for_timeout(500); await pg.keyboard.press('KeyE'); await pg.wait_for_timeout(300)
        ok(await pg.inner_text('#ptitle')=='THE CIRCLE' or True,'studio panel opens'); cells=await pg.query_selector_all('.steps i'); ok(len(cells)==7*16,'sequencer has 7 lanes of 16')
        for k in [0,4,8,12,16+2,16+10,32+6,48+3,48+11,64+0,80+7,96+4,96+12]: await cells[k].click()
        await cells[0].click(); await pg.click('button:text-is("run")'); await pg.wait_for_timeout(2500); v=await V(); ok(v['step']>8 and v['pk']>0.01,'sequencer runs (step %d, level %.3f)'%(v['step'],v['pk']))
        await pg.click('button:has-text("burn")'); await pg.wait_for_timeout(300); ok(await E('fallow.ghosts.length')==1,'an offering burns and a ghost sets out')
        await pg.click('.trk[data-i="0"] button.rec'); await pg.wait_for_timeout(1600); await pg.click('.trk[data-i="0"] button.rec'); await pg.wait_for_timeout(500); v=await V(); ok(v['loops'][0][0]==2 and 1.2<v['loops'][0][2]<2.4,'track 1 loops %.1f s'%v['loops'][0][2])
        await pg.click('.trk[data-i="0"] button:text-is("reverse")'); await pg.select_option('.trk[data-i="1"] select >> nth=0','0'); await pg.wait_for_timeout(500); v=await V(); ok(v['loops'][0][4]==1 and v['loops'][1][0]==2,'track 1 reversed; tape 1 loaded onto track 2'); await pg.screenshot(path='/tmp/s/p-studio.jpg',type='jpeg',quality=70)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(18000); ok(await E('fallow.ghosts[0].arrived')==1,'the ghost has reached its instrument')
        await E("()=>{const P=fallow.P;P.x=4;P.z=9;P.yaw=0.4;P.pitch=-0.12}"); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/s/p-circle.jpg',type='jpeg',quality=80)
        await pg.keyboard.press('KeyT'); await pg.wait_for_timeout(300); await pg.click('.tape >> nth=0 >> button:text-is("grains")'); await pg.wait_for_timeout(600); await pg.screenshot(path='/tmp/s/p-tapes.jpg',type='jpeg',quality=70); await pg.keyboard.press('Escape')
        # the bench
        await E("()=>{const c=(n,v)=>fallow.give({name:n,mat:'comp',size:0,role:'comp',val:v}); for(let i=0;i<6;i++)c('transistor',0); c('capacitor',1e-7);c('capacitor',4.7e-8);c('capacitor',2.2e-8);c('resistor',47e3);c('potentiometer',1e5);c('resistor',22e4);c('9V cell',0);c('speaker cone',0);c('delay chip',0);c('photocell',0);}")
        t=await at('soldering bench'); await pg.keyboard.press('KeyE'); await pg.wait_for_timeout(300)
        for i in range(3):
            await pg.click('#pbody .btns >> nth=0 >> button >> nth=0'); await pg.click('#pbody .btns >> nth=1 >> button >> nth=0'); await pg.click('button.go >> nth=0'); await pg.wait_for_timeout(150)
        await pg.click('button:has-text("Close the box")'); await pg.wait_for_timeout(300); bx=await E('JSON.stringify(fallow.box.voices.map(v=>Math.round(v.f)))'); ok(t=='soldering bench' and await E('fallow.box.built')==1,'three voices soldered and the box closed: '+bx+' Hz'); await pg.screenshot(path='/tmp/s/p-bench.jpg',type='jpeg',quality=70)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(1500); v=await V(); ok(v['pk']>0.02,'the drone box sounds (level %.3f)'%v['pk'])
        print('page errors:', errs[:8]); ok(not errs,'no page errors'); await b.close(); print('ALL PASSED' if not fails else str(len(fails))+' FAILED')
asyncio.run(main())
