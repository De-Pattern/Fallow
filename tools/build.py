import os
r=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R=lambda f: open(os.path.join(r,'src',f),encoding='utf8').read()
h=R('index.html'); e=R('engine.js'); assert '</script' not in e
h=h.replace('/*ENGINE*/',e).replace('/*WORLD*/',R('world.js')).replace('/*GAME*/',R('game.js'))
os.makedirs(os.path.join(r,'dist'),exist_ok=True); open(os.path.join(r,'dist','fallow.html'),'w',encoding='utf8').write(h); print('dist/fallow.html',len(h))
