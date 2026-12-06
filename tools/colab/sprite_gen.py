# %% [markdown]
# # Thalandor · sprite generator (pilot: side walk)
# Runtime > Change runtime type > **T4 GPU**. Then run every cell in order.
# Generates 8 walk frames of the protagonist (side view) with SDXL + OpenPose ControlNet
# + IP-Adapter (character likeness) + pixel-art LoRA. Download the zip at the end.

# %%
!pip -q install diffusers peft  # keep Colab's preinstalled versions of the rest

# %%
import math, os, zipfile, io
import numpy as np, cv2, torch
from PIL import Image
from transformers import CLIPVisionModelWithProjection
from diffusers import StableDiffusionXLControlNetPipeline, ControlNetModel, AutoencoderKL

import gc
# Colab free has ~12 GB of RAM: move every model to the GPU (16 GB) as soon as it is loaded.
image_encoder = CLIPVisionModelWithProjection.from_pretrained(
    "h94/IP-Adapter", subfolder="models/image_encoder", torch_dtype=torch.float16).to("cuda")
gc.collect()
controlnet = ControlNetModel.from_pretrained(
    "xinsir/controlnet-openpose-sdxl-1.0", torch_dtype=torch.float16).to("cuda")
gc.collect()
vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=torch.float16).to("cuda")
gc.collect()
pipe = StableDiffusionXLControlNetPipeline.from_pretrained(
    "stabilityai/stable-diffusion-xl-base-1.0", controlnet=controlnet, vae=vae,
    image_encoder=image_encoder, torch_dtype=torch.float16, variant="fp16",
    use_safetensors=True, device_map="cuda")
gc.collect()
pipe.load_ip_adapter("h94/IP-Adapter", subfolder="sdxl_models", weight_name="ip-adapter-plus_sdxl_vit-h.safetensors")
pipe.load_lora_weights("nerijs/pixel-art-xl", weight_name="pixel-art-xl.safetensors", adapter_name="pixel")
pipe.set_adapters(["pixel"], adapter_weights=[0.8])
pipe.vae.enable_slicing()
gc.collect(); torch.cuda.empty_cache()
print("models ready, GPU GB used:", round(torch.cuda.memory_allocated()/1e9, 1))

# %% [markdown]
# Upload the reference sheet (`Protagonista modelo (IA, sin fondo).webp`, 4 views).

