import numpy as np
from PIL import Image
def gravar(out,destino):
    """Tinta preta sobre transparente, 2/3 do tamanho, 16 níveis (arquivo pequeno)."""
    H,W=out.shape
    g=np.array(Image.fromarray((out*255).astype(np.uint8)).resize((W*2//3,H*2//3),Image.LANCZOS))
    p=Image.fromarray((np.round(g/17)).astype(np.uint8),'P'); p.putpalette([24,19,16]*16)
    p.save(destino,optimize=True,transparency=bytes(i*17 for i in range(16)),bits=4)
