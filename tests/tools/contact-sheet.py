import sys;from PIL import Image
f=sys.argv[1].split(',');c=int(sys.argv[2]) if len(sys.argv)>2 else 3;W=1560//c;H=int(W*.92);w=Image.new('RGB',(W*c,H*((len(f)+c-1)//c)))
for i,n in enumerate(f):
  w.paste(Image.open(f'out/{n}.jpg').resize((W,H)),((i%c)*W,i//c*H))
w.save('out/all.jpg')