# %%
from google.colab import files
up = files.upload()
ref_sheet = Image.open(io.BytesIO(next(iter(up.values())))).convert("RGBA")
bg = Image.new("RGBA", ref_sheet.size, (255, 255, 255, 255)); bg.alpha_composite(ref_sheet)
ref_sheet = bg.convert("RGB")
# side view (2nd figure); bounds measured on the 1774x887 sheet
ref_side = ref_sheet.crop((511, 60, 847, 825))
ref_side = ref_side.resize((ref_side.width * 1024 // ref_side.height, 1024), Image.NEAREST)
ref_side

# %%
# OpenPose skeleton drawing (18 COCO keypoints, standard colours)
LIMBS = [[2,3],[2,6],[3,4],[4,5],[6,7],[7,8],[2,9],[9,10],[10,11],[2,12],[12,13],[13,14],[2,1],[1,15],[15,17],[1,16],[16,18]]
COLORS = [[255,0,0],[255,85,0],[255,170,0],[255,255,0],[170,255,0],[85,255,0],[0,255,0],[0,255,85],[0,255,170],
          [0,255,255],[0,170,255],[0,85,255],[0,0,255],[85,0,255],[170,0,255],[255,0,255],[255,0,170],[255,0,85]]
def draw_pose(kp, size=1024, stick=8):
    canvas = np.zeros((size, size, 3), np.uint8)
    for i, (a, b) in enumerate(LIMBS):
        pa, pb = kp[a-1], kp[b-1]
        if pa is None or pb is None: continue
        mx, my = (pa[0]+pb[0])/2, (pa[1]+pb[1])/2
        length = math.hypot(pa[0]-pb[0], pa[1]-pb[1])
        ang = math.degrees(math.atan2(pa[1]-pb[1], pa[0]-pb[0]))
        poly = cv2.ellipse2Poly((int(mx), int(my)), (int(length/2), stick), int(ang), 0, 360, 1)
        cv2.fillConvexPoly(canvas, poly, [int(c*0.6) for c in COLORS[i]])
    for i, p in enumerate(kp):
        if p is not None: cv2.circle(canvas, (int(p[0]), int(p[1])), 8, COLORS[i], -1)
    return Image.fromarray(canvas)

# Side walk facing right (+x). Proportions taken from the 96 px model (big head).
TOP, H, CX = 60, 920, 512
def Y(f): return TOP + f*H
def seg(p, ang_deg, length):  # angle from vertical, positive = forward (+x)
    a = math.radians(ang_deg); return (p[0] + math.sin(a)*length, p[1] + math.cos(a)*length)
def walk_pose(i, n=8):
    ph = 2*math.pi*i/n; bob = -8*abs(math.cos(ph))
    neck = (CX, Y(.43)+bob); sh = (CX, Y(.47)+bob); hip = (CX, Y(.69)+bob)
    th, sn, ua, fa = .14*H, .14*H, .12*H, .10*H
    legs = {}
    for side, s in (("R", 1), ("L", -1)):
        t = 26*math.sin(ph)*s
        bend = 8 + 38*max(0.0, -math.sin(ph*1 + (0 if s > 0 else math.pi) - 1.0))
        knee = seg(hip, t, th); ankle = seg(knee, t - bend, sn)
        legs[side] = (knee, ankle)
    arms = {}
    for side, s in (("R", 1), ("L", -1)):
        a = -22*math.sin(ph)*s
        el = seg(sh, a, ua); wr = seg(el, a + 25, fa)
        arms[side] = (el, wr)
    nose = (CX+95, Y(.30)+bob); reye = (CX+72, Y(.27)+bob); rear = (CX-15, Y(.28)+bob)
    # near side = character's right
    kp = [nose, neck, sh, arms["R"][0], arms["R"][1], sh, arms["L"][0], arms["L"][1],
          hip, legs["R"][0], legs["R"][1], hip, legs["L"][0], legs["L"][1], reye, None, rear, None]
    return kp
poses = [draw_pose(walk_pose(i)) for i in range(8)]
strip = Image.new("RGB", (8*256, 256))
for i, p in enumerate(poses): strip.paste(p.resize((256, 256)), (i*256, 0))
strip

# %%
PROMPT = ("pixel art, game sprite, full body, side view facing right, walking, a boy with spiky red hair, "
          "red open jacket, white t-shirt, blue jeans, white sneakers, black outline, plain white background")
NEG = "3d, realistic, photo, blurry, multiple characters, cropped, extra limbs, text, watermark"
pipe.set_ip_adapter_scale(0.7)
os.makedirs("out", exist_ok=True)
frames = []
for i, pose in enumerate(poses):
    g = torch.Generator("cuda").manual_seed(1234)  # same seed every frame helps consistency
    img = pipe(PROMPT, negative_prompt=NEG, image=pose, ip_adapter_image=ref_side,
               controlnet_conditioning_scale=0.85, num_inference_steps=30, guidance_scale=6.5,
               width=1024, height=1024, generator=g).images[0]
    img.save(f"out/walk_side_{i}.png"); frames.append(img); print("frame", i)
sheet = Image.new("RGB", (8*256, 256))
for i, f in enumerate(frames): sheet.paste(f.resize((256, 256)), (i*256, 0))
sheet.save("out/preview.png"); sheet

# %%
with zipfile.ZipFile("walk_side.zip", "w") as z:
    for f in sorted(os.listdir("out")): z.write(os.path.join("out", f), f)
files.download("walk_side.zip")
